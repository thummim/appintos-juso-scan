import { chromium, type Page, type Locator } from '@playwright/test';
import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadMeta, rootDir } from './lib/meta.ts';
import { step, header, info, warn } from './lib/log.ts';

// Submit metadata + bundle to Apps in Toss console.
// Uses persistent context so first-run login is reused on subsequent runs.
//
// Strategy: try multiple selector forms (testid > role > text) and screenshot
// the page on any failure to release/debug-*.png so the user can diagnose.

const CONSOLE_URL = 'https://apps-in-toss.toss.im/workspace';
const SESSION_DIR = '.ait-session';

async function tryClick(page: Page, candidates: string[], description: string): Promise<boolean> {
  for (const sel of candidates) {
    const loc = sel.startsWith('text=') ? page.locator(sel) : page.locator(sel).first();
    if (await loc.isVisible({ timeout: 2_000 }).catch(() => false)) {
      await loc.click();
      info(`clicked: ${description} (${sel})`);
      return true;
    }
  }
  return false;
}

async function tryFill(
  page: Page,
  candidates: string[],
  value: string,
  description: string,
): Promise<boolean> {
  for (const sel of candidates) {
    const loc = page.locator(sel).first();
    if (await loc.isVisible({ timeout: 2_000 }).catch(() => false)) {
      await loc.fill(value);
      info(`filled: ${description}`);
      return true;
    }
  }
  return false;
}

async function debugShot(page: Page, name: string): Promise<void> {
  const path = resolve(rootDir(), 'release', `debug-${name}.png`);
  await page.screenshot({ path, fullPage: true }).catch(() => {});
  warn(`debug screenshot: ${path}`);
}

async function ensureLoggedIn(page: Page): Promise<void> {
  await page.goto(CONSOLE_URL, { waitUntil: 'domcontentloaded' });
  // If a login button is visible, prompt the user to log in interactively
  const loginVisible = await page
    .locator('text=/로그인|Sign in|Log in/')
    .first()
    .isVisible({ timeout: 3_000 })
    .catch(() => false);
  if (loginVisible) {
    warn('로그인 필요. 열린 브라우저에서 직접 로그인 후 Enter를 누르세요...');
    process.stdout.write('Press Enter when logged in: ');
    await new Promise<void>((resolve) =>
      process.stdin.once('data', () => resolve()),
    );
    await page.goto(CONSOLE_URL, { waitUntil: 'domcontentloaded' });
  }
}

async function main() {
  header('Console submit');
  const meta = loadMeta();
  const root = rootDir();

  // Verify artifacts exist
  const aitPath = resolve(root, `${meta.appName}.ait`);
  const iconPath = resolve(root, meta.icon);
  const screenshotsDir = resolve(root, 'release/screenshots');

  if (!existsSync(aitPath)) {
    throw new Error(`.ait bundle not found at ${aitPath} — run \`npx ait build\` first`);
  }
  if (!existsSync(iconPath)) throw new Error(`icon not found at ${iconPath}`);
  if (!existsSync(screenshotsDir)) {
    throw new Error(`screenshots not found at ${screenshotsDir} — run \`npm run screenshots\``);
  }
  const screenshotFiles = readdirSync(screenshotsDir)
    .filter((f) => /^\d+-.*\.png$/.test(f))
    .sort()
    .map((f) => resolve(screenshotsDir, f));

  info(`bundle: ${aitPath}`);
  info(`icon: ${iconPath}`);
  info(`screenshots: ${screenshotFiles.length} files`);

  const ctx = await chromium.launchPersistentContext(resolve(root, SESSION_DIR), {
    headless: false,
    viewport: { width: 1280, height: 900 },
  });
  const page = ctx.pages()[0] ?? (await ctx.newPage());

  try {
    await step('open console', () => ensureLoggedIn(page));

    await step('select or create app', async () => {
      // Try to find existing app card by name
      const existing = page
        .locator('text=' + meta.appName)
        .first();
      if (await existing.isVisible({ timeout: 3_000 }).catch(() => false)) {
        await existing.click();
        info(`opened existing app: ${meta.appName}`);
        return;
      }
      // Otherwise click "create new"
      const created = await tryClick(
        page,
        ['[data-testid="create-app"]', 'text=새 앱', 'text=앱 만들기', 'text=Create app'],
        'create new app',
      );
      if (!created) {
        await debugShot(page, 'select-or-create');
        throw new Error('cannot find existing app or create button');
      }
      // Fill name
      await tryFill(
        page,
        ['[name="appName"]', '[data-testid="app-name-input"]', 'input[placeholder*="앱 이름"]'],
        meta.appName,
        'app name',
      );
    });

    await step('fill metadata', async () => {
      await tryFill(
        page,
        ['[name="tagline"]', 'input[placeholder*="소개"]', 'input[placeholder*="태그"]'],
        meta.tagline,
        'tagline',
      );
      await tryFill(
        page,
        ['[name="description"]', 'textarea[placeholder*="설명"]'],
        meta.description,
        'description',
      );
      await tryFill(
        page,
        ['[name="privacyUrl"]', 'input[placeholder*="개인정보"]'],
        meta.urls.privacy,
        'privacy url',
      );
      await tryFill(
        page,
        ['[name="termsUrl"]', 'input[placeholder*="약관"]'],
        meta.urls.terms,
        'terms url',
      );
      await tryFill(
        page,
        ['[name="supportEmail"]', 'input[type="email"]'],
        meta.developer.email,
        'support email',
      );
    });

    await step('upload icon', async () => {
      const fileInputs = page.locator('input[type="file"]');
      const count = await fileInputs.count();
      // Heuristic: first file input is icon
      if (count > 0) {
        await fileInputs.nth(0).setInputFiles(iconPath);
        info('icon uploaded');
      } else {
        await debugShot(page, 'icon-upload');
        warn('no file input found for icon — skipping');
      }
    });

    await step('upload screenshots', async () => {
      const fileInputs = page.locator('input[type="file"]');
      const count = await fileInputs.count();
      // Heuristic: second file input is screenshots (multi-file)
      if (count > 1) {
        await fileInputs.nth(1).setInputFiles(screenshotFiles);
        info(`${screenshotFiles.length} screenshots uploaded`);
      } else {
        warn('no second file input — uploading screenshots one by one to first input');
        for (const f of screenshotFiles) {
          await fileInputs.nth(0).setInputFiles(f);
          await page.waitForTimeout(500);
        }
      }
    });

    await step('upload .ait bundle', async () => {
      // Navigate to build/bundle section
      await tryClick(page, ['text=빌드', 'text=Build', 'text=번들'], 'build tab');
      await page.waitForTimeout(1_000);
      const fileInputs = page.locator('input[type="file"][accept*="ait"], input[type="file"]');
      const count = await fileInputs.count();
      if (count === 0) {
        await debugShot(page, 'bundle-upload');
        throw new Error('no file input for .ait bundle');
      }
      await fileInputs.last().setInputFiles(aitPath);
      info(`uploaded ${aitPath}`);
      // Wait for upload to complete
      await page
        .locator('text=/업로드.*완료|Upload.*complete/')
        .first()
        .waitFor({ timeout: 60_000 })
        .catch(() => warn('upload completion message not detected — continuing'));
    });

    info('');
    info('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    info('업로드까지 자동화 완료. 검수 제출은 콘솔에서 직접 클릭하세요:');
    info(CONSOLE_URL);
    info('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    info('');
    info('브라우저는 30초 후 자동 종료됩니다 (Ctrl+C로 즉시 종료).');
    await page.waitForTimeout(30_000);
  } catch (e) {
    await debugShot(page, 'failure');
    throw e;
  } finally {
    await ctx.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

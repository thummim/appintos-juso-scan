import { chromium, type Page } from '@playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { loadMeta, rootDir } from './lib/meta.ts';
import { step, header, info, warn } from './lib/log.ts';
import {
  searchAndOpen,
  scrollToCategories,
  selectCategoryForCompetition,
  scrollToPopulation,
} from './lib/scenarios.ts';

const VIEWPORT = { width: 390, height: 844 }; // iPhone 14
const STORE_SIZE = { width: 1080, height: 2340 }; // 콘솔 권장

async function waitForServer(url: string, timeoutMs: number): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {
      // not ready
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Dev server did not start within ${timeoutMs}ms`);
}

async function startDevServer(): Promise<ChildProcess> {
  const proc = spawn('npm', ['run', 'dev'], {
    cwd: rootDir(),
    stdio: 'ignore',
    detached: false,
  });
  await waitForServer('http://localhost:5173', 30_000);
  return proc;
}

async function captureStep(page: Page, stepName: string, address: string): Promise<void> {
  await searchAndOpen(page, address);
  switch (stepName) {
    case 'search':
      // Re-do search but stop before clicking result so dropdown is visible
      await page.goto('/');
      await page.getByPlaceholder('주소 또는 지역명을 입력하세요').fill(address);
      await page
        .locator('button')
        .filter({ hasText: /특별시|광역시|도\s|제주/ })
        .first()
        .waitFor({ state: 'visible', timeout: 15_000 });
      break;
    case 'report':
      await page.evaluate(() => window.scrollTo(0, 0));
      break;
    case 'categories':
      await scrollToCategories(page);
      break;
    case 'competition':
      await selectCategoryForCompetition(page);
      break;
    case 'population':
      await scrollToPopulation(page);
      break;
  }
  await page.waitForTimeout(800);
}

async function padToStoreSize(input: Buffer, outPath: string, caption: string): Promise<void> {
  // Resize captured viewport to store width, then pad with brand color background
  const resized = await sharp(input)
    .resize({ width: STORE_SIZE.width })
    .toBuffer();
  const meta = await sharp(resized).metadata();
  const padTop = 120;
  const padBottom = STORE_SIZE.height - (meta.height ?? 0) - padTop;

  // Caption SVG (top of canvas)
  const captionSvg = Buffer.from(`
    <svg width="${STORE_SIZE.width}" height="${padTop}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#191F28"/>
      <text x="50%" y="55%" font-family="-apple-system, sans-serif" font-size="48"
            font-weight="700" fill="#FFFFFF" text-anchor="middle" dominant-baseline="middle">
        ${caption}
      </text>
    </svg>
  `);

  await sharp({
    create: {
      width: STORE_SIZE.width,
      height: STORE_SIZE.height,
      channels: 4,
      background: { r: 25, g: 31, b: 40, alpha: 1 },
    },
  })
    .composite([
      { input: captionSvg, top: 0, left: 0 },
      { input: resized, top: padTop, left: 0 },
    ])
    .png()
    .toFile(outPath);
}

async function main() {
  header('Capture screenshots');
  const meta = loadMeta();
  const root = rootDir();
  const outDir = resolve(root, 'release/screenshots');
  mkdirSync(outDir, { recursive: true });

  let server: ChildProcess | null = null;
  await step('dev server up', async () => {
    server = await startDevServer();
  });

  try {
    const browser = await chromium.launch();
    const ctx = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 2 });
    const page = await ctx.newPage();

    for (const sc of meta.screenshots) {
      await step(`${sc.name} (${sc.address}, ${sc.step})`, async () => {
        try {
          await captureStep(page, sc.step, sc.address);
          const raw = await page.screenshot({ fullPage: false });
          const out = resolve(outDir, `${sc.name}.png`);
          await padToStoreSize(raw, out, sc.caption);
          info(`→ ${out}`);
        } catch (e) {
          const debug = resolve(outDir, `debug-${sc.name}.png`);
          await page.screenshot({ path: debug }).catch(() => {});
          warn(`failed → ${debug}`);
          throw e;
        }
      });
    }

    await browser.close();
  } finally {
    if (server) {
      server.kill('SIGTERM');
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

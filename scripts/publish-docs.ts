import { spawnSync, execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { rootDir } from './lib/meta.ts';
import { step, header, info, warn } from './lib/log.ts';

// Build markdown templates → HTML, then deploy docs/build/ to gh-pages branch.
// Auto-creates the GitHub repo if missing (gh CLI required).

async function main() {
  header('Publish docs');
  const root = rootDir();

  await step('build HTML', () => {
    const r = spawnSync('npx', ['tsx', 'scripts/build-docs.ts'], {
      cwd: root,
      stdio: 'inherit',
      shell: process.platform === 'win32',
    });
    if (r.status !== 0) throw new Error('build-docs failed');
  });

  // Check if gh is installed
  try {
    execSync('gh --version', { stdio: 'ignore' });
  } catch {
    warn('gh CLI not installed — skipping GitHub Pages deploy.');
    warn('Install: https://cli.github.com/  (then re-run npm run release)');
    return;
  }

  // Check if remote exists
  let hasRemote = false;
  try {
    execSync('git remote get-url origin', { cwd: root, stdio: 'ignore' });
    hasRemote = true;
  } catch {
    hasRemote = false;
  }

  if (!hasRemote) {
    await step('create GitHub repo', () => {
      try {
        execSync('gh repo create appintos-juso-scan --public --source=. --remote=origin --push', {
          cwd: root,
          stdio: 'inherit',
        });
      } catch {
        throw new Error('gh repo create failed — log in with `gh auth login` first');
      }
    });
  }

  await step('deploy to gh-pages', () => {
    const buildDir = resolve(root, 'docs/build');
    if (!existsSync(buildDir)) throw new Error('docs/build does not exist');
    const r = spawnSync(
      'npx',
      ['gh-pages', '-d', 'docs/build', '-t', '-m', 'docs: auto-publish from release pipeline'],
      { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' },
    );
    if (r.status !== 0) throw new Error('gh-pages deploy failed');
  });

  // Enable Pages (idempotent)
  await step('enable GitHub Pages', () => {
    try {
      execSync(
        `gh api -X POST repos/{owner}/{repo}/pages -f source[branch]=gh-pages -f source[path]=/`,
        { cwd: root, stdio: 'pipe' },
      );
      info('Pages enabled');
    } catch (e) {
      const msg = (e as Error).message;
      if (msg.includes('409') || msg.includes('exists')) {
        info('Pages already enabled');
      } else {
        warn(`Pages API call failed (may already be enabled): ${msg.split('\n')[0]}`);
      }
    }
  });

  try {
    const url = execSync('gh api repos/{owner}/{repo}/pages --jq .html_url', {
      cwd: root,
      encoding: 'utf-8',
    }).trim();
    info(`Pages URL: ${url}`);
  } catch {
    // ignore
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

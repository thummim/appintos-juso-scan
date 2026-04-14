import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { rootDir } from './lib/meta.ts';
import { header, info, warn } from './lib/log.ts';

// Orchestrator: runs the full release pipeline.
//
//   npm run release           — full pipeline (test → build → docs → screenshots → console)
//   npm run release -- --skip=test,docs    — skip steps
//   npm run release -- --dry  — print steps without executing

interface Step {
  id: string;
  name: string;
  cmd: string[];
}

const STEPS: Step[] = [
  { id: 'test',        name: '1/6 Tests',           cmd: ['npm', 'test', '--', '--run'] },
  { id: 'meta',        name: '2/6 Sync metadata',   cmd: ['npx', 'tsx', 'scripts/sync-meta.ts'] },
  { id: 'bundle',      name: '3/6 Build .ait',      cmd: ['npx', 'ait', 'build'] },
  { id: 'docs',        name: '4/6 Build & publish docs', cmd: ['npx', 'tsx', 'scripts/publish-docs.ts'] },
  { id: 'screenshots', name: '5/6 Screenshots',     cmd: ['npx', 'tsx', 'scripts/screenshots.ts'] },
  { id: 'console',     name: '6/6 Console submit',  cmd: ['npx', 'tsx', 'scripts/console-submit.ts'] },
];

function parseArgs(): { skip: Set<string>; dry: boolean } {
  const args = process.argv.slice(2);
  const skip = new Set<string>();
  let dry = false;
  for (const a of args) {
    if (a === '--dry') dry = true;
    else if (a.startsWith('--skip=')) {
      a.slice(7).split(',').forEach((s) => skip.add(s.trim()));
    }
  }
  return { skip, dry };
}

function runStep(step: Step, dry: boolean): void {
  process.stdout.write(`\n\x1b[36m▸\x1b[0m \x1b[1m${step.name}\x1b[0m\n`);
  process.stdout.write(`  \x1b[2m$ ${step.cmd.join(' ')}\x1b[0m\n`);
  if (dry) return;
  const r = spawnSync(step.cmd[0], step.cmd.slice(1), {
    cwd: rootDir(),
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (r.status !== 0) {
    process.stdout.write(`\n\x1b[31m✗ ${step.name} failed (exit ${r.status})\x1b[0m\n`);
    process.exit(r.status ?? 1);
  }
}

function main() {
  header('상권스캔 release pipeline');
  const { skip, dry } = parseArgs();

  // Sanity check: app-meta.json exists
  if (!existsSync(resolve(rootDir(), 'app-meta.json'))) {
    process.stdout.write('\x1b[31m✗ app-meta.json not found\x1b[0m\n');
    process.exit(1);
  }

  if (dry) info('DRY RUN — no commands will be executed');
  if (skip.size) info(`skipping: ${[...skip].join(', ')}`);

  for (const step of STEPS) {
    if (skip.has(step.id)) {
      warn(`skipped: ${step.name}`);
      continue;
    }
    runStep(step, dry);
  }

  process.stdout.write('\n\x1b[32m✓ release pipeline complete\x1b[0m\n');
}

main();

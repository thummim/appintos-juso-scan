import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadMeta, rootDir } from './lib/meta.ts';
import { step, header, info } from './lib/log.ts';

// Sync app-meta.json → granite.config.ts + package.json
async function main() {
  header('Sync metadata');
  const meta = loadMeta();
  const root = rootDir();

  await step('granite.config.ts', () => {
    const path = resolve(root, 'granite.config.ts');
    const next = `// AUTO-GENERATED from app-meta.json by scripts/sync-meta.ts
// Do not edit by hand — run \`npm run meta:sync\` instead.
import { defineConfig } from '@apps-in-toss/web-framework/config';

export default defineConfig({
  appName: ${JSON.stringify(meta.appName)},
  web: {
    port: 5173,
    commands: {
      dev: 'vite',
      build: 'tsc -b && vite build',
    },
  },
  brand: {
    displayName: ${JSON.stringify(meta.appName)},
    primaryColor: ${JSON.stringify(meta.primaryColor)},
    icon: ${JSON.stringify(meta.icon)},
  },
  permissions: [],
});
`;
    writeFileSync(path, next);
    info(`appName=${meta.appName}, primaryColor=${meta.primaryColor}`);
  });

  await step('package.json version', () => {
    const path = resolve(root, 'package.json');
    const pkg = JSON.parse(readFileSync(path, 'utf-8'));
    if (pkg.version !== meta.version) {
      pkg.version = meta.version;
      writeFileSync(path, JSON.stringify(pkg, null, 2) + '\n');
      info(`version=${meta.version}`);
    } else {
      info(`already at ${meta.version}`);
    }
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

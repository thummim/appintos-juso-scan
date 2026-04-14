// AUTO-GENERATED from app-meta.json by scripts/sync-meta.ts
// Do not edit by hand — run `npm run meta:sync` instead.
import { defineConfig } from '@apps-in-toss/web-framework/config';

export default defineConfig({
  appName: "상권스캔",
  web: {
    port: 5173,
    commands: {
      dev: 'vite',
      build: 'tsc -b && vite build',
    },
  },
  brand: {
    displayName: "상권스캔",
    primaryColor: "#191F28",
    icon: "public/icon.png",
  },
  permissions: [],
});

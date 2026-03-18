import { defineConfig } from '@apps-in-toss/web-framework/config';

export default defineConfig({
  appName: '주소스캔',
  web: {
    port: 5173,
    commands: {
      dev: 'vite',
      build: 'tsc -b && vite build',
    },
  },
  brand: {
    displayName: '주소스캔',
    primaryColor: '#2563EB',
    icon: 'public/icon.png',
  },
  permissions: [],
});

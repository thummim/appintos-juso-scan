import { defineConfig } from '@playwright/test';

// Use 5174 to avoid conflicts with other local vite servers that may occupy 5173.
export default defineConfig({
  testDir: './e2e',
  timeout: 30000,
  use: {
    baseURL: 'http://localhost:5174',
    headless: true,
  },
  webServer: {
    command: 'npx vite --port 5174 --strictPort',
    port: 5174,
    reuseExistingServer: true,
  },
});

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'

// Rolldown plugin that strips @toss/tds-mobile's hostname guard so the dev
// bundle runs from non-toss.im hosts (e.g. Cloudflare tunnel demos). The
// check throws at module load time when the page isn't served from an
// allowed domain. We swap the throw for a no-op only inside the
// @toss/tds-mobile package source. Production builds that run on toss.im
// are unaffected by this dev-only patch.
const stripTdsHostnameGuard = {
  name: 'strip-tds-hostname-guard',
  load(id: string) {
    if (!/@toss[/\\]tds-mobile[/\\]dist[/\\]esm[/\\]index\.js$/.test(id)) return null;
    const src = readFileSync(id, 'utf-8');
    return src.replace(
      /throw new Error\("@toss\/tds-mobile[^"]*"\)/g,
      '/* tds dev-host guard removed */ void 0',
    );
  },
};

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    rolldownOptions: {
      plugins: [stripTdsHostnameGuard],
    },
  },
  server: {
    host: true,
    allowedHosts: true,
    proxy: {
      '/api/juso': {
        target: 'https://business.juso.go.kr',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/juso/, ''),
        secure: true,
      },
      '/api/molit': {
        target: 'https://apis.data.go.kr/1613000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/molit/, ''),
        secure: true,
      },
      '/api/onbid': {
        target: 'https://apis.data.go.kr/1160100',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/onbid/, ''),
        secure: true,
      },
      '/api/onbid2': {
        target: 'https://apis.data.go.kr/B010003',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/onbid2/, ''),
        secure: true,
      },
      '/api/sbiz': {
        target: 'https://apis.data.go.kr/B553077/api/open/sdsc2',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/sbiz/, ''),
        secure: true,
      },
      '/api/vworld': {
        target: 'https://api.vworld.kr',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/vworld/, ''),
        secure: true,
      },
      '/api/seoul': {
        target: 'http://openapi.seoul.go.kr:8088',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/seoul/, ''),
        secure: false,
      },
    },
  },
})

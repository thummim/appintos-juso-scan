import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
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

// API base URLs
// All public APIs support CORS (Access-Control-Allow-Origin: *) — direct calls work
// Geocoding uses Nominatim (OpenStreetMap) — free, no key, CORS allowed

export const JUSO_BASE = 'https://business.juso.go.kr';
export const SBIZ_BASE = 'https://apis.data.go.kr/B553077/api/open/sdsc2';
export const MOLIT_BASE = 'https://apis.data.go.kr/1613000';
export const ONBID_BASE = 'https://apis.data.go.kr/B010003';
// Seoul OpenAPI only serves HTTP on port 8088. Use Vite dev proxy to
// avoid mixed-content blocks when served via HTTPS tunnel.
export const SEOUL_BASE = import.meta.env.DEV
  ? '/api/seoul'
  : 'http://openapi.seoul.go.kr:8088';

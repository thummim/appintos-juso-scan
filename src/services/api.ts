import type {
  JusoApiResponse,
  MolitApiResponse,
  MolitCommercialTradeItem,
  OnbidRealEstateItem,
} from './types';
import { JUSO_BASE, MOLIT_BASE, ONBID_BASE } from './apiUrls';

const JUSO_KEY = import.meta.env.VITE_JUSO_API_KEY;
const DATA_KEY = import.meta.env.VITE_DATA_GO_KR_KEY;
const FETCH_TIMEOUT_MS = 15_000;

// ── Shared XML → object[] parser ──

function parseXmlItems<T>(xml: string): T[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, 'text/xml');

  // Check for XML parsing error
  const parseError = doc.querySelector('parsererror');
  if (parseError) {
    throw new Error('Malformed XML response');
  }

  const errorCode = doc.querySelector('resultCode')?.textContent;
  if (errorCode && errorCode !== '00' && errorCode !== '000') {
    const msg = doc.querySelector('resultMsg')?.textContent;
    throw new Error(msg || `XML API error: ${errorCode}`);
  }

  const items = doc.querySelectorAll('item');
  return Array.from(items).map((item) => {
    const obj: Record<string, string> = {};
    for (const child of Array.from(item.children)) {
      obj[child.tagName] = (child.textContent || '').trim();
    }
    return obj as T;
  });
}

function normalizeItems<T>(items: T | T[] | undefined): T[] {
  if (!items) return [];
  return Array.isArray(items) ? items : [items];
}

// ── juso.go.kr address search ──

export async function searchAddress(
  keyword: string,
  page = 1,
  countPerPage = 5,
): Promise<JusoApiResponse> {
  const params = new URLSearchParams({
    confmKey: JUSO_KEY,
    keyword,
    currentPage: String(page),
    countPerPage: String(countPerPage),
    resultType: 'json',
  });
  const res = await fetch(`${JUSO_BASE}/addrlink/addrLinkApi.do?${params}`, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Address API error: ${res.status}`);
  const data: JusoApiResponse = await res.json();

  // Check for API-level error
  if (data.results?.common?.errorCode !== '0') {
    throw new Error(data.results?.common?.errorMessage || 'Address API error');
  }

  return data;
}

// ── MOLIT real transaction APIs ──

async function fetchMolit<T>(
  path: string,
  lawdCd: string,
  dealYmd: string,
  numOfRows = 100,
): Promise<T[]> {
  const params = new URLSearchParams({
    serviceKey: DATA_KEY,
    LAWD_CD: lawdCd,
    DEAL_YMD: dealYmd,
    pageNo: '1',
    numOfRows: String(numOfRows),
  });
  const res = await fetch(`${MOLIT_BASE}${path}?${params}`, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  const text = await res.text();
  if (text.includes('Request Blocked')) {
    throw new Error('API 키가 이 서비스(국토부 실거래가)에 등록되지 않았습니다.');
  }
  if (!res.ok) throw new Error(`MOLIT API error: ${res.status}`);
  if (!text.trim()) return [];

  // Try JSON parse; if it's not JSON, fall back to XML
  let json: MolitApiResponse<T>;
  try {
    json = JSON.parse(text);
  } catch {
    return parseXmlItems<T>(text);
  }

  const code = json.response?.header?.resultCode;
  if (code !== '00' && code !== '000') {
    throw new Error(json.response?.header?.resultMsg || 'API error');
  }
  return normalizeItems(json.response?.body?.items?.item);
}

// Commercial property (상업업무용) trade
export function fetchCommercialTrade(lawdCd: string, dealYmd: string) {
  return fetchMolit<MolitCommercialTradeItem>(
    '/RTMSDataSvcNrgTrade/getRTMSDataSvcNrgTrade',
    lawdCd,
    dealYmd,
  );
}

// ── OnBid Next-Gen Real Estate Auction (차세대 온비드 공매 부동산) ──

export async function fetchOnbidRealEstate(
  sido?: string,
  sigungu?: string,
): Promise<OnbidRealEstateItem[]> {
  const params = new URLSearchParams({
    serviceKey: DATA_KEY,
    numOfRows: '50',
    pageNo: '1',
    resultType: 'json',
    prptDivCd: '0007',
    dspsMthodCd: '0001',
    bidDivCd: '0001',
    pvctTrgtYn: 'N',
  });
  if (sido) params.set('lctnSdnm', sido);
  if (sigungu) params.set('lctnSggnm', sigungu);

  const res = await fetch(
    `${ONBID_BASE}/OnbidRlstListSrvc2/getRlstCltrList2?${params}`,
    { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) },
  );
  if (!res.ok) throw new Error(`OnBid2 API error: ${res.status}`);

  const json = await res.json();
  const items = json?.body?.items?.item;
  if (!items) return [];
  return Array.isArray(items) ? items : [items];
}

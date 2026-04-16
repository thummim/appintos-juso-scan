import type {
  SbizStoreItem,
  SbizStoreZone,
  SbizApiResponse,
  CommercialReport,
  CompetitionResult,
  CompetitorStore,
  CategoryCount,
  DensityGrade,
  AreaInsight,
  PopulationTimeSlot,
} from './types';

import { SBIZ_BASE, SEOUL_BASE } from './apiUrls';

const DATA_KEY = import.meta.env.VITE_DATA_GO_KR_KEY;
const FETCH_TIMEOUT_MS = 60_000;

// ── Geocoding: Nominatim (OpenStreetMap) ──
// Free, no key, CORS allowed. VWorld was tried but blocks CORS from browser.

async function geocodeAddress(
  roadAddr: string,
  bdNm?: string,
  sggNm?: string,
): Promise<{ lon: number; lat: number; adongCd?: string } | null> {
  // Try multiple query variations — Nominatim struggles with full Korean road addresses.
  // Order matters: most-likely-to-succeed candidates first to avoid rate limits.
  const candidates: string[] = [];

  // 1. Full road address (works for most standard addresses)
  candidates.push(roadAddr);

  // 2. Road address with parentheses stripped (e.g. "(부전동)" removed)
  const noParens = roadAddr.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  if (noParens !== roadAddr) candidates.push(noParens);

  // 3. Building name + district (most reliable for landmarks like 마두역, 강남역)
  if (bdNm && sggNm) candidates.push(`${bdNm} ${sggNm}`);

  // 4. Road address without 지하 (underground prefix confuses Nominatim)
  const noUnderground = roadAddr.replace(/\s*지하\s*/g, ' ').trim();
  if (noUnderground !== roadAddr) candidates.push(noUnderground);

  // 5. Both: no 지하 AND no parens
  const stripped = noUnderground.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  if (stripped !== noParens && stripped !== noUnderground) candidates.push(stripped);

  // 6. Building name alone
  if (bdNm) candidates.push(bdNm);

  // 7. Dong name from parentheses + district
  const dongMatch = roadAddr.match(/\(([^)]+)\)/);
  if (dongMatch && sggNm) candidates.push(`${dongMatch[1]} ${sggNm}`);

  // Deduplicate
  const unique = [...new Set(candidates)].filter((q) => q.length >= 2);

  for (let i = 0; i < unique.length; i++) {
    const query = unique[i];
    // Delay between retries to respect Nominatim rate limit (1 req/sec)
    if (i > 0) await new Promise((r) => setTimeout(r, 1100));
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&countrycodes=kr&limit=1`,
        {
          signal: AbortSignal.timeout(10_000),
          headers: { 'Accept-Language': 'ko' },
        },
      );
      if (!res.ok) continue;
      const data = await res.json();
      if (!data || data.length === 0) continue;

      const lat = parseFloat(data[0].lat);
      const lon = parseFloat(data[0].lon);
      if (isNaN(lat) || isNaN(lon)) continue;

      return { lon, lat };
    } catch {
      continue;
    }
  }
  return null;
}

async function geocodeFromDongStores(
  admCd: string,
): Promise<{ lon: number; lat: number } | null> {
  try {
    const res = await fetchSbiz<SbizStoreItem>('storeListInDong', {
      divId: 'adongCd',
      key: admCd,
      numOfRows: '1',
      pageNo: '1',
    });
    const items = res.body?.items;
    if (items && items.length > 0) {
      const lon = parseFloat(items[0].lon);
      const lat = parseFloat(items[0].lat);
      if (!isNaN(lon) && !isNaN(lat)) {
        return { lon, lat };
      }
    }
  } catch {
    // fall through
  }
  return null;
}

// ── Seoul floating population API ──

const SEOUL_API_KEY = import.meta.env.VITE_SEOUL_API_KEY || 'sample';

// Seoul 생활인구 row — real fields are MALE_F{range}_LVPOP_CO and FEMALE_F{range}_LVPOP_CO.
// Total is TOT_LVPOP_CO; male/female aggregates must be computed by summing buckets.
interface SeoulPopRow {
  STDR_DE_ID: string; // YYYYMMDD
  TMZON_PD_SE: string; // 00,06,11,14,17,21
  ADSTRD_CODE_SE: string;
  TOT_LVPOP_CO: string;
  [key: string]: string; // MALE_F*_LVPOP_CO, FEMALE_F*_LVPOP_CO buckets
}

// Maps raw age-bucket field suffix → 10-year bucket index for UI display
const AGE_BUCKET_INDEX: Record<string, number> = {
  F0T9: 0,
  F10T14: 1, F15T19: 1,
  F20T24: 2, F25T29: 2,
  F30T34: 3, F35T39: 3,
  F40T44: 4, F45T49: 4,
  F50T54: 5, F55T59: 5,
  F60T64: 6, F65T69: 6,
  F70T74: 7,
};

const TIME_ZONE_LABELS: Record<string, string> = {
  '00': '심야 (0-6시)',
  '06': '오전 (6-11시)',
  '11': '점심 (11-14시)',
  '14': '오후 (14-17시)',
  '17': '저녁 (17-21시)',
  '21': '야간 (21-24시)',
};

async function fetchSeoulPopulation(
  adongCd: string,
): Promise<PopulationTimeSlot[] | null> {
  // Try recent dates (go back up to 14 days to find available data)
  // SPOP_LOCAL_RESD_DONG positional filter columns: STDR_DE_ID, TMZON_PD_SE,
  // ADSTRD_CODE_SE. The API does not accept wildcards, so we must enumerate
  // the 6 time zones per request.
  const TIME_ZONES = ['00', '06', '11', '14', '17', '21'];

  const today = new Date();
  for (let offset = 3; offset <= 14; offset++) {
    const d = new Date(today);
    d.setDate(d.getDate() - offset);
    const dateStr = d.toISOString().slice(0, 10).replace(/-/g, '');

    try {
      const results = await Promise.all(
        TIME_ZONES.map((tz) =>
          fetch(
            `${SEOUL_BASE}/${SEOUL_API_KEY}/json/SPOP_LOCAL_RESD_DONG/1/1/${dateStr}/${tz}/${adongCd}`,
            { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) },
          )
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
        ),
      );
      const rows: SeoulPopRow[] = results
        .flatMap(
          (data) =>
            (data?.SPOP_LOCAL_RESD_DONG?.row as SeoulPopRow[] | undefined) ?? [],
        );
      if (rows.length === 0) continue;

      // Aggregate by time zone. Real API has MALE_F*_LVPOP_CO and FEMALE_F*_LVPOP_CO
      // 5-year buckets — roll into 8 ten-year groups so the UI stays readable.
      interface SlotAgg {
        total: number;
        male: number;
        female: number;
        maleByAge: number[];
        femaleByAge: number[];
      }
      const slotMap = new Map<string, SlotAgg>();
      for (const r of rows) {
        const tz = r.TMZON_PD_SE;
        const existing: SlotAgg = slotMap.get(tz) || {
          total: 0,
          male: 0,
          female: 0,
          maleByAge: [0, 0, 0, 0, 0, 0, 0, 0],
          femaleByAge: [0, 0, 0, 0, 0, 0, 0, 0],
        };
        existing.total += parseFloat(r.TOT_LVPOP_CO) || 0;

        for (const [suffix, ageIdx] of Object.entries(AGE_BUCKET_INDEX)) {
          const m = parseFloat(r[`MALE_${suffix}_LVPOP_CO`] || '0') || 0;
          const f = parseFloat(r[`FEMALE_${suffix}_LVPOP_CO`] || '0') || 0;
          existing.male += m;
          existing.female += f;
          existing.maleByAge[ageIdx] += m;
          existing.femaleByAge[ageIdx] += f;
        }
        slotMap.set(tz, existing);
      }

      const AGE_LABELS = [
        '10대 미만', '10대', '20대', '30대',
        '40대', '50대', '60대', '70대 이상',
      ];
      const ORDER = ['00', '06', '11', '14', '17', '21'];

      const slots: PopulationTimeSlot[] = ORDER
        .filter((tz) => slotMap.has(tz))
        .map((tz) => {
          const s = slotMap.get(tz)!;
          const totalPeople = s.male + s.female || 1;
          const maleRatio = Math.round((s.male / totalPeople) * 100);
          const totalByAge = s.maleByAge.map((m, i) => m + s.femaleByAge[i]);
          const maxAgeIdx = totalByAge.indexOf(Math.max(...totalByAge));
          return {
            time: TIME_ZONE_LABELS[tz] || tz,
            population: Math.round(s.total),
            maleRatio,
            dominantAge: AGE_LABELS[maxAgeIdx] || '',
            maleByAge: s.maleByAge.map(Math.round),
            femaleByAge: s.femaleByAge.map(Math.round),
          };
        });

      if (slots.length > 0) return slots;
    } catch {
      // try next date
    }
  }
  return null;
}

// ── API response cache (sessionStorage) ──

const apiCache = new Map<string, { data: unknown; timestamp: number }>();
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

function getCached<T>(key: string): T | null {
  // Memory cache first
  const mem = apiCache.get(key);
  if (mem && Date.now() - mem.timestamp < CACHE_TTL_MS) {
    return mem.data as T;
  }
  // sessionStorage fallback
  try {
    const stored = sessionStorage.getItem(`sbiz_${key}`);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Date.now() - parsed.timestamp < CACHE_TTL_MS) {
        apiCache.set(key, parsed);
        return parsed.data as T;
      }
      sessionStorage.removeItem(`sbiz_${key}`);
    }
  } catch { /* ignore */ }
  return null;
}

function setCache(key: string, data: unknown): void {
  const entry = { data, timestamp: Date.now() };
  apiCache.set(key, entry);
  try {
    sessionStorage.setItem(`sbiz_${key}`, JSON.stringify(entry));
  } catch { /* storage full — ignore */ }
}

// ── 소상공인 API calls ──

async function fetchSbiz<T>(
  endpoint: string,
  params: Record<string, string>,
): Promise<SbizApiResponse<T>> {
  const cacheKey = `${endpoint}_${JSON.stringify(params)}`;
  const cached = getCached<SbizApiResponse<T>>(cacheKey);
  if (cached) return cached;

  const qs = new URLSearchParams({
    serviceKey: DATA_KEY,
    type: 'json',
    ...params,
  });
  let res = await fetch(`${SBIZ_BASE}/${endpoint}?${qs}`, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  // Retry once on 429 rate limit
  if (res.status === 429) {
    await new Promise((r) => setTimeout(r, 1000));
    res = await fetch(`${SBIZ_BASE}/${endpoint}?${qs}`, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
  }
  if (!res.ok) throw new Error(`Sbiz API error: ${res.status}`);
  const data: SbizApiResponse<T> = await res.json();
  setCache(cacheKey, data);
  return data;
}

export async function fetchStoreListInRadius(
  cx: number,
  cy: number,
  radius: number,
  filterCode?: string,
  filterLevel?: 'mcls' | 'scls' | 'lcls',
): Promise<SbizStoreItem[]> {
  const baseParams: Record<string, string> = {
    cx: String(cx),
    cy: String(cy),
    radius: String(radius),
    numOfRows: '1000',
  };
  if (filterCode) {
    if (filterLevel === 'lcls') {
      baseParams.indsLclsCd = filterCode;
    } else if (filterLevel === 'scls') {
      baseParams.indsSclsCd = filterCode;
    } else {
      baseParams.indsMclsCd = filterCode;
    }
  }

  // First page
  const firstRes = await fetchSbiz<SbizStoreItem>('storeListInRadius', { ...baseParams, pageNo: '1' });
  const allItems = firstRes.body?.items || [];
  const totalCount = firstRes.body?.totalCount || 0;

  // Fetch remaining pages (2 at a time to avoid overload)
  const totalPages = Math.min(Math.ceil(totalCount / 1000), 10);
  for (let batch = 2; batch <= totalPages; batch += 2) {
    const promises = [];
    for (let p = batch; p <= Math.min(batch + 1, totalPages); p++) {
      promises.push(
        fetchSbiz<SbizStoreItem>('storeListInRadius', { ...baseParams, pageNo: String(p) })
          .then((r) => r.body?.items || [])
          .catch(() => []),
      );
    }
    const pages = await Promise.all(promises);
    for (const items of pages) {
      allItems.push(...items);
    }
  }

  return allItems;
}

async function fetchStoreZoneInRadius(
  cx: number,
  cy: number,
  radius: number,
): Promise<SbizStoreZone[]> {
  const res = await fetchSbiz<SbizStoreZone>('storeZoneInRadius', {
    cx: String(cx),
    cy: String(cy),
    radius: String(radius),
  });
  return res.body?.items || [];
}

// ── Large category code → name mapping ──

import { LCLS_NAME } from './categories';

// Non-commercial zone name patterns — filter out police/schools/government
const NON_COMMERCIAL_ZONE_PATTERNS: RegExp[] = [
  /지구대$/, /파출소$/, /치안센터$/, /경찰서$/, /경찰청$/,
  /소방서$/, /119안전센터$/,
  /초등학교$/, /중학교$/, /고등학교$/, /대학교$/, /유치원$/,
  /주민센터$/, /행정복지센터$/, /구청$/, /시청$/, /군청$/, /동사무소$/,
];

function isCommercialZone(name: string): boolean {
  return !NON_COMMERCIAL_ZONE_PATTERNS.some((p) => p.test(name));
}

// ── Main report builder (optimized: 2 API calls + zones) ──

export async function buildCommercialReport(
  roadAddr: string,
  dongName: string,
  admCd?: string,
  radius: number = 500,
  bdNm?: string,
  sggNm?: string,
): Promise<CommercialReport> {
  // Step 1: Geocode address to get coordinates
  // Try Nominatim first, then fall back to storeListInDong for coordinates
  let coords = await geocodeAddress(roadAddr, bdNm, sggNm);
  if (!coords && admCd) {
    coords = await geocodeFromDongStores(admCd);
  }
  if (!coords) {
    return {
      dongName,
      totalStoreCount: 0,
      categoryBreakdown: [],
      nearbyZones: [],
      coordinates: null,
      insights: [],
      sampleItems: [],
      mclsCounts: {},
      sclsCounts: {},
    };
  }

  const cx = String(coords.lon);
  const cy = String(coords.lat);
  const radiusStr = String(radius);

  // Step 2: 2 parallel requests — sample data + zones
  const [sampleRes, zonesResult] = await Promise.all([
    fetchSbiz<SbizStoreItem>('storeListInRadius', {
      cx, cy, radius: radiusStr, numOfRows: '1000', pageNo: '1',
    }).catch(() => null),
    fetchStoreZoneInRadius(coords.lon, coords.lat, 1000).catch(() => []),
  ]);

  const totalCount = sampleRes?.body?.totalCount || 0;
  const sampleItems = sampleRes?.body?.items || [];
  const sampleSize = sampleItems.length;
  const scaleFactor = sampleSize > 0 ? totalCount / sampleSize : 1;

  // Count each classification level from the sample in a single pass
  const rawCounts = { lcls: new Map<string, number>(), mcls: new Map<string, number>(), scls: new Map<string, number>() };
  for (const item of sampleItems) {
    if (item.indsLclsCd) rawCounts.lcls.set(item.indsLclsCd, (rawCounts.lcls.get(item.indsLclsCd) || 0) + 1);
    if (item.indsMclsCd) rawCounts.mcls.set(item.indsMclsCd, (rawCounts.mcls.get(item.indsMclsCd) || 0) + 1);
    if (item.indsSclsCd) rawCounts.scls.set(item.indsSclsCd, (rawCounts.scls.get(item.indsSclsCd) || 0) + 1);
  }

  const scaleMap = (m: Map<string, number>): Record<string, number> => {
    const out: Record<string, number> = {};
    for (const [code, raw] of m) out[code] = Math.round(raw * scaleFactor);
    return out;
  };
  const lclsCounts = scaleMap(rawCounts.lcls);
  const mclsCounts = scaleMap(rawCounts.mcls);
  const sclsCounts = scaleMap(rawCounts.scls);

  const categoryBreakdown: CategoryCount[] = Object.entries(lclsCounts)
    .map(([code, count]) => ({
      code,
      name: LCLS_NAME[code] || code,
      count,
      ratio: totalCount > 0 ? count / totalCount : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const nearbyZones = zonesResult
    .filter((z) => isCommercialZone(z.mainTrarNm))
    .map((z) => ({ name: z.mainTrarNm, area: z.trarArea }));

  const insights = analyzeAreaInsights(lclsCounts, totalCount);

  // Real Seoul 생활인구 requires a 행정동 code. juso returns 법정동, but sbiz
  // store items carry the matching 행정동. Use the most common 행정동 across
  // the sample to pick the most representative one — for border locations
  // like 강남역 the first store can fall outside the user-searched dong.
  const adongTally = new Map<string, { cd: string; nm: string; count: number }>();
  for (const it of sampleItems) {
    if (!it.adongCd) continue;
    const entry = adongTally.get(it.adongCd);
    if (entry) entry.count += 1;
    else adongTally.set(it.adongCd, { cd: it.adongCd, nm: it.adongNm || '', count: 1 });
  }
  const representative = [...adongTally.values()].sort(
    (a, b) => b.count - a.count,
  )[0];
  const isSeoul =
    sampleItems[0]?.ctprvnCd === '11' || (admCd?.startsWith('11') ?? false);
  const populationData =
    isSeoul && representative
      ? (await fetchSeoulPopulation(representative.cd)) ?? undefined
      : undefined;
  const isRealPopulation = !!populationData?.length;
  const populationDongName = isRealPopulation ? representative?.nm : undefined;

  return {
    dongName,
    totalStoreCount: totalCount,
    categoryBreakdown,
    nearbyZones,
    coordinates: coords,
    insights,
    sampleItems,
    mclsCounts,
    sclsCounts,
    populationData,
    isRealPopulation,
    populationDongName,
  };
}

// ── Area insights from store composition ──

function level(count: number, low: number, high: number): 'high' | 'mid' | 'low' {
  if (count >= high) return 'high';
  if (count >= low) return 'mid';
  return 'low';
}

function analyzeAreaInsights(
  lclsCounts: Record<string, number>,
  total: number,
): AreaInsight[] {
  const g = (k: string) => lclsCounts[k] || 0;
  const pct = (n: number) => (total > 0 ? ((n / total) * 100).toFixed(1) : '0.0');

  const eduCount = g('P1');
  const m1 = g('M1');
  const n1 = g('N1');
  const officeCount = m1 + n1;
  const foodCount = g('I2');
  const foodRatio = total > 0 ? (foodCount / total) * 100 : 0;
  const retailCount = g('G2');
  const healthCount = g('Q1');
  const infraCount = healthCount + retailCount;
  const artSportCount = g('R1');
  const accommCount = g('I1');
  const nightIndicator = artSportCount + accommCount;
  const repairCount = g('S2');
  const realEstateCount = g('L1');

  const d = (count: number, sub?: string) => {
    const p = pct(count);
    return sub ? `${sub} (${p}%)` : `${count}개 (${p}%)`;
  };

  return [
    {
      label: '학원·교육',
      value: `${eduCount}개`,
      detail: d(eduCount),
      level: level(eduCount, 50, 150),
      lclsCodes: ['P1'],
    },
    {
      label: '사무·직장',
      value: `${officeCount}개`,
      detail: d(officeCount, `전문사무 ${m1} · 시설관리 ${n1}`),
      level: level(officeCount, 75, 200),
      lclsCodes: ['M1', 'N1'],
    },
    {
      label: '음식점',
      value: `${foodCount}개`,
      detail: d(foodCount),
      level: foodRatio >= 35 ? 'high' : foodRatio >= 20 ? 'mid' : 'low',
      lclsCodes: ['I2'],
    },
    {
      label: '생활 인프라',
      value: `${infraCount}개`,
      detail: d(infraCount, `소매 ${retailCount} · 보건의료 ${healthCount}`),
      level: level(infraCount, 150, 500),
      lclsCodes: ['G2', 'Q1'],
    },
    {
      label: '여가·숙박',
      value: `${nightIndicator}개`,
      detail: d(nightIndicator, `예술스포츠 ${artSportCount} · 숙박 ${accommCount}`),
      level: level(nightIndicator, 50, 150),
      lclsCodes: ['R1', 'I1'],
    },
    {
      label: '수리·개인서비스',
      value: `${repairCount}개`,
      detail: d(repairCount),
      level: level(repairCount, 75, 200),
      lclsCodes: ['S2'],
    },
    {
      label: '부동산',
      value: `${realEstateCount}개`,
      detail: d(realEstateCount),
      level: level(realEstateCount, 50, 150),
      lclsCodes: ['L1'],
    },
  ];
}


// ── Competition analysis ──

function calculateGrade(count: number): DensityGrade {
  if (count <= 2) return 'A';
  if (count <= 5) return 'B';
  if (count <= 10) return 'C';
  if (count <= 15) return 'D';
  if (count <= 20) return 'E';
  return 'F';
}

export async function analyzeCompetition(
  cx: number,
  cy: number,
  code: string,
  categoryName: string,
  filterLevel: 'mcls' | 'scls' | 'lcls' = 'mcls',
  radius: number = 500,
): Promise<CompetitionResult> {
  const stores = await fetchStoreListInRadius(cx, cy, radius, code, filterLevel);

  const competitors: CompetitorStore[] = stores.map((s) => ({
    name: s.bizesNm,
    address: s.rdnmAdr || s.lnoAdr,
    floor: s.flrNo || '',
    subCategory: s.indsSclsNm,
  }));

  return {
    categoryName,
    categoryCode: code,
    storeCount: competitors.length,
    stores: competitors,
    densityGrade: calculateGrade(competitors.length),
  };
}

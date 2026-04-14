import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { SbizStoreItem, SbizApiResponse } from './types';

function makeStore(overrides: Partial<SbizStoreItem> = {}): SbizStoreItem {
  return {
    bizesId: '1001',
    bizesNm: '테스트 가게',
    brchNm: '',
    indsLclsCd: 'I2',
    indsLclsNm: '음식',
    indsMclsCd: 'I201',
    indsMclsNm: '한식',
    indsSclsCd: 'I20101',
    indsSclsNm: '한정식',
    rdnmAdr: '서울 동작구 상도로 369',
    lnoAdr: '서울 동작구 상도동 123',
    lon: '126.9538',
    lat: '37.4969',
    flrNo: '1',
    ctprvnCd: '11',
    ctprvnNm: '서울특별시',
    adongCd: '11590101',
    adongNm: '상도1동',
    ldongCd: '1159010100',
    ldongNm: '상도동',
    ...overrides,
  };
}

function makeSbizResponse(
  items: SbizStoreItem[],
  totalCount?: number,
): SbizApiResponse<SbizStoreItem> {
  return {
    header: { resultCode: '00', resultMessage: 'OK' },
    body: {
      items,
      totalCount: totalCount ?? items.length,
      pageNo: 1,
      numOfRows: 1000,
    },
  };
}

// Helper: build a Nominatim geocode response mock
function geoResponse(lon = '126.9538', lat = '37.4969') {
  return {
    ok: true,
    json: () =>
      Promise.resolve([{ lat, lon, display_name: 'test address' }]),
  } as Response;
}

// Helper: build sbiz count-only response (numOfRows=1)
function countResponse(totalCount: number) {
  return {
    ok: true,
    json: () =>
      Promise.resolve(makeSbizResponse(totalCount > 0 ? [makeStore()] : [], totalCount)),
  } as Response;
}

// Helper: empty sbiz zone response
function emptyZoneResponse() {
  return {
    ok: true,
    json: () =>
      Promise.resolve({
        header: { resultCode: '00', resultMessage: 'OK' },
        body: { items: [], totalCount: 0, pageNo: 1, numOfRows: 1000 },
      }),
  } as Response;
}

describe('commercial service', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubGlobal('fetch', vi.fn());
    vi.stubEnv('VITE_DATA_GO_KR_KEY', 'test-key');
    // Empty VWorld key → geocodeVWorld short-circuits and falls through to Nominatim mocks
    vi.stubEnv('VITE_VWORLD_API_KEY', '');
    vi.stubEnv('VITE_SEOUL_API_KEY', 'test-seoul-key');
    // Clear sessionStorage mock
    vi.stubGlobal('sessionStorage', {
      getItem: vi.fn(() => null),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  describe('buildCommercialReport', () => {
    it('returns empty report when geocoding fails', async () => {
      const { buildCommercialReport } = await import('./commercial');

      vi.mocked(fetch).mockResolvedValueOnce({ ok: false } as Response);

      const report = await buildCommercialReport('서울 동작구 상도로 369', '상도동');
      expect(report.totalStoreCount).toBe(0);
      expect(report.categoryBreakdown).toEqual([]);
      expect(report.coordinates).toBeNull();
      expect(report.insights).toEqual([]);
    });

    it('builds report with sample-based category analysis', async () => {
      const { buildCommercialReport } = await import('./commercial');

      const mockFetch = vi.mocked(fetch);

      // Call 1: geocode (Nominatim)
      mockFetch.mockResolvedValueOnce(geoResponse());

      // Call 2: sampleRes (storeListInRadius numOfRows=1000)
      // Returns sample items with category codes
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          header: { resultCode: '00' },
          body: {
            items: [
              { indsLclsCd: 'I2', indsLclsNm: '음식', indsMclsCd: 'I201', indsSclsCd: 'I20101', bizesNm: 'A', rdnmAdr: '', lnoAdr: '', lon: '126.95', lat: '37.49', flrNo: '1' },
              { indsLclsCd: 'I2', indsLclsNm: '음식', indsMclsCd: 'I212', indsSclsCd: 'I21201', bizesNm: 'B', rdnmAdr: '', lnoAdr: '', lon: '126.95', lat: '37.49', flrNo: '1' },
              { indsLclsCd: 'G2', indsLclsNm: '소매', indsMclsCd: 'G204', indsSclsCd: 'G20405', bizesNm: 'C', rdnmAdr: '', lnoAdr: '', lon: '126.95', lat: '37.49', flrNo: '1' },
            ],
            totalCount: 150,
            numOfRows: 1000,
            pageNo: 1,
          },
        }),
      } as Response);

      // Call 3: zones
      mockFetch.mockResolvedValueOnce(emptyZoneResponse());

      const report = await buildCommercialReport('서울 동작구 상도로 369', '상도동');

      expect(report.totalStoreCount).toBe(150);
      expect(report.coordinates).toEqual({ lon: 126.9538, lat: 37.4969 });
      expect(report.categoryBreakdown.length).toBe(2); // I2 and G2
      // Scaled: 2/3 * 150 = 100 for I2, 1/3 * 150 = 50 for G2
      expect(report.categoryBreakdown[0].name).toBe('음식');
      expect(report.categoryBreakdown[0].count).toBe(100);
      expect(report.sampleItems).toHaveLength(3);
      expect(report.insights).toHaveLength(7);

      // Bug 1: insight counts must match categoryBreakdown counts (both scaled)
      const foodInsight = report.insights.find((i) => i.label === '음식점');
      expect(foodInsight?.value).toBe('100개'); // same as categoryBreakdown[0].count
      const foodInCategory = report.categoryBreakdown.find((c) => c.code === 'I2');
      expect(foodInsight?.value).toBe(`${foodInCategory?.count}개`);
    });

    it('categories with 0 count are excluded from breakdown', async () => {
      const { buildCommercialReport } = await import('./commercial');

      const mockFetch = vi.mocked(fetch);
      mockFetch.mockResolvedValueOnce(geoResponse());
      mockFetch.mockResolvedValueOnce(countResponse(10));
      mockFetch.mockResolvedValueOnce(emptyZoneResponse());

      // Only I2 has count > 0, rest are 0
      mockFetch.mockResolvedValueOnce(countResponse(10)); // I2
      for (let i = 0; i < 9; i++) {
        mockFetch.mockResolvedValueOnce(countResponse(0));
      }

      const report = await buildCommercialReport('addr', 'dong');
      expect(report.categoryBreakdown).toHaveLength(1);
      expect(report.categoryBreakdown[0].code).toBe('I2');
    });

    it('filters non-commercial zones (police/school/government)', async () => {
      const { buildCommercialReport } = await import('./commercial');

      const mockFetch = vi.mocked(fetch);

      // geocode
      mockFetch.mockResolvedValueOnce(geoResponse());

      // sample with 1 store
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          header: { resultCode: '00' },
          body: {
            items: [makeStore()],
            totalCount: 10,
            numOfRows: 1000,
            pageNo: 1,
          },
        }),
      } as Response);

      // zones: 3 non-commercial + 1 commercial
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          header: { resultCode: '00' },
          body: {
            items: [
              { trarNo: '1', mainTrarNm: '도곡지구대', trarArea: 1000, ctprvnNm: '서울', signguNm: '강남구', stdrDt: '2025-01-01' },
              { trarNo: '2', mainTrarNm: '역삼초등학교', trarArea: 2000, ctprvnNm: '서울', signguNm: '강남구', stdrDt: '2025-01-01' },
              { trarNo: '3', mainTrarNm: '강남역9번 출구', trarArea: 3000, ctprvnNm: '서울', signguNm: '강남구', stdrDt: '2025-01-01' },
              { trarNo: '4', mainTrarNm: '강남구청', trarArea: 4000, ctprvnNm: '서울', signguNm: '강남구', stdrDt: '2025-01-01' },
            ],
            totalCount: 4,
            numOfRows: 1000,
            pageNo: 1,
          },
        }),
      } as Response);

      const report = await buildCommercialReport('서울', '동');
      expect(report.nearbyZones).toHaveLength(1);
      expect(report.nearbyZones[0].name).toBe('강남역9번 출구');
    });

    it('fetches Seoul population data when admCd starts with 11', async () => {
      const { buildCommercialReport } = await import('./commercial');

      const mockFetch = vi.mocked(fetch);

      // geocode (Nominatim) — admCd is now passed as parameter to buildCommercialReport
      mockFetch.mockResolvedValueOnce(geoResponse('126.95', '37.49'));

      // total + zones + 10 categories
      mockFetch.mockResolvedValueOnce(countResponse(50));
      mockFetch.mockResolvedValueOnce(emptyZoneResponse());
      for (let i = 0; i < 10; i++) {
        mockFetch.mockResolvedValueOnce(countResponse(5));
      }

      // Seoul population API calls (tries multiple dates)
      // Return 404 for first, success for second
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            SPOP_LOCAL_RESD_DONG: {
              row: [
                {
                  STDR_DE_ID: '20260328',
                  TMZON_PD_SE: '11',
                  ADSTRD_CODE_SE: '11590101',
                  TOT_LVPOP_CO: '5000',
                  MALE_F0T9_LVPOP_CO: '50',
                  MALE_F10T14_LVPOP_CO: '50',
                  MALE_F15T19_LVPOP_CO: '50',
                  MALE_F20T24_LVPOP_CO: '400',
                  MALE_F25T29_LVPOP_CO: '400',
                  MALE_F30T34_LVPOP_CO: '300',
                  MALE_F35T39_LVPOP_CO: '200',
                  MALE_F40T44_LVPOP_CO: '200',
                  MALE_F45T49_LVPOP_CO: '200',
                  MALE_F50T54_LVPOP_CO: '150',
                  MALE_F55T59_LVPOP_CO: '150',
                  MALE_F60T64_LVPOP_CO: '150',
                  MALE_F65T69_LVPOP_CO: '100',
                  MALE_F70T74_LVPOP_CO: '100',
                  FEMALE_F0T9_LVPOP_CO: '50',
                  FEMALE_F10T14_LVPOP_CO: '50',
                  FEMALE_F15T19_LVPOP_CO: '100',
                  FEMALE_F20T24_LVPOP_CO: '350',
                  FEMALE_F25T29_LVPOP_CO: '400',
                  FEMALE_F30T34_LVPOP_CO: '300',
                  FEMALE_F35T39_LVPOP_CO: '200',
                  FEMALE_F40T44_LVPOP_CO: '200',
                  FEMALE_F45T49_LVPOP_CO: '200',
                  FEMALE_F50T54_LVPOP_CO: '150',
                  FEMALE_F55T59_LVPOP_CO: '150',
                  FEMALE_F60T64_LVPOP_CO: '150',
                  FEMALE_F65T69_LVPOP_CO: '100',
                  FEMALE_F70T74_LVPOP_CO: '100',
                },
              ],
            },
          }),
      } as Response);

      const report = await buildCommercialReport('서울 동작구 상도로 369', '상도동', '1159010100');
      expect(report.isRealPopulation).toBe(true);
      expect(report.populationData).toBeDefined();
      expect(report.populationData!.length).toBeGreaterThan(0);
    });

    it('uses sample store adongCd (not juso admCd) for Seoul population lookup', async () => {
      const { buildCommercialReport } = await import('./commercial');
      const mockFetch = vi.mocked(fetch);

      mockFetch.mockResolvedValueOnce(geoResponse());

      // Sample store carries 행정동 code 11680640 (역삼1동).
      // juso's 법정동 admCd '1168010100' differs and must NOT be used for Seoul API.
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          header: { resultCode: '00' },
          body: {
            items: [
              makeStore({
                ctprvnCd: '11',
                adongCd: '11680640',
                adongNm: '역삼1동',
              }),
            ],
            totalCount: 10,
            numOfRows: 1000,
            pageNo: 1,
          },
        }),
      } as Response);

      mockFetch.mockResolvedValueOnce(emptyZoneResponse());

      // Seoul population — must see adongCd '11680640' in the URL
      let seoulUrl = '';
      mockFetch.mockImplementationOnce(async (input: RequestInfo | URL) => {
        seoulUrl = String(input);
        return {
          ok: true,
          json: async () => ({
            SPOP_LOCAL_RESD_DONG: {
              row: [
                {
                  STDR_DE_ID: '20260328',
                  TMZON_PD_SE: '11',
                  ADSTRD_CODE_SE: '11680640',
                  TOT_LVPOP_CO: '5000',
                  MALE_F20T24_LVPOP_CO: '100',
                  FEMALE_F20T24_LVPOP_CO: '100',
                },
              ],
            },
          }),
        } as Response;
      });

      await buildCommercialReport('서울 강남구 강남대로 396', '역삼동', '1168010100');
      expect(seoulUrl).toContain('11680640');
      expect(seoulUrl).not.toContain('11680101');
    });
  });

  describe('fetchStoreListInRadius', () => {
    it('returns store items from single page', async () => {
      const { fetchStoreListInRadius } = await import('./commercial');

      const stores = [makeStore({ bizesId: '1' }), makeStore({ bizesId: '2' })];
      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(makeSbizResponse(stores, 2)),
      } as Response);

      const result = await fetchStoreListInRadius(126.95, 37.49, 500);
      expect(result).toHaveLength(2);
    });

    it('fetches multiple pages when totalCount > 1000', async () => {
      const { fetchStoreListInRadius } = await import('./commercial');

      const mockFetch = vi.mocked(fetch);
      // First page
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(makeSbizResponse([makeStore()], 2500)),
      } as Response);
      // Page 2
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(makeSbizResponse([makeStore({ bizesId: '2' })])),
      } as Response);
      // Page 3
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(makeSbizResponse([makeStore({ bizesId: '3' })])),
      } as Response);

      const result = await fetchStoreListInRadius(126.95, 37.49, 500);
      expect(result.length).toBeGreaterThanOrEqual(1);
    });

    it('applies mcls filter code', async () => {
      const { fetchStoreListInRadius } = await import('./commercial');

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(makeSbizResponse([], 0)),
      } as Response);

      await fetchStoreListInRadius(126.95, 37.49, 500, 'I201', 'mcls');
      const url = vi.mocked(fetch).mock.calls[0][0] as string;
      expect(url).toContain('indsMclsCd=I201');
    });

    it('applies scls filter code', async () => {
      const { fetchStoreListInRadius } = await import('./commercial');

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(makeSbizResponse([], 0)),
      } as Response);

      await fetchStoreListInRadius(126.95, 37.49, 500, 'I21006', 'scls');
      const url = vi.mocked(fetch).mock.calls[0][0] as string;
      expect(url).toContain('indsSclsCd=I21006');
    });
  });

  describe('analyzeCompetition', () => {
    it('returns competition result with correct grade', async () => {
      const { analyzeCompetition } = await import('./commercial');

      const stores = [
        makeStore({ bizesNm: '치킨집1', indsSclsNm: '치킨', flrNo: '1' }),
        makeStore({ bizesNm: '치킨집2', indsSclsNm: '치킨', flrNo: '2' }),
        makeStore({ bizesNm: '치킨집3', indsSclsNm: '치킨', flrNo: '' }),
      ];

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(makeSbizResponse(stores)),
      } as Response);

      const result = await analyzeCompetition(126.95, 37.49, 'I21006', '치킨', 'scls');
      expect(result.categoryName).toBe('치킨');
      expect(result.storeCount).toBe(3);
      expect(result.stores).toHaveLength(3);
      expect(result.stores[0].name).toBe('치킨집1');
      expect(result.densityGrade).toBe('B');
    });

    it('maps store fields correctly', async () => {
      const { analyzeCompetition } = await import('./commercial');

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve(
            makeSbizResponse([
              makeStore({ bizesNm: '매장A', rdnmAdr: '도로명주소', lnoAdr: '지번주소', flrNo: '3', indsSclsNm: '피자' }),
            ]),
          ),
      } as Response);

      const result = await analyzeCompetition(126.95, 37.49, 'I21003', '피자');
      expect(result.stores[0]).toEqual({
        name: '매장A',
        address: '도로명주소',
        floor: '3',
        subCategory: '피자',
      });
    });

    it('uses lnoAdr when rdnmAdr is empty', async () => {
      const { analyzeCompetition } = await import('./commercial');

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve(
            makeSbizResponse([makeStore({ rdnmAdr: '', lnoAdr: '지번주소' })]),
          ),
      } as Response);

      const result = await analyzeCompetition(126.95, 37.49, 'I201', '한식');
      expect(result.stores[0].address).toBe('지번주소');
    });
  });

  describe('calculateGrade (tested via analyzeCompetition)', () => {
    const testGrade = async (storeCount: number, expectedGrade: string) => {
      const { analyzeCompetition } = await import('./commercial');

      const stores = Array.from({ length: storeCount }, (_, i) =>
        makeStore({ bizesId: String(i), bizesNm: `가게${i}` }),
      );

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(makeSbizResponse(stores)),
      } as Response);

      const result = await analyzeCompetition(126.95, 37.49, 'I21006', '치킨');
      expect(result.densityGrade).toBe(expectedGrade);
    };

    it('0 stores → A', () => testGrade(0, 'A'));
    it('2 stores → A', () => testGrade(2, 'A'));
    it('3 stores → B', () => testGrade(3, 'B'));
    it('5 stores → B', () => testGrade(5, 'B'));
    it('6 stores → C', () => testGrade(6, 'C'));
    it('10 stores → C', () => testGrade(10, 'C'));
    it('15 stores → D', () => testGrade(15, 'D'));
    it('20 stores → E', () => testGrade(20, 'E'));
    it('21 stores → F', () => testGrade(21, 'F'));
    it('100 stores → F', () => testGrade(100, 'F'));
  });
});

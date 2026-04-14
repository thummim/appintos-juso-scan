import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

describe('API service', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubGlobal('fetch', vi.fn());
    vi.stubEnv('VITE_DATA_GO_KR_KEY', 'test-data-key');
    vi.stubEnv('VITE_JUSO_API_KEY', 'test-juso-key');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  describe('searchAddress', () => {
    it('returns address results on success', async () => {
      const { searchAddress } = await import('./api');

      const mockResponse = {
        results: {
          common: {
            errorCode: '0',
            errorMessage: '정상',
            totalCount: '1',
            countPerPage: '5',
            currentPage: '1',
          },
          juso: [
            {
              roadAddr: '서울 동작구 상도로 369',
              jibunAddr: '서울 동작구 상도동 123',
              zipNo: '06978',
              admCd: '1159010100',
              bdMgtSn: '1159010100100010001',
              bdNm: '테스트빌딩',
              bdKdcd: '0',
              siNm: '서울특별시',
              sggNm: '동작구',
              emdNm: '상도동',
            },
          ],
        },
      };

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      } as Response);

      const result = await searchAddress('상도로 369');
      expect(result.results.juso).toHaveLength(1);
      expect(result.results.juso![0].roadAddr).toBe('서울 동작구 상도로 369');
    });

    it('throws on API-level error', async () => {
      const { searchAddress } = await import('./api');

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          results: {
            common: {
              errorCode: 'E0001',
              errorMessage: '인증키가 유효하지 않습니다.',
              totalCount: '0',
              countPerPage: '5',
              currentPage: '1',
            },
            juso: null,
          },
        }),
      } as Response);

      await expect(searchAddress('test')).rejects.toThrow('인증키가 유효하지 않습니다.');
    });

    it('throws on HTTP error', async () => {
      const { searchAddress } = await import('./api');

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: false,
        status: 500,
      } as Response);

      await expect(searchAddress('test')).rejects.toThrow('Address API error: 500');
    });

    it('passes page and countPerPage params', async () => {
      const { searchAddress } = await import('./api');

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          results: { common: { errorCode: '0' }, juso: [] },
        }),
      } as Response);

      await searchAddress('강남', 2, 10);
      const url = vi.mocked(fetch).mock.calls[0][0] as string;
      expect(url).toContain('currentPage=2');
      expect(url).toContain('countPerPage=10');
    });
  });

  describe('fetchCommercialTrade', () => {
    it('parses valid XML response to array of items', async () => {
      const { fetchCommercialTrade } = await import('./api');

      const xmlResponse = `<?xml version="1.0" encoding="UTF-8"?>
<response>
  <header><resultCode>00</resultCode><resultMsg>NORMAL SERVICE.</resultMsg></header>
  <body><items>
    <item>
      <dealAmount> 152,000</dealAmount>
      <buildYear>2009</buildYear>
      <dealYear>2026</dealYear>
      <dealMonth>3</dealMonth>
      <dealDay>15</dealDay>
      <buildingAr>84.97</buildingAr>
      <floor>12</floor>
    </item>
    <item>
      <dealAmount> 95,000</dealAmount>
      <buildYear>2005</buildYear>
      <dealYear>2026</dealYear>
      <dealMonth>3</dealMonth>
      <dealDay>20</dealDay>
      <buildingAr>59.96</buildingAr>
      <floor>5</floor>
    </item>
  </items></body>
</response>`;

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        text: () => Promise.resolve(xmlResponse),
      } as Response);

      const items = await fetchCommercialTrade('11680', '202603');
      expect(items).toHaveLength(2);
      expect(items[0].dealAmount).toBe('152,000');
      expect(items[1].buildingAr).toBe('59.96');
    });

    it('throws on XML error code', async () => {
      const { fetchCommercialTrade } = await import('./api');

      const xmlResponse = `<?xml version="1.0" encoding="UTF-8"?>
<response><header><resultCode>99</resultCode><resultMsg>SERVICE_ERROR</resultMsg></header></response>`;

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        text: () => Promise.resolve(xmlResponse),
      } as Response);

      await expect(fetchCommercialTrade('11680', '202603')).rejects.toThrow();
    });

    it('throws on malformed XML', async () => {
      const { fetchCommercialTrade } = await import('./api');

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        text: () => Promise.resolve('<invalid xml<<<'),
      } as Response);

      await expect(fetchCommercialTrade('11680', '202603')).rejects.toThrow('Malformed XML');
    });

    it('normalizes single JSON item to array', async () => {
      const { fetchCommercialTrade } = await import('./api');

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        text: () => Promise.resolve(JSON.stringify({
          response: {
            header: { resultCode: '00', resultMsg: 'OK' },
            body: {
              items: {
                item: { dealAmount: '80,000', buildYear: '2010', dealYear: '2026', dealMonth: '3', dealDay: '1', buildingAr: '59.5', buildingType: '일반', buildingUse: '제1종근린생활', floor: '3', sggCd: '11680', umdNm: '상도동', jibun: '123', cdealDay: '', cdealType: '', sggNm: '동작구' },
              },
              numOfRows: 1, pageNo: 1, totalCount: 1,
            },
          },
        })),
      } as Response);

      const items = await fetchCommercialTrade('11680', '202603');
      expect(items).toHaveLength(1);
      expect(items[0].dealAmount).toBe('80,000');
    });

    it('handles JSON array of items', async () => {
      const { fetchCommercialTrade } = await import('./api');

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        text: () => Promise.resolve(JSON.stringify({
          response: {
            header: { resultCode: '00', resultMsg: 'OK' },
            body: {
              items: { item: [{ dealAmount: '80,000' }, { dealAmount: '90,000' }] },
              numOfRows: 2, pageNo: 1, totalCount: 2,
            },
          },
        })),
      } as Response);

      const items = await fetchCommercialTrade('11680', '202603');
      expect(items).toHaveLength(2);
    });

    it('returns empty array for empty text response', async () => {
      const { fetchCommercialTrade } = await import('./api');

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        text: () => Promise.resolve(''),
      } as Response);

      const items = await fetchCommercialTrade('11680', '202603');
      expect(items).toEqual([]);
    });

    it('throws on HTTP error', async () => {
      const { fetchCommercialTrade } = await import('./api');

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: false,
        status: 503,
        text: async () => '',
      } as Response);

      await expect(fetchCommercialTrade('11680', '202603')).rejects.toThrow('MOLIT API error: 503');
    });

    it('throws a key-registration error on "Request Blocked" body', async () => {
      const { fetchCommercialTrade } = await import('./api');

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: false,
        status: 400,
        text: async () =>
          '<!DOCTYPE HTML><HTML><BODY><H1>Request Blocked</H1></BODY></HTML>',
      } as Response);

      await expect(fetchCommercialTrade('11680', '202603')).rejects.toThrow(
        /등록되지 않았습니다/,
      );
    });
  });

  describe('fetchOnbidRealEstate', () => {
    it('returns items from JSON response', async () => {
      const { fetchOnbidRealEstate } = await import('./api');

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          body: {
            items: {
              item: [
                { onbidCltrNm: '테스트물건', apslEvlAmt: 100000000 },
              ],
            },
          },
        }),
      } as Response);

      const items = await fetchOnbidRealEstate('서울특별시', '동작구');
      expect(items).toHaveLength(1);
      expect(items[0].onbidCltrNm).toBe('테스트물건');
    });

    it('returns empty array when no items', async () => {
      const { fetchOnbidRealEstate } = await import('./api');

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ body: { items: {} } }),
      } as Response);

      const items = await fetchOnbidRealEstate();
      expect(items).toEqual([]);
    });

    it('normalizes single item to array', async () => {
      const { fetchOnbidRealEstate } = await import('./api');

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          body: { items: { item: { onbidCltrNm: '단일물건' } } },
        }),
      } as Response);

      const items = await fetchOnbidRealEstate();
      expect(items).toHaveLength(1);
    });

    it('throws on HTTP error', async () => {
      const { fetchOnbidRealEstate } = await import('./api');

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: false,
        status: 500,
      } as Response);

      await expect(fetchOnbidRealEstate()).rejects.toThrow('OnBid2 API error: 500');
    });
  });
});

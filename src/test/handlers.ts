import { http, HttpResponse } from 'msw';

const mockJusoResponse = {
  results: {
    common: {
      errorCode: '0',
      errorMessage: '정상',
      totalCount: '2',
      countPerPage: '5',
      currentPage: '1',
    },
    juso: [
      {
        roadAddr: '서울특별시 동작구 상도로 369',
        roadAddrPart1: '서울특별시 동작구 상도로 369',
        roadAddrPart2: '',
        jibunAddr: '서울특별시 동작구 상도동 123-45',
        zipNo: '06978',
        admCd: '1159010100',
        rnMgtSn: '115901001001',
        bdMgtSn: '1159010100100010001',
        bdNm: '숭실대학교',
        bdKdcd: '0',
        siNm: '서울특별시',
        sggNm: '동작구',
        emdNm: '상도동',
        liNm: '',
        rn: '상도로',
        udrtYn: '0',
        buldMnnm: '369',
        buldSlno: '0',
        mtYn: '0',
        lnbrMnnm: '123',
        lnbrSlno: '45',
        emdNo: '01',
      },
    ],
  },
};

const mockStoreResponse = {
  header: { resultCode: '00', resultMessage: 'OK' },
  body: {
    items: [
      {
        bizesId: '10001',
        bizesNm: 'BBQ치킨 상도점',
        brchNm: '상도점',
        indsLclsCd: 'I2',
        indsLclsNm: '음식',
        indsMclsCd: 'I201',
        indsMclsNm: '한식',
        indsSclsCd: 'I21006',
        indsSclsNm: '치킨',
        rdnmAdr: '서울 동작구 상도로 350',
        lnoAdr: '서울 동작구 상도동 100',
        lon: '126.9530',
        lat: '37.4960',
        flrNo: '1',
      },
    ],
    totalCount: 1,
    pageNo: 1,
    numOfRows: 1000,
  },
};

const mockNominatimResponse = [
  { lat: '37.4969', lon: '126.9538', display_name: '서울특별시 동작구 상도로 369' },
];

const mockCommercialTradeXml = `<?xml version="1.0" encoding="UTF-8"?>
<response>
  <header>
    <resultCode>00</resultCode>
    <resultMsg>NORMAL SERVICE.</resultMsg>
  </header>
  <body>
    <items>
      <item>
        <dealAmount>55,000</dealAmount>
        <buildYear>2010</buildYear>
        <dealYear>2026</dealYear>
        <dealMonth>3</dealMonth>
        <dealDay>10</dealDay>
        <buildingAr>45.5</buildingAr>
        <buildingType>집합</buildingType>
        <buildingUse>제1종근린생활</buildingUse>
        <floor>1</floor>
        <sggCd>11590</sggCd>
        <umdNm>상도동</umdNm>
        <jibun>123-45</jibun>
        <cdealDay></cdealDay>
        <cdealType></cdealType>
        <sggNm>동작구</sggNm>
      </item>
    </items>
  </body>
</response>`;

export const handlers = [
  // Juso address search API
  http.get('https://business.juso.go.kr/addrlink/addrLinkApi.do', () => {
    return HttpResponse.json(mockJusoResponse);
  }),

  // Sbiz store API (소상공인 상가정보)
  http.get('https://apis.data.go.kr/B553077/api/open/sdsc2/*', () => {
    return HttpResponse.json(mockStoreResponse);
  }),

  // MOLIT commercial trade API
  http.get('https://apis.data.go.kr/1613000/*', () => {
    return new HttpResponse(mockCommercialTradeXml, {
      headers: { 'Content-Type': 'text/xml' },
    });
  }),

  // Nominatim geocoding (OpenStreetMap)
  http.get('https://nominatim.openstreetmap.org/search', () => {
    return HttpResponse.json(mockNominatimResponse);
  }),
];

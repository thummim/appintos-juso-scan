// juso.go.kr address search API response
export interface JusoResult {
  roadAddr: string;
  roadAddrPart1: string;
  roadAddrPart2: string;
  jibunAddr: string;
  zipNo: string;
  admCd: string; // 10-digit admin code, first 5 = LAWD_CD
  rnMgtSn: string;
  bdMgtSn: string; // building management number
  bdNm: string; // building name
  bdKdcd: string; // 1=collective housing, 0=other
  siNm: string;
  sggNm: string;
  emdNm: string;
  liNm: string;
  rn: string; // road name
  udrtYn: string; // 0=above, 1=underground
  buldMnnm: string; // main building number
  buldSlno: string; // sub building number
  mtYn: string; // 0=land, 1=mountain
  lnbrMnnm: string; // lot main number
  lnbrSlno: string; // lot sub number
  emdNo: string;
}

export interface JusoApiResponse {
  results: {
    common: {
      errorMessage: string;
      countPerPage: string;
      totalCount: string;
      errorCode: string;
      currentPage: string;
    };
    juso: JusoResult[] | null;
  };
}

// Commercial property (상업업무용) trade API response
export interface MolitCommercialTradeItem {
  dealAmount: string;
  buildYear: string; // 건축연도
  dealYear: string;
  dealMonth: string;
  dealDay: string;
  buildingAr: string; // building area m²
  buildingType: string; // 일반/집합
  buildingUse: string; // 제1종근린생활, 제2종근린생활 etc.
  floor: string;
  sggCd: string;
  umdNm: string;
  jibun: string;
  cdealDay: string; // 계약해제일
  cdealType: string; // 계약해제 사유
  sggNm: string;
  buyerGbn?: string; // 매수자 구분 (개인/법인)
  slerGbn?: string; // 매도자 구분
  dealingGbn?: string; // 직거래/중개거래
  landUse?: string; // 용도지구 (일반상업/준주거 등)
  plottageAr?: string; // 대지면적
}

// MOLIT API generic response wrapper
export interface MolitApiResponse<T> {
  response: {
    header: {
      resultCode: string;
      resultMsg: string;
    };
    body: {
      items: {
        item: T | T[];
      };
      numOfRows: number;
      pageNo: number;
      totalCount: number;
    };
  };
}

// OnBid Next-Gen real estate auction item (차세대 온비드 공매 부동산)
export interface OnbidRealEstateItem {
  onbidCltrNm: string;
  apslEvlAmt: number;
  lowstBidPrcIndctCont: string;
  cltrBidBgngDt: string;
  cltrBidEndDt: string;
  lctnSdnm: string;
  lctnSggnm: string;
  lctnEmdNm: string;
  landSqms: number;
  bldSqms: number;
  cltrUsgMclsCtgrNm: string;
  cltrUsgSclsCtgrNm: string;
  usbdNft: number;
  pbctStatNm: string;
  thnlImgUrlAdr: string;
  prptDivNm: string;
  dspsMthodNm: string;
}

export type AddressSearchResult = Pick<
  JusoResult,
  'roadAddr' | 'jibunAddr' | 'zipNo' | 'admCd' | 'bdMgtSn' | 'bdNm' | 'bdKdcd' | 'siNm' | 'sggNm' | 'emdNm' | 'lnbrMnnm'
>;

// ── 소상공인 상가(상권)정보 API ──

export interface SbizStoreItem {
  bizesId: string;
  bizesNm: string;
  brchNm: string;
  indsLclsCd: string;
  indsLclsNm: string;
  indsMclsCd: string;
  indsMclsNm: string;
  indsSclsCd: string;
  indsSclsNm: string;
  rdnmAdr: string;
  lnoAdr: string;
  lon: string;
  lat: string;
  flrNo: string;
  ctprvnCd?: string; // 시도 코드 (e.g. "11" for Seoul)
  ctprvnNm?: string;
  signguCd?: string;
  signguNm?: string;
  adongCd?: string; // 행정동 코드 (8 digits) — used for Seoul population API
  adongNm?: string;
  ldongCd?: string; // 법정동 코드 (10 digits)
  ldongNm?: string;
}

export interface SbizStoreZone {
  trarNo: string;
  mainTrarNm: string;
  ctprvnNm: string;
  signguNm: string;
  trarArea: number;
  stdrDt: string;
}

export interface SbizApiResponse<T> {
  header: {
    resultCode: string;
    resultMessage: string;
    totalCount?: number;
  };
  body: {
    items: T[];
    totalCount: number;
    pageNo: number;
    numOfRows: number;
  };
}

export interface CategoryCount {
  code: string;
  name: string;
  count: number;
  ratio: number;
}

export interface AreaInsight {
  label: string;
  value: string;
  detail: string;
  level: 'high' | 'mid' | 'low';
  lclsCodes: string[];
}

export interface PopulationTimeSlot {
  time: string;
  population: number;
  maleRatio: number;
  dominantAge: string;
  /** Male count per 10-year age bucket: [0-9, 10-19, 20-29, 30-39, 40-49, 50-59, 60-69, 70+] */
  maleByAge: number[];
  femaleByAge: number[];
}

export interface CommercialReport {
  dongName: string;
  totalStoreCount: number;
  categoryBreakdown: CategoryCount[];
  nearbyZones: { name: string; area: number }[];
  coordinates: { lon: number; lat: number } | null;
  insights: AreaInsight[];
  sampleItems: SbizStoreItem[];
  mclsCounts: Record<string, number>; // indsMclsCd → count
  sclsCounts: Record<string, number>; // indsSclsCd → count
  populationData?: PopulationTimeSlot[];
  isRealPopulation?: boolean; // true if from Seoul API, false if estimated
  populationDongName?: string; // 행정동 the population data was fetched for
}

export interface CompetitorStore {
  name: string;
  address: string;
  floor: string;
  subCategory: string;
}

export type DensityGrade = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export interface CompetitionResult {
  categoryName: string;
  categoryCode: string;
  storeCount: number;
  stores: CompetitorStore[];
  densityGrade: DensityGrade;
}

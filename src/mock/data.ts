import type { PropertyReport, Transaction, OfficialPrice } from '../types/property';

const sampleTransactions: Transaction[] = [
  { date: '2026-02-15', type: 'sale', price: 95000, area: 84.97, floor: 12, buildingName: '래미안 퍼스트시티' },
  { date: '2026-01-20', type: 'sale', price: 92000, area: 84.97, floor: 8, buildingName: '래미안 퍼스트시티' },
  { date: '2025-11-05', type: 'sale', price: 90000, area: 84.97, floor: 15, buildingName: '래미안 퍼스트시티' },
  { date: '2025-09-12', type: 'jeonse', price: 0, deposit: 55000, area: 84.97, floor: 10, buildingName: '래미안 퍼스트시티' },
  { date: '2025-08-01', type: 'sale', price: 88000, area: 59.96, floor: 5, buildingName: '래미안 퍼스트시티' },
  { date: '2025-06-18', type: 'monthly', price: 0, deposit: 10000, monthlyRent: 150, area: 59.96, floor: 3, buildingName: '래미안 퍼스트시티' },
  { date: '2025-05-22', type: 'sale', price: 86000, area: 59.96, floor: 7, buildingName: '래미안 퍼스트시티' },
  { date: '2025-03-10', type: 'sale', price: 83000, area: 84.97, floor: 20, buildingName: '래미안 퍼스트시티' },
];

const sampleOfficialPrices: OfficialPrice[] = [
  { year: 2026, price: 78000, pricePerPyeong: 3033, changeRate: 5.4 },
  { year: 2025, price: 74000, pricePerPyeong: 2877, changeRate: 8.8 },
  { year: 2024, price: 68000, pricePerPyeong: 2643, changeRate: 3.0 },
  { year: 2023, price: 66000, pricePerPyeong: 2566, changeRate: -12.0 },
  { year: 2022, price: 75000, pricePerPyeong: 2916, changeRate: 15.4 },
];

export const MOCK_REPORT: PropertyReport = {
  address: {
    roadAddress: '서울특별시 동작구 상도로 369',
    jibunAddress: '서울특별시 동작구 상도동 123-45',
    zipCode: '06978',
    sido: '서울특별시',
    sigungu: '동작구',
    dong: '상도동',
    lat: 37.4967,
    lng: 126.9536,
  },
  buildingType: 'apartment',
  buildingName: '래미안 퍼스트시티',
  totalUnits: 1234,
  completionYear: 2019,
  officialPrices: sampleOfficialPrices,
  recentTransactions: sampleTransactions,
  estimatedPrice: {
    low: 88000,
    mid: 93000,
    high: 98000,
  },
  auctionStatus: {
    active: false,
    count: 0,
  },
};

export function searchMockAddress(query: string): PropertyReport | null {
  const keywords = ['상도', '래미안', '동작구', '서울', '상도로'];
  if (keywords.some((k) => query.includes(k))) {
    return MOCK_REPORT;
  }
  // Return generic report for any non-empty query (demo mode)
  if (query.trim().length > 1) {
    return {
      ...MOCK_REPORT,
      address: {
        ...MOCK_REPORT.address,
        roadAddress: query,
        jibunAddress: query,
      },
    };
  }
  return null;
}

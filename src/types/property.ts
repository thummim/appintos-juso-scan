export interface Address {
  roadAddress: string;
  jibunAddress: string;
  zipCode: string;
  sido: string;
  sigungu: string;
  dong: string;
  lat?: number;
  lng?: number;
}

export interface OfficialPrice {
  year: number;
  price: number; // in 만원
  pricePerPyeong?: number;
  changeRate?: number; // vs previous year
}

export interface Transaction {
  date: string; // YYYY-MM-DD
  type: 'sale' | 'jeonse' | 'monthly';
  price: number; // in 만원
  deposit?: number; // jeonse/monthly deposit in 만원
  monthlyRent?: number; // monthly rent in 만원
  area: number; // m²
  floor?: number;
  buildingName?: string;
}

export interface PropertyReport {
  address: Address;
  buildingType: 'apartment' | 'villa' | 'officetel' | 'house' | 'land' | 'unknown';
  buildingName?: string;
  totalUnits?: number;
  completionYear?: number;
  officialPrices: OfficialPrice[];
  recentTransactions: Transaction[];
  estimatedPrice?: {
    low: number;
    mid: number;
    high: number;
  };
  auctionStatus?: {
    active: boolean;
    count: number;
    latestDate?: string;
  };
}

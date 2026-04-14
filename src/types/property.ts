export interface Address {
  roadAddress: string;
  jibunAddress: string;
  zipCode: string;
  sido: string;
  sigungu: string;
  dong: string;
  admCd?: string; // 10-digit admin district code
  bdMgtSn?: string; // building management number
  lnbrMnnm?: string; // lot main number (지번 본번)
  bdNm?: string; // building name
  lat?: number;
  lng?: number;
}

export interface PropertyReport {
  address: Address;
  buildingType: string;
}

import { searchAddress } from './api';
import type { JusoResult, AddressSearchResult } from './types';
import type { Address } from '../types/property';

export async function searchAddresses(
  keyword: string,
): Promise<AddressSearchResult[]> {
  const res = await searchAddress(keyword, 1, 5);
  const jusoList = res.results?.juso;
  if (!jusoList || jusoList.length === 0) return [];

  return jusoList.map(toSearchResult);
}

function toSearchResult(j: JusoResult): AddressSearchResult {
  return {
    roadAddr: j.roadAddr,
    jibunAddr: j.jibunAddr,
    zipNo: j.zipNo,
    admCd: j.admCd,
    bdMgtSn: j.bdMgtSn,
    bdNm: j.bdNm,
    bdKdcd: j.bdKdcd,
    siNm: j.siNm,
    sggNm: j.sggNm,
    emdNm: j.emdNm,
    lnbrMnnm: j.lnbrMnnm,
  };
}

export function toAddress(result: AddressSearchResult): Address {
  return {
    roadAddress: result.roadAddr,
    jibunAddress: result.jibunAddr,
    zipCode: result.zipNo,
    sido: result.siNm,
    sigungu: result.sggNm,
    dong: result.emdNm,
    admCd: result.admCd,
    bdMgtSn: result.bdMgtSn,
    lnbrMnnm: result.lnbrMnnm,
    bdNm: result.bdNm,
  };
}


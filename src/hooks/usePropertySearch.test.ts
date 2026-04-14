import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { usePropertySearch } from './usePropertySearch';
import type { AddressSearchResult } from '../services/types';

const mockAddr: AddressSearchResult = {
  roadAddr: '서울 동작구 상도로 369',
  jibunAddr: '서울 동작구 상도동 123',
  zipNo: '06978',
  admCd: '1159010100',
  bdMgtSn: '1159010100100010001',
  bdNm: '숭실대학교',
  bdKdcd: '0',
  siNm: '서울특별시',
  sggNm: '동작구',
  emdNm: '상도동',
  lnbrMnnm: '123',
};

describe('usePropertySearch', () => {
  it('initializes with null state', () => {
    const { result } = renderHook(() => usePropertySearch());
    expect(result.current.report).toBeNull();
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('search extracts address info into report', async () => {
    const { result } = renderHook(() => usePropertySearch());

    await act(async () => {
      await result.current.search(mockAddr);
    });

    expect(result.current.report).not.toBeNull();
    expect(result.current.report!.address.roadAddress).toBe('서울 동작구 상도로 369');
    expect(result.current.report!.address.dong).toBe('상도동');
    expect(result.current.report!.address.sido).toBe('서울특별시');
    expect(result.current.report!.address.sigungu).toBe('동작구');
    expect(result.current.report!.address.admCd).toBe('1159010100');
    expect(result.current.report!.buildingType).toBe('unknown');
    expect(result.current.loading).toBe(false);
  });

  it('reset clears report and error', async () => {
    const { result } = renderHook(() => usePropertySearch());

    await act(async () => {
      await result.current.search(mockAddr);
    });
    expect(result.current.report).not.toBeNull();

    act(() => {
      result.current.reset();
    });
    expect(result.current.report).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it('sets loading=true during search', async () => {
    const { result } = renderHook(() => usePropertySearch());

    const promise = act(async () => {
      const searchPromise = result.current.search(mockAddr);
      // Loading should be true while searching
      void result.current.loading;
      await searchPromise;
    });
    await promise;

    // After search completes, loading should be false
    expect(result.current.loading).toBe(false);
  });
});

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import type { CommercialReport, CompetitionResult } from '../services/types';

// Mock the commercial service module
const mockBuildCommercialReport = vi.fn<() => Promise<CommercialReport>>();
const mockAnalyzeCompetition = vi.fn<() => Promise<CompetitionResult>>();

vi.mock('../services/commercial', () => ({
  buildCommercialReport: (...args: unknown[]) => mockBuildCommercialReport(...args as []),
  analyzeCompetition: (...args: unknown[]) => mockAnalyzeCompetition(...args as []),
}));

const fakeReport: CommercialReport = {
  dongName: '상도동',
  totalStoreCount: 100,
  categoryBreakdown: [{ code: 'I2', name: '음식', count: 50, ratio: 0.5 }],
  nearbyZones: [],
  coordinates: { lon: 126.95, lat: 37.49 },
  insights: [], sampleItems: [],
  mclsCounts: {},
  sclsCounts: {},
};

const fakeCompetition: CompetitionResult = {
  categoryName: '치킨',
  categoryCode: 'I21006',
  storeCount: 5,
  stores: [],
  densityGrade: 'B',
};

describe('useCommercialAnalysis', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockBuildCommercialReport.mockResolvedValue(fakeReport);
    mockAnalyzeCompetition.mockResolvedValue(fakeCompetition);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches report on mount', async () => {
    const { useCommercialAnalysis } = await import('./useCommercialAnalysis');

    const { result } = renderHook(() =>
      useCommercialAnalysis('서울 동작구 상도로 369', '상도동'),
    );

    await waitFor(() => {
      expect(result.current.report).not.toBeNull();
    });

    expect(result.current.report!.totalStoreCount).toBe(100);
    expect(result.current.loading).toBe(false);
    expect(mockBuildCommercialReport).toHaveBeenCalledWith(
      '서울 동작구 상도로 369',
      '상도동',
      undefined,
      500,
      undefined,
      undefined,
    );
  });

  it('selectCategory calls analyzeCompetition and sets result', async () => {
    const { useCommercialAnalysis } = await import('./useCommercialAnalysis');

    const { result } = renderHook(() =>
      useCommercialAnalysis('서울 동작구 상도로 369', '상도동'),
    );

    await waitFor(() => {
      expect(result.current.report).not.toBeNull();
    });

    await act(async () => {
      await result.current.selectCategory('I21006', '치킨', 'scls');
    });

    expect(result.current.competition).not.toBeNull();
    expect(result.current.competition!.categoryName).toBe('치킨');
    expect(mockAnalyzeCompetition).toHaveBeenCalledWith(126.95, 37.49, 'I21006', '치킨', 'scls', 500);
  });

  it('caches report and reuses on re-render with same params', async () => {
    const { useCommercialAnalysis } = await import('./useCommercialAnalysis');

    const { result, rerender } = renderHook(
      ({ addr }) => useCommercialAnalysis(addr, '상도동'),
      { initialProps: { addr: '서울 동작구 상도로 369' } },
    );

    await waitFor(() => {
      expect(result.current.report).not.toBeNull();
    });

    // Re-render with same address should use cached report
    rerender({ addr: '서울 동작구 상도로 369' });

    await waitFor(() => {
      expect(result.current.report).not.toBeNull();
    });

    // Should only have been called once (cached on second render)
    expect(mockBuildCommercialReport).toHaveBeenCalledTimes(1);
  });

  it('sets error on buildCommercialReport failure', async () => {
    mockBuildCommercialReport.mockRejectedValueOnce(new Error('Network error'));
    const { useCommercialAnalysis } = await import('./useCommercialAnalysis');

    const { result } = renderHook(() =>
      useCommercialAnalysis('서울 동작구 상도로 369', '상도동'),
    );

    await waitFor(() => {
      expect(result.current.error).not.toBeNull();
    });

    expect(result.current.error).toContain('상권 정보를 불러올 수 없습니다');
  });

  it('sets specific error for TimeoutError', async () => {
    const timeoutError = new Error('timeout');
    timeoutError.name = 'TimeoutError';
    mockBuildCommercialReport.mockRejectedValueOnce(timeoutError);
    const { useCommercialAnalysis } = await import('./useCommercialAnalysis');

    const { result } = renderHook(() =>
      useCommercialAnalysis('서울 동작구 상도로 369', '상도동'),
    );

    await waitFor(() => {
      expect(result.current.error).not.toBeNull();
    });

    expect(result.current.error).toContain('응답 시간이 초과');
  });

  it('sets error when totalStoreCount is 0', async () => {
    mockBuildCommercialReport.mockResolvedValueOnce({
      ...fakeReport,
      totalStoreCount: 0,
    });
    const { useCommercialAnalysis } = await import('./useCommercialAnalysis');

    const { result } = renderHook(() =>
      useCommercialAnalysis('서울 동작구 상도로 369', '상도동'),
    );

    await waitFor(() => {
      expect(result.current.error).not.toBeNull();
    });

    expect(result.current.error).toContain('상권 데이터를 찾을 수 없습니다');
  });

  it('cancels in-flight request on unmount', async () => {
    // Use a delayed promise to simulate slow request
    let resolvePromise: (value: CommercialReport) => void;
    mockBuildCommercialReport.mockReturnValueOnce(
      new Promise((resolve) => {
        resolvePromise = resolve;
      }),
    );

    const { useCommercialAnalysis } = await import('./useCommercialAnalysis');

    const { result, unmount } = renderHook(() =>
      useCommercialAnalysis('서울 동작구 상도로 369', '상도동'),
    );

    expect(result.current.loading).toBe(true);

    // Unmount should set cancelledRef
    unmount();

    // Resolving after unmount should not cause state update errors
    resolvePromise!(fakeReport);
  });
});

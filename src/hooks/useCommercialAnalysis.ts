import { useState, useCallback, useRef, useEffect } from 'react';
import { buildCommercialReport, analyzeCompetition } from '../services/commercial';
import type { CommercialReport, CompetitionResult } from '../services/types';

export function useCommercialAnalysis(roadAddr: string, dongName: string, admCd?: string, radius: number = 500, bdNm?: string, sggNm?: string) {
  const [report, setReport] = useState<CommercialReport | null>(null);
  const [competition, setCompetition] = useState<CompetitionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [competitionLoading, setCompetitionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reportCacheRef = useRef<Map<string, CommercialReport>>(new Map());
  const competitionCacheRef = useRef<Map<string, CompetitionResult>>(new Map());
  const cancelledRef = useRef(false);

  const fetchReport = useCallback(async () => {
    if (!roadAddr) return;

    const cacheKey = `${roadAddr}_r${radius}`;
    const cached = reportCacheRef.current.get(cacheKey);
    if (cached) {
      setReport(cached);
      setCompetition(null);
      return;
    }

    cancelledRef.current = false;
    setLoading(true);
    setError(null);
    setCompetition(null);

    try {
      const result = await buildCommercialReport(roadAddr, dongName, admCd, radius, bdNm, sggNm);
      if (cancelledRef.current) return;
      if (result.totalStoreCount === 0) {
        setError('이 지역의 상권 데이터를 찾을 수 없습니다.');
      }
      reportCacheRef.current.set(cacheKey, result);
      setReport(result);
    } catch (err) {
      if (cancelledRef.current) return;
      if (import.meta.env.DEV) console.error('Commercial report failed:', err);
      const msg = err instanceof Error && err.name === 'TimeoutError'
        ? '응답 시간이 초과되었습니다. 반경을 줄이거나 다시 시도해주세요.'
        : '상권 정보를 불러올 수 없습니다. 다시 시도해주세요.';
      setError(msg);
    } finally {
      if (!cancelledRef.current) setLoading(false);
    }
  }, [roadAddr, dongName, admCd, radius, bdNm, sggNm]);

  useEffect(() => {
    fetchReport();
    return () => { cancelledRef.current = true; };
  }, [fetchReport]);

  const selectCategory = useCallback(
    async (code: string, categoryName: string, level: 'mcls' | 'scls' = 'mcls') => {
      if (!report?.coordinates) return;

      const cacheKey = `${code}_${report.coordinates.lon}_${report.coordinates.lat}_r${radius}`;
      const cached = competitionCacheRef.current.get(cacheKey);
      if (cached) {
        setCompetition(cached);
        return;
      }

      setCompetitionLoading(true);
      setCompetition(null);
      try {
        const result = await analyzeCompetition(
          report.coordinates.lon,
          report.coordinates.lat,
          code,
          categoryName,
          level,
          radius,
        );
        competitionCacheRef.current.set(cacheKey, result);
        setCompetition(result);
      } catch (err) {
        if (import.meta.env.DEV) console.error('Competition analysis failed:', err);
        setError('경쟁 분석에 실패했습니다.');
      } finally {
        setCompetitionLoading(false);
      }
    },
    [report, radius],
  );

  return { report, competition, loading, competitionLoading, error, selectCategory };
}

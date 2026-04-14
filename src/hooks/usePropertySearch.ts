import { useState, useCallback } from 'react';
import { toAddress } from '../services/address';
import type { AddressSearchResult } from '../services/types';
import type { PropertyReport } from '../types/property';

export function usePropertySearch() {
  const [report, setReport] = useState<PropertyReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = useCallback(async (addr: AddressSearchResult) => {
    setLoading(true);
    setError(null);
    setReport(null);

    try {
      // Only extract address info — no MOLIT API calls needed.
      // App.tsx only uses report.address fields for CommercialAnalysis etc.
      const result: PropertyReport = {
        address: toAddress(addr),
        buildingType: 'unknown',
      };
      setReport(result);
    } catch (err) {
      if (import.meta.env.DEV) console.error('Property search failed:', err);
      setError('정보를 조회할 수 없습니다. 잠시 후 다시 시도해주세요.');
    } finally {
      setLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setReport(null);
    setError(null);
  }, []);

  return { report, loading, error, search, reset };
}

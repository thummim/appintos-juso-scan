import { useState, useEffect, useCallback } from 'react';
import { Tab } from '@toss/tds-mobile';
import { LCLS_NAME, MCLS_BY_LCLS } from '../services/categories';
import { analyzeCompetition } from '../services/commercial';
import { CompetitionCard } from './CompetitionCard';
import type { CompetitionResult } from '../services/types';

interface Props {
  label: string;
  totalCount: number;
  lclsCodes: string[];
  coordinates: { lon: number; lat: number };
  radius: number;
}

export function CategoryDetailSheet({
  label,
  totalCount,
  lclsCodes,
  coordinates,
  radius,
}: Props) {
  const isCompound = lclsCodes.length > 1;
  const [selectedLclsIdx, setSelectedLclsIdx] = useState(0);
  const activeLcls = lclsCodes[selectedLclsIdx] || lclsCodes[0];
  const subcategories = MCLS_BY_LCLS[activeLcls] || [];

  const [selectedSub, setSelectedSub] = useState('');
  const [competition, setCompetition] = useState<CompetitionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCompetition = useCallback(
    async (code: string, name: string, level: 'mcls' | 'scls' | 'lcls') => {
      setLoading(true);
      setCompetition(null);
      setError(null);
      try {
        const result = await analyzeCompetition(
          coordinates.lon,
          coordinates.lat,
          code,
          name,
          level as 'mcls' | 'scls',
          radius,
        );
        setCompetition(result);
      } catch (e) {
        setError(e instanceof Error ? e.message : '데이터를 불러오지 못했어요');
      } finally {
        setLoading(false);
      }
    },
    [coordinates, radius],
  );

  // Auto-load "전체" on mount / tab change
  useEffect(() => {
    setSelectedSub('__all__');
    setCompetition(null);
    setError(null);
    const lclsName = LCLS_NAME[activeLcls] || label;
    fetchCompetition(activeLcls, `${lclsName} 전체`, 'lcls');
  }, [activeLcls]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubChange = (code: string) => {
    setSelectedSub(code);
    if (code === '__all__') {
      const lclsName = LCLS_NAME[activeLcls] || label;
      fetchCompetition(activeLcls, `${lclsName} 전체`, 'lcls');
    } else {
      const sub = subcategories.find((s) => s.code === code);
      if (sub) {
        fetchCompetition(sub.code, sub.name, sub.level);
      }
    }
  };

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <span style={styles.headerLabel}>{label}</span>
        <span style={styles.headerCount}>반경 {radius}m · {totalCount}개</span>
      </div>

      {/* Compound LCLS tabs */}
      {isCompound && (
        <div style={styles.tabWrap}>
          <Tab
            size="small"
            onChange={(idx) => setSelectedLclsIdx(idx)}
          >
            {lclsCodes.map((code, i) => (
              <Tab.Item key={code} selected={selectedLclsIdx === i}>
                {LCLS_NAME[code] || code}
              </Tab.Item>
            ))}
          </Tab>
        </div>
      )}

      {/* Subcategory select */}
      {subcategories.length > 0 && (
        <div style={styles.selectWrap}>
          <label style={styles.selectLabel}>세부 업종</label>
          <select
            style={styles.select}
            value={selectedSub}
            onChange={(e) => handleSubChange(e.target.value)}
          >
            <option value="__all__">전체</option>
            {subcategories.map((sub) => (
              <option key={sub.code} value={sub.code}>
                {sub.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Competition result */}
      <div style={styles.resultWrap}>
        {loading && (
          <div style={styles.loadingBox}>
            <div style={styles.spinner} />
            <span style={styles.loadingText}>분석 중...</span>
          </div>
        )}
        {competition && (
          <CompetitionCard
            result={competition}
            loading={false}
            radius={radius}
            totalStoreCount={totalCount}
          />
        )}
        {error && (
          <p style={styles.errorText}>{error}</p>
        )}
        {!loading && !competition && !error && subcategories.length === 0 && (
          <p style={styles.emptyText}>
            이 업종의 세부 데이터가 아직 없어요.
          </p>
        )}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    padding: '0 24px 24px',
  },
  header: {
    display: 'flex',
    alignItems: 'baseline',
    gap: 8,
    marginBottom: 16,
  },
  headerLabel: {
    fontSize: 18,
    fontWeight: 800,
    color: '#191F28',
  },
  headerCount: {
    fontSize: 13,
    color: '#8B95A1',
  },
  tabWrap: {
    marginBottom: 16,
  },
  selectWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  selectLabel: {
    fontSize: 13,
    fontWeight: 600,
    color: '#4E5968',
    flexShrink: 0,
  },
  select: {
    flex: 1,
    padding: '10px 12px',
    borderRadius: 10,
    border: '1px solid #E5E8EB',
    fontSize: 14,
    color: '#191F28',
    backgroundColor: '#F9FAFB',
    outline: 'none',
  },
  resultWrap: {
    minHeight: 120,
  },
  loadingBox: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: '40px 0',
  },
  spinner: {
    width: 20,
    height: 20,
    border: '2px solid #E5E8EB',
    borderTopColor: '#3182F6',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },
  loadingText: {
    fontSize: 14,
    color: '#B0B8C1',
  },
  emptyText: {
    textAlign: 'center' as const,
    padding: '40px 0',
    fontSize: 14,
    color: '#B0B8C1',
  },
  errorText: {
    textAlign: 'center' as const,
    padding: '24px 0',
    fontSize: 13,
    color: '#EF4444',
  },
};

import { useState } from 'react';
import { motion } from 'motion/react';
import type { CompetitionResult, DensityGrade } from '../services/types';

const GRADE_CONFIG: Record<DensityGrade, { color: string; bg: string; msg: string }> = {
  A: { color: '#10B981', bg: '#ECFDF5', msg: '경쟁 매우 낮음' },
  B: { color: '#10B981', bg: '#ECFDF5', msg: '경쟁 낮음' },
  C: { color: '#F59E0B', bg: '#FFFBEB', msg: '경쟁 보통' },
  D: { color: '#F59E0B', bg: '#FFFBEB', msg: '경쟁 높음' },
  E: { color: '#EF4444', bg: '#FEF2F2', msg: '경쟁 매우 높음' },
  F: { color: '#EF4444', bg: '#FEF2F2', msg: '경쟁 최고 밀집' },
};

interface CompetitionCardProps {
  result: CompetitionResult;
  loading: boolean;
  radius?: number;
  totalStoreCount?: number;
}

export function CompetitionCard({ result, loading, radius = 500, totalStoreCount }: CompetitionCardProps) {
  const [expanded, setExpanded] = useState(false);
  const config = GRADE_CONFIG[result.densityGrade];
  const displayStores = expanded ? result.stores : result.stores.slice(0, 5);

  if (loading) {
    return (
      <div style={{ ...styles.card, textAlign: 'center', padding: 24 }}>
        <span style={{ color: '#B0B8C1', fontSize: 14 }}>분석 중...</span>
      </div>
    );
  }

  return (
    <motion.div
      style={styles.card}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      {/* Grade badge */}
      <div style={{ ...styles.gradeBadge, backgroundColor: config.bg }}>
        <div style={{ ...styles.gradeLabelWrap, backgroundColor: config.color }}>
          <span style={styles.gradeLabel}>
            {result.densityGrade}
          </span>
        </div>
        <div style={styles.gradeInfo}>
          <span style={{ ...styles.gradeMsg, color: config.color }}>
            {config.msg}
          </span>
          <span style={styles.gradeDetail}>
            반경 {radius >= 1000 ? `${(radius / 1000).toLocaleString()}km` : `${radius}m`} 내 {result.categoryName} {result.storeCount}개
          </span>
        </div>
      </div>

      {/* Enhanced metrics */}
      <div style={styles.metricsRow}>
        {(() => {
          // Competition density per area (stores / area in 10,000m2)
          const areaM2 = Math.PI * radius * radius;
          const densityPer10k = areaM2 > 0 ? (result.storeCount / areaM2 * 10000) : 0;
          return (
            <div style={styles.metricCard}>
              <span style={styles.metricLabel}>평당 경쟁 밀도</span>
              <span style={styles.metricValue}>{densityPer10k.toFixed(2)}</span>
              <span style={styles.metricUnit}>개 / 만m2</span>
            </div>
          );
        })()}
        {totalStoreCount != null && totalStoreCount > 0 && (
          <div style={styles.metricCard}>
            <span style={styles.metricLabel}>동일 업종 비율</span>
            <span style={styles.metricValue}>
              {((result.storeCount / totalStoreCount) * 100).toFixed(1)}%
            </span>
            <span style={styles.metricUnit}>{result.storeCount} / {totalStoreCount}개</span>
          </div>
        )}
      </div>

      {/* Store list */}
      {result.stores.length > 0 && (
        <div style={styles.storeList}>
          <h4 style={styles.storeListTitle}>주변 {result.categoryName} 매장</h4>
          {displayStores.map((store, i) => (
            <div key={i} style={styles.storeRow}>
              <span style={styles.storeName}>{store.name}</span>
              <span style={styles.storeMeta}>
                {store.subCategory}
                {store.floor ? ` · ${store.floor}층` : ''}
              </span>
            </div>
          ))}
          {result.stores.length > 5 && (
            <button
              style={styles.expandBtn}
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? '접기' : `${result.stores.length - 5}개 더 보기`}
            </button>
          )}
        </div>
      )}

    </motion.div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  card: {
    marginTop: 16,
    backgroundColor: 'white',
    borderRadius: 12,
    border: '1px solid #E5E8EB',
    overflow: 'hidden',
  },
  gradeBadge: {
    padding: 16,
    display: 'flex',
    alignItems: 'center',
    gap: 14,
  },
  gradeLabelWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  gradeLabel: {
    fontSize: 24,
    fontWeight: 800,
    lineHeight: 1,
    color: 'white',
  },
  gradeInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
  },
  gradeMsg: {
    fontSize: 15,
    fontWeight: 700,
  },
  gradeDetail: {
    fontSize: 13,
    color: '#8B95A1',
  },
  gradeExplain: {
    fontSize: 12,
    color: '#B0B8C1',
    marginTop: 2,
  },
  metricsRow: {
    display: 'flex',
    gap: 8,
    padding: '0 16px 12px',
  },
  metricCard: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    gap: 2,
    padding: '10px 8px',
    backgroundColor: '#F4F4F4',
    borderRadius: 10,
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: 600,
    color: '#8B95A1',
  },
  metricValue: {
    fontSize: 18,
    fontWeight: 800,
    color: '#191F28',
  },
  metricUnit: {
    fontSize: 11,
    color: '#B0B8C1',
  },
  storeList: {
    padding: '0 16px 16px',
  },
  storeListTitle: {
    margin: '0 0 8px',
    fontSize: 13,
    fontWeight: 600,
    color: '#8B95A1',
  },
  storeRow: {
    padding: '8px 0',
    borderBottom: '1px solid #F4F4F4',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  storeName: {
    fontSize: 14,
    fontWeight: 600,
    color: '#191F28',
  },
  storeMeta: {
    fontSize: 12,
    color: '#B0B8C1',
  },
  expandBtn: {
    marginTop: 8,
    width: '100%',
    padding: 8,
    border: 'none',
    backgroundColor: 'transparent',
    fontSize: 13,
    fontWeight: 600,
    color: '#191F28',
    cursor: 'pointer',
  },
  tipSection: {
    padding: '12px 16px 16px',
    borderTop: '1px solid #F4F4F4',
  },
  tipTitle: {
    margin: 0,
    fontSize: 13,
    fontWeight: 700,
    color: '#4E5968',
  },
  tipText: {
    margin: '4px 0 0',
    fontSize: 13,
    color: '#8B95A1',
    lineHeight: 1.5,
  },
};

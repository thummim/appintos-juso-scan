import { motion } from 'motion/react';
import type { CommercialReport } from '../services/types';

interface ComparisonViewProps {
  reportA: CommercialReport;
  reportB: CommercialReport;
  labelA: string;
  labelB: string;
}

function getTopCategories(report: CommercialReport, n: number): string[] {
  return report.categoryBreakdown.slice(0, n).map((c) => `${c.name} (${c.count})`);
}

function getFoodRatio(report: CommercialReport): number {
  const food = report.categoryBreakdown.find((c) => c.code === 'I2');
  return food ? food.ratio * 100 : 0;
}

function getOfficeCount(report: CommercialReport): number {
  const m1 = report.categoryBreakdown.find((c) => c.code === 'M1')?.count || 0;
  const n1 = report.categoryBreakdown.find((c) => c.code === 'N1')?.count || 0;
  return m1 + n1;
}

type Winner = 'A' | 'B' | 'tie';

interface MetricRow {
  label: string;
  valueA: string;
  valueB: string;
  winner: Winner;
}

export function ComparisonView({ reportA, reportB, labelA, labelB }: ComparisonViewProps) {
  const foodA = getFoodRatio(reportA);
  const foodB = getFoodRatio(reportB);
  const officeA = getOfficeCount(reportA);
  const officeB = getOfficeCount(reportB);

  const metrics: MetricRow[] = [
    {
      label: '총 점포 수',
      valueA: `${reportA.totalStoreCount.toLocaleString()}개`,
      valueB: `${reportB.totalStoreCount.toLocaleString()}개`,
      winner: reportA.totalStoreCount > reportB.totalStoreCount ? 'A'
        : reportA.totalStoreCount < reportB.totalStoreCount ? 'B' : 'tie',
    },
    {
      label: '음식점 비율',
      valueA: `${foodA.toFixed(1)}%`,
      valueB: `${foodB.toFixed(1)}%`,
      // Lower food ratio = less saturated, counted as A's advantage in badge
      winner: foodA < foodB ? 'A' : foodA > foodB ? 'B' : 'tie',
    },
    {
      label: '사무/직장 수',
      valueA: `${officeA}개`,
      valueB: `${officeB}개`,
      winner: officeA > officeB ? 'A' : officeA < officeB ? 'B' : 'tie',
    },
  ];

  const topA = getTopCategories(reportA, 3);
  const topB = getTopCategories(reportB, 3);

  return (
    <motion.div
      style={styles.container}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <h3 style={styles.title}>상권 비교</h3>

      {/* Header row */}
      <div style={styles.headerRow}>
        <div style={styles.headerCell} />
        <div style={{ ...styles.headerCell, ...styles.headerLabel }}>
          <span style={styles.locationLabel}>{labelA}</span>
        </div>
        <div style={{ ...styles.headerCell, ...styles.headerLabel }}>
          <span style={styles.locationLabel}>{labelB}</span>
        </div>
      </div>

      {/* Metric rows */}
      {metrics.map((m, i) => (
        <motion.div
          key={m.label}
          style={styles.metricRow}
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.06 }}
        >
          <div style={styles.metricLabel}>{m.label}</div>
          <div style={{
            ...styles.metricValue,
            ...(m.winner === 'A' ? styles.winner : {}),
          }}>
            {m.valueA}
            {m.winner === 'A' && <span style={styles.winMark}>*</span>}
          </div>
          <div style={{
            ...styles.metricValue,
            ...(m.winner === 'B' ? styles.winner : {}),
          }}>
            {m.valueB}
            {m.winner === 'B' && <span style={styles.winMark}>*</span>}
          </div>
        </motion.div>
      ))}

      {/* Top categories */}
      <div style={styles.catSection}>
        <div style={styles.metricLabel}>상위 업종</div>
        <div style={styles.catColumns}>
          <div style={styles.catCol}>
            {topA.map((c, i) => (
              <span key={i} style={styles.catPill}>{i + 1}. {c}</span>
            ))}
          </div>
          <div style={styles.catCol}>
            {topB.map((c, i) => (
              <span key={i} style={styles.catPill}>{i + 1}. {c}</span>
            ))}
          </div>
        </div>
      </div>

      <p style={styles.note}>* 해당 항목에서 우세한 지역</p>
    </motion.div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    margin: '8px 0 0',
    padding: 20,
    backgroundColor: 'white',
    borderRadius: 16,
    border: '1px solid #E5E8EB',
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
  },
  title: {
    margin: '0 0 16px',
    fontSize: 17,
    fontWeight: 700,
    color: '#191F28',
  },
  headerRow: {
    display: 'flex',
    gap: 8,
    marginBottom: 8,
    borderBottom: '2px solid #E5E8EB',
    paddingBottom: 8,
  },
  headerCell: {
    flex: 1,
    minWidth: 0,
  },
  headerLabel: {
    textAlign: 'center' as const,
  },
  locationLabel: {
    fontSize: 13,
    fontWeight: 700,
    color: '#191F28',
    wordBreak: 'break-all' as const,
  },
  metricRow: {
    display: 'flex',
    gap: 8,
    padding: '10px 0',
    borderBottom: '1px solid #F4F4F4',
  },
  metricLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: 600,
    color: '#4E5968',
    minWidth: 0,
  },
  metricValue: {
    flex: 1,
    fontSize: 14,
    fontWeight: 500,
    color: '#8B95A1',
    textAlign: 'center' as const,
    minWidth: 0,
  },
  winner: {
    color: '#191F28',
    fontWeight: 700,
  },
  winMark: {
    color: '#3182F6',
    fontWeight: 700,
    marginLeft: 2,
  },
  catSection: {
    marginTop: 12,
  },
  catColumns: {
    display: 'flex',
    gap: 8,
    marginTop: 8,
  },
  catCol: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 4,
  },
  catPill: {
    fontSize: 12,
    color: '#4E5968',
    padding: '4px 8px',
    backgroundColor: '#F4F4F4',
    borderRadius: 6,
  },
  note: {
    marginTop: 12,
    fontSize: 11,
    color: '#B0B8C1',
  },
};

import type { OfficialPrice } from '../types/property';
import { formatPrice, formatChangeRate } from '../utils/format';

interface PriceSectionProps {
  officialPrices: OfficialPrice[];
  estimatedPrice?: { low: number; mid: number; high: number };
}

export function PriceSection({ officialPrices, estimatedPrice }: PriceSectionProps) {
  const latest = officialPrices[0];

  return (
    <div style={styles.section}>
      <h3 style={styles.title}>가격 정보</h3>

      {estimatedPrice && (
        <div style={styles.estimateCard}>
          <span style={styles.estimateLabel}>실거래 기반 추정가</span>
          <span style={styles.estimatePrice}>{formatPrice(estimatedPrice.mid)}</span>
          <span style={styles.estimateRange}>
            {formatPrice(estimatedPrice.low)} ~ {formatPrice(estimatedPrice.high)}
          </span>
        </div>
      )}

      {latest && (
        <div style={styles.officialCard}>
          <div style={styles.officialRow}>
            <span style={styles.label}>공시가격 ({latest.year}년)</span>
            <span style={styles.value}>{formatPrice(latest.price)}</span>
          </div>
          {latest.changeRate != null && (
            <span style={{ ...styles.change, color: latest.changeRate >= 0 ? '#DC2626' : '#2563EB' }}>
              전년 대비 {formatChangeRate(latest.changeRate)}
            </span>
          )}
        </div>
      )}

      <div style={styles.historyTitle}>공시가격 추이</div>
      <div style={styles.historyList}>
        {officialPrices.map((p) => (
          <div key={p.year} style={styles.historyRow}>
            <span style={styles.historyYear}>{p.year}</span>
            <div style={styles.bar}>
              <div
                style={{
                  ...styles.barFill,
                  width: `${(p.price / officialPrices[0].price) * 100}%`,
                }}
              />
            </div>
            <span style={styles.historyPrice}>{formatPrice(p.price)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  section: {
    margin: '12px 20px 0',
    padding: 20,
    backgroundColor: 'white',
    borderRadius: 16,
    boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
  },
  title: {
    margin: 0,
    fontSize: 17,
    fontWeight: 700,
    color: '#111827',
  },
  estimateCard: {
    marginTop: 16,
    padding: 16,
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 4,
  },
  estimateLabel: {
    fontSize: 13,
    color: '#2563EB',
    fontWeight: 600,
  },
  estimatePrice: {
    fontSize: 28,
    fontWeight: 800,
    color: '#1E40AF',
  },
  estimateRange: {
    fontSize: 13,
    color: '#6B7280',
  },
  officialCard: {
    marginTop: 16,
    padding: 14,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
  },
  officialRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: 14,
    color: '#6B7280',
  },
  value: {
    fontSize: 16,
    fontWeight: 700,
    color: '#111827',
  },
  change: {
    display: 'block',
    marginTop: 4,
    fontSize: 13,
    fontWeight: 600,
  },
  historyTitle: {
    marginTop: 20,
    fontSize: 14,
    fontWeight: 600,
    color: '#374151',
  },
  historyList: {
    marginTop: 8,
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  historyRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  historyYear: {
    width: 40,
    fontSize: 13,
    color: '#6B7280',
  },
  bar: {
    flex: 1,
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    backgroundColor: '#2563EB',
    borderRadius: 4,
    transition: 'width 0.3s',
  },
  historyPrice: {
    width: 80,
    fontSize: 13,
    fontWeight: 600,
    color: '#374151',
    textAlign: 'right',
  },
};

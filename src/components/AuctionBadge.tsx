interface AuctionBadgeProps {
  active: boolean;
  count: number;
  latestDate?: string;
}

export function AuctionBadge({ active, count, latestDate }: AuctionBadgeProps) {
  return (
    <div style={styles.section}>
      <h3 style={styles.title}>경매 정보</h3>
      <div style={{ ...styles.badge, backgroundColor: active ? '#FEF2F2' : '#F0FDF4' }}>
        <span style={{ ...styles.status, color: active ? '#DC2626' : '#16A34A' }}>
          {active ? '⚠ 경매 진행 중' : '✓ 경매 이력 없음'}
        </span>
        {count > 0 && <span style={styles.detail}>총 {count}건 {latestDate && `(최근: ${latestDate})`}</span>}
      </div>
      <button
        style={styles.linkBtn}
        onClick={() => window.open('https://www.courtauction.go.kr', '_blank')}
      >
        법원경매정보 바로가기 →
      </button>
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
  badge: {
    marginTop: 12,
    padding: 16,
    borderRadius: 12,
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  status: {
    fontSize: 15,
    fontWeight: 700,
  },
  detail: {
    fontSize: 13,
    color: '#6B7280',
  },
  linkBtn: {
    marginTop: 12,
    width: '100%',
    padding: 12,
    border: '1px solid #E5E7EB',
    borderRadius: 10,
    backgroundColor: 'white',
    fontSize: 14,
    color: '#2563EB',
    fontWeight: 600,
    cursor: 'pointer',
    textAlign: 'center',
  },
};

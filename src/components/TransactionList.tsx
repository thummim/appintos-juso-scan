import type { Transaction } from '../types/property';
import { formatPrice, formatTxType, toPyeong } from '../utils/format';

interface TransactionListProps {
  transactions: Transaction[];
}

export function TransactionList({ transactions }: TransactionListProps) {
  return (
    <div style={styles.section}>
      <h3 style={styles.title}>최근 거래내역</h3>
      <div style={styles.list}>
        {transactions.map((tx, i) => (
          <div key={i} style={styles.row}>
            <div style={styles.left}>
              <span style={{ ...styles.typeBadge, backgroundColor: badgeColor(tx.type) }}>
                {formatTxType(tx.type)}
              </span>
              <span style={styles.date}>{tx.date}</span>
            </div>
            <div style={styles.center}>
              <span style={styles.area}>
                {tx.area}m² ({toPyeong(tx.area)}평)
              </span>
              {tx.floor != null && <span style={styles.floor}>{tx.floor}층</span>}
            </div>
            <div style={styles.right}>
              {tx.type === 'sale' && <span style={styles.price}>{formatPrice(tx.price)}</span>}
              {tx.type === 'jeonse' && <span style={styles.price}>{formatPrice(tx.deposit!)}</span>}
              {tx.type === 'monthly' && (
                <span style={styles.price}>
                  {formatPrice(tx.deposit!)} / {tx.monthlyRent}만
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function badgeColor(type: Transaction['type']): string {
  switch (type) {
    case 'sale':
      return '#FEE2E2';
    case 'jeonse':
      return '#DBEAFE';
    case 'monthly':
      return '#D1FAE5';
  }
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
  list: {
    marginTop: 16,
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    padding: '12px 0',
    borderBottom: '1px solid #F3F4F6',
  },
  left: {
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
    minWidth: 70,
  },
  typeBadge: {
    display: 'inline-block',
    padding: '2px 8px',
    fontSize: 12,
    fontWeight: 600,
    borderRadius: 4,
    color: '#374151',
    width: 'fit-content',
  },
  date: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  center: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
    padding: '0 12px',
  },
  area: {
    fontSize: 14,
    color: '#374151',
  },
  floor: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  right: {
    textAlign: 'right',
  },
  price: {
    fontSize: 15,
    fontWeight: 700,
    color: '#111827',
  },
};

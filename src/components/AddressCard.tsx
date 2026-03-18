import type { Address } from '../types/property';

interface AddressCardProps {
  address: Address;
  buildingName?: string;
  buildingType: string;
  completionYear?: number;
  totalUnits?: number;
}

export function AddressCard({ address, buildingName, buildingType, completionYear, totalUnits }: AddressCardProps) {
  const typeLabel: Record<string, string> = {
    apartment: '아파트',
    villa: '빌라',
    officetel: '오피스텔',
    house: '단독주택',
    land: '토지',
    unknown: '기타',
  };

  return (
    <div style={styles.card}>
      {buildingName && <h2 style={styles.name}>{buildingName}</h2>}
      <span style={styles.badge}>{typeLabel[buildingType] ?? buildingType}</span>
      <p style={styles.road}>{address.roadAddress}</p>
      <p style={styles.jibun}>{address.jibunAddress}</p>
      <div style={styles.meta}>
        {completionYear && <span>준공 {completionYear}년</span>}
        {totalUnits && <span>{totalUnits.toLocaleString()}세대</span>}
        <span>{address.zipCode}</span>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  card: {
    margin: '0 20px',
    padding: 20,
    backgroundColor: 'white',
    borderRadius: 16,
    boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
  },
  name: {
    margin: 0,
    fontSize: 20,
    fontWeight: 700,
    color: '#111827',
  },
  badge: {
    display: 'inline-block',
    marginTop: 8,
    padding: '4px 10px',
    fontSize: 12,
    fontWeight: 600,
    color: '#2563EB',
    backgroundColor: '#EFF6FF',
    borderRadius: 6,
  },
  road: {
    marginTop: 12,
    fontSize: 15,
    color: '#374151',
    lineHeight: 1.5,
  },
  jibun: {
    marginTop: 4,
    fontSize: 13,
    color: '#9CA3AF',
  },
  meta: {
    marginTop: 12,
    display: 'flex',
    gap: 12,
    fontSize: 13,
    color: '#6B7280',
  },
};

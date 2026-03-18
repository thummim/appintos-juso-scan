import { useState } from 'react';
import { SearchBar } from './components/SearchBar';
import { AddressCard } from './components/AddressCard';
import { PriceSection } from './components/PriceSection';
import { TransactionList } from './components/TransactionList';
import { AuctionBadge } from './components/AuctionBadge';
import { searchMockAddress } from './mock/data';
import type { PropertyReport } from './types/property';

export default function App() {
  const [report, setReport] = useState<PropertyReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async (query: string) => {
    setLoading(true);
    setError(null);
    // Simulate network delay
    await new Promise((r) => setTimeout(r, 600));
    const result = searchMockAddress(query);
    if (result) {
      setReport(result);
    } else {
      setError('해당 주소의 부동산 정보를 찾을 수 없습니다.');
      setReport(null);
    }
    setLoading(false);
  };

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <h1 style={styles.logo}>주소스캔</h1>
        <p style={styles.tagline}>주소 하나로 부동산 정보 한눈에</p>
      </header>

      <SearchBar onSearch={handleSearch} loading={loading} />

      {error && <p style={styles.error}>{error}</p>}

      {!report && !error && (
        <div style={styles.empty}>
          <div style={styles.emptyIcon}>🏠</div>
          <p style={styles.emptyText}>도로명주소를 입력하면<br />공시가격, 실거래가, 거래내역을<br />한눈에 볼 수 있어요</p>
          <div style={styles.examples}>
            <p style={styles.exampleTitle}>예시 검색어</p>
            {['서울 동작구 상도로 369', '래미안 퍼스트시티'].map((ex) => (
              <button key={ex} style={styles.exampleBtn} onClick={() => handleSearch(ex)}>
                {ex}
              </button>
            ))}
          </div>
        </div>
      )}

      {report && (
        <div style={styles.results}>
          <AddressCard
            address={report.address}
            buildingName={report.buildingName}
            buildingType={report.buildingType}
            completionYear={report.completionYear}
            totalUnits={report.totalUnits}
          />
          <PriceSection
            officialPrices={report.officialPrices}
            estimatedPrice={report.estimatedPrice}
          />
          <TransactionList transactions={report.recentTransactions} />
          {report.auctionStatus && (
            <AuctionBadge
              active={report.auctionStatus.active}
              count={report.auctionStatus.count}
              latestDate={report.auctionStatus.latestDate}
            />
          )}

          {/* Registry link */}
          <div style={styles.registryCard}>
            <h3 style={styles.registryTitle}>등기부등본</h3>
            <p style={styles.registryDesc}>등기부등본은 인터넷등기소에서 열람할 수 있습니다 (700원)</p>
            <button
              style={styles.registryBtn}
              onClick={() => window.open('https://www.iros.go.kr', '_blank')}
            >
              인터넷등기소 바로가기 →
            </button>
          </div>

          <div style={{ height: 40 }} />
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    minHeight: '100vh',
    backgroundColor: '#F3F4F6',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },
  header: {
    padding: '48px 20px 8px',
    backgroundColor: '#2563EB',
    color: 'white',
  },
  logo: {
    margin: 0,
    fontSize: 24,
    fontWeight: 800,
  },
  tagline: {
    marginTop: 4,
    fontSize: 14,
    opacity: 0.85,
  },
  error: {
    margin: '20px',
    padding: 16,
    backgroundColor: '#FEF2F2',
    color: '#DC2626',
    borderRadius: 12,
    fontSize: 14,
    textAlign: 'center',
  },
  empty: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '60px 20px',
  },
  emptyIcon: {
    fontSize: 48,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 1.6,
  },
  examples: {
    marginTop: 32,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 8,
  },
  exampleTitle: {
    fontSize: 13,
    color: '#9CA3AF',
    marginBottom: 4,
  },
  exampleBtn: {
    padding: '10px 20px',
    border: '1px solid #E5E7EB',
    borderRadius: 10,
    backgroundColor: 'white',
    fontSize: 14,
    color: '#374151',
    cursor: 'pointer',
  },
  results: {
    paddingBottom: 20,
  },
  registryCard: {
    margin: '12px 20px 0',
    padding: 20,
    backgroundColor: 'white',
    borderRadius: 16,
    boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
  },
  registryTitle: {
    margin: 0,
    fontSize: 17,
    fontWeight: 700,
    color: '#111827',
  },
  registryDesc: {
    marginTop: 8,
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 1.5,
  },
  registryBtn: {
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

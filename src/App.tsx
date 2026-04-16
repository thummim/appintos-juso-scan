import { lazy, Suspense, useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from '@toss/tds-mobile';
import { AddressSearch } from './components/AddressSearch';
import { ComparisonView } from './components/ComparisonView';
import { TabView } from './components/TabView';
import { usePropertySearch } from './hooks/usePropertySearch';
import { useCommercialAnalysis } from './hooks/useCommercialAnalysis';
import { searchAddresses } from './services/address';
import type { AddressSearchResult } from './services/types';
import {
  loadHistory,
  addHistory,
  removeHistory,
  type HistoryEntry,
} from './utils/searchHistory';

const CommercialAnalysis = lazy(() =>
  import('./components/CommercialAnalysis').then((m) => ({ default: m.CommercialAnalysis })),
);
const CommercialTransactionList = lazy(() =>
  import('./components/CommercialTransactionList').then((m) => ({ default: m.CommercialTransactionList })),
);
// CommercialAuctionList import removed — 공매 탭 1차 출시 제외.
// 컴포넌트 소스는 src/components/CommercialAuctionList.tsx에 남아있음.

// Wrapper to use the commercial analysis hook for comparison
function ComparisonLoader({
  addrA,
  addrB,
}: {
  addrA: AddressSearchResult;
  addrB: AddressSearchResult;
}) {
  const a = useCommercialAnalysis(addrA.roadAddr, addrA.emdNm, addrA.admCd);
  const b = useCommercialAnalysis(addrB.roadAddr, addrB.emdNm, addrB.admCd);

  if (a.loading || b.loading) {
    return (
      <div style={{ padding: 40, textAlign: 'center' }}>
        <span style={{ fontSize: 15, color: '#B0B8C1' }}>두 지역 비교 분석 중...</span>
      </div>
    );
  }
  if (a.error || b.error) {
    return (
      <div style={{ padding: 20, textAlign: 'center', color: '#EF4444', fontSize: 14 }}>
        {a.error || b.error}
      </div>
    );
  }
  if (!a.report || !b.report) return null;

  return (
    <ComparisonView
      reportA={a.report}
      reportB={b.report}
      labelA={addrA.emdNm}
      labelB={addrB.emdNm}
    />
  );
}

export default function App() {
  const { report, loading, error, search, reset } =
    usePropertySearch();
  const [compareMode, setCompareMode] = useState(false);
  const [compareAddrA, setCompareAddrA] = useState<AddressSearchResult | null>(null);
  const [compareAddrB, setCompareAddrB] = useState<AddressSearchResult | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [pendingAddr, setPendingAddr] = useState<AddressSearchResult | null>(null);
  const [prefetching, setPrefetching] = useState(false);

  useEffect(() => {
    setHistory(loadHistory());
  }, []);

  // Prefetch: start heavy API calls in background when user selects address
  const handleAddressSelect = useCallback(
    (addr: AddressSearchResult) => {
      addHistory(addr);
      setHistory(loadHistory());
      setPendingAddr(addr);
      setPrefetching(true);

      // Fire buildCommercialReport in background. Its sub-calls cache
      // results in apiCache + sessionStorage. When CommercialAnalysis
      // renders after 조회 click, useCommercialAnalysis will hit the
      // warm cache and display instantly.
      import('./services/commercial').then(({ buildCommercialReport }) => {
        buildCommercialReport(
          addr.roadAddr,
          addr.emdNm,
          addr.admCd,
          500,
          addr.bdNm,
          addr.sggNm,
        ).finally(() => setPrefetching(false));
      });
    },
    [],
  );

  // Confirm: show report using prefetched data
  const confirmSearch = useCallback(() => {
    if (!pendingAddr) return;
    search(pendingAddr);
    setPendingAddr(null);
  }, [pendingAddr, search]);

  // Direct search (from history/examples) — select + confirm in one step
  const searchDirect = useCallback(
    (addr: AddressSearchResult) => {
      addHistory(addr);
      setHistory(loadHistory());
      search(addr);
      setPendingAddr(null);
    },
    [search],
  );

  const removeFromHistory = useCallback((roadAddr: string) => {
    removeHistory(roadAddr);
    setHistory(loadHistory());
  }, []);

  const handleExampleSearch = async (keyword: string) => {
    try {
      const results = await searchAddresses(keyword);
      if (results.length > 0) {
        searchDirect(results[0]);
      }
    } catch {
      // Silently ignore — user can retry manually
    }
  };

  const handleCompareSelectA = useCallback((addr: AddressSearchResult) => {
    setCompareAddrA(addr);
  }, []);

  const handleCompareSelectB = useCallback((addr: AddressSearchResult) => {
    setCompareAddrB(addr);
  }, []);

  const exitCompareMode = useCallback(() => {
    setCompareMode(false);
    setCompareAddrA(null);
    setCompareAddrB(null);
  }, []);

  return (
    <div style={styles.container}>
      <div style={styles.subtitleBar}>
        <p style={styles.tagline}>이 자리에 창업해도 될까?</p>
      </div>

      {!compareMode ? (
        <div style={styles.searchRow}>
          <div style={{ flex: 1 }}>
            <AddressSearch onSelect={handleAddressSelect} loading={loading} />
          </div>
          <div style={styles.searchBtns}>
            {report ? (
              <Button
                size="medium"
                color="dark"
                variant="weak"
                onClick={() => { reset(); setPendingAddr(null); }}
              >
                새 검색
              </Button>
            ) : (
              <>
                <Button
                  size="medium"
                  color="primary"
                  variant="fill"
                  loading={prefetching}
                  disabled={!pendingAddr && !prefetching}
                  onClick={confirmSearch}
                >
                  조회
                </Button>
                <Button
                  size="medium"
                  color="dark"
                  variant="fill"
                  onClick={() => { reset(); setPendingAddr(null); setCompareMode(true); }}
                >
                  비교
                </Button>
              </>
            )}
          </div>
        </div>
      ) : (
        <div style={styles.compareSection}>
          <div style={styles.compareInputs}>
            <div style={styles.compareInputWrap}>
              <span style={styles.compareLabel}>A 지역</span>
              <AddressSearch onSelect={handleCompareSelectA} loading={false} />
              {compareAddrA && (
                <span style={styles.compareSelected}>{compareAddrA.roadAddr}</span>
              )}
            </div>
            <div style={styles.compareInputWrap}>
              <span style={styles.compareLabel}>B 지역</span>
              <AddressSearch onSelect={handleCompareSelectB} loading={false} />
              {compareAddrB && (
                <span style={styles.compareSelected}>{compareAddrB.roadAddr}</span>
              )}
            </div>
          </div>
          <Button
            size="medium"
            color="dark"
            variant="weak"
            display="full"
            onClick={exitCompareMode}
          >
            비교 종료
          </Button>
        </div>
      )}

      <AnimatePresence>
        {loading && (
          <motion.div
            style={styles.loadingWrap}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <p style={styles.loadingText}>주소 정보 확인 중...</p>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {error && (
          <motion.p
            style={styles.error}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>

      {!report && !loading && !error && (
        <motion.div
          style={styles.empty}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <svg style={styles.emptyIcon} viewBox="0 0 24 24" fill="none" stroke="#B0B8C1" strokeWidth="1.5">
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" />
            <circle cx="12" cy="9" r="2.5" />
          </svg>
          <p style={styles.emptyText}>
            주소를 입력하면 상권을 분석해드립니다
          </p>

          {history.length > 0 && (
            <div style={styles.historySection}>
              <p style={styles.historyTitle}>최근 검색</p>
              {history.map((h) => (
                <div key={h.roadAddr} style={styles.historyRow}>
                  <button
                    style={styles.historyBtn}
                    onClick={() => searchDirect(h.addr)}
                  >
                    <span style={styles.historyAddr}>{h.roadAddr}</span>
                    {h.bdNm && <span style={styles.historyBdNm}>{h.bdNm}</span>}
                  </button>
                  <button
                    style={styles.historyRemove}
                    onClick={() => removeFromHistory(h.roadAddr)}
                    aria-label="기록 삭제"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          <div style={styles.examples}>
            <p style={styles.exampleTitle}>예시 검색어</p>
            {['강남역', '홍대입구', '서울 동작구 상도로 369'].map((ex, i) => (
              <motion.div
                key={ex}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + i * 0.1 }}
              >
                <Button
                  size="medium"
                  color="dark"
                  variant="weak"
                  onClick={() => handleExampleSearch(ex)}
                >
                  {ex}
                </Button>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      <AnimatePresence>
        {!compareMode && report && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <TabView
              tabs={[
                {
                  key: 'commercial',
                  label: '상권',
                  content: (
                    <Suspense fallback={<div style={{ padding: 20, textAlign: 'center', color: '#B0B8C1' }}>상권 분석 중...</div>}>
                      <CommercialAnalysis
                        roadAddr={report.address.roadAddress}
                        dongName={report.address.dong}
                        admCd={report.address.admCd}
                        bdNm={report.address.bdNm}
                        sggNm={report.address.sigungu}
                      />
                    </Suspense>
                  ),
                },
                {
                  key: 'trades',
                  label: '상가거래',
                  content: (
                    <Suspense fallback={<div style={{ padding: 20, textAlign: 'center', color: '#B0B8C1' }}>로딩 중...</div>}>
                      <CommercialTransactionList
                        lawdCd={(report.address.admCd ?? '').substring(0, 5)}
                        emdNm={report.address.dong}
                        jibun={report.address.lnbrMnnm ?? ''}
                      />
                    </Suspense>
                  ),
                },
                // 공매 탭 — 1차 출시 시 제외. 동일 물건의 재공매 회차가 중복 표시되는
                // API 응답 특성 때문에 ltnoPnu 기반 그룹핑 재작업 후 재도입 예정.
              ]}
            />
            <div style={{ height: 40 }} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Comparison results */}
      {compareMode && compareAddrA && compareAddrB && (
        <div style={{ padding: '0 16px' }}>
          <ComparisonLoader addrA={compareAddrA} addrB={compareAddrB} />
          <div style={{ height: 40 }} />
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    minHeight: '100vh',
    backgroundColor: '#F4F4F4',
    fontFamily:
      "-apple-system, BlinkMacSystemFont, 'Pretendard', sans-serif",
  },
  subtitleBar: {
    padding: '8px 24px 0',
    backgroundColor: 'white',
  },
  tagline: {
    margin: 0,
    fontSize: 13,
    color: '#8B95A1',
  },
  searchRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'white',
    paddingRight: 16,
    paddingTop: 8,
    paddingBottom: 12,
    borderBottom: '1px solid #E5E8EB',
  },
  searchBtns: {
    display: 'flex',
    gap: 4,
    flexShrink: 0,
  },
  compareBtn: {
    padding: '12px 14px',
    border: '1px solid #191F28',
    borderRadius: 12,
    backgroundColor: '#191F28',
    color: 'white',
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
    whiteSpace: 'nowrap' as const,
  },
  resetBtn: {
    padding: '12px 14px',
    border: '1px solid #E5E8EB',
    borderRadius: 12,
    backgroundColor: 'white',
    color: '#4E5968',
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
    whiteSpace: 'nowrap' as const,
  },
  compareSection: {
    backgroundColor: 'white',
    padding: '12px 24px 16px',
    borderBottom: '1px solid #E5E8EB',
  },
  compareInputs: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 12,
  },
  compareInputWrap: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 4,
  },
  compareLabel: {
    fontSize: 13,
    fontWeight: 700,
    color: '#191F28',
    paddingLeft: 24,
  },
  compareSelected: {
    fontSize: 12,
    color: '#10B981',
    paddingLeft: 24,
    fontWeight: 500,
  },
  loadingWrap: {
    padding: '24px',
    textAlign: 'center',
  },
  loadingText: {
    fontSize: 13,
    color: '#8B95A1',
    textAlign: 'center',
  },
  error: {
    margin: '24px',
    padding: 16,
    backgroundColor: '#FEF2F2',
    color: '#F44336',
    borderRadius: 16,
    fontSize: 15,
    textAlign: 'center',
  },
  empty: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '60px 24px',
  },
  emptyIcon: {
    width: 48,
    height: 48,
    marginBottom: 8,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 15,
    color: '#8B95A1',
    textAlign: 'center',
    lineHeight: 1.6,
  },
  historySection: {
    marginTop: 28,
    width: '100%',
    maxWidth: 360,
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 6,
  },
  historyTitle: {
    fontSize: 13,
    color: '#B0B8C1',
    marginBottom: 6,
    alignSelf: 'flex-start' as const,
  },
  historyRow: {
    display: 'flex',
    alignItems: 'stretch',
    gap: 4,
  },
  historyBtn: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'flex-start' as const,
    padding: '10px 14px',
    border: '1px solid #E5E8EB',
    borderRadius: 10,
    backgroundColor: 'white',
    cursor: 'pointer',
    textAlign: 'left' as const,
    gap: 2,
  },
  historyAddr: {
    fontSize: 14,
    color: '#191F28',
    fontWeight: 500,
  },
  historyBdNm: {
    fontSize: 11,
    color: '#8B95A1',
  },
  historyRemove: {
    width: 36,
    border: '1px solid #E5E8EB',
    borderRadius: 10,
    backgroundColor: 'white',
    color: '#B0B8C1',
    fontSize: 18,
    cursor: 'pointer',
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
    color: '#B0B8C1',
    marginBottom: 4,
  },
  exampleBtn: {
    padding: '10px 24px',
    border: '1px solid #E5E8EB',
    borderRadius: 10,
    backgroundColor: 'white',
    fontSize: 15,
    color: '#4E5968',
    cursor: 'pointer',
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
  },
};

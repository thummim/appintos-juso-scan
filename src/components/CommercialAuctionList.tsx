import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { fetchOnbidRealEstate } from '../services/api';
import type { OnbidRealEstateItem } from '../services/types';
import { toPyeong } from '../utils/format';

interface Props {
  sido: string;
  sigungu: string;
  emdNm: string;
}

/** Format "202608031400" to "2026.08.03 14:00" */
function formatBidDate(raw: string): string {
  if (!raw || raw.length < 12) return raw || '-';
  return `${raw.slice(0, 4)}.${raw.slice(4, 6)}.${raw.slice(6, 8)} ${raw.slice(8, 10)}:${raw.slice(10, 12)}`;
}

/** Format won amount with 억/만 units */
function formatWon(value: number | string): string {
  const num = typeof value === 'string' ? parseInt(value, 10) : value;
  if (!num || isNaN(num)) return '-';
  if (num >= 100_000_000) {
    const eok = Math.floor(num / 100_000_000);
    const man = Math.floor((num % 100_000_000) / 10_000);
    if (man === 0) return `${eok}억`;
    return `${eok}억 ${man.toLocaleString()}만`;
  }
  if (num >= 10_000) {
    return `${Math.floor(num / 10_000).toLocaleString()}만`;
  }
  return `${num.toLocaleString()}원`;
}

function parseBidPrice(raw: string): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/[^0-9]/g, '');
  return parseInt(cleaned, 10) || 0;
}

export function CommercialAuctionList({ sido, sigungu, emdNm }: Props) {
  const [items, setItems] = useState<OnbidRealEstateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<'all' | 'dong'>('dong');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setItems([]);

    (async () => {
      try {
        const result = await fetchOnbidRealEstate(sido, sigungu);
        if (cancelled) return;
        setItems(result);
      } catch (err) {
        if (cancelled) return;
        if (import.meta.env.DEV) console.error('OnBid2 fetch error:', err);
        setError('공매 정보를 불러올 수 없습니다.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [sido, sigungu]);

  // Keep only commercial/mixed-use buildings — drop 주거용건물, 토지, 산업용
  const commercialOnly = useMemo(
    () =>
      items.filter((it) => {
        const m = it.cltrUsgMclsCtgrNm || '';
        return m === '상가용및업무용건물' || m === '용도복합용건물';
      }),
    [items],
  );

  const filtered = useMemo(() => {
    if (filterMode === 'all' || !emdNm) return commercialOnly;
    return commercialOnly.filter((item) => item.lctnEmdNm?.includes(emdNm));
  }, [commercialOnly, filterMode, emdNm]);

  // Status badge color
  const statusColor = (status: string): React.CSSProperties => {
    if (status?.includes('입찰중')) return { backgroundColor: '#064E3B', color: '#6EE7B7' };
    if (status?.includes('준비')) return { backgroundColor: '#78350F', color: '#FDE68A' };
    return { backgroundColor: '#4E5968', color: '#D1D5DB' };
  };

  if (loading) {
    return (
      <div style={styles.section}>
        <div style={styles.loadingWrap}>
          <div style={styles.spinner} />
          <p style={styles.loadingText}>공매 물건 조회 중...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.section}>
        <p style={styles.errorText}>{error}</p>
      </div>
    );
  }

  return (
    <div style={styles.section}>
      <h3 style={styles.title}>온비드 공매 부동산</h3>
      <p style={styles.subtitle}>
        {sido} {sigungu} 상가·업무용 압류재산 매각 (전자입찰)
      </p>

      {/* Filter toggle */}
      <div style={styles.filterRow}>
        <button
          style={{ ...styles.pill, ...(filterMode === 'dong' ? styles.pillActive : {}) }}
          onClick={() => setFilterMode('dong')}
        >
          {emdNm || '동'} 일치
        </button>
        <button
          style={{ ...styles.pill, ...(filterMode === 'all' ? styles.pillActive : {}) }}
          onClick={() => setFilterMode('all')}
        >
          {sigungu} 전체
        </button>
        <span style={styles.resultCount}>{filtered.length}건</span>
      </div>

      <div style={styles.list}>
        <AnimatePresence mode="popLayout">
          {filtered.map((item, i) => {
            const appraisal = typeof item.apslEvlAmt === 'number' ? item.apslEvlAmt : parseInt(String(item.apslEvlAmt), 10) || 0;
            const minBid = parseBidPrice(item.lowstBidPrcIndctCont);
            const ratio = appraisal > 0 ? Math.round((minBid / appraisal) * 100) : 0;
            const landArea = typeof item.landSqms === 'number' ? item.landSqms : parseFloat(String(item.landSqms)) || 0;
            const bldArea = typeof item.bldSqms === 'number' ? item.bldSqms : parseFloat(String(item.bldSqms)) || 0;

            return (
              <motion.div
                key={`${item.onbidCltrNm}-${item.cltrBidBgngDt}-${i}`}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, delay: Math.min(i * 0.05, 0.5) }}
                style={styles.card}
              >
                {/* Header row */}
                <div style={styles.cardHeader}>
                  <span style={{ ...styles.statusBadge, ...statusColor(item.pbctStatNm) }}>
                    {item.pbctStatNm || '-'}
                  </span>
                  <span style={styles.usageBadge}>
                    {item.cltrUsgSclsCtgrNm || item.cltrUsgMclsCtgrNm || '-'}
                  </span>
                  {item.usbdNft > 0 && (
                    <span style={styles.failBadge}>유찰 {item.usbdNft}회</span>
                  )}
                </div>

                {/* Thumbnail + info */}
                <div style={styles.cardBody}>
                  {item.thnlImgUrlAdr && (
                    <img
                      src={item.thnlImgUrlAdr}
                      alt=""
                      style={styles.thumbnail}
                      onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                    />
                  )}
                  <div style={styles.cardInfo}>
                    <p style={styles.propertyName}>{item.onbidCltrNm}</p>
                    <p style={styles.location}>
                      {item.lctnSdnm} {item.lctnSggnm} {item.lctnEmdNm}
                    </p>
                  </div>
                </div>

                {/* Price info */}
                <div style={styles.priceGrid}>
                  <div style={styles.priceItem}>
                    <span style={styles.priceLabel}>감정가</span>
                    <span style={styles.priceValue}>{formatWon(appraisal)}</span>
                  </div>
                  <div style={styles.priceItem}>
                    <span style={styles.priceLabel}>최저입찰가</span>
                    <span style={styles.priceValueHighlight}>{formatWon(minBid)}</span>
                  </div>
                  <div style={styles.priceItem}>
                    <span style={styles.priceLabel}>감정가 대비</span>
                    <span style={{
                      ...styles.priceValue,
                      color: ratio <= 70 ? '#6EE7B7' : ratio <= 90 ? '#FDE68A' : '#D1D5DB',
                    }}>
                      {ratio}%
                    </span>
                  </div>
                </div>

                {/* Details row */}
                <div style={styles.detailRow}>
                  {landArea > 0 && (
                    <span style={styles.detailChip}>
                      토지 {landArea.toFixed(1)}m² ({toPyeong(landArea)}평)
                    </span>
                  )}
                  {bldArea > 0 && (
                    <span style={styles.detailChip}>
                      건물 {bldArea.toFixed(1)}m² ({toPyeong(bldArea)}평)
                    </span>
                  )}
                  {item.prptDivNm && (
                    <span style={styles.detailChip}>{item.prptDivNm}</span>
                  )}
                </div>

                {/* Bid period */}
                <div style={styles.bidPeriod}>
                  <span style={styles.bidLabel}>입찰기간</span>
                  <span style={styles.bidDates}>
                    {formatBidDate(item.cltrBidBgngDt)} ~ {formatBidDate(item.cltrBidEndDt)}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {filtered.length === 0 && (
          <div style={styles.empty}>
            {items.length > 0
              ? `${emdNm} 지역의 공매 물건이 없습니다. "${sigungu} 전체"로 확인해보세요.`
              : '해당 지역의 공매 물건이 없습니다.'}
          </div>
        )}
      </div>
      <p style={styles.sourceFooter}>
        데이터 출처 · 한국자산관리공사 온비드 공매정보 (data.go.kr)
      </p>
      <p style={styles.disclaimerFooter}>
        공공데이터 원본을 가공 없이 표시합니다. 입찰 참여 전 온비드
        (www.onbid.co.kr)에서 원본 공고문 확인이 필요합니다.
      </p>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  section: {
    margin: '12px 24px 0',
    padding: 24,
    backgroundColor: 'white',
    borderRadius: 16,
    boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
  },
  title: {
    margin: 0,
    fontSize: 17,
    fontWeight: 700,
    color: '#191F28',
  },
  subtitle: {
    margin: '4px 0 0',
    fontSize: 13,
    color: '#B0B8C1',
  },
  loadingWrap: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '40px 0',
    gap: 12,
  },
  spinner: {
    width: 28,
    height: 28,
    border: '3px solid #E5E8EB',
    borderTopColor: '#191F28',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },
  loadingText: {
    fontSize: 14,
    color: '#B0B8C1',
  },
  errorText: {
    padding: '24px 0',
    textAlign: 'center',
    fontSize: 14,
    color: '#DC2626',
  },
  filterRow: {
    display: 'flex',
    gap: 6,
    marginTop: 12,
    alignItems: 'center',
  },
  pill: {
    padding: '6px 12px',
    border: '1px solid #E5E8EB',
    borderRadius: 20,
    backgroundColor: 'white',
    fontSize: 12,
    fontWeight: 500,
    color: '#8B95A1',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'all 0.15s',
  },
  pillActive: {
    backgroundColor: '#F4F4F4',
    color: '#191F28',
    borderColor: '#191F28',
    fontWeight: 600,
  },
  resultCount: {
    marginLeft: 'auto',
    fontSize: 12,
    color: '#B0B8C1',
  },
  list: {
    marginTop: 12,
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  card: {
    padding: 16,
    backgroundColor: '#191F28',
    borderRadius: 14,
    color: '#E5E7EB',
  },
  cardHeader: {
    display: 'flex',
    gap: 6,
    flexWrap: 'wrap',
    marginBottom: 10,
  },
  statusBadge: {
    display: 'inline-block',
    padding: '3px 10px',
    fontSize: 11,
    fontWeight: 700,
    borderRadius: 6,
  },
  usageBadge: {
    display: 'inline-block',
    padding: '3px 10px',
    fontSize: 11,
    fontWeight: 600,
    borderRadius: 6,
    backgroundColor: '#333D4B',
    color: '#D1D5DB',
  },
  failBadge: {
    display: 'inline-block',
    padding: '3px 10px',
    fontSize: 11,
    fontWeight: 600,
    borderRadius: 6,
    backgroundColor: '#7F1D1D',
    color: '#FCA5A5',
  },
  cardBody: {
    display: 'flex',
    gap: 12,
    marginBottom: 12,
  },
  thumbnail: {
    width: 72,
    height: 72,
    borderRadius: 10,
    objectFit: 'cover',
    backgroundColor: '#333D4B',
    flexShrink: 0,
  },
  cardInfo: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    gap: 4,
  },
  propertyName: {
    margin: 0,
    fontSize: 14,
    fontWeight: 600,
    color: '#F9FAFB',
    lineHeight: 1.4,
  },
  location: {
    margin: 0,
    fontSize: 12,
    color: '#9CA3AF',
  },
  priceGrid: {
    display: 'flex',
    gap: 8,
    marginBottom: 10,
  },
  priceItem: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
    padding: '8px 10px',
    backgroundColor: '#333D4B',
    borderRadius: 10,
  },
  priceLabel: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  priceValue: {
    fontSize: 14,
    fontWeight: 700,
    color: '#E5E7EB',
  },
  priceValueHighlight: {
    fontSize: 14,
    fontWeight: 700,
    color: '#60A5FA',
  },
  detailRow: {
    display: 'flex',
    gap: 6,
    flexWrap: 'wrap',
    marginBottom: 10,
  },
  detailChip: {
    padding: '3px 8px',
    fontSize: 11,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.06)',
    color: '#9CA3AF',
  },
  bidPeriod: {
    display: 'flex',
    gap: 8,
    alignItems: 'center',
    padding: '8px 10px',
    backgroundColor: '#333D4B',
    borderRadius: 8,
  },
  bidLabel: {
    fontSize: 11,
    fontWeight: 600,
    color: '#9CA3AF',
    whiteSpace: 'nowrap',
  },
  bidDates: {
    fontSize: 12,
    color: '#D1D5DB',
  },
  empty: {
    padding: '24px 0',
    textAlign: 'center',
    fontSize: 14,
    color: '#B0B8C1',
  },
  sourceFooter: {
    margin: '20px 0 4px',
    fontSize: 11,
    color: '#8B95A1',
    lineHeight: 1.5,
  },
  disclaimerFooter: {
    margin: 0,
    fontSize: 11,
    color: '#B0B8C1',
    lineHeight: 1.6,
  },
};

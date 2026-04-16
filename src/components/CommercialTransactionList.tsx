import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { fetchCommercialTrade } from '../services/api';
import type { MolitCommercialTradeItem } from '../services/types';
import {
  formatPrice,
  toPyeong,
  parsePrice,
  getRecentMonths,
  normalizeJibun,
  formatDealDate,
} from '../utils/format';

interface Props {
  lawdCd: string;
  emdNm: string;
  jibun: string;
}

const PERIOD_OPTIONS = [
  { value: 12, label: '1년' },
  { value: 24, label: '2년' },
  { value: 36, label: '3년' },
  { value: 60, label: '5년' },
];

export function CommercialTransactionList({ lawdCd, emdNm, jibun }: Props) {
  const [items, setItems] = useState<MolitCommercialTradeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [useFilter, setUseFilter] = useState<string>('all');
  const [period, setPeriod] = useState(60);
  const [apiError, setApiError] = useState<string | null>(null);
  const [exactOnly, setExactOnly] = useState(false);

  const targetJibun = useMemo(() => normalizeJibun(jibun), [jibun]);

  // Single pass: test every item's jibun once, cache the boolean in a WeakMap
  const isExactMatch = useMemo(() => {
    const cache = new WeakMap<MolitCommercialTradeItem, boolean>();
    return (item: MolitCommercialTradeItem): boolean => {
      if (!targetJibun) return false;
      const hit = cache.get(item);
      if (hit !== undefined) return hit;
      const j = normalizeJibun(item.jibun);
      const match = j === targetJibun || j.startsWith(`${targetJibun}-`);
      cache.set(item, match);
      return match;
    };
  }, [targetJibun]);

  const exactCount = useMemo(
    () => (targetJibun ? items.filter(isExactMatch).length : 0),
    [items, targetJibun, isExactMatch],
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setItems([]);
    setUseFilter('all');
    setApiError(null);

    const months = getRecentMonths(period);
    // Fetch in batches of 4 to avoid API throttling
    (async () => {
      const all: MolitCommercialTradeItem[] = [];
      let anyFulfilled = false;
      let lastError: string | null = null;
      for (let i = 0; i < months.length; i += 4) {
        if (cancelled) return;
        const batch = months.slice(i, i + 4);
        const results = await Promise.allSettled(
          batch.map((m) => fetchCommercialTrade(lawdCd, m)),
        );
        for (const r of results) {
          if (r.status === 'fulfilled') {
            anyFulfilled = true;
            all.push(...r.value);
          } else {
            lastError = r.reason?.message || String(r.reason);
          }
        }
      }
      if (!anyFulfilled && lastError) {
        if (!cancelled) {
          setApiError(lastError);
          setLoading(false);
        }
        return;
      }
      if (cancelled) return;
      // Dong-level filter — exact jibun match was too strict for landmark searches
      const filtered = emdNm
        ? all.filter((item) => item.umdNm === emdNm)
        : all;
      filtered.sort((a, b) => {
        const da = formatDealDate(a.dealYear, a.dealMonth, a.dealDay, '-');
        const db = formatDealDate(b.dealYear, b.dealMonth, b.dealDay, '-');
        return db.localeCompare(da);
      });
      setItems(filtered);
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [lawdCd, emdNm, period]);

  // Extract unique buildingUse values for filter
  const useGroups = useMemo(() => {
    const groups = new Map<string, number>();
    for (const item of items) {
      const use = item.buildingUse || '기타';
      groups.set(use, (groups.get(use) || 0) + 1);
    }
    return [...groups.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([label, count]) => ({ label, count }));
  }, [items]);

  const filtered = useMemo(() => {
    let list = exactOnly && targetJibun ? items.filter(isExactMatch) : items;
    if (useFilter !== 'all') {
      list = list.filter((it) => (it.buildingUse || '기타') === useFilter);
    }
    return list;
  }, [items, useFilter, exactOnly, targetJibun, isExactMatch]);

  const trendData = useMemo(() => {
    if (items.length < 3) return [];
    const monthly = new Map<string, { total: number; count: number }>();
    for (const item of items) {
      const key = `${item.dealYear}.${item.dealMonth.padStart(2, '0')}`;
      const price = parsePrice(item.dealAmount);
      if (price <= 0) continue;
      const entry = monthly.get(key) || { total: 0, count: 0 };
      entry.total += price;
      entry.count += 1;
      monthly.set(key, entry);
    }
    return [...monthly.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([month, { total, count }]) => ({
        month,
        avg: Math.round(total / count),
      }));
  }, [items]);

  if (loading) {
    return (
      <div style={styles.section}>
        <div style={styles.loadingWrap}>
          <div style={styles.spinner} />
          <p style={styles.loadingText}>상가 거래내역 조회 중...</p>
        </div>
      </div>
    );
  }

  if (apiError) {
    return (
      <div style={styles.section}>
        <h3 style={styles.title}>상가 실거래</h3>
        <div style={styles.errorBox}>
          <p style={styles.errorTitle}>국토부 실거래 API 호출 실패</p>
          <p style={styles.errorDetail}>{apiError}</p>
          <p style={styles.errorHint}>
            data.go.kr 개발계정에서 "국토교통부_상업업무용 부동산 매매 실거래자료" 활용 신청이 필요합니다.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.section}>
      <div style={styles.titleRow}>
        <h3 style={styles.title}>상가 실거래</h3>
        <div style={styles.periodRow}>
          <label style={styles.periodLabel}>조회 기간</label>
          <select
            value={period}
            onChange={(e) => setPeriod(Number(e.target.value))}
            style={styles.periodSelect}
          >
            {PERIOD_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Price trend chart */}
      {trendData.length >= 3 && (
        <div style={styles.chartWrap}>
          <p style={styles.chartLabel}>월별 평균 거래가 추이</p>
          <ResponsiveContainer width="100%" height={160}>
            <AreaChart
              data={trendData}
              margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
            >
              <defs>
                <linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4E5968" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#4E5968" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#F3F4F6"
                vertical={false}
              />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 10, fill: '#9CA3AF' }}
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={{ fontSize: 10, fill: '#9CA3AF' }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) =>
                  v >= 10000 ? `${(v / 10000).toFixed(0)}억` : `${v}만`
                }
                width={48}
              />
              <Tooltip
                formatter={(value) => [formatPrice(Number(value)), '평균가']}
                labelStyle={{ fontSize: 12, color: '#6B7280' }}
                contentStyle={{
                  backgroundColor: '#191F28',
                  border: 'none',
                  borderRadius: 8,
                  fontSize: 13,
                  color: '#fff',
                }}
                itemStyle={{ color: '#fff' }}
              />
              <Area
                type="monotone"
                dataKey="avg"
                stroke="#333D4B"
                strokeWidth={2}
                fill="url(#priceFill)"
                dot={false}
                activeDot={{ r: 4, fill: '#333D4B', stroke: '#fff', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Exact jibun toggle — only when user searched a specific address */}
      {targetJibun && (
        <div style={styles.exactToggleRow}>
          <button
            style={{
              ...styles.exactToggle,
              ...(exactOnly ? styles.exactToggleActive : {}),
            }}
            onClick={() => setExactOnly(!exactOnly)}
          >
            {exactOnly ? '✓ ' : ''}이 건물만 ({exactCount}건)
          </button>
          {!exactOnly && (
            <span style={styles.exactHint}>
              {emdNm} {targetJibun} 전용 보기
            </span>
          )}
        </div>
      )}

      {/* Use filter */}
      {useGroups.length > 1 && (
        <div style={styles.filterRow}>
          <button
            style={{
              ...styles.pill,
              ...(useFilter === 'all' ? styles.pillActive : {}),
            }}
            onClick={() => setUseFilter('all')}
          >
            전체
          </button>
          {useGroups.slice(0, 6).map(({ label, count }) => (
            <button
              key={label}
              style={{
                ...styles.pill,
                ...(useFilter === label ? styles.pillActive : {}),
              }}
              onClick={() => setUseFilter(label)}
            >
              {label} <span style={styles.pillCount}>{count}</span>
            </button>
          ))}
        </div>
      )}

      <div style={styles.resultCount}>{filtered.length}건</div>

      <div style={styles.list}>
        <AnimatePresence mode="popLayout">
          {filtered.map((item, i) => {
            const date = formatDealDate(item.dealYear, item.dealMonth, item.dealDay);
            const amount = parsePrice(item.dealAmount);
            const area = parseFloat(item.buildingAr) || 0;
            const pyeong = toPyeong(area);
            const pyeongNum = parseFloat(pyeong);
            const pricePerPyeong = pyeongNum > 0 ? Math.round(amount / pyeongNum) : 0;
            const cancelled = !!item.cdealDay?.trim();
            const exact = isExactMatch(item);
            return (
              <motion.div
                key={`${date}-${item.floor}-${item.jibun}-${item.dealAmount}-${i}`}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, delay: Math.min(i * 0.04, 0.4) }}
                style={{
                  ...styles.row,
                  ...(exact ? styles.rowExact : {}),
                  ...(cancelled ? styles.rowCancelled : {}),
                }}
              >
                <div style={styles.rowTopLine}>
                  <span style={{ ...styles.badgeBase, ...styles.useBadge }}>
                    {item.buildingUse || '기타'}
                  </span>
                  {item.buildingType && (
                    <span style={{ ...styles.badgeBase, ...styles.typeBadge }}>
                      {item.buildingType}
                    </span>
                  )}
                  {exact && (
                    <span style={{ ...styles.badgeBase, ...styles.matchBadge }}>
                      내 주소
                    </span>
                  )}
                  {cancelled && (
                    <span style={{ ...styles.badgeBase, ...styles.cancelBadge }}>
                      해제
                    </span>
                  )}
                  <span style={styles.dateInline}>{date}</span>
                </div>
                <div style={styles.addrLine}>
                  {item.umdNm} {item.jibun?.trim() || '-'}
                </div>
                <div style={styles.metaLine}>
                  {item.floor}층 · {area.toFixed(1)}m² ({pyeong}평)
                  {item.buildYear && ` · ${item.buildYear}년 준공`}
                </div>
                <div style={styles.priceLine}>
                  <span style={styles.price}>{formatPrice(amount)}</span>
                  {pricePerPyeong > 0 && (
                    <span style={styles.pricePerPyeong}>
                      평당 {formatPrice(pricePerPyeong)}
                    </span>
                  )}
                </div>
                {(item.buyerGbn || item.slerGbn || item.dealingGbn) && (
                  <div style={styles.actorLine}>
                    {item.slerGbn || '매도자'} → {item.buyerGbn || '매수자'}
                    {item.dealingGbn && ` · ${item.dealingGbn}`}
                    {item.landUse && ` · ${item.landUse}`}
                  </div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
        {filtered.length === 0 && (
          <div style={styles.empty}>
            {exactOnly
              ? '이 건물의 상가 거래 내역이 없습니다'
              : '해당 지역의 상가 거래 내역이 없습니다'}
          </div>
        )}
      </div>
      <p style={styles.sourceFooter}>
        데이터 출처 · 국토교통부 상업업무용 부동산 매매 실거래가
      </p>
      <p style={styles.disclaimerFooter}>
        공공데이터 원본을 가공 없이 표시합니다. 신고일 기준 정보이며, 실제
        거래 상황과 다를 수 있습니다.
      </p>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  section: {
    margin: '8px 0 0',
    padding: 20,
    backgroundColor: 'white',
    borderRadius: 16,
    border: '1px solid #E5E8EB',
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
  },
  title: {
    margin: 0,
    fontSize: 17,
    fontWeight: 700,
    color: '#191F28',
  },
  chartWrap: {
    marginTop: 16,
    padding: '12px 0 4px',
    borderRadius: 12,
    backgroundColor: '#F4F4F4',
  },
  chartLabel: {
    margin: '0 0 8px 12px',
    fontSize: 13,
    fontWeight: 600,
    color: '#4E5968',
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
    borderTopColor: '#3182F6',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },
  loadingText: {
    fontSize: 15,
    color: '#B0B8C1',
  },
  filterRow: {
    display: 'flex',
    gap: 6,
    marginTop: 12,
    overflowX: 'auto',
    paddingBottom: 4,
  },
  pill: {
    padding: '6px 12px',
    border: '1px solid #E5E8EB',
    borderRadius: 20,
    backgroundColor: 'white',
    fontSize: 13,
    fontWeight: 500,
    color: '#8B95A1',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'all 0.15s',
    display: 'flex',
    alignItems: 'center',
    gap: 4,
  },
  pillActive: {
    backgroundColor: '#F4F4F4',
    color: '#191F28',
    borderColor: '#191F28',
    fontWeight: 600,
  },
  pillCount: {
    fontSize: 11,
    opacity: 0.6,
  },
  resultCount: {
    marginTop: 10,
    fontSize: 13,
    color: '#B0B8C1',
  },
  list: {
    marginTop: 8,
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  row: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 4,
    padding: '12px 12px',
    borderBottom: '1px solid #F4F4F4',
    borderRadius: 8,
  },
  rowExact: {
    backgroundColor: '#EFF6FF',
    border: '1px solid #3182F6',
    borderBottom: '1px solid #3182F6',
  },
  rowCancelled: {
    opacity: 0.55,
    textDecoration: 'line-through' as const,
  },
  rowTopLine: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap' as const,
  },
  badgeBase: {
    display: 'inline-block',
    padding: '3px 8px',
    fontSize: 11,
    borderRadius: 6,
  },
  useBadge: {
    fontWeight: 600,
    backgroundColor: '#F4F4F4',
    color: '#191F28',
  },
  typeBadge: {
    fontWeight: 500,
    backgroundColor: '#F9FAFB',
    color: '#6B7280',
    border: '1px solid #E5E8EB',
  },
  matchBadge: {
    fontWeight: 700,
    backgroundColor: '#3182F6',
    color: '#FFFFFF',
  },
  cancelBadge: {
    fontWeight: 700,
    backgroundColor: '#FEE2E2',
    color: '#B91C1C',
  },
  dateInline: {
    marginLeft: 'auto',
    fontSize: 11,
    color: '#B0B8C1',
  },
  addrLine: {
    fontSize: 14,
    fontWeight: 700,
    color: '#111827',
    marginTop: 2,
  },
  metaLine: {
    fontSize: 12,
    color: '#6B7280',
  },
  priceLine: {
    display: 'flex',
    alignItems: 'baseline',
    gap: 8,
    marginTop: 2,
  },
  pricePerPyeong: {
    fontSize: 11,
    color: '#8B95A1',
  },
  actorLine: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 2,
  },
  exactToggleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
    flexWrap: 'wrap' as const,
  },
  exactToggle: {
    padding: '7px 14px',
    border: '1px solid #3182F6',
    borderRadius: 20,
    backgroundColor: 'white',
    fontSize: 13,
    fontWeight: 600,
    color: '#3182F6',
    cursor: 'pointer',
  },
  exactToggleActive: {
    backgroundColor: '#3182F6',
    color: 'white',
  },
  exactHint: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  price: {
    fontSize: 15,
    fontWeight: 700,
    color: '#111827',
  },
  empty: {
    padding: '24px 0',
    textAlign: 'center',
    fontSize: 14,
    color: '#9CA3AF',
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
  errorBox: {
    marginTop: 16,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#FEF2F2',
    border: '1px solid #FCA5A5',
  },
  errorTitle: {
    margin: 0,
    fontSize: 14,
    fontWeight: 700,
    color: '#B91C1C',
  },
  errorDetail: {
    margin: '6px 0 0 0',
    fontSize: 12,
    color: '#7F1D1D',
    wordBreak: 'break-all' as const,
  },
  errorHint: {
    margin: '10px 0 0 0',
    fontSize: 12,
    color: '#991B1B',
    lineHeight: 1.5,
  },
  titleRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  periodRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  periodLabel: {
    fontSize: 12,
    fontWeight: 600,
    color: '#6B7280',
  },
  periodSelect: {
    border: '1px solid #E8EBED',
    borderRadius: 10,
    padding: '10px 12px',
    fontSize: 13,
    color: '#191F28',
    backgroundColor: 'white',
    outline: 'none',
    cursor: 'pointer',
  },
};

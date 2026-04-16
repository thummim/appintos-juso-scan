import { useState, useRef, useEffect } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { motion } from 'motion/react';
import { Button, useBottomSheet } from '@toss/tds-mobile';
import { useCommercialAnalysis } from '../hooks/useCommercialAnalysis';
import { fetchStoreListInRadius } from '../services/commercial';
import { CategoryPicker } from './CategoryPicker';
import { CompetitionCard } from './CompetitionCard';
import { PopulationDetail } from './PopulationDetail';
import type { SbizStoreItem } from '../services/types';

const CHART_COLORS = [
  '#333D4B', '#3182F6', '#10B981', '#F59E0B',
  '#EF4444', '#8B5CF6', '#EC4899', '#9CA3AF',
];


interface CommercialAnalysisProps {
  roadAddr: string;
  dongName: string;
  admCd?: string;
  bdNm?: string;
  sggNm?: string;
}

const RADIUS_OPTIONS = [
  { value: 200, label: '200m' },
  { value: 300, label: '300m' },
  { value: 500, label: '500m' },
  { value: 1000, label: '1,000m' },
];

export function CommercialAnalysis({ roadAddr, dongName, admCd, bdNm, sggNm }: CommercialAnalysisProps) {
  const [radius, setRadius] = useState(500);
  const { report, competition, loading, competitionLoading, error, selectCategory } =
    useCommercialAnalysis(roadAddr, dongName, admCd, radius, bdNm, sggNm);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [storeList, setStoreList] = useState<SbizStoreItem[]>([]);
  const [storeListLoading, setStoreListLoading] = useState(false);
  const [showStoreList, setShowStoreList] = useState(false);
  const competitionRef = useRef<HTMLDivElement>(null);
  const { open: openBottomSheet } = useBottomSheet();

  const openPopulationDetail = () => {
    if (!report?.populationData?.length) return;
    openBottomSheet({
      header: '시간대별 유동인구 자세히 보기',
      children: (
        <PopulationDetail
          data={report.populationData}
          dongName={report.populationDongName}
        />
      ),
    });
  };

  const loadStoreList = async () => {
    if (!report?.coordinates || storeList.length > 0) {
      setShowStoreList(true);
      return;
    }
    setStoreListLoading(true);
    try {
      const stores = await fetchStoreListInRadius(
        report.coordinates.lon, report.coordinates.lat, radius,
      );
      setStoreList(stores);
      setShowStoreList(true);
    } catch { /* ignore */ }
    finally { setStoreListLoading(false); }
  };

  // Scroll competition result into view when it loads
  useEffect(() => {
    if (competition && competitionRef.current) {
      competitionRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [competition]);

  const handleCategorySelect = (code: string, name: string, level: 'mcls' | 'scls') => {
    // Toggle off if already selected
    if (selectedCode === code) {
      setSelectedCode(null);
      return;
    }
    setSelectedCode(code);
    selectCategory(code, name, level);
  };

  if (loading) {
    return (
      <div style={styles.section}>
        <div style={styles.loading}>
          <span style={styles.loadingText}>상권 정보 분석 중...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.section}>
        <p style={styles.error}>{error}</p>
      </div>
    );
  }

  if (!report) return null;

  const chartData = report.categoryBreakdown.slice(0, 7);
  const otherCount = report.categoryBreakdown
    .slice(7)
    .reduce((sum, c) => sum + c.count, 0);
  if (otherCount > 0) {
    chartData.push({ code: 'etc', name: '기타', count: otherCount, ratio: otherCount / report.totalStoreCount });
  }

  return (
    <motion.div
      style={styles.section}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
    >
      {/* Radius selector */}
      <div style={styles.radiusRow}>
        <label style={styles.radiusLabel}>분석 반경</label>
        <select
          value={radius}
          onChange={(e) => {
            setRadius(Number(e.target.value));
            setStoreList([]);
            setShowStoreList(false);
            setSelectedCode(null);
          }}
          style={styles.radiusSelect}
        >
          {RADIUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      {/* Header */}
      <h3 style={styles.title}>{report.dongName} 상권</h3>

      {/* Summary */}
      <div style={styles.summary}>
        <div style={styles.statRow}>
          <div style={styles.stat}>
            <span style={styles.statNum}>{report.totalStoreCount.toLocaleString()}</span>
            <span style={styles.statLabel}>개 점포</span>
          </div>
          {report.nearbyZones.length > 0 && (
            <div style={styles.stat}>
              <span style={styles.statNum}>{report.nearbyZones.length}</span>
              <span style={styles.statLabel}>개 상권</span>
            </div>
          )}
        </div>
        {report.nearbyZones.length > 0 && (
          <div style={styles.zoneList}>
            {report.nearbyZones.map((z) => (
              <span key={z.name} style={styles.zonePill}>{z.name}</span>
            ))}
          </div>
        )}
      </div>

      {/* Category distribution */}
      <div style={styles.chartSection}>
        <h4 style={styles.subTitle}>업종 분포</h4>
        <div style={styles.chartRow}>
          <div style={styles.chart}>
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={70}
                  paddingAngle={2}
                >
                  {chartData.map((_entry, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => [
                    `${value}개 (${(((value as number) / report.totalStoreCount) * 100).toFixed(0)}%)`,
                  ]}
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #E5E8EB',
                    fontSize: 13,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div style={styles.legend}>
            {chartData.map((cat, i) => (
              <div key={cat.code} style={styles.legendRow}>
                <span
                  style={{
                    ...styles.legendDot,
                    backgroundColor: CHART_COLORS[i % CHART_COLORS.length],
                  }}
                />
                <span style={styles.legendName}>{cat.name}</span>
                <span style={styles.legendCount}>{cat.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Divider */}
      <div style={styles.divider} />

      {/* Area insights */}
      {report.insights.length > 0 && (
        <div style={styles.insightSection}>
          <h4 style={styles.subTitle}>주변 환경 분석</h4>
          <div style={styles.insightGrid}>
            {report.insights.map((insight, i) => (
              <motion.div
                key={insight.label}
                style={styles.insightCard}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.08, duration: 0.3 }}
              >
                <div style={styles.insightHeader}>
                  <span style={styles.insightLabel}>{insight.label}</span>
                  <span style={{
                    ...styles.insightBadge,
                    backgroundColor: insight.level === 'high' ? '#ECFDF5' : insight.level === 'mid' ? '#FFFBEB' : '#F4F4F4',
                    color: insight.level === 'high' ? '#00C853' : insight.level === 'mid' ? '#FF8A00' : '#B0B8C1',
                  }}>
                    {insight.value}
                  </span>
                </div>
                <span style={styles.insightDetail}>{insight.detail}</span>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Divider */}
      {report.populationData && report.populationData.length > 0 && <div style={styles.divider} />}

      {/* Peak times - real data or estimated */}
      {report.isRealPopulation && report.populationData && report.populationData.length > 0 ? (
        <div style={styles.peakSection}>
          <h4 style={styles.subTitle}>
            시간대별 유동인구
            {report.populationDongName && (
              <span style={styles.popDongLabel}> · {report.populationDongName}</span>
            )}
          </h4>
          {(() => {
            const maxPop = Math.max(...report.populationData!.map((p) => p.population));
            return (
              <div style={styles.peakList}>
                {report.populationData!.map((pt) => {
                  const ratio = maxPop > 0 ? pt.population / maxPop : 0;
                  const level = ratio >= 0.7 ? 'high' : ratio >= 0.4 ? 'mid' : 'low';
                  return (
                    <div key={pt.time} style={styles.peakRow}>
                      <span style={styles.peakTime}>{pt.time}</span>
                      <div style={{ flex: 1 }}>
                        <div style={styles.peakBar}>
                          <div style={{
                            ...styles.peakFill,
                            width: `${Math.max(ratio * 100, 5)}%`,
                            backgroundColor: level === 'high' ? '#10B981' : level === 'mid' ? '#F59E0B' : '#D1D5DB',
                          }} />
                        </div>
                        <div style={styles.popDetail}>
                          <span style={styles.popCount}>
                            약 {pt.population.toLocaleString()}명
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}

          <div style={styles.populationDetailWrap}>
            <Button
              display="full"
              variant="weak"
              color="dark"
              size="large"
              onClick={openPopulationDetail}
            >
              연령·성별 자세히 보기
            </Button>
          </div>

          <span style={styles.disclaimerReal}>
            * 실제 유동인구 데이터 (서울시 제공)
          </span>
        </div>
      ) : null}

      {/* Divider */}
      <div style={styles.divider} />

      {/* Category picker */}
      <CategoryPicker
        selected={selectedCode}
        categories={report.categoryBreakdown}
        onSelect={handleCategorySelect}
      />

      {/* Competition result */}
      <div ref={competitionRef}>
        {competition && (
          <CompetitionCard result={competition} loading={competitionLoading} radius={radius} totalStoreCount={report.totalStoreCount} />
        )}
        {competitionLoading && !competition && (
          <div style={{ marginTop: 16, textAlign: 'center', padding: 20, color: '#B0B8C1', fontSize: 15 }}>
            경쟁 분석 중...
          </div>
        )}
      </div>

      {/* Store list */}
      <div style={styles.divider} />
      {!showStoreList ? (
        <Button
          display="full"
          variant="weak"
          color="dark"
          size="large"
          loading={storeListLoading}
          onClick={loadStoreList}
        >
          주변 업장 목록 보기
        </Button>
      ) : storeList.length > 0 ? (
        <div style={styles.storeListSection}>
          <h4 style={styles.subTitle}>주변 업장 ({storeList.length}개)</h4>
          <div style={styles.storeListGrid}>
            {storeList.slice(0, 100).map((s, i) => (
              <div key={s.bizesId || i} style={styles.storeItem}>
                <span style={styles.storeItemName}>{s.bizesNm}</span>
                <span style={styles.storeItemCat}>{s.indsSclsNm || s.indsMclsNm}</span>
                <span style={styles.storeItemAddr}>{s.rdnmAdr || s.lnoAdr}</span>
              </div>
            ))}
          </div>
          {storeList.length > 100 && (
            <p style={styles.storeListMore}>외 {storeList.length - 100}개</p>
          )}
        </div>
      ) : null}

      <div style={styles.divider} />
      <p style={styles.sourceFooter}>
        데이터 출처 · 소상공인시장진흥공단 · 국토교통부 · 한국자산관리공사 (온비드)
        {report.isRealPopulation && ' · 서울 열린데이터광장'}
      </p>
      <p style={styles.disclaimerFooter}>
        공공데이터 원본을 가공 없이 표시합니다. 상호·주소·거래가의 최신성과
        정확성은 원 제공기관을 따르며, 창업·투자 등 주요 의사결정 시에는
        반드시 원본 확인이 필요합니다.
      </p>
    </motion.div>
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
  loading: {
    padding: 40,
    textAlign: 'center',
  },
  loadingText: {
    fontSize: 15,
    color: '#B0B8C1',
  },
  error: {
    fontSize: 15,
    color: '#F44336',
    textAlign: 'center',
    padding: 20,
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E8EB',
    margin: '20px 0',
  },
  summary: {},
  title: {
    margin: 0,
    fontSize: 17,
    fontWeight: 700,
    color: '#191F28',
  },
  statRow: {
    display: 'flex',
    gap: 20,
    marginTop: 12,
  },
  stat: {
    display: 'flex',
    alignItems: 'baseline',
    gap: 4,
  },
  statNum: {
    fontSize: 24,
    fontWeight: 800,
    color: '#191F28',
  },
  statLabel: {
    fontSize: 15,
    color: '#8B95A1',
  },
  zoneList: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  zonePill: {
    padding: '4px 10px',
    backgroundColor: '#F4F4F4',
    borderRadius: 6,
    fontSize: 11,
    color: '#4E5968',
    fontWeight: 500,
  },
  chartSection: {
    marginTop: 24,
  },
  subTitle: {
    margin: 0,
    fontSize: 15,
    fontWeight: 700,
    color: '#191F28',
  },
  chartRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  chart: {
    width: 160,
    flexShrink: 0,
  },
  legend: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  legendRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: '50%',
    flexShrink: 0,
  },
  legendName: {
    fontSize: 12,
    color: '#4E5968',
    flex: 1,
  },
  legendCount: {
    fontSize: 12,
    fontWeight: 600,
    color: '#191F28',
  },
  insightSection: {
    marginTop: 24,
  },
  insightGrid: {
    marginTop: 10,
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  insightCard: {
    padding: '12px 14px',
    backgroundColor: '#F4F4F4',
    borderRadius: 10,
    border: '1px solid #E5E8EB',
  },
  insightHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  insightLabel: {
    fontSize: 14,
    fontWeight: 600,
    color: '#191F28',
  },
  insightBadge: {
    padding: '2px 8px',
    borderRadius: 6,
    fontSize: 13,
    fontWeight: 700,
  },
  insightDetail: {
    display: 'block',
    marginTop: 4,
    fontSize: 13,
    color: '#8B95A1',
    lineHeight: 1.4,
  },
  peakSection: {
    marginTop: 24,
  },
  peakList: {
    marginTop: 10,
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  peakRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  peakTime: {
    fontSize: 13,
    color: '#8B95A1',
    width: 80,
    flexShrink: 0,
  },
  peakBar: {
    flex: 1,
    height: 6,
    backgroundColor: '#F4F4F4',
    borderRadius: 3,
    overflow: 'hidden',
  },
  peakFill: {
    height: '100%',
    borderRadius: 3,
    transition: 'width 0.4s ease',
  },
  disclaimerReal: {
    display: 'block',
    marginTop: 8,
    fontSize: 11,
    color: '#3182F6',
  },
  popDongLabel: {
    fontSize: 12,
    fontWeight: 400,
    color: '#8B95A1',
    marginLeft: 4,
  },
  populationDetailWrap: {
    marginTop: 16,
  },
  sourceFooter: {
    margin: '16px 0 4px',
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
  popDetail: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    marginTop: 3,
  },
  popCount: {
    fontSize: 12,
    fontWeight: 600,
    color: '#191F28',
  },
  popMeta: {
    fontSize: 11,
    color: '#8B95A1',
  },
  storeListBtn: {
    width: '100%',
    padding: '12px',
    border: '1px solid #E5E8EB',
    borderRadius: 10,
    backgroundColor: 'white',
    fontSize: 15,
    fontWeight: 600,
    color: '#191F28',
    cursor: 'pointer',
  },
  storeListSection: {
    marginTop: 4,
  },
  storeListGrid: {
    marginTop: 10,
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
    maxHeight: 400,
    overflowY: 'auto',
  },
  storeItem: {
    padding: '10px 12px',
    backgroundColor: '#F4F4F4',
    borderRadius: 8,
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
  },
  storeItemName: {
    fontSize: 14,
    fontWeight: 600,
    color: '#191F28',
  },
  storeItemCat: {
    fontSize: 12,
    color: '#4E5968',
  },
  storeItemAddr: {
    fontSize: 11,
    color: '#B0B8C1',
  },
  storeListMore: {
    marginTop: 8,
    fontSize: 13,
    color: '#B0B8C1',
    textAlign: 'center',
  },
  radiusRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  radiusLabel: {
    fontSize: 13,
    fontWeight: 600,
    color: '#8B95A1',
  },
  radiusSelect: {
    border: '1px solid #E5E8EB',
    borderRadius: 10,
    padding: '10px 12px',
    fontSize: 13,
    color: '#191F28',
    backgroundColor: 'white',
    outline: 'none',
    cursor: 'pointer',
  },
};

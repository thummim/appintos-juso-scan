import { useState } from 'react';
import type { PopulationTimeSlot } from '../services/types';

interface Props {
  data: PopulationTimeSlot[];
  dongName?: string;
}

const AGE_LABELS = [
  '10대 미만', '10대', '20대', '30대',
  '40대', '50대', '60대', '70대+',
];

export function PopulationDetail({ data, dongName }: Props) {
  const [selected, setSelected] = useState(0);
  const slot = data[selected];

  if (!slot) return null;

  const femaleRatio = 100 - slot.maleRatio;
  const maleByAge = slot.maleByAge || [0, 0, 0, 0, 0, 0, 0, 0];
  const femaleByAge = slot.femaleByAge || [0, 0, 0, 0, 0, 0, 0, 0];
  const totalByAge = maleByAge.map((m, i) => m + femaleByAge[i]);
  const maxAgeCount = Math.max(...totalByAge, 1);

  return (
    <div style={styles.container}>
      {dongName && (
        <p style={styles.dong}>기준 행정동 · {dongName}</p>
      )}

      {/* Time zone tabs */}
      <div style={styles.tabs}>
        {data.map((pt, i) => (
          <button
            key={pt.time}
            style={{
              ...styles.tab,
              ...(i === selected ? styles.tabActive : {}),
            }}
            onClick={() => setSelected(i)}
          >
            {pt.time.replace(/ \(.*/, '')}
          </button>
        ))}
      </div>

      {/* Headline stats */}
      <div style={styles.headline}>
        <div style={styles.headlineMain}>
          <span style={styles.headlineNumber}>
            {slot.population.toLocaleString()}
          </span>
          <span style={styles.headlineUnit}>명</span>
        </div>
        <p style={styles.headlineTime}>{slot.time}</p>
      </div>

      {/* Gender ratio bar */}
      <div style={styles.genderBlock}>
        <div style={styles.genderBar}>
          <div
            style={{
              ...styles.genderFillMale,
              width: `${slot.maleRatio}%`,
            }}
          />
          <div
            style={{
              ...styles.genderFillFemale,
              width: `${femaleRatio}%`,
            }}
          />
        </div>
        <div style={styles.genderLabels}>
          <span style={styles.genderLabelMale}>
            남 {slot.maleRatio}%
          </span>
          <span style={styles.genderLabelFemale}>
            여 {femaleRatio}%
          </span>
        </div>
      </div>

      {/* Age distribution */}
      <div style={styles.ageBlock}>
        <p style={styles.ageTitle}>연령대별 분포</p>
        <div style={styles.ageList}>
          {AGE_LABELS.map((label, i) => {
            const total = totalByAge[i];
            const ratio = maxAgeCount > 0 ? total / maxAgeCount : 0;
            const pct = slot.population > 0
              ? ((total / slot.population) * 100).toFixed(1)
              : '0.0';
            return (
              <div key={label} style={styles.ageRow}>
                <span style={styles.ageLabel}>{label}</span>
                <div style={styles.ageBarWrap}>
                  <div style={styles.ageBarTrack}>
                    <div
                      style={{
                        ...styles.ageBarFill,
                        width: `${Math.max(ratio * 100, 2)}%`,
                      }}
                    />
                  </div>
                  <div style={styles.ageMetaRow}>
                    <span style={styles.ageCount}>
                      {total.toLocaleString()}명
                    </span>
                    <span style={styles.agePct}>{pct}%</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <p style={styles.source}>
        * 서울 열린데이터광장 생활인구 (해당 날짜 기준)
      </p>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    padding: '0 24px 24px',
  },
  dong: {
    margin: '0 0 12px',
    fontSize: 12,
    color: '#8B95A1',
  },
  tabs: {
    display: 'flex',
    gap: 6,
    overflowX: 'auto' as const,
    paddingBottom: 4,
    marginBottom: 16,
  },
  tab: {
    flexShrink: 0,
    padding: '8px 14px',
    fontSize: 13,
    fontWeight: 500,
    borderRadius: 18,
    border: '1px solid #E5E8EB',
    backgroundColor: 'white',
    color: '#4E5968',
    cursor: 'pointer',
    whiteSpace: 'nowrap' as const,
  },
  tabActive: {
    backgroundColor: '#191F28',
    borderColor: '#191F28',
    color: 'white',
    fontWeight: 700,
  },
  headline: {
    padding: '16px 0 8px',
  },
  headlineMain: {
    display: 'flex',
    alignItems: 'baseline',
    gap: 4,
  },
  headlineNumber: {
    fontSize: 32,
    fontWeight: 900,
    color: '#191F28',
  },
  headlineUnit: {
    fontSize: 18,
    fontWeight: 600,
    color: '#4E5968',
  },
  headlineTime: {
    margin: '4px 0 0',
    fontSize: 13,
    color: '#8B95A1',
  },
  genderBlock: {
    marginTop: 16,
  },
  genderBar: {
    display: 'flex',
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
    backgroundColor: '#F4F4F4',
  },
  genderFillMale: {
    backgroundColor: '#3182F6',
  },
  genderFillFemale: {
    backgroundColor: '#F472B6',
  },
  genderLabels: {
    display: 'flex',
    justifyContent: 'space-between',
    marginTop: 6,
    fontSize: 12,
  },
  genderLabelMale: {
    color: '#3182F6',
    fontWeight: 600,
  },
  genderLabelFemale: {
    color: '#F472B6',
    fontWeight: 600,
  },
  ageBlock: {
    marginTop: 24,
  },
  ageTitle: {
    margin: '0 0 10px',
    fontSize: 13,
    fontWeight: 700,
    color: '#191F28',
  },
  ageList: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 10,
  },
  ageRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  ageLabel: {
    width: 60,
    fontSize: 12,
    color: '#4E5968',
    flexShrink: 0,
  },
  ageBarWrap: {
    flex: 1,
  },
  ageBarTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#F4F4F4',
    overflow: 'hidden',
  },
  ageBarFill: {
    height: '100%',
    backgroundColor: '#3182F6',
    borderRadius: 4,
    transition: 'width 0.3s ease',
  },
  ageMetaRow: {
    display: 'flex',
    justifyContent: 'space-between',
    marginTop: 3,
    fontSize: 11,
  },
  ageCount: {
    color: '#191F28',
    fontWeight: 600,
  },
  agePct: {
    color: '#8B95A1',
  },
  source: {
    margin: '20px 0 0',
    fontSize: 11,
    color: '#B0B8C1',
    textAlign: 'center' as const,
  },
};

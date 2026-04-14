import { useState, useMemo } from 'react';
import type { CategoryCount } from '../services/types';

const MCLS_BY_LCLS: Record<string, { code: string; name: string; level: 'mcls' | 'scls' }[]> = {
  M1: [
    { code: 'M103', name: '법무관련', level: 'mcls' },
    { code: 'M104', name: '회계·세무', level: 'mcls' },
    { code: 'M105', name: '광고', level: 'mcls' },
    { code: 'M106', name: '시장조사', level: 'mcls' },
    { code: 'M107', name: '본사·경영 컨설팅', level: 'mcls' },
    { code: 'M109', name: '기술 서비스', level: 'mcls' },
    { code: 'M112', name: '전문 디자인', level: 'mcls' },
    { code: 'M113', name: '사진 촬영', level: 'mcls' },
  ],
  I2: [
    { code: 'I201', name: '한식', level: 'mcls' },
    { code: 'I202', name: '중식', level: 'mcls' },
    { code: 'I203', name: '일식', level: 'mcls' },
    { code: 'I204', name: '서양식', level: 'mcls' },
    { code: 'I205', name: '동남아시아', level: 'mcls' },
    { code: 'I207', name: '구내식당·뷔페', level: 'mcls' },
    { code: 'I210', name: '기타 간이', level: 'mcls' },
    { code: 'I211', name: '주점', level: 'mcls' },
    { code: 'I212', name: '비알코올(카페)', level: 'mcls' },
    { code: 'I21006', name: '치킨', level: 'scls' },
    { code: 'I21007', name: '분식', level: 'scls' },
    { code: 'I21003', name: '피자', level: 'scls' },
    { code: 'I21004', name: '버거', level: 'scls' },
    { code: 'I21001', name: '제과/베이커리', level: 'scls' },
    { code: 'I20101', name: '한정식/백반', level: 'scls' },
  ],
  G2: [
    { code: 'G204', name: '종합 소매', level: 'mcls' },
    { code: 'G20405', name: '편의점', level: 'scls' },
    { code: 'G20404', name: '슈퍼마켓', level: 'scls' },
    { code: 'G205', name: '식료품 소매', level: 'mcls' },
    { code: 'G208', name: '가전·통신 소매', level: 'mcls' },
    { code: 'G209', name: '섬유·의복·신발 소매', level: 'mcls' },
    { code: 'G215', name: '의약·화장품 소매', level: 'mcls' },
    { code: 'G21501', name: '약국', level: 'scls' },
  ],
  Q1: [
    { code: 'Q101', name: '병원', level: 'mcls' },
    { code: 'Q102', name: '의원', level: 'mcls' },
    { code: 'Q104', name: '기타 보건', level: 'mcls' },
  ],
  S2: [
    { code: 'S201', name: '컴퓨터 수리', level: 'mcls' },
    { code: 'S207', name: '이용·미용', level: 'mcls' },
    { code: 'S20701', name: '미용실', level: 'scls' },
    { code: 'S208', name: '욕탕·신체관리', level: 'mcls' },
    { code: 'S209', name: '세탁', level: 'mcls' },
  ],
  P1: [
    { code: 'P101', name: '일반교과 학원', level: 'mcls' },
    { code: 'P102', name: '외국어 학원', level: 'mcls' },
    { code: 'P103', name: '예술 학원', level: 'mcls' },
    { code: 'P106', name: '미술 학원', level: 'mcls' },
    { code: 'P104', name: '스포츠 교육', level: 'mcls' },
    { code: 'P105', name: '기타 교육', level: 'mcls' },
  ],
  L1: [
    { code: 'L102', name: '부동산 서비스', level: 'mcls' },
  ],
  N1: [
    { code: 'N101', name: '시설관리', level: 'mcls' },
    { code: 'N102', name: '청소·방제', level: 'mcls' },
    { code: 'N104', name: '고용 알선', level: 'mcls' },
    { code: 'N105', name: '여행사·보조', level: 'mcls' },
  ],
  R1: [
    { code: 'R102', name: '도서관·사적지', level: 'mcls' },
    { code: 'R103', name: '스포츠 서비스', level: 'mcls' },
    { code: 'R104', name: '유원지·오락', level: 'mcls' },
  ],
  I1: [
    { code: 'I101', name: '일반 숙박', level: 'mcls' },
    { code: 'I102', name: '기타 숙박', level: 'mcls' },
  ],
};

interface CategoryPickerProps {
  selected: string | null;
  categories: CategoryCount[];
  onSelect: (code: string, name: string, level: 'mcls' | 'scls') => void;
}

export function CategoryPicker({ selected, categories, onSelect }: CategoryPickerProps) {
  const [selectedLcls, setSelectedLcls] = useState<string>('');

  const subCategories = useMemo(() => {
    if (!selectedLcls) return [];
    return MCLS_BY_LCLS[selectedLcls] || [];
  }, [selectedLcls]);

  const handleLclsChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const code = e.target.value;
    setSelectedLcls(code);
  };

  const handleSubChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const code = e.target.value;
    if (!code) return;
    const sub = subCategories.find((s) => s.code === code);
    if (sub) {
      onSelect(sub.code, sub.name, sub.level);
    }
  };

  return (
    <div style={styles.container}>
      <h4 style={styles.title}>업종별 경쟁 분석</h4>
      <p style={styles.subtitle}>업종을 선택하면 반경 500m 경쟁 현황을 분석합니다</p>

      <div style={styles.selectRow}>
        <div style={styles.selectWrap}>
          <label style={styles.label}>대분류</label>
          <select
            style={styles.select}
            value={selectedLcls}
            onChange={handleLclsChange}
          >
            <option value="">업종 선택</option>
            {categories.map((cat) => (
              <option key={cat.code} value={cat.code}>
                {cat.name} ({cat.count.toLocaleString()}개)
              </option>
            ))}
          </select>
        </div>

        {selectedLcls && subCategories.length > 0 && (
          <div style={styles.selectWrap}>
            <label style={styles.label}>세부 업종</label>
            <select
              style={{
                ...styles.select,
                ...(selected ? styles.selectActive : {}),
              }}
              value={selected || ''}
              onChange={handleSubChange}
            >
              <option value="">세부 업종 선택</option>
              {subCategories.map((sub) => (
                <option key={sub.code} value={sub.code}>
                  {sub.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    marginTop: 4,
  },
  title: {
    margin: 0,
    fontSize: 15,
    fontWeight: 700,
    color: '#191F28',
  },
  subtitle: {
    marginTop: 4,
    fontSize: 13,
    color: '#B0B8C1',
  },
  selectRow: {
    marginTop: 12,
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  selectWrap: {
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: 600,
    color: '#8B95A1',
  },
  select: {
    width: '100%',
    padding: '10px 12px',
    border: '1px solid #E5E8EB',
    borderRadius: 10,
    backgroundColor: 'white',
    fontSize: 14,
    color: '#191F28',
    cursor: 'pointer',
  },
  selectActive: {
    borderColor: '#191F28',
    fontWeight: 600,
  },
};

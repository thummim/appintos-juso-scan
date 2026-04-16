import { useState, useMemo } from 'react';
import type { CategoryCount } from '../services/types';
import { MCLS_BY_LCLS } from '../services/categories';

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

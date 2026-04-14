import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { searchAddresses } from '../services/address';
import type { AddressSearchResult } from '../services/types';

interface AddressSearchProps {
  onSelect: (result: AddressSearchResult) => void;
  loading?: boolean;
}

export function AddressSearch({ onSelect, loading }: AddressSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<AddressSearchResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(-1);
  const [searching, setSearching] = useState(false);
  const [noResults, setNoResults] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const doSearch = useCallback(async (keyword: string) => {
    if (keyword.length < 2) {
      setResults([]);
      setIsOpen(false);
      setNoResults(false);
      return;
    }
    setSearching(true);
    setNoResults(false);
    try {
      const res = await searchAddresses(keyword);
      setResults(res);
      setIsOpen(res.length > 0);
      setNoResults(res.length === 0);
      setSelectedIdx(-1);
    } catch {
      setResults([]);
      setIsOpen(false);
      setNoResults(false);
    } finally {
      setSearching(false);
    }
  }, []);

  const handleChange = (value: string) => {
    setQuery(value);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => doSearch(value), 300);
  };

  const handleSelect = (result: AddressSearchResult) => {
    setQuery(result.roadAddr);
    setIsOpen(false);
    setResults([]);
    setNoResults(false);
    onSelect(result);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen || results.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && selectedIdx >= 0) {
      e.preventDefault();
      handleSelect(results[selectedIdx]);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (results.length > 0) {
      handleSelect(results[Math.max(selectedIdx, 0)]);
    } else if (query.trim().length >= 2) {
      doSearch(query.trim());
    }
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <div ref={wrapRef} style={styles.wrapper}>
      <form onSubmit={handleSubmit} style={styles.form}>
        <div style={styles.inputWrap}>
          <svg
            style={styles.icon}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            type="text"
            value={query}
            onChange={(e) => handleChange(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => results.length > 0 && setIsOpen(true)}
            placeholder="주소 또는 지역명을 입력하세요"
            style={styles.input}
            disabled={loading}
          />
          {searching && <span style={styles.spinner}>...</span>}
        </div>
        <button
          type="submit"
          style={styles.button}
          disabled={loading || query.trim().length < 2}
        >
          {loading ? '조회중...' : '조회'}
        </button>
      </form>

      <AnimatePresence>
        {isOpen && results.length > 0 && (
          <motion.div
            style={styles.dropdown}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            {results.map((r, i) => (
              <button
                key={r.bdMgtSn || i}
                style={{
                  ...styles.dropdownItem,
                  backgroundColor: i === selectedIdx ? '#F4F4F4' : 'white',
                }}
                onClick={() => handleSelect(r)}
                onMouseEnter={() => setSelectedIdx(i)}
              >
                <span style={styles.roadAddr}>{r.roadAddr}</span>
                {r.bdNm && <span style={styles.bdNm}>{r.bdNm}</span>}
                <span style={styles.jibunAddr}>{r.jibunAddr}</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {noResults && !searching && (
        <div style={styles.noResults}>검색 결과가 없습니다. 주소를 다시 확인해주세요.</div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  wrapper: {
    position: 'relative',
    padding: '0 24px',
  },
  form: {
    display: 'flex',
    gap: 8,
    paddingTop: 16,
  },
  inputWrap: {
    flex: 1,
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
  },
  icon: {
    position: 'absolute',
    left: 12,
    width: 18,
    height: 18,
    color: '#B0B8C1',
  },
  input: {
    width: '100%',
    padding: '12px 12px 12px 40px',
    borderRadius: 12,
    border: '1px solid #E5E8EB',
    fontSize: 15,
    outline: 'none',
    backgroundColor: '#F4F4F4',
  },
  spinner: {
    position: 'absolute',
    right: 12,
    fontSize: 14,
    color: '#B0B8C1',
  },
  button: {
    padding: '12px 24px',
    borderRadius: 12,
    border: 'none',
    backgroundColor: '#3182F6',
    color: 'white',
    fontSize: 15,
    fontWeight: 600,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  dropdown: {
    position: 'absolute',
    top: 64,
    left: 24,
    right: 24,
    backgroundColor: 'white',
    borderRadius: 16,
    border: '1px solid #E5E8EB',
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
    zIndex: 100,
    overflow: 'hidden',
  },
  dropdownItem: {
    width: '100%',
    padding: '12px 16px',
    border: 'none',
    borderBottom: '1px solid #F4F4F4',
    textAlign: 'left',
    cursor: 'pointer',
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
  },
  roadAddr: {
    fontSize: 15,
    fontWeight: 600,
    color: '#191F28',
  },
  bdNm: {
    fontSize: 13,
    color: '#4E5968',
    fontWeight: 500,
  },
  jibunAddr: {
    fontSize: 11,
    color: '#B0B8C1',
  },
  noResults: {
    padding: '12px 16px',
    fontSize: 13,
    color: '#B0B8C1',
    textAlign: 'center',
  },
};

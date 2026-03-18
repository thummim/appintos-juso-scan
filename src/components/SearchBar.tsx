import { useState } from 'react';

interface SearchBarProps {
  onSearch: (query: string) => void;
  loading?: boolean;
}

export function SearchBar({ onSearch, loading }: SearchBarProps) {
  const [query, setQuery] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) onSearch(query.trim());
  };

  return (
    <form onSubmit={handleSubmit} style={styles.form}>
      <div style={styles.inputWrap}>
        <svg style={styles.icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8" />
          <path d="M21 21l-4.35-4.35" />
        </svg>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="도로명주소를 입력하세요"
          style={styles.input}
          disabled={loading}
        />
      </div>
      <button type="submit" style={styles.button} disabled={loading || !query.trim()}>
        {loading ? '조회중...' : '조회'}
      </button>
    </form>
  );
}

const styles: Record<string, React.CSSProperties> = {
  form: {
    display: 'flex',
    gap: 8,
    padding: '16px 20px',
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
    color: '#9CA3AF',
  },
  input: {
    width: '100%',
    padding: '12px 12px 12px 40px',
    borderRadius: 12,
    border: '1px solid #E5E7EB',
    fontSize: 15,
    outline: 'none',
    backgroundColor: '#F9FAFB',
  },
  button: {
    padding: '12px 20px',
    borderRadius: 12,
    border: 'none',
    backgroundColor: '#2563EB',
    color: 'white',
    fontSize: 15,
    fontWeight: 600,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
};

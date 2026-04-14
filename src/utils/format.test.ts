import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  formatPrice,
  toPyeong,
  parsePrice,
  getRecentMonths,
  normalizeJibun,
  formatDealDate,
} from './format';

describe('formatPrice', () => {
  it('returns "0만" for 0', () => {
    expect(formatPrice(0)).toBe('0만');
  });

  it('returns "500만" for 500', () => {
    expect(formatPrice(500)).toBe('500만');
  });

  it('returns "1억" for exactly 10000', () => {
    expect(formatPrice(10000)).toBe('1억');
  });

  it('returns "7억 8,000만" for 78000', () => {
    expect(formatPrice(78000)).toBe('7억 8,000만');
  });

  it('returns "10억" for 100000', () => {
    expect(formatPrice(100000)).toBe('10억');
  });

  it('returns "1억 5,200만" for 15200', () => {
    expect(formatPrice(15200)).toBe('1억 5,200만');
  });

  it('handles values just under 10000', () => {
    expect(formatPrice(9999)).toBe('9,999만');
  });

  it('handles negative values', () => {
    expect(formatPrice(-500)).toBe('-500만');
  });

  it('returns "1만" for 1', () => {
    expect(formatPrice(1)).toBe('1만');
  });

  it('returns "1,000만" for 1000', () => {
    expect(formatPrice(1000)).toBe('1,000만');
  });
});

describe('toPyeong', () => {
  it('converts 84.97m² to "25.7"', () => {
    expect(toPyeong(84.97)).toBe('25.7');
  });

  it('converts 59.96m² to "18.1"', () => {
    expect(toPyeong(59.96)).toBe('18.1');
  });

  it('converts 0m² to "0.0"', () => {
    expect(toPyeong(0)).toBe('0.0');
  });

  it('converts 33.06m² to "10.0"', () => {
    expect(toPyeong(33.06)).toBe('10.0');
  });

  it('converts large area', () => {
    const result = parseFloat(toPyeong(330));
    expect(result).toBeCloseTo(99.8, 0);
  });
});

describe('parsePrice', () => {
  it('returns 0 for empty string', () => {
    expect(parsePrice('')).toBe(0);
  });

  it('returns 0 for "0"', () => {
    expect(parsePrice('0')).toBe(0);
  });

  it('trims whitespace and parses " 95,000"', () => {
    expect(parsePrice(' 95,000')).toBe(95000);
  });

  it('parses "152,000"', () => {
    expect(parsePrice('152,000')).toBe(152000);
  });

  it('parses "544,240"', () => {
    expect(parsePrice('544,240')).toBe(544240);
  });

  it('returns 0 for non-numeric string', () => {
    expect(parsePrice('abc')).toBe(0);
  });

  it('parses number without commas', () => {
    expect(parsePrice('12345')).toBe(12345);
  });

  it('handles string with only spaces', () => {
    expect(parsePrice('   ')).toBe(0);
  });
});

describe('getRecentMonths', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns correct count of YYYYMM strings', () => {
    vi.setSystemTime(new Date(2026, 3, 1)); // April 2026
    const result = getRecentMonths(3);
    expect(result).toHaveLength(3);
    expect(result[0]).toBe('202604');
    expect(result[1]).toBe('202603');
    expect(result[2]).toBe('202602');
  });

  it('first item is current month', () => {
    vi.setSystemTime(new Date(2026, 0, 15)); // Jan 2026
    const result = getRecentMonths(1);
    expect(result[0]).toBe('202601');
  });

  it('handles year boundary correctly', () => {
    vi.setSystemTime(new Date(2026, 0, 15)); // Jan 2026
    const result = getRecentMonths(3);
    expect(result).toEqual(['202601', '202512', '202511']);
  });

  it('returns empty array for count=0', () => {
    expect(getRecentMonths(0)).toEqual([]);
  });

  it('pads single-digit months with leading zero', () => {
    vi.setSystemTime(new Date(2026, 0, 1)); // January
    const result = getRecentMonths(1);
    expect(result[0]).toBe('202601');
  });

  it('handles count=12 spanning full year', () => {
    vi.setSystemTime(new Date(2026, 5, 1)); // June 2026
    const result = getRecentMonths(12);
    expect(result).toHaveLength(12);
    expect(result[0]).toBe('202606');
    expect(result[11]).toBe('202507');
  });
});

describe('normalizeJibun', () => {
  it('returns empty string for empty input', () => {
    expect(normalizeJibun('')).toBe('');
    expect(normalizeJibun(null)).toBe('');
    expect(normalizeJibun(undefined)).toBe('');
  });

  it('strips leading zeros', () => {
    expect(normalizeJibun('0369')).toBe('369');
    expect(normalizeJibun('00123')).toBe('123');
  });

  it('strips -0 suffix', () => {
    expect(normalizeJibun('369-0')).toBe('369');
    expect(normalizeJibun('511-00')).toBe('511');
  });

  it('preserves meaningful sub-number', () => {
    expect(normalizeJibun('369-12')).toBe('369-12');
    expect(normalizeJibun('465-1')).toBe('465-1');
  });

  it('trims whitespace', () => {
    expect(normalizeJibun('  511  ')).toBe('511');
  });

  it('combines strip + trim', () => {
    expect(normalizeJibun('  0369-0 ')).toBe('369');
  });
});

describe('formatDealDate', () => {
  it('formats with default separator', () => {
    expect(formatDealDate('2026', '4', '1')).toBe('2026.04.01');
  });

  it('accepts custom separator', () => {
    expect(formatDealDate('2026', '4', '1', '-')).toBe('2026-04-01');
  });

  it('pads single-digit months and days', () => {
    expect(formatDealDate('2026', '3', '7')).toBe('2026.03.07');
  });

  it('leaves two-digit parts untouched', () => {
    expect(formatDealDate('2026', '12', '31')).toBe('2026.12.31');
  });
});

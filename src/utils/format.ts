/** Format price in 만원 to readable Korean string */
export function formatPrice(manwon: number): string {
  if (manwon >= 10000) {
    const eok = Math.floor(manwon / 10000);
    const remainder = manwon % 10000;
    if (remainder === 0) return `${eok}억`;
    return `${eok}억 ${remainder.toLocaleString()}만`;
  }
  return `${manwon.toLocaleString()}만`;
}

/** Format area m² to 평 */
export function toPyeong(sqm: number): string {
  return (sqm * 0.3025).toFixed(1);
}

/** Parse comma-separated price string to number */
export function parsePrice(raw: string): number {
  if (!raw) return 0;
  return parseInt(raw.trim().replace(/,/g, ''), 10) || 0;
}

/** Generate recent YYYYMM strings going back `count` months */
export function getRecentMonths(count: number): string[] {
  const months: string[] = [];
  const now = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(
      `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}`,
    );
  }
  return months;
}

/** Normalize a jibun like "0369" / "369-0" → "369" for comparison */
export function normalizeJibun(raw: string | undefined | null): string {
  if (!raw) return '';
  return raw.trim().replace(/^0+/, '').replace(/-0+$/, '');
}

/** Format MOLIT deal date parts as YYYY.MM.DD */
export function formatDealDate(
  year: string,
  month: string,
  day: string,
  sep = '.',
): string {
  return `${year}${sep}${month.padStart(2, '0')}${sep}${day.padStart(2, '0')}`;
}

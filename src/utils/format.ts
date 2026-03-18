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

/** Format transaction type */
export function formatTxType(type: 'sale' | 'jeonse' | 'monthly'): string {
  const map = { sale: '매매', jeonse: '전세', monthly: '월세' };
  return map[type];
}

/** Format change rate with sign */
export function formatChangeRate(rate: number): string {
  const sign = rate > 0 ? '+' : '';
  return `${sign}${rate.toFixed(1)}%`;
}

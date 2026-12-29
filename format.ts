const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Full amount: €1,840,000 */
export const eur = (n: number) => `${n < 0 ? '−' : ''}€${Math.abs(Math.round(n)).toLocaleString('en-GB')}`;
/** Compact amount: €1.84M, €620k */
export function eurShort(n: number): string {
  const a = Math.abs(n), sign = n < 0 ? '−' : '';
  if (a >= 999_500) return `${sign}€${(a / 1e6).toFixed(2)}M`;
  if (a >= 1000) return `${sign}€${Math.round(a / 1000 + 1e-6)}k`;
  return `${sign}€${Math.round(a)}`;
}
export const signed = (n: number) => (n > 0 ? '+' : '') + eurShort(n);
export const pct = (n: number, digits = 0) => `${(n * 100).toFixed(digits)}%`;
/** Chances never read as a flat 0% or 100% unless they are exactly that. */
export const chanceText = (p: number) => (p > 0 && p < 0.005 ? 'under 1%' : p < 1 && p > 0.995 ? 'over 99%' : pct(p));
export const day = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
export const dayYear = (iso: string) => `${day(iso)} ${iso.slice(0, 4)}`;
export const monthYear = (iso: string) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
export const stamp = (iso: string) => `${day(iso)}, ${iso.slice(11, 16)}`;
export const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;

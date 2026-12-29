import type { HistoricDeal } from '../types';
import { accounts } from './accounts';
import { reps, territories } from './company';

/** Deterministic generator (mulberry32): the same seed always yields the same history. */
export function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Booked revenue per quarter, target, and the forecast recorded on day one of the quarter. */
export const quarterPlan = [
  { q: '2025-Q1', booked: 7_100_000, target: 7_400_000, openingForecast: 7_620_000, won: 6, lost: 8 },
  { q: '2025-Q2', booked: 7_900_000, target: 7_800_000, openingForecast: 7_450_000, won: 7, lost: 8 },
  { q: '2025-Q3', booked: 8_200_000, target: 8_500_000, openingForecast: 8_910_000, won: 7, lost: 9 },
  { q: '2025-Q4', booked: 11_900_000, target: 11_600_000, openingForecast: 11_240_000, won: 10, lost: 11 },
  { q: '2026-Q1', booked: 8_400_000, target: 9_100_000, openingForecast: 9_350_000, won: 7, lost: 9 },
  { q: '2026-Q2', booked: 9_300_000, target: 9_200_000, openingForecast: 9_020_000, won: 8, lost: 9 },
  { q: '2026-Q3', booked: 10_200_000, target: 10_400_000, openingForecast: 10_880_000, won: 9, lost: 9 },
];

const reasons = ['Chose a competitor', 'No budget', 'No decision', 'Chose a competitor', 'Price', 'Missing feature', 'No decision'];

function build(): HistoricDeal[] {
  const rnd = seeded(4217);
  const customers = accounts.filter((a) => a.products.length > 0);
  const all = ['core', 'ledger', 'flow', 'edge', 'sight', 'sentry', 'decide', 'docs'];
  const out: HistoricDeal[] = [];
  let n = 0;
  for (const p of quarterPlan) {
    const [y, qn] = [Number(p.q.slice(0, 4)), Number(p.q.slice(6))];
    const weights = Array.from({ length: p.won }, () => 0.55 + rnd() * 1.1);
    const sum = weights.reduce((a, b) => a + b, 0);
    const values = weights.map((w) => Math.round((w / sum) * p.booked / 10_000) * 10_000);
    values[0] += p.booked - values.reduce((a, b) => a + b, 0); // the quarter always adds up exactly
    for (let i = 0; i < p.won + p.lost; i++) {
      const won = i < p.won;
      const pool = won ? customers : accounts;
      const a = pool[(n * 5 + Math.floor(rnd() * 3)) % pool.length];
      const options = won ? a.products : all; // a win is always a product the account now uses
      const days = Math.round((won ? 105 : 125) + rnd() * 85);
      const closed = new Date(Date.UTC(y, (qn - 1) * 3, 8 + Math.floor(rnd() * 80)));
      const share = [0.12, 0.22, 0.21, 0.3, 0.15].map((s) => s * (0.7 + rnd() * 0.6));
      const total = share.reduce((x, s) => x + s, 0);
      const territoryReps = reps.filter((r) => r.territory === a.territory);
      out.push({
        id: `H-${String(++n).padStart(3, '0')}`, accountId: a.id, territory: a.territory, productId: options[Math.floor(rnd() * options.length)],
        ownerId: territoryReps[n % territoryReps.length]?.id ?? territories[0].ownerId,
        value: won ? values[i] : Math.round((350 + rnd() * 1300) / 10) * 10_000, won,
        created: new Date(closed.getTime() - days * 86_400_000).toISOString().slice(0, 10), closed: closed.toISOString().slice(0, 10),
        reason: won ? 'Won' : reasons[Math.floor(rnd() * reasons.length)], kind: rnd() > 0.45 ? 'Expansion' : 'New business',
        touches: { Email: Math.round(8 + rnd() * 18), Call: Math.round((won ? 4 : 3) + rnd() * 7), Meeting: Math.round((won ? 2.6 : 1.4) + rnd() * 5) },
        stageDays: { qualification: Math.round(days * share[0] / total), discovery: Math.round(days * share[1] / total), proposal: Math.round(days * share[2] / total), negotiation: Math.round(days * share[3] / total), contract: Math.round(days * share[4] / total) },
      });
    }
  }
  return out;
}
export const history = build();

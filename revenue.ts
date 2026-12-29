import type { Deal, HistoricDeal, Quarter } from '../types';
import { daysBetween, quarterOf, shiftQuarter } from './dates';
import { isOpen } from './pipeline';

export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
export const weighted = (d: Pick<Deal, 'value' | 'probability'>) => d.value * d.probability;

export interface RevenueSummary {
  target: number; closed: number; open: number; weighted: number; forecast: number; gap: number;
  coverage: number | null; low: number; high: number; openCount: number;
}

/**
 * forecast = closed + Σ(value × probability) for open deals closing in the quarter.
 * The range is the 80% interval of that sum if every deal closes independently: ±1.2816 standard deviations,
 * clipped to what is possible (nothing more closes, everything closes).
 */
export function summarise(deals: Deal[], quarter: Quarter, target: number): RevenueSummary {
  const inQ = deals.filter((d) => quarterOf(d.closeDate) === quarter);
  const openDeals = inQ.filter(isOpen);
  const closed = sum(inQ.filter((d) => d.stage === 'won').map((d) => d.value));
  const open = sum(openDeals.map((d) => d.value));
  const w = sum(openDeals.map(weighted));
  const sd = Math.sqrt(sum(openDeals.map((d) => d.value ** 2 * d.probability * (1 - d.probability))));
  const forecast = closed + w;
  const remaining = target - closed;
  return {
    target, closed, open, weighted: w, forecast, gap: target - forecast, openCount: openDeals.length,
    coverage: remaining > 0 ? open / remaining : null,
    low: Math.max(closed, forecast - 1.2816 * sd), high: Math.min(closed + open, forecast + 1.2816 * sd),
  };
}

export interface ClosedRecord { accountId: string; productIds: string[]; ownerId: string | null; value: number; created: string; closed: string; won: boolean; reason: string; kind: string }

/** One list of closed business: history plus everything closed in the live pipeline. */
export function closedRecords(history: HistoricDeal[], deals: Deal[]): ClosedRecord[] {
  return [
    ...history.map((h) => ({ accountId: h.accountId, productIds: [h.productId], ownerId: h.ownerId, value: h.value, created: h.created, closed: h.closed, won: h.won, reason: h.reason, kind: h.kind })),
    ...deals.filter((d) => !isOpen(d)).map((d) => ({ accountId: d.accountId, productIds: d.products, ownerId: d.ownerId, value: d.value, created: d.created, closed: d.closedAt ?? d.closeDate, won: d.stage === 'won', reason: d.lostReason ?? 'Won', kind: d.kind })),
  ];
}

export interface Performance { winRate: number; avgDeal: number; cycle: number; won: number; lost: number; revenue: number }

/** Win rate by count, average won value and average days from creation to signature. */
export function performance(records: ClosedRecord[]): Performance {
  const won = records.filter((r) => r.won), lost = records.length - won.length;
  return {
    won: won.length, lost, revenue: sum(won.map((r) => r.value)),
    winRate: records.length ? won.length / records.length : 0,
    avgDeal: won.length ? sum(won.map((r) => r.value)) / won.length : 0,
    cycle: won.length ? sum(won.map((r) => daysBetween(r.created, r.closed))) / won.length : 0,
  };
}

/** Records closed in the four quarters ending with `quarter`. */
export function trailingYear(records: ClosedRecord[], quarter: Quarter): ClosedRecord[] {
  const qs = [0, -1, -2, -3].map((n) => shiftQuarter(quarter, n));
  return records.filter((r) => qs.includes(quarterOf(r.closed)));
}

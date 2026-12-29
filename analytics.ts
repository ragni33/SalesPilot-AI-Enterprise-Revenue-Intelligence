import type { Deal, HistoricDeal, OpenStage } from '../types';
import { history, quarterPlan } from '../data/history';
import { daysSince, quarterOf } from './dates';
import { isOpen, OPEN_STAGES, STAGE_LABEL, STAGE_LIMIT } from './pipeline';
import { closedRecords, performance, sum } from './revenue';
import type { ClosedRecord } from './revenue';

export interface Filter { territory: string; product: string }
type Has = { accountId: string; productIds?: string[]; products?: string[]; productId?: string };
export const matches = (f: Filter, territoryOf: (accountId: string) => string) => (r: Has) =>
  (f.territory === 'all' || territoryOf(r.accountId) === f.territory) &&
  (f.product === 'all' || (r.productIds ?? r.products ?? [r.productId]).includes(f.product));

export const quarters = (current: string) => [...quarterPlan.map((p) => p.q), current];

export function revenueByQuarter(records: ClosedRecord[], qs: string[]) {
  return qs.map((q) => ({ q, revenue: sum(records.filter((r) => r.won && quarterOf(r.closed) === q).map((r) => r.value)) }));
}

/** Share of opportunities that reached each stage. Lost deals stop at the last stage with recorded time. */
export function funnel(hist: HistoricDeal[], deals: Deal[]) {
  const reached = (h: HistoricDeal) => (h.won ? 5 : { 'No budget': 1, 'Missing feature': 2, 'No decision': 2, Price: 3, 'Chose a competitor': 3 }[h.reason] ?? 1);
  const open = deals.map((d) => (d.stage === 'won' ? 5 : d.stage === 'lost' ? 2 : OPEN_STAGES.indexOf(d.stage as OpenStage)));
  const all = [...hist.map(reached), ...open];
  return [...OPEN_STAGES.map((s, i) => ({ label: STAGE_LABEL[s], count: all.filter((r) => r >= i).length })), { label: 'Closed won', count: all.filter((r) => r >= 5).length }];
}

/** Average days per stage: closed history against the deals sitting there now. */
export function bottlenecks(hist: HistoricDeal[], deals: Deal[]) {
  return OPEN_STAGES.map((s) => {
    const now = deals.filter((d) => d.stage === s).map((d) => daysSince(d.stageEntered));
    return { stage: s, label: STAGE_LABEL[s], usual: hist.length ? sum(hist.map((h) => h.stageDays[s])) / hist.length : 0, now: now.length ? sum(now) / now.length : 0, count: now.length, limit: STAGE_LIMIT[s] };
  });
}

/** Win rate for deals with few, some and many touches per channel. */
export function activityEffect(hist: HistoricDeal[]) {
  const bands: Record<'Email' | 'Call' | 'Meeting', [number, number]> = { Email: [14, 20], Call: [6, 9], Meeting: [4, 6] };
  return (Object.keys(bands) as ('Email' | 'Call' | 'Meeting')[]).map((channel) => {
    const [a, b] = bands[channel];
    const group = (test: (n: number) => boolean) => { const g = hist.filter((h) => test(h.touches[channel])); return { n: g.length, rate: g.length ? g.filter((h) => h.won).length / g.length : 0 }; };
    return { channel, cells: [{ label: `Under ${a}`, ...group((n) => n < a) }, { label: `${a} to ${b}`, ...group((n) => n >= a && n <= b) }, { label: `Over ${b}`, ...group((n) => n > b) }] };
  });
}

export const allClosed = (deals: Deal[]) => closedRecords(history, deals);
export { performance, isOpen };
export { history, quarterPlan };

export const toCsv = (rows: (string | number)[][]) =>
  rows.map((r) => r.map((c) => { const s = String(c); const safe = /^[=+@]/.test(s) ? `'${s}` : s; return /[",\n;]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe; }).join(',')).join('\r\n');

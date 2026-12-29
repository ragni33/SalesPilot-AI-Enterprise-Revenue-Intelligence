import type { Deal, DealOverride, OpenStage, Quarter, Scenario } from '../types';
import { isOpen, OPEN_STAGES } from './pipeline';
import { sum, summarise, weighted } from './revenue';
import { quarterOf } from './dates';

const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));

export const flatConversion = () => Object.fromEntries(OPEN_STAGES.map((s) => [s, 1])) as Record<OpenStage, number>;
export const newScenario = (quarter: Quarter, target: number, name = 'Working scenario'): Scenario => ({
  id: 'working', name, quarter, target, conversion: flatConversion(), bestLift: 0.25, worstDrop: 0.35, overrides: {},
});

export interface Steps { value?: boolean; date?: boolean; probability?: boolean; conversion?: boolean }
const ALL: Steps = { value: true, date: true, probability: true, conversion: true };

/** Applies overrides, then the stage conversion multiplier. Never mutates the pipeline. */
export function applyScenario(deals: Deal[], s: Scenario, steps: Steps = ALL): Deal[] {
  return deals.flatMap((d) => {
    if (!isOpen(d)) return [d];
    const o: DealOverride = s.overrides[d.id] ?? {};
    if (o.excluded && steps.probability) return [{ ...d, probability: 0 }];
    const p = steps.probability ? o.probability ?? d.probability : d.probability;
    return [{
      ...d,
      value: steps.value ? o.value ?? d.value : d.value,
      closeDate: steps.date ? o.closeDate ?? d.closeDate : d.closeDate,
      probability: clamp(steps.conversion ? p * s.conversion[d.stage as OpenStage] : p),
    }];
  });
}

export interface ScenarioResult {
  expected: ReturnType<typeof summarise>; best: number; worst: number;
  baseline: ReturnType<typeof summarise>; drivers: { label: string; delta: number }[];
}

export function runScenario(deals: Deal[], s: Scenario, baselineTarget: number): ScenarioResult {
  const applied = applyScenario(deals, s);
  const expected = summarise(applied, s.quarter, s.target);
  const inQ = applied.filter((d) => isOpen(d) && quarterOf(d.closeDate) === s.quarter);
  const at = (f: number) => expected.closed + sum(inQ.map((d) => d.value * clamp(d.probability * f)));
  // Attribute the change step by step, so the drivers always add up to the total difference.
  const seq: [string, Steps][] = [
    ['Deal values', { value: true }], ['Closing dates', { value: true, date: true }],
    ['Probabilities', { value: true, date: true, probability: true }], ['Stage conversion', ALL],
  ];
  const baseline = summarise(deals, s.quarter, baselineTarget);
  let last = baseline.forecast;
  const drivers = seq.map(([label, steps]) => {
    const f = summarise(applyScenario(deals, s, steps), s.quarter, s.target).forecast;
    const delta = f - last; last = f;
    return { label, delta };
  });
  return { expected, baseline, drivers, best: at(1 + s.bestLift), worst: at(1 - s.worstDrop) };
}

export interface Outcome { revenue: number; p: number }

/**
 * Exact probability distribution of quarter revenue under independent deals, by convolution.
 * No random sampling: the same inputs always give the same curve.
 */
export function outcomeDistribution(deals: Deal[], quarter: Quarter, bin = 10_000): Outcome[] {
  const inQ = deals.filter((d) => quarterOf(d.closeDate) === quarter);
  const base = sum(inQ.filter((d) => d.stage === 'won').map((d) => d.value));
  let dist = [1];
  for (const d of inQ.filter(isOpen)) {
    const k = Math.round(d.value / bin);
    const next = new Array<number>(dist.length + k).fill(0);
    dist.forEach((p, i) => { next[i] += p * (1 - d.probability); next[i + k] += p * d.probability; });
    dist = next;
  }
  return dist.map((p, i) => ({ revenue: base + i * bin, p }));
}
export const chanceOfReaching = (dist: Outcome[], amount: number) => sum(dist.filter((o) => o.revenue >= amount - 1e-6).map((o) => o.p));
export const percentile = (dist: Outcome[], q: number) => {
  let acc = 0;
  for (const o of dist) { acc += o.p; if (acc >= q - 1e-12) return o.revenue; }
  return dist[dist.length - 1]?.revenue ?? 0;
};
/** Groups the exact distribution into a readable number of columns. */
export function histogram(dist: Outcome[], columns = 32): { from: number; to: number; p: number }[] {
  const lo = dist[0].revenue, hi = dist[dist.length - 1].revenue;
  const width = Math.max(1, (hi - lo) / columns);
  const out = Array.from({ length: columns }, (_, i) => ({ from: lo + i * width, to: lo + (i + 1) * width, p: 0 }));
  dist.forEach((o) => { out[Math.min(columns - 1, Math.floor((o.revenue - lo) / width))].p += o.p; });
  return out;
}

export interface Sensitivity { deal: Deal; down: number; up: number; slip: number }
/** Effect on the forecast if one deal's probability moves by `points`, or if it slips out of the quarter. */
export function sensitivity(deals: Deal[], quarter: Quarter, points = 0.15): Sensitivity[] {
  return deals.filter((d) => isOpen(d) && quarterOf(d.closeDate) === quarter).map((deal) => ({
    deal,
    down: deal.value * (clamp(deal.probability - points) - deal.probability),
    up: deal.value * (clamp(deal.probability + points) - deal.probability),
    slip: -weighted(deal),
  })).sort((a, b) => (b.up - b.down) - (a.up - a.down));
}

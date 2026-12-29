import { describe, expect, it } from 'vitest';
import { applyScenario, chanceOfReaching, histogram, newScenario, outcomeDistribution, runScenario, sensitivity } from '../src/domain/scenario';
import { sum, summarise } from '../src/domain/revenue';
import { fresh, simple } from './helpers';

const Q = '2026-Q4', T = 14_280_000, deals = fresh().deals;

describe('scenario calculations', () => {
  it('changes nothing when nothing is changed', () => {
    const r = runScenario(deals, newScenario(Q, T), T);
    expect(r.expected.forecast).toBeCloseTo(summarise(deals, Q, T).forecast);
    r.drivers.forEach((d) => expect(d.delta).toBeCloseTo(0));
  });

  it('never changes the pipeline it reads', () => {
    const before = structuredClone(deals);
    applyScenario(deals, { ...newScenario(Q, T), overrides: { 'D-101': { value: 1, probability: 0 } } });
    expect(deals).toEqual(before);
  });

  it('drivers add up to the full difference', () => {
    const s = { ...newScenario(Q, T), overrides: { 'D-101': { probability: 0.5 }, 'D-102': { closeDate: '2027-02-01' }, 'D-103': { value: 2_000_000 }, 'D-104': { excluded: true } } };
    s.conversion.negotiation = 0.8;
    const r = runScenario(deals, s, T);
    expect(sum(r.drivers.map((d) => d.delta))).toBeCloseTo(r.expected.forecast - r.baseline.forecast);
  });

  it('orders worst, expected and best case', () => {
    const r = runScenario(deals, newScenario(Q, T), T);
    expect(r.worst).toBeLessThan(r.expected.forecast);
    expect(r.best).toBeGreaterThan(r.expected.forecast);
  });

  it('never lets a probability exceed 100 percent', () => {
    const s = newScenario(Q, T); s.conversion.contract = 1.5;
    expect(Math.max(...applyScenario(deals, s).map((d) => d.probability))).toBeLessThanOrEqual(1);
  });
});

describe('outcome distribution', () => {
  it('matches two deals worked out by hand', () => {
    const d = outcomeDistribution([simple({ value: 100_000, probability: 0.5 }), simple({ value: 200_000, probability: 0.4 })], Q);
    expect(chanceOfReaching(d, 300_000)).toBeCloseTo(0.2);
    expect(chanceOfReaching(d, 200_000)).toBeCloseTo(0.4);
    expect(chanceOfReaching(d, 100_000)).toBeCloseTo(0.7);
  });

  it('sums to one and has the forecast as its mean', () => {
    const d = outcomeDistribution(deals, Q);
    expect(sum(d.map((o) => o.p))).toBeCloseTo(1);
    expect(sum(d.map((o) => o.p * o.revenue))).toBeCloseTo(summarise(deals, Q, T).forecast, 0);
    expect(sum(histogram(d).map((b) => b.p))).toBeCloseTo(1);
  });

  it('sensitivity equals 15 points of deal value', () => {
    const s = sensitivity(deals, Q).find((x) => x.deal.id === 'D-102')!;
    expect(s.up).toBeCloseTo(2_150_000 * 0.15);
    expect(s.slip).toBeCloseTo(-2_150_000 * 0.6);
  });
});

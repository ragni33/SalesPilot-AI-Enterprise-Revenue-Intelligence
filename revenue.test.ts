import { describe, expect, it } from 'vitest';
import { summarise, performance, weighted } from '../src/domain/revenue';
import { fresh, simple } from './helpers';

describe('weighted pipeline', () => {
  it('multiplies value by probability', () => expect(weighted({ value: 200_000, probability: 0.35 })).toBeCloseTo(70_000));

  it('matches a quarter worked out by hand', () => {
    const s = summarise([simple({ value: 1_000_000, probability: 0.5 }), simple({ value: 400_000, probability: 0.25 }), simple({ stage: 'won', value: 300_000, probability: 1 })], '2026-Q4', 2_000_000);
    expect(s.closed).toBe(300_000);
    expect(s.weighted).toBe(600_000);
    expect(s.forecast).toBe(900_000);
    expect(s.gap).toBe(1_100_000);
    expect(s.coverage).toBeCloseTo(1_400_000 / 1_700_000);
  });

  it('ignores lost deals and other quarters', () => {
    const s = summarise([simple({ stage: 'lost', probability: 0 }), simple({ closeDate: '2027-01-01' })], '2026-Q4', 1);
    expect(s.forecast).toBe(0);
  });

  it('keeps the range within what is possible', () => {
    const s = summarise(fresh().deals, '2026-Q4', 14_280_000);
    expect(s.low).toBeGreaterThanOrEqual(s.closed);
    expect(s.high).toBeLessThanOrEqual(s.closed + s.open);
    expect(s.low).toBeLessThan(s.forecast);
    expect(s.high).toBeGreaterThan(s.forecast);
  });

  it('reports no coverage once the target is met', () => expect(summarise([simple({ stage: 'won', value: 10 })], '2026-Q4', 5).coverage).toBeNull());
  it('handles an empty period', () => expect(performance([])).toEqual({ won: 0, lost: 0, revenue: 0, winRate: 0, avgDeal: 0, cycle: 0 }));
});

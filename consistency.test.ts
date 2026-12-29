import { describe, expect, it } from 'vitest';
import { accounts } from '../src/data/accounts';
import { communications } from '../src/data/communications';
import { products, reps, territories, TODAY } from '../src/data/company';
import { history, quarterPlan } from '../src/data/history';
import { quarterOf } from '../src/domain/dates';
import { isOpen } from '../src/domain/pipeline';
import { sum, summarise } from '../src/domain/revenue';
import { runScenario, newScenario } from '../src/domain/scenario';
import { totalTarget } from '../src/state/reducer';
import { fresh } from './helpers';

const s = fresh(), terr = (id: string) => accounts.find((a) => a.id === id)!.territory;

describe('forecast consistency', () => {
  it('territory forecasts and targets add up to the company figures', () => {
    const all = summarise(s.deals, '2026-Q4', totalTarget(s.settings));
    const parts = territories.map((t) => summarise(s.deals.filter((d) => terr(d.accountId) === t.id), '2026-Q4', s.settings.territoryTargets[t.id]));
    for (const k of ['closed', 'weighted', 'forecast', 'target', 'gap'] as const) expect(sum(parts.map((p) => p[k]))).toBeCloseTo(all[k]);
  });
  it('command center and simulator agree', () => expect(runScenario(s.deals, newScenario('2026-Q4', 14_280_000), 14_280_000).expected.forecast).toBeCloseTo(summarise(s.deals, '2026-Q4', 14_280_000).forecast));
  it('stays at the documented starting values', () => {
    const x = summarise(s.deals, '2026-Q4', totalTarget(s.settings));
    expect([x.target, x.closed, Math.round(x.weighted), Math.round(x.forecast)]).toEqual([14_280_000, 5_090_000, 8_108_500, 13_198_500]);
  });
});

describe('synthetic dataset', () => {
  it('has unique ids', () => { for (const list of [s.deals, accounts, s.people, communications, history]) expect(new Set(list.map((x) => x.id)).size).toBe(list.length); });
  it('has no broken references', () => {
    s.deals.forEach((d) => { expect(accounts.some((a) => a.id === d.accountId)).toBe(true); expect(d.ownerId === null || reps.some((r) => r.id === d.ownerId)).toBe(true); d.products.forEach((p) => expect(products.some((x) => x.id === p)).toBe(true)); d.objections.forEach((o) => expect(s.people.find((p) => p.id === o.raisedBy)?.accountId).toBe(d.accountId)); });
    communications.forEach((c) => { expect(s.people.find((p) => p.id === c.stakeholderId)?.accountId).toBe(c.accountId); if (c.dealId) expect(s.deals.find((d) => d.id === c.dealId)?.accountId).toBe(c.accountId); expect(c.date <= TODAY).toBe(true); });
  });
  it('has dates in a sensible order', () => s.deals.forEach((d) => { expect(d.created <= d.stageEntered).toBe(true); expect(d.lastActivity <= TODAY).toBe(true); if (isOpen(d)) expect(d.closeDate > TODAY).toBe(true); }));
  it('owners work in the territory of their account', () => s.deals.forEach((d) => { if (d.ownerId) expect(reps.find((r) => r.id === d.ownerId)!.territory).toBe(terr(d.accountId)); }));
  it('closed history adds up to the booked revenue of each quarter', () => quarterPlan.forEach((p) => expect(sum(history.filter((h) => h.won && quarterOf(h.closed) === p.q).map((h) => h.value))).toBe(p.booked)));
  it('covers all six industries and uses reserved example addresses', () => { expect(new Set(accounts.map((a) => a.industry)).size).toBe(6); s.people.forEach((p) => expect(p.email).toMatch(/^[a-z.-]+@[a-z]+\.example$/)); });
});

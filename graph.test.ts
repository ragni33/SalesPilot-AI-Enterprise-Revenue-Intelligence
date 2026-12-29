import { describe, expect, it } from 'vitest';
import { accounts } from '../src/data/accounts';
import { buildFocus, buildOverview, connected, filterAccounts } from '../src/graph/build';
import { focusLayout, overviewLayout } from '../src/graph/layout';
import { fresh, input } from './helpers';

const x = input(fresh()), all = { territory: 'all', minValue: 0, search: '', onlyRisk: false, crossSell: true };

describe('account relationship filtering', () => {
  it('keeps only accounts in the territory', () => expect(filterAccounts(accounts, 'FR').map((a) => a.id).sort()).toEqual(['ardelin', 'corvelle', 'varenne']));
  it('shows only deals that belong to visible accounts', () => {
    const g = buildOverview(x, { ...all, territory: 'NL' }), ids = new Set(g.nodes.filter((n) => n.kind === 'account').map((n) => n.ref));
    g.nodes.filter((n) => n.kind === 'deal').forEach((n) => expect(ids.has(n.accountId!)).toBe(true));
  });
  it('applies value, risk and text filters', () => {
    expect(buildOverview(x, { ...all, minValue: 2_000_000 }).nodes.filter((n) => n.kind === 'deal')).toHaveLength(2);
    buildOverview(x, { ...all, onlyRisk: true }).nodes.filter((n) => n.kind === 'deal').forEach((n) => expect(x.risks.get(n.ref)!.score).toBeGreaterThanOrEqual(60));
    expect(buildOverview(x, { ...all, search: 'ashcombe' }).nodes.filter((n) => n.kind === 'account').map((n) => n.ref)).toEqual(['ashcombe']);
  });
  it('has no edge without both ends and a position for every node', () => {
    const g = buildOverview(x, all), ids = new Set(g.nodes.map((n) => n.id)), p = overviewLayout(g, accounts).points;
    g.edges.forEach((e) => { expect(ids.has(e.from)).toBe(true); expect(ids.has(e.to)).toBe(true); });
    g.nodes.forEach((n) => expect(p.has(n.id)).toBe(true));
    accounts.forEach((a) => { const f = buildFocus(x, a.id, true), fp = focusLayout(f); f.nodes.forEach((n) => expect(fp.has(n.id)).toBe(true)); });
  });
  it('traces a deal to its account, product and unit', () => { const c = connected(buildOverview(x, { ...all, crossSell: false }), 'd:D-105'); expect([...c].sort()).toEqual(['a:rheinbrueck', 'd:D-105', 'p:ledger', 'u:SW']); });
});

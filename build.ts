import type { Account, Deal, RiskAssessment, Stakeholder } from '../types';
import { businessUnits, productById, products } from '../data/company';
import { whiteSpace } from '../domain/expansion';
import { isOpen } from '../domain/pipeline';
import { accountHealth } from '../domain/risk';

export type NodeKind = 'unit' | 'product' | 'deal' | 'account' | 'person' | 'risk';
export type EdgeKind = 'unit' | 'product' | 'deal' | 'person' | 'reports' | 'risk' | 'crosssell' | 'owned';
export interface GraphNode { id: string; ref: string; kind: NodeKind; label: string; weight: number; accountId?: string }
export interface GraphEdge { id: string; from: string; to: string; kind: EdgeKind; weight: number }
export interface Graph { nodes: GraphNode[]; edges: GraphEdge[] }

export interface GraphInput { accounts: Account[]; deals: Deal[]; people: Stakeholder[]; risks: Map<string, RiskAssessment> }
export interface GraphFilter { territory: string; minValue: number; search: string; onlyRisk: boolean; crossSell: boolean }

export const filterAccounts = (accounts: Account[], territory: string) => (territory === 'all' ? accounts : accounts.filter((a) => a.territory === territory));

/** Overview: units → products → open deals → accounts, plus optional cross-selling edges. */
export function buildOverview(input: GraphInput, f: GraphFilter): Graph {
  const q = f.search.trim().toLowerCase();
  const inTerritory = filterAccounts(input.accounts, f.territory);
  const keep = (d: Deal, a: Account) => isOpen(d) && d.value >= f.minValue && (!f.onlyRisk || input.risks.get(d.id)!.level === 'exposed') &&
    (!q || `${d.name} ${a.name} ${a.industry} ${d.products.map((p) => productById(p).name).join(' ')}`.toLowerCase().includes(q));
  const byId = new Map(inTerritory.map((a) => [a.id, a]));
  const deals = input.deals.filter((d) => { const a = byId.get(d.accountId); return !!a && keep(d, a); });
  const withDeals = new Set(deals.map((d) => d.accountId));
  const narrowed = q !== '' || f.minValue > 0 || f.onlyRisk;
  const accounts = inTerritory.filter((a) => withDeals.has(a.id) || !narrowed);

  const nodes: GraphNode[] = [], edges: GraphEdge[] = [];
  for (const u of businessUnits) nodes.push({ id: `u:${u.id}`, ref: u.id, kind: 'unit', label: u.name, weight: 0 });
  for (const p of products) {
    const total = deals.filter((d) => d.products.includes(p.id)).reduce((s, d) => s + d.value / d.products.length, 0);
    nodes.push({ id: `p:${p.id}`, ref: p.id, kind: 'product', label: p.name, weight: total });
    edges.push({ id: `u-${p.id}`, from: `u:${p.unit}`, to: `p:${p.id}`, kind: 'unit', weight: total });
  }
  for (const a of accounts) nodes.push({ id: `a:${a.id}`, ref: a.id, kind: 'account', label: a.name, accountId: a.id, weight: deals.filter((d) => d.accountId === a.id).reduce((s, d) => s + d.value, 0) });
  for (const d of deals) {
    nodes.push({ id: `d:${d.id}`, ref: d.id, kind: 'deal', label: d.name, weight: d.value, accountId: d.accountId });
    edges.push({ id: `ad-${d.id}`, from: `a:${d.accountId}`, to: `d:${d.id}`, kind: 'deal', weight: d.value });
    for (const p of d.products) edges.push({ id: `dp-${d.id}-${p}`, from: `d:${d.id}`, to: `p:${p}`, kind: 'product', weight: d.value / d.products.length });
  }
  if (f.crossSell) for (const a of accounts) for (const w of whiteSpace(a, input.deals).slice(0, 1)) edges.push({ id: `x-${a.id}-${w.productId}`, from: `a:${a.id}`, to: `p:${w.productId}`, kind: 'crosssell', weight: w.potential });
  return { nodes, edges };
}

/** Focus view: one account with its people, deals, products and risk signals. */
export function buildFocus(input: GraphInput, accountId: string, crossSell: boolean): Graph {
  const a = input.accounts.find((x) => x.id === accountId)!;
  const deals = input.deals.filter((d) => d.accountId === accountId && isOpen(d));
  const people = input.people.filter((p) => p.accountId === accountId);
  const nodes: GraphNode[] = [{ id: `a:${a.id}`, ref: a.id, kind: 'account', label: a.name, accountId: a.id, weight: accountHealth(a) }];
  const edges: GraphEdge[] = [];
  for (const p of people) {
    nodes.push({ id: `s:${p.id}`, ref: p.id, kind: 'person', label: p.name, weight: p.influence, accountId });
    edges.push(p.reportsTo ? { id: `r-${p.id}`, from: `s:${p.id}`, to: `s:${p.reportsTo}`, kind: 'reports', weight: p.influence } : { id: `sa-${p.id}`, from: `s:${p.id}`, to: `a:${a.id}`, kind: 'person', weight: p.influence });
  }
  const used = new Set<string>();
  for (const d of deals) {
    nodes.push({ id: `d:${d.id}`, ref: d.id, kind: 'deal', label: d.name, weight: d.value, accountId });
    edges.push({ id: `ad-${d.id}`, from: `a:${a.id}`, to: `d:${d.id}`, kind: 'deal', weight: d.value });
    d.products.forEach((p) => { used.add(p); edges.push({ id: `dp-${d.id}-${p}`, from: `d:${d.id}`, to: `p:${p}`, kind: 'product', weight: d.value / d.products.length }); });
    for (const s of input.risks.get(d.id)!.signals.slice(0, 3)) {
      nodes.push({ id: `k:${d.id}:${s.id}`, ref: `${d.id}:${s.id}`, kind: 'risk', label: s.label, weight: s.points, accountId });
      edges.push({ id: `dk-${d.id}-${s.id}`, from: `d:${d.id}`, to: `k:${d.id}:${s.id}`, kind: 'risk', weight: s.points });
    }
  }
  for (const p of a.products) { if (!used.has(p)) used.add(p); edges.push({ id: `own-${p}`, from: `a:${a.id}`, to: `p:${p}`, kind: 'owned', weight: 1 }); }
  if (crossSell) for (const w of whiteSpace(a, input.deals).slice(0, 2)) { used.add(w.productId); edges.push({ id: `x-${a.id}-${w.productId}`, from: `a:${a.id}`, to: `p:${w.productId}`, kind: 'crosssell', weight: w.potential }); }
  for (const p of used) nodes.push({ id: `p:${p}`, ref: p, kind: 'product', label: productById(p).name, weight: 0 });
  return { nodes, edges };
}

export const neighbours = (g: Graph, id: string) => {
  const out = new Set<string>();
  g.edges.forEach((e) => { if (e.from === id) out.add(e.to); if (e.to === id) out.add(e.from); });
  return out;
};
/** Everything on a path from the selected node towards accounts and units. */
export function connected(g: Graph, id: string): Set<string> {
  const rank: Record<NodeKind, number> = { unit: 0, product: 1, deal: 2, account: 3, person: 4, risk: 4 };
  const kind = new Map(g.nodes.map((n) => [n.id, rank[n.kind]]));
  const seen = new Set([id]);
  for (const dir of [1, -1]) {
    let front = [id];
    while (front.length) {
      const next: string[] = [];
      for (const n of front) for (const m of neighbours(g, n)) if (!seen.has(m) && (kind.get(m)! - kind.get(n)!) * dir > 0) { seen.add(m); next.push(m); }
      front = next;
    }
  }
  return seen;
}

import type { Account } from '../types';
import { products, territories, businessUnits } from '../data/company';
import type { Graph, GraphNode } from './build';

export interface Point { x: number; y: number; angle?: number }
export interface Arc { id: string; label: string; from: number; to: number }
export const SIZE = { w: 1400, h: 900 };
export const RINGS = { unit: 78, product: 185, deal: 300, account: 392 };
const cx = SIZE.w / 2, cy = SIZE.h / 2, STRETCH = 1.38;

export const onRing = (r: number, angle: number): Point => ({ x: cx + Math.cos(angle) * r * STRETCH, y: cy + Math.sin(angle) * r, angle });

/** Concentric layout: accounts keep a territory sector, deals sit in front of their account. */
export function overviewLayout(g: Graph, accounts: Account[]): { points: Map<string, Point>; arcs: Arc[] } {
  const points = new Map<string, Point>(), arcs: Arc[] = [];
  const shown = territories.flatMap((t) => g.nodes.filter((n) => n.kind === 'account' && accounts.find((a) => a.id === n.ref)!.territory === t.id));
  const dealsOf = (n: GraphNode) => g.nodes.filter((d) => d.kind === 'deal' && d.accountId === n.accountId);
  const present = territories.filter((t) => shown.some((n) => accounts.find((a) => a.id === n.ref)!.territory === t.id));
  const gap = present.length > 1 ? 0.07 : 0;
  const slots = shown.reduce((s, n) => s + Math.max(1.25, dealsOf(n).length), 0) || 1;
  const unit = (Math.PI * 2 - gap * present.length) / slots;
  let angle = -Math.PI / 2 - 0.35;
  for (const t of present) {
    const from = angle;
    for (const n of shown.filter((x) => accounts.find((a) => a.id === x.ref)!.territory === t.id)) {
      const ds = dealsOf(n), span = Math.max(1.25, ds.length) * unit;
      points.set(n.id, onRing(RINGS.account, angle + span / 2));
      ds.forEach((d, i) => points.set(d.id, onRing(RINGS.deal, angle + span * ((i + 0.5) / ds.length))));
      angle += span;
    }
    arcs.push({ id: t.id, label: t.name, from, to: angle });
    angle += gap;
  }
  const order = businessUnits.flatMap((u) => products.filter((p) => p.unit === u.id));
  order.forEach((p, i) => points.set(`p:${p.id}`, onRing(RINGS.product, -Math.PI / 2 + (i / order.length) * Math.PI * 2 - 0.4)));
  for (const u of businessUnits) {
    const ids = order.map((p, i) => ({ p, i })).filter((x) => x.p.unit === u.id).map((x) => x.i);
    const mid = ids.reduce((a, b) => a + b, 0) / ids.length;
    points.set(`u:${u.id}`, onRing(RINGS.unit, -Math.PI / 2 + (mid / order.length) * Math.PI * 2 - 0.4));
  }
  return { points, arcs };
}

/** Focus layout in columns: people, account, deals, then products above risks. */
export function focusLayout(g: Graph): Map<string, Point> {
  const points = new Map<string, Point>();
  const column = (nodes: GraphNode[], x: number, top = 90, bottom = SIZE.h - 90) =>
    nodes.forEach((n, i) => points.set(n.id, { x, y: top + ((i + 0.5) / nodes.length) * (bottom - top) }));
  const of = (k: GraphNode['kind']) => g.nodes.filter((n) => n.kind === k);
  const people = of('person'), bosses = people.filter((p) => !g.edges.some((e) => e.kind === 'reports' && e.from === p.id));
  column(bosses, 400); column(people.filter((p) => !bosses.includes(p)), 170);
  of('account').forEach((n) => points.set(n.id, { x: 640, y: SIZE.h / 2 }));
  column(of('deal'), 860);
  const prods = of('product'), risks = of('risk');
  const split = prods.length + risks.length ? 90 + (SIZE.h - 180) * (prods.length / (prods.length + risks.length)) : SIZE.h / 2;
  column(prods, 1150, 90, risks.length ? split : SIZE.h - 90); column(risks, 1150, split);
  return points;
}

/** Curve bent towards the centre so that bundles stay readable. */
export function curve(a: Point, b: Point, focus: boolean): string {
  if (focus) { const mx = (a.x + b.x) / 2; return `M${a.x} ${a.y}C${mx} ${a.y} ${mx} ${b.y} ${b.x} ${b.y}`; }
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, k = 0.18;
  return `M${a.x} ${a.y}Q${mx + (cx - mx) * k} ${my + (cy - my) * k} ${b.x} ${b.y}`;
}
export function arcPath(r: number, from: number, to: number): string {
  const n = 40;
  return Array.from({ length: n + 1 }, (_, i) => { const p = onRing(r, from + ((to - from) * i) / n); return `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`; }).join('');
}

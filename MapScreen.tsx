import { useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as RPointer } from 'react';
import { accounts } from '../data/accounts';
import { communications } from '../data/communications';
import { productById, products, territoryName } from '../data/company';
import { whiteSpace } from '../domain/expansion';
import { day, eur, eurShort, pct, plural } from '../domain/format';
import { isOpen, STAGE_LABEL } from '../domain/pipeline';
import { sum, weighted } from '../domain/revenue';
import { accountHealth, healthLevel, levelOf } from '../domain/risk';
import { buildFocus, buildOverview, connected, neighbours } from '../graph/build';
import type { Graph, GraphNode } from '../graph/build';
import { arcPath, curve, focusLayout, overviewLayout, RINGS, SIZE } from '../graph/layout';
import { Empty, Head, Icon, Risk, RiskMark, Slider } from '../components/ui';
import { useApp } from '../state/store';

const RISK = { clear: '#5CC9A0', watch: '#F2B04A', exposed: '#FF7A7F' } as const;

export function MapScreen() {
  const { state, risks, territory, target } = useApp();
  const [minValue, setMin] = useState(0), [search, setSearch] = useState(''), [onlyRisk, setOnlyRisk] = useState(false), [crossSell, setCross] = useState(true);
  const [focus, setFocus] = useState<string | null>(target ?? null), [sel, setSel] = useState<string | null>(target ? `a:${target}` : null), [hover, setHover] = useState<string | null>(null);
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const input = useMemo(() => ({ accounts, deals: state.deals, people: state.people, risks }), [state.deals, state.people, risks]);
  const graph = useMemo(() => (focus ? buildFocus(input, focus, crossSell) : buildOverview(input, { territory, minValue, search, onlyRisk, crossSell })), [input, focus, territory, minValue, search, onlyRisk, crossSell]);
  const { points, arcs } = useMemo(() => (focus ? { points: focusLayout(graph), arcs: [] } : overviewLayout(graph, accounts)), [graph, focus]);
  const selected = sel && graph.nodes.some((n) => n.id === sel) ? sel : null;
  const active = hover ?? (focus && selected === `a:${focus}` ? null : selected); // the focused account relates to everything
  const lit = useMemo(() => (active && graph.nodes.some((n) => n.id === active) ? (focus ? new Set([active, ...neighbours(graph, active)]) : connected(graph, active)) : null), [graph, active, focus]);
  const openFocus = (id: string) => { setFocus(id); setSel(`a:${id}`); setView({ x: 0, y: 0, k: 1 }); };
  const back = () => { setSel(focus ? `a:${focus}` : null); setFocus(null); setView({ x: 0, y: 0, k: 1 }); };
  const dealCount = graph.nodes.filter((n) => n.kind === 'deal').length;

  // The size of labels stays constant on screen while the drawing scales.
  const scroller = useRef<HTMLDivElement>(null), wrap = useRef<HTMLDivElement>(null), [px, setPx] = useState(900);
  useEffect(() => { const el = wrap.current!; const f = () => { const s = el.querySelector('svg[viewBox="0 0 1400 900"]'); if (!s) return; setPx(Math.min(s.clientWidth / SIZE.w, s.clientHeight / SIZE.h) * SIZE.w); const c = scroller.current; if (c) c.scrollLeft = (c.scrollWidth - c.clientWidth) / 2; }; f(); const o = new ResizeObserver(f); o.observe(el); return () => o.disconnect(); }, []);
  const u = Math.min(2.6, SIZE.w / px / view.k);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const zoom = (f: number) => setView((v) => { const k = Math.min(4, Math.max(0.7, v.k * f)); return { k, x: SIZE.w / 2 - ((SIZE.w / 2 - v.x) * k) / v.k, y: SIZE.h / 2 - ((SIZE.h / 2 - v.y) * k) / v.k }; });
  const move = (e: RPointer) => { const d = drag.current; if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (Math.abs(dx) + Math.abs(dy) < 4 && !d.moved) return; drag.current = { x: e.clientX, y: e.clientY, moved: true }; const s = SIZE.w / px; setView((v) => ({ ...v, x: v.x + dx * s, y: v.y + dy * s })); };

  return <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
    <Head title={focus ? accounts.find((a) => a.id === focus)!.name : 'Follow the money from business unit to customer'} action={focus ? <button type="button" className="btn" onClick={back}><Icon n="back" size={14} />Whole network</button> : undefined}>
      {focus ? 'People on the left, open deals in the middle, products and risk signals on the right.' : 'Business units sit in the centre, then products, open deals and accounts. Select anything to trace its connections.'}
    </Head>
    <div className="panes c131" style={{ flex: 1 }}>
      <div className="pane stack lg" style={{ gap: 18 }}>
        <label className="field"><span>Find in the network</span><input className="input" type="search" placeholder="Company, deal or product" value={search} disabled={!!focus} onChange={(e) => setSearch(e.target.value)} /></label>
        <Slider label="Smallest deal shown" min={0} max={2_000_000} step={100_000} value={minValue} disabled={!!focus} onChange={setMin} format={(n) => (n ? eurShort(n) : 'All')} />
        <label className="check"><input type="checkbox" checked={onlyRisk} disabled={!!focus} onChange={() => setOnlyRisk(!onlyRisk)} /><span>Only exposed deals</span></label>
        <label className="check"><input type="checkbox" checked={crossSell} onChange={() => setCross(!crossSell)} /><span>Cross-selling opportunities<span className="muted small" style={{ display: 'block' }}>Products that fit the industry and are not in use</span></span></label>
        <div className="stack sm"><span className="muted small">{focus ? 'Accounts' : `${plural(graph.nodes.filter((n) => n.kind === 'account').length, 'account')}, ${plural(dealCount, 'open deal')}`}</span>
          <ul style={{ maxHeight: 300, overflow: 'auto' }}>{accounts.filter((a) => territory === 'all' || a.territory === territory).filter((a) => focus || graph.nodes.some((n) => n.ref === a.id)).map((a) => <li key={a.id}><button type="button" className="row between" style={{ width: '100%', padding: '6px 4px', color: focus === a.id || selected === `a:${a.id}` ? '#fff' : 'var(--muted)', fontWeight: focus === a.id ? 600 : 400 }} onClick={() => (focus ? openFocus(a.id) : setSel(`a:${a.id}`))}><span className="clip">{a.name}</span><RiskMark level={healthLevel(accountHealth(a))} /></button></li>)}</ul></div>
      </div>
      <div className="map-wrap" ref={wrap} onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, moved: false }; }} onPointerMove={move} onPointerUp={() => setTimeout(() => { drag.current = null; })} onPointerLeave={() => { drag.current = null; }}>
        {dealCount === 0 && !focus ? <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}><Empty action={<button type="button" className="btn" onClick={() => { setSearch(''); setMin(0); setOnlyRisk(false); }}>Clear filters</button>}>No open deal matches these filters.</Empty></div> :
        <div className="map-scroll" ref={scroller}><svg viewBox={`0 0 ${SIZE.w} ${SIZE.h}`} role="group" aria-label="Revenue opportunity network" onClick={(e) => { if (e.target === e.currentTarget && !drag.current?.moved) setSel(null); }}>
          <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
            {!focus && [RINGS.product, RINGS.deal].map((r) => <path key={r} d={arcPath(r, 0, Math.PI * 2)} fill="none" stroke="#1C202A" />)}
            {arcs.map((a) => <path key={a.id} d={arcPath(RINGS.account + 24, a.from + 0.012, a.to - 0.012)} fill="none" stroke={territory === a.id ? '#C9D0DC' : '#434A5A'} strokeWidth="2" />)}
            <Edges graph={graph} points={points} lit={lit} focus={!!focus} />
            {graph.nodes.map((n) => { const p = points.get(n.id); return p && <Node key={n.id} n={n} x={p.x} y={p.y} angle={p.angle} u={u} focus={!!focus} dim={!!lit && !lit.has(n.id)} on={selected === n.id} show={!!lit?.has(n.id)} pick={() => { if (!drag.current?.moved) setSel(n.id); }} open={() => n.accountId && openFocus(n.accountId)} hover={setHover} level={n.kind === 'deal' ? risks.get(n.ref)!.level : n.kind === 'account' ? healthLevel(accountHealth(accounts.find((a) => a.id === n.ref)!)) : 'clear'} />; })}
          </g></svg></div>}
        <div className="map-key"><span className="key"><i style={{ background: 'var(--blue)', borderRadius: 5 }} />Open deal, sized by value</span><span className="key"><i style={{ background: 'var(--silver)' }} />Account</span>{crossSell && <span className="key"><i style={{ height: 0, width: 16, borderTop: '2px dashed var(--violet)' }} />Cross-selling idea</span>}<span className="key"><RiskMark level="exposed" />Exposed</span></div>
        <div className="map-tools"><button type="button" className="btn sm" aria-label="Zoom out" onClick={() => zoom(1 / 1.3)}><Icon n="minus" size={13} /></button><button type="button" className="btn sm" aria-label="Zoom in" onClick={() => zoom(1.3)}><Icon n="plus" size={13} /></button><button type="button" className="btn sm" onClick={() => setView({ x: 0, y: 0, k: 1 })}>Fit</button></div>
      </div>
      <div className="pane"><Inspector graph={graph} node={graph.nodes.find((n) => n.id === selected) ?? null} pick={setSel} focusOn={openFocus} focused={focus} /></div>
    </div></div>;
}

function Edges({ graph, points, lit, focus }: { graph: Graph; points: Map<string, { x: number; y: number }>; lit: Set<string> | null; focus: boolean }) {
  return <>{graph.edges.map((e) => { const a = points.get(e.from), b = points.get(e.to); if (!a || !b) return null; const on = lit?.has(e.from) && lit.has(e.to), x = e.kind === 'crosssell';
    const w = x ? 1.6 : ['deal', 'product', 'unit'].includes(e.kind) ? Math.max(1.2, Math.sqrt(e.weight / 1e6) * 5) : 1.5;
    return <path key={e.id} className={`edge ${on && !x && e.kind !== 'reports' ? 'live' : ''}`} d={curve(a, b, focus)} stroke={x ? '#A27BFF' : e.kind === 'risk' ? '#FF7A7F' : on ? '#6E98FF' : '#4A587C'} strokeWidth={w} strokeDasharray={x ? '6 5' : e.kind === 'owned' ? '2 4' : undefined} opacity={lit ? (on ? 0.95 : 0.08) : x ? 0.55 : 0.7} />; })}</>;
}

function Node({ n, x, y, angle, u, focus, dim, on, show, level, pick, open, hover }: { n: GraphNode; x: number; y: number; angle?: number; u: number; focus: boolean; dim: boolean; on: boolean; show: boolean; level: keyof typeof RISK; pick: () => void; open: () => void; hover: (id: string | null) => void }) {
  const side = angle === undefined ? 0 : Math.cos(angle), fs = 12.5 * u;
  const r = n.kind === 'unit' ? 9 : n.kind === 'product' ? 7 : n.kind === 'deal' ? 6 + Math.sqrt(n.weight / 1e6) * 9 : n.kind === 'person' ? 6 + n.weight / 14 : n.kind === 'risk' ? 7 : 8;
  const outer = n.kind === 'account' && !focus, label = focus || n.kind !== 'deal' || show;
  const cap = outer && Math.abs(Math.sin(angle!)) > 0.72; // near the top or bottom, labels run outwards
  const anchor = focus ? (n.kind === 'product' || n.kind === 'risk' ? 'start' : 'middle') : outer ? (cap === side > 0 ? 'start' : 'end') : 'middle';
  const above = angle !== undefined && Math.sin(angle) < 0;
  const lx = focus ? (anchor === 'start' ? r + 8 : 0) : outer ? (side > 0 ? 1 : -1) * (cap ? -r : 84) : 0;
  const ly = focus ? (anchor === 'start' ? fs * 0.35 : r + fs * 1.15) : outer ? (above ? -r - 8 : r + fs) : r + fs;
  const color = n.kind === 'account' ? '#C9D0DC' : n.kind === 'deal' ? '#2F6BFF' : n.kind === 'person' ? '#8B93A4' : n.kind === 'risk' ? '#FF7A7F' : '#E9ECF3';
  return <g className="node" style={{ transform: `translate(${x}px, ${y}px)`, opacity: dim ? 0.18 : 1 }} role="button" tabIndex={0} aria-pressed={on} aria-label={`${n.kind}: ${n.label}`} onClick={(e) => { e.stopPropagation(); pick(); }} onDoubleClick={open} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } }} onPointerEnter={() => hover(n.id)} onPointerLeave={() => hover(null)}>
    <circle r={Math.max(r + 6, 14 * u)} fill="transparent" />
    {on && <circle className="ring" r={r + 6} fill="none" stroke="#fff" strokeWidth="2" />}
    {n.kind === 'account' ? <rect x={-r} y={-r} width={r * 2} height={r * 2} fill={color} stroke="#08090C" strokeWidth="2" /> : n.kind === 'risk' ? <path d={`M0 ${-r}L${r} ${r * 0.8}H${-r}Z`} fill={color} /> : <circle r={r} fill={n.kind === 'unit' || n.kind === 'product' ? '#08090C' : color} stroke={n.kind === 'unit' ? '#E9ECF3' : n.kind === 'product' ? '#A3ABBB' : '#08090C'} strokeWidth={n.kind === 'unit' ? 4 : 2.5} />}
    {n.kind === 'deal' && level === 'exposed' && <path transform={`translate(${r * 0.75} ${-r * 0.75})`} d="M0 -8L8 6H-8Z" fill={RISK.exposed} stroke="#08090C" strokeWidth="2" />}
    {label && <text x={lx} y={ly} textAnchor={anchor} fontSize={fs} fontWeight={n.kind === 'unit' || n.kind === 'account' ? 600 : 450} fill={n.kind === 'product' ? '#A3ABBB' : '#E9ECF3'} stroke="#08090C" strokeWidth={3.5 * u} paintOrder="stroke" style={{ fontStretch: '88%', pointerEvents: 'none' }}>{n.label}{n.kind === 'deal' && <tspan fill="#8FB0FF" dx={5 * u}>{eurShort(n.weight)}</tspan>}</text>}
  </g>;
}

function Inspector({ graph, node, pick, focusOn, focused }: { graph: Graph; node: GraphNode | null; pick: (id: string) => void; focusOn: (id: string) => void; focused: string | null }) {
  const { state, risks, go, mask, scoped } = useApp();
  if (!node) {
    const open = scoped.filter(isOpen), top = open.filter((d) => levelOf(risks.get(d.id)!.score) === 'exposed').sort((a, b) => b.value - a.value);
    return <div className="stack lg"><h2>Exposed connections</h2><p className="muted small">{eurShort(sum(top.map((d) => d.value)))} of {eurShort(sum(open.map((d) => d.value)))} open pipeline carries a risk score of 60 or more.</p>{top.length ? <ul className="list">{top.slice(0, 7).map((d) => <li key={d.id}><button type="button" style={{ width: '100%' }} onClick={() => pick(`d:${d.id}`)}><span className="row between"><span className="clip">{d.name}</span><b className="strong">{eurShort(d.value)}</b></span><span className="muted small">{accounts.find((a) => a.id === d.accountId)!.name}. {risks.get(d.id)!.signals[0].label}</span></button></li>)}</ul> : <Empty>No exposed deals here.</Empty>}</div>;
  }
  const links = [...neighbours(graph, node.id)].map((id) => graph.nodes.find((n) => n.id === id)!).filter(Boolean);
  const Links = () => links.length ? <div className="stack sm"><h3>Connected to</h3><ul>{links.map((l) => <li key={l.id}><button type="button" className="row between" style={{ width: '100%', padding: '5px 0' }} onClick={() => pick(l.id)}><span className="link clip">{l.label}</span><span className="muted small">{{ unit: 'Business unit', product: 'Product', deal: 'Deal', account: 'Account', person: 'Person', risk: 'Risk' }[l.kind]}</span></button></li>)}</ul></div> : null;

  if (node.kind === 'account') {
    const a = accounts.find((x) => x.id === node.ref)!, h = accountHealth(a), ds = state.deals.filter((d) => d.accountId === a.id && isOpen(d)), ws = whiteSpace(a, state.deals), exposed = ds.filter((d) => risks.get(d.id)!.level === 'exposed');
    return <div className="stack lg"><div><h2>{a.name}</h2><p className="muted small">{a.industry}, {a.city}, {territoryName(a.territory)}</p></div>
      <div className="row wrap">{focused !== a.id && <button type="button" className="btn primary sm" onClick={() => focusOn(a.id)}>Open relationship view</button>}<button type="button" className="btn sm" onClick={() => go('accounts', a.id)}>Account page</button></div>
      <dl className="ledger"><div><dt>Account health</dt><dd className="row" style={{ justifyContent: 'flex-end' }}><RiskMark level={healthLevel(h)} />{h}</dd></div><div><dt>Open deals</dt><dd>{eur(sum(ds.map((d) => d.value)))}</dd></div><div><dt>Weighted</dt><dd>{eur(sum(ds.map(weighted)))}</dd></div><div><dt>In exposed deals</dt><dd>{eur(sum(exposed.map((d) => d.value)))}</dd></div><div><dt>Annual contracts</dt><dd>{eur(a.annualValue)}</dd></div></dl>
      {ws.length > 0 && <div className="stack sm"><h3>Expansion potential</h3>{ws.slice(0, 3).map((w) => <p key={w.productId} className="small"><b className="strong">{productById(w.productId).name}, {eurShort(w.potential)}.</b> <span className="muted">{w.reason}</span></p>)}</div>}<Links /></div>;
  }
  if (node.kind === 'deal') {
    const d = state.deals.find((x) => x.id === node.ref)!, r = risks.get(d.id)!;
    return <div className="stack lg"><div><h2>{d.name}</h2><p className="muted small">{accounts.find((a) => a.id === d.accountId)!.name}, {STAGE_LABEL[d.stage]}</p></div><div className="row wrap"><button type="button" className="btn primary sm" onClick={() => go('deal', d.id)}>Open deal room</button>{focused !== d.accountId && <button type="button" className="btn sm" onClick={() => focusOn(d.accountId)}>Relationships</button>}</div>
      <dl className="ledger"><div><dt>Value</dt><dd>{eur(d.value)}</dd></div><div><dt>Probability</dt><dd>{pct(d.probability)}</dd></div><div><dt>Closing</dt><dd>{day(d.closeDate)}</dd></div><div><dt>Risk score</dt><dd><Risk r={r} /></dd></div></dl>
      <div className="stack sm"><h3>Supporting evidence</h3>{r.signals.length ? r.signals.map((s) => <p key={s.id} className="small"><b className="strong">{s.label} (+{s.points}).</b> <span className="muted">{s.evidence}</span></p>) : <p className="muted small">No risk rule applies.</p>}</div><Links /></div>;
  }
  if (node.kind === 'person') {
    const p = state.people.find((x) => x.id === node.ref)!, c = communications.filter((x) => x.stakeholderId === p.id);
    return <div className="stack lg"><div><h2>{p.name}</h2><p className="muted small">{p.title}</p><p className="muted small">{mask(p.email)}</p></div><dl className="ledger"><div><dt>Role</dt><dd>{p.role}</dd></div><div><dt>Influence</dt><dd>{p.influence}</dd></div><div><dt>Support</dt><dd>{p.support > 0 ? '+' : ''}{p.support}</dd></div></dl><div className="stack sm"><h3>Conversations</h3>{c.length ? c.map((x) => <p key={x.id} className="small" lang={x.language}><b className="strong">{day(x.date)}, {x.subject}.</b> <span className="muted">{x.body}</span></p>) : <p className="muted small">None recorded.</p>}</div><Links /></div>;
  }
  if (node.kind === 'risk') {
    const [dealId, id] = node.ref.split(':'), s = risks.get(dealId)!.signals.find((x) => x.id === id)!;
    return <div className="stack lg"><div><h2>{s.label}</h2><p className="muted small">Adds {s.points} points to the risk score</p></div><p>{s.evidence}</p><p className="muted small">Suggested response: {s.fix.toLowerCase()}.</p><button type="button" className="btn sm" style={{ width: 'fit-content' }} onClick={() => go('deal', dealId)}>Open deal room</button><Links /></div>;
  }
  const ids = node.kind === 'product' ? [node.ref] : products.filter((p) => p.unit === node.ref).map((p) => p.id);
  const share = (d: (typeof scoped)[number]) => d.products.filter((p) => ids.includes(p)).length / d.products.length;
  const ds = scoped.filter((d) => isOpen(d) && share(d) > 0);
  return <div className="stack lg"><div><h2>{node.label}</h2><p className="muted small">{node.kind === 'product' ? productById(node.ref).blurb : `Business unit. ${products.filter((p) => p.unit === node.ref).map((p) => p.name).join(', ')}.`}</p></div><dl className="ledger"><div><dt>Open deals</dt><dd>{ds.length}</dd></div><div><dt>Open value</dt><dd>{eur(sum(ds.map((d) => d.value * share(d))))}</dd></div><div><dt>Weighted</dt><dd>{eur(sum(ds.map((d) => weighted(d) * share(d))))}</dd></div></dl><p className="muted tiny">Deals with several products are split evenly between them.</p><Links /></div>;
}

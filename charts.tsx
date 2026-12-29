import { useState } from 'react';
import type { ReactNode } from 'react';
import { eur, eurShort, pct, signed } from '../domain/format';
import { useUid, useTip, useWidth, Pane, Icon } from './ui';
import { ExportDialog } from './ExportDialog';

const C = { silver: '#C9D0DC', blue: '#2F6BFF', violet: '#A27BFF', line: '#2A2F3B', muted: '#A3ABBB', text: '#E9ECF3', bg: '#0F1116', watch: '#F2B04A' };
export const COLORS = C;
const Hatch = ({ id }: { id: string }) => <pattern id={id} width="6" height="6" patternTransform="rotate(45)" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#6D4FC0" /><rect width="3" height="6" fill={C.violet} /></pattern>;

/** Clean axis ticks from zero. */
export function ticks(max: number, n = 4): number[] {
  const raw = max / n, mag = 10 ** Math.floor(Math.log10(raw || 1)), step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}
const axisEur = (n: number) => (n === 0 ? '0' : n >= 1e6 ? `€${Number((n / 1e6).toFixed(1))}M` : `€${Math.round(n / 1000)}k`);

export interface TableData { head: string[]; rows: (string | number)[][]; file: string }
/** Chart frame with a table view and CSV export, so no value is locked inside a picture. */
export function ChartPane({ title, note, table, children, legend, className, controls }: { title: string; note?: ReactNode; table: TableData; children: ReactNode; legend?: ReactNode; className?: string; controls?: ReactNode }) {
  const [asTable, setAsTable] = useState(false), [exporting, setExporting] = useState(false);
  return <Pane title={title} note={note} className={className} action={<div className="row" style={{ gap: 2, flex: 'none' }}><button type="button" className="btn quiet sm" aria-pressed={asTable} onClick={() => setAsTable(!asTable)}>{asTable ? 'Chart' : 'Table'}</button><button type="button" className="btn quiet sm" aria-label={`Export ${title} as CSV`} onClick={() => setExporting(true)}><Icon n="download" size={14} />CSV</button></div>}>
    {controls}{legend && !asTable && <div className="row wrap" style={{ gap: '4px 16px' }}>{legend}</div>}
    {asTable ? <div className="scroll-x"><table className="table"><thead><tr>{table.head.map((h, i) => <th key={h} className={i ? 'num' : ''}>{h}</th>)}</tr></thead><tbody>{table.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={j ? 'num' : ''}>{typeof c === 'number' ? c.toLocaleString('en-GB') : c}</td>)}</tr>)}</tbody></table></div> : children}
    {exporting && <ExportDialog table={table} onClose={() => setExporting(false)} />}
  </Pane>;
}
export const Key = ({ color, hatch, line, children }: { color?: string; hatch?: boolean; line?: boolean; children: ReactNode }) => <span className="key"><i style={{ background: hatch ? 'var(--hatch)' : line ? 'none' : color, borderTop: line ? `2px dashed ${color}` : undefined, height: line ? 0 : 10, width: line ? 16 : 10 }} />{children}</span>;

export interface Step { label: string; value: number; kind: 'total' | 'add' | 'gap' | 'delta'; tone?: 'silver' | 'blue' | 'target'; tip?: string; onClick?: () => void }
/** Waterfall. Totals start at zero, steps float from the running total. */
export function Waterfall({ steps, height = 290, from = 0 }: { steps: Step[]; height?: number; from?: number }) {
  const [ref, w] = useWidth<HTMLDivElement>(); const { bind, tip } = useTip();
  let run = 0;
  const bars = steps.map((s) => { if (s.kind === 'total') { run = s.value; return { ...s, a: 0, b: s.value }; } const a = run; run += s.value; return { ...s, a, b: run }; });
  const max = Math.max(...bars.flatMap((b) => [b.a, b.b])) * 1.04, narrow = w < 560;
  const L = 48, B = 30, T = 18, ih = height - B - T, slot = (w - L) / bars.length, bw = Math.min(56, slot * 0.62);
  const tk = ticks(max - from).map((t) => t + from).filter((t) => t <= max * 1.02), top = Math.max(max, tk[tk.length - 1]);
  const y = (v: number) => T + ih - ((Math.max(from, v) - from) / (top - from)) * ih;
  if (narrow) { // On phones the steps run downwards, so labels keep their size.
    const at = (v: number) => `${((Math.max(from, v) - from) / (max - from)) * 100}%`;
    return <div ref={ref} className="stack" style={{ gap: 9 }}>{bars.map((b) => <div key={b.label}><div className="row between small"><span className="muted">{b.label}</span><b className="strong">{b.kind === 'delta' ? signed(b.value) : eurShort(b.value)}</b></div><div style={{ position: 'relative', height: 14, marginTop: 3, background: '#171a22' }}><i style={{ position: 'absolute', top: 0, bottom: 0, left: at(Math.min(b.a, b.b)), width: `calc(${at(Math.max(b.a, b.b))} - ${at(Math.min(b.a, b.b))})`, minWidth: 2, background: b.kind === 'gap' || b.tone === 'target' ? 'none' : b.tone === 'silver' ? C.silver : C.blue, border: b.kind === 'gap' ? `1px dashed ${C.muted}` : b.tone === 'target' ? `1px solid ${C.muted}` : undefined }} /></div></div>)}</div>;
  }
  return <div ref={ref}><svg width={w} height={height} role="img" aria-label={bars.map((b) => `${b.label} ${eurShort(b.value)}`).join(', ')}>
    {tk.map((t) => <g key={t}><line x1={L} x2={w} y1={y(t)} y2={y(t)} stroke={C.line} /><text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize="12" fill={C.muted}>{axisEur(t)}</text></g>)}
    {bars.map((b, i) => {
      const x = L + slot * i + (slot - bw) / 2, hi = y(Math.max(b.a, b.b)), h = Math.max(2, Math.abs(y(b.a) - y(b.b)));
      const fill = b.kind === 'gap' ? 'none' : b.tone === 'silver' ? C.silver : b.tone === 'target' ? 'none' : C.blue;
      return <g key={b.label} {...bind(<><b>{b.label}</b>{b.kind === 'delta' ? signed(b.value) : eur(b.value)}{b.tip && <><br />{b.tip}</>}</>)} onClick={b.onClick} style={{ cursor: b.onClick ? 'pointer' : undefined }}>
        <rect x={L + slot * i} y={T} width={slot} height={ih} fill="transparent" />
        <rect x={x} y={hi} width={bw} height={h} fill={fill} stroke={b.kind === 'gap' || b.tone === 'target' ? C.muted : 'none'} strokeDasharray={b.kind === 'gap' ? '4 4' : undefined} style={{ transition: 'y .4s, height .4s' }} />
        {i < bars.length - 1 && <line x1={x + bw} x2={x + slot} y1={y(b.b)} y2={y(b.b)} stroke="#434A5A" />}
        <text x={x + bw / 2} y={hi - 6} textAnchor="middle" fontSize="12.5" fontWeight="600" fill={C.text}>{b.kind === 'delta' ? signed(b.value) : eurShort(b.value)}</text>
        <text x={x + bw / 2} y={height - B + 18} textAnchor="middle" fontSize="12.5" fill={C.muted}>{b.label}</text>
      </g>;
    })}
  </svg>{tip}</div>;
}

export interface Series { name: string; values: (number | null)[]; color: string; dash?: boolean; kind?: 'line' | 'bar' }
/** Columns with optional line series over a shared axis and a hover crosshair. */
export function TimeChart({ labels, series, height = 260, format = eurShort }: { labels: string[]; series: Series[]; height?: number; format?: (n: number) => string }) {
  const [ref, w] = useWidth<HTMLDivElement>(); const { bind, tip } = useTip(); const uid = useUid();
  const L = 48, B = 26, T = 12, ih = height - B - T, tk = ticks(Math.max(...series.flatMap((s) => s.values.map((v) => v ?? 0)))), top = tk[tk.length - 1];
  const slot = (w - L) / labels.length, x = (i: number) => L + slot * (i + 0.5), y = (v: number) => T + ih - (v / top) * ih, bw = Math.min(24, slot * 0.5), skip = slot < 58 ? 2 : 1;
  return <div ref={ref}><svg width={w} height={height} role="img" aria-label={series.map((s) => `${s.name}: ${s.values.map((v, i) => `${labels[i]} ${v === null ? 'none' : format(v)}`).join(', ')}`).join('. ')}><defs><Hatch id={uid} /></defs>
    {tk.map((t) => <g key={t}><line x1={L} x2={w} y1={y(t)} y2={y(t)} stroke={C.line} /><text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize="12" fill={C.muted}>{axisEur(t)}</text></g>)}
    {series.filter((s) => s.kind === 'bar').map((s) => s.values.map((v, i) => v !== null && <rect key={s.name + i} x={x(i) - bw / 2} y={y(v)} width={bw} height={Math.max(0, y(0) - y(v))} rx="2" fill={s.color} />))}
    {series.filter((s) => s.kind !== 'bar').map((s) => { const pts = s.values.map((v, i) => (v === null ? null : [x(i), y(v)] as const)).filter((p) => p !== null); return <g key={s.name}><polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={s.color} strokeWidth="2" strokeDasharray={s.dash ? '6 4' : undefined} strokeLinejoin="round" />{pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="4" fill={s.color} stroke={C.bg} strokeWidth="2" />)}</g>; })}
    {labels.map((l, i) => <g key={l} {...bind(<><b>{l}</b>{series.map((s) => <span key={s.name} style={{ display: 'block' }}>{s.name}: {s.values[i] === null ? 'none' : format(s.values[i]!)}</span>)}</>)}><rect x={L + slot * i} y={T} width={slot} height={ih + B} fill="transparent" />{(i % skip === 0 || i === labels.length - 1) && <text x={x(i)} y={height - 7} textAnchor="middle" fontSize="12" fill={C.muted}>{l}</text>}</g>)}
  </svg>{tip}</div>;
}

export interface HBar { label: string; value: number; sub?: string; tip?: string; mark?: number; color?: string; onClick?: () => void }
export function HBars({ rows, format = eurShort, max }: { rows: HBar[]; format?: (n: number) => string; max?: number }) {
  const { bind, tip } = useTip(); const top = max ?? Math.max(1, ...rows.map((r) => Math.max(r.value, r.mark ?? 0)));
  return <div className="stack" style={{ gap: 11 }}>{rows.map((r) => { const inner = <><div className="row between small" style={{ marginBottom: 4 }}><span className="clip">{r.label}{r.sub && <span className="muted"> {r.sub}</span>}</span><b className="strong">{format(r.value)}</b></div><div className="meter" style={{ height: 10 }}><i style={{ width: `${(r.value / top) * 100}%`, background: r.color ?? C.blue }} />{r.mark !== undefined && <u style={{ left: `${(r.mark / top) * 100}%` }} />}</div></>;
    const b = bind(<><b>{r.label}</b>{r.tip ?? format(r.value)}</>); return r.onClick ? <button type="button" key={r.label} onClick={r.onClick} {...b}>{inner}</button> : <div key={r.label} {...b}>{inner}</div>; })}{tip}</div>;
}

export function Funnel({ stages }: { stages: { label: string; count: number }[] }) {
  const { bind, tip } = useTip(); const top = stages[0]?.count || 1;
  return <div className="stack" style={{ gap: 2 }}>{stages.map((s, i) => { const prev = stages[i - 1]?.count; return <div key={s.label} {...bind(<><b>{s.label}</b>{s.count} opportunities, {pct(s.count / top)} of all{prev ? `, ${pct(s.count / prev)} of the previous stage` : ''}</>)} style={{ display: 'grid', gridTemplateColumns: '116px minmax(0,1fr) 92px', gap: 10, alignItems: 'center' }}>
    <span className="small">{s.label}</span><div style={{ display: 'flex', justifyContent: 'center' }}><div style={{ height: 30, width: `${Math.max(3, (s.count / top) * 100)}%`, background: i === stages.length - 1 ? C.silver : C.blue, color: i === stages.length - 1 ? '#0b0d12' : '#fff', display: 'grid', placeItems: 'center', fontWeight: 600, fontSize: 13 }}>{s.count}</div></div><span className="small muted num">{prev ? `${pct(s.count / prev)} pass` : ''}</span></div>; })}{tip}</div>;
}

/** Sequential single-hue heatmap: darker means less. */
export function Heatmap({ columns, rows, format, rowHead, domain }: { columns: string[]; rows: { label: string; cells: { value: number | null; tip: string }[] }[]; format: (n: number) => string; rowHead: string; domain?: [number, number] }) {
  const { bind, tip } = useTip(); const all = rows.flatMap((r) => r.cells.map((c) => c.value).filter((v): v is number => v !== null));
  const lo = domain?.[0] ?? 0, hi = domain?.[1] ?? Math.max(1e-9, ...all);
  const shade = (v: number) => { const t = Math.min(1, Math.max(0, (v - lo) / (hi - lo || 1))); const mix = (a: number, b: number) => Math.round(a + (b - a) * t); const rgb = [mix(22, 130), mix(28, 168), mix(48, 255)], lum = rgb.map((c) => ((c / 255 + 0.055) / 1.055) ** 2.4).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0); return { background: `rgb(${rgb.join(',')})`, color: lum > 0.179 ? '#000' : '#fff' }; };
  return <div className="scroll-x"><div className="heat" style={{ gridTemplateColumns: `minmax(112px,1.3fr) repeat(${columns.length}, minmax(72px,1fr))`, minWidth: 112 + columns.length * 76 }}>
    <span className="muted" style={{ paddingLeft: 0 }}>{rowHead}</span>{columns.map((c) => <span key={c} className="muted cell">{c}</span>)}
    {rows.map((r) => [<span key={r.label} className="clip" style={{ paddingLeft: 0 }}>{r.label}</span>, ...r.cells.map((c, i) => <span key={r.label + i} className="cell" style={c.value === null ? { background: '#12151c', color: C.muted } : shade(c.value)} {...bind(<><b>{r.label}, {columns[i]}</b>{c.tip}</>)}>{c.value === null ? 'n/a' : format(c.value)}</span>)])}
  </div>{tip}</div>;
}

/** Exact outcome distribution with target and forecast lines. */
export function OutcomeChart({ bars, ai, target, forecast, height = 260 }: { bars: { from: number; to: number; p: number }[]; ai?: { from: number; to: number; p: number }[]; target: number; forecast: number; height?: number }) {
  const [ref, w] = useWidth<HTMLDivElement>(); const { bind, tip } = useTip(); const uid = useUid();
  const T = 40, B = 28, ih = height - T - B, lo = Math.min(bars[0].from, target), hi = Math.max(bars[bars.length - 1].to, target) * 1.01, x = (v: number) => ((v - lo) / (hi - lo)) * w, top = Math.max(...bars.map((b) => b.p), ...(ai ?? []).map((b) => b.p));
  const y = (p: number) => T + ih - (p / top) * ih, step = ticks(hi - lo, w < 500 ? 3 : 6)[1], tk = ticks(hi, Math.ceil(hi / step)).filter((t) => t >= lo).filter((t) => t < hi && x(t) > 16 && x(t) < w - 20);
  const left = (v: number, l: string) => x(v) > w - 130 || (l === 'Forecast' && v < target && x(v) > 130);
  return <div ref={ref}><svg width={w} height={height} role="img" aria-label={`Distribution of possible quarter revenue. Forecast ${eurShort(forecast)}, target ${eurShort(target)}.`}><defs><Hatch id={uid} /></defs>
    <line x1="0" x2={w} y1={T + ih} y2={T + ih} stroke="#434A5A" />{tk.map((t) => <text key={t} x={x(t)} y={height - 8} textAnchor="middle" fontSize="12" fill={C.muted}>{axisEur(t)}</text>)}
    {bars.map((b, i) => <g key={i} {...bind(<><b>{eurShort(b.from)} to {eurShort(b.to)}</b>{pct(b.p, 1)} calculated chance{ai && <><br />{pct(ai[i]?.p ?? 0, 1)} with simulated AI probabilities</>}</>)}><rect x={x(b.from)} width={x(b.to) - x(b.from)} y={T} height={ih} fill="transparent" /><rect x={x(b.from) + 1} width={Math.max(1, x(b.to) - x(b.from) - 2)} y={y(b.p)} height={T + ih - y(b.p)} fill={b.from >= target ? C.blue : '#2A4FA8'} />{ai?.[i] && <rect pointerEvents="none" x={x(b.from) + (x(b.to) - x(b.from)) * 0.3} width={Math.max(1, (x(b.to) - x(b.from)) * 0.4)} y={y(ai[i].p)} height={T + ih - y(ai[i].p)} fill={`url(#${uid})`} />}</g>)}
    {([[target, 'Target', 12], [forecast, 'Forecast', 28]] as const).map(([v, l, ty]) => <g key={l} pointerEvents="none"><line x1={x(v)} x2={x(v)} y1={ty + 4} y2={T + ih} stroke={l === 'Target' ? C.text : C.silver} strokeWidth="1.5" strokeDasharray={l === 'Target' ? '6 4' : undefined} /><text x={x(v) + (left(v, l) ? -5 : 5)} y={ty} textAnchor={left(v, l) ? 'end' : 'start'} fontSize="12.5" fill={C.text}>{l} {eurShort(v)}</text></g>)}
  </svg>{tip}</div>;
}

export function Tornado({ rows }: { rows: { label: string; down: number; up: number; tip: ReactNode; onClick?: () => void }[] }) {
  const { bind, tip } = useTip(); const m = Math.max(1, ...rows.map((r) => Math.max(-r.down, r.up)));
  return <div className="stack" style={{ gap: 7 }}>{rows.map((r) => <button type="button" key={r.label} onClick={r.onClick} {...bind(r.tip)} style={{ display: 'grid', gridTemplateColumns: 'minmax(90px,1.1fr) minmax(0,2fr)', gap: 12, alignItems: 'center' }}><span className="clip small">{r.label}</span>
    <span style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, fontSize: 12.5 }}><span className="row" style={{ justifyContent: 'flex-end', gap: 6 }}><span className="muted">{eurShort(r.down)}</span><i style={{ height: 14, width: `${(-r.down / m) * 58}%`, background: '#7B8498' }} /></span><span className="row" style={{ gap: 6 }}><i style={{ height: 14, width: `${(r.up / m) * 58}%`, background: C.blue }} /><span className="muted">+{eurShort(r.up)}</span></span></span></button>)}{tip}</div>;
}
/** Worst to best range with the expected value marked. */
export function RangeRow({ label, worst, expected, best, target, max, sub }: { label: string; worst: number; expected: number; best: number; target: number; max: number; sub?: string }) {
  const { bind, tip } = useTip(); const p = (v: number) => `${(v / max) * 100}%`;
  return <div {...bind(<><b>{label}</b>Worst {eurShort(worst)}<br />Expected {eurShort(expected)}<br />Best {eurShort(best)}<br />Target {eurShort(target)}</>)}><div className="row between small" style={{ marginBottom: 6 }}><span>{label} {sub && <span className="muted">{sub}</span>}</span><b className="strong">{eurShort(expected)}</b></div><div style={{ position: 'relative', height: 14, background: '#171a22' }}><i style={{ position: 'absolute', left: p(worst), width: `${((best - worst) / max) * 100}%`, top: 3, bottom: 3, background: '#2A4FA8', transition: 'all .3s' }} /><i style={{ position: 'absolute', left: p(expected), width: 4, marginLeft: -2, top: 0, bottom: 0, background: '#fff', transition: 'left .3s' }} /><i style={{ position: 'absolute', left: p(target), top: -3, bottom: -3, borderLeft: '1.5px dashed #A3ABBB' }} /></div>{tip}</div>;
}

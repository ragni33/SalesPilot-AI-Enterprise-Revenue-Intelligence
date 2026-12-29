import { Component, createContext, useContext, useEffect, useId, useRef, useState } from 'react';
import type { CSSProperties, ReactNode, RefObject } from 'react';
import type { RiskAssessment, RiskLevel } from '../types';
import { LEVEL_LABEL } from '../domain/risk';

export const RootCtx = createContext<RefObject<HTMLDivElement> | null>(null);

const paths = {
  search: 'M7 12.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11ZM11 11l4 4', bell: 'M3.5 11.5h9l-1-1.8V6.5a3.5 3.5 0 0 0-7 0v3.2l-1 1.8ZM6.5 13.5h3', close: 'M3 3l10 10M13 3L3 13', plus: 'M8 2.5v11M2.5 8h11', minus: 'M2.5 8h11',
  check: 'M2.5 8.5l3.5 3.5 7.5-8', tasks: 'M2 4l1.5 1.5L6 3M2 11l1.5 1.5L6 10M8.5 4.5H14M8.5 11.5H14', reset: 'M13.5 8a5.5 5.5 0 1 1-1.8-4.1M13.5 1.5v3h-3', arrow: 'M3 8h10M9 4l4 4-4 4', back: 'M13 8H3M7 4L3 8l4 4', download: 'M8 2v8M4.5 7L8 10.5 11.5 7M2.5 13.5h11',
} as const;
export const Icon = ({ n, size = 16 }: { n: keyof typeof paths; size?: number }) => <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d={paths[n]} /></svg>;
export const Mark = ({ size = 26 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" strokeWidth="2.2" aria-hidden="true"><path d="M1.5 17H8" stroke="#C9D0DC" /><path d="M8 17L17 6.5" stroke="#2F6BFF" /><path d="M11.5 17H22.5" stroke="#C9D0DC" strokeDasharray="1.6 1.6" /><path d="M17.2 2.2h4.4v4.4h-4.4z" fill="#A27BFF" /></svg>
);

export function Pane({ title, note, action, children, ai, className = '', style }: { title?: ReactNode; note?: ReactNode; action?: ReactNode; children: ReactNode; ai?: boolean; className?: string; style?: CSSProperties }) {
  return <section className={`pane ${ai ? 'ai' : ''} ${className}`} style={style}>{title && <header><div><h2>{title}</h2>{note && <p>{note}</p>}</div>{action}</header>}{children}</section>;
}
export const Head = ({ title, children, action }: { title: ReactNode; children?: ReactNode; action?: ReactNode }) => <div className="head"><div><h1>{title}</h1>{children && <p>{children}</p>}</div>{action && <div className="row wrap">{action}</div>}</div>;
export const AiTag = ({ children = 'Simulated AI' }: { children?: ReactNode }) => <span className="ai-tag">{children}</span>;
export const CalcTag = ({ children = 'Calculated' }: { children?: ReactNode }) => <span className="calc-tag">{children}</span>;
export const Empty = ({ children, action }: { children: ReactNode; action?: ReactNode }) => <div className="empty"><p>{children}</p>{action}</div>;

const shape: Record<RiskLevel, string> = { clear: 'M5 1a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z', watch: 'M5 .5L9.5 5 5 9.5.5 5Z', exposed: 'M5 .8l4.6 8.2H.4Z' };
export const RiskMark = ({ level, size = 10 }: { level: RiskLevel; size?: number }) => <svg width={size} height={size} viewBox="0 0 10 10" className={`t-${level}`} aria-hidden="true" style={{ flex: 'none' }}><path d={shape[level]} fill="currentColor" /></svg>;
export const Risk = ({ r, compact }: { r: RiskAssessment; compact?: boolean }) => <span className="tag"><RiskMark level={r.level} />{compact ? r.score : `${LEVEL_LABEL[r.level]}, ${r.score}`}</span>;

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return <div className="seg" role="group" aria-label={label}>{options.map(([v, l]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>{l}</button>)}</div>;
}
export function Slider({ label, value, min, max, step = 1, onChange, format, disabled }: { label: ReactNode; value: number; min: number; max: number; step?: number; onChange: (n: number) => void; format: (n: number) => string; disabled?: boolean }) {
  const shown = Math.min(max, Math.max(min, value));
  return <label className="field"><span>{label}<b>{format(value)}</b></span><input type="range" min={min} max={max} step={step} value={shown} disabled={disabled} aria-valuetext={format(value)} style={{ '--v': `${((shown - min) / (max - min)) * 100}%` } as CSSProperties} onChange={(e) => onChange(Number(e.target.value))} /></label>;
}
export const Switch = ({ on, onChange, label, disabled }: { on: boolean; onChange: () => void; label: string; disabled?: boolean }) => <button type="button" className="switch" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={onChange} />;
export const Meter = ({ value, kind = '', mark }: { value: number; kind?: '' | 'silver' | 'hatch'; mark?: number }) => <div className={`meter ${kind}`}><i style={{ width: `${Math.min(100, Math.max(0, value * 100))}%` }} />{mark !== undefined && <u style={{ left: `${Math.min(100, mark * 100)}%` }} />}</div>;

/** Number box that commits on blur or Enter, so half-typed values never reach the calculations. */
export function NumberInput({ value, onCommit, label, min = 0, max = 1e9, disabled, step }: { value: number; onCommit: (n: number) => void; label: string; min?: number; max?: number; disabled?: boolean; step?: number }) {
  const [text, setText] = useState(String(value)); const [bad, setBad] = useState(false);
  useEffect(() => { setText(String(value)); setBad(false); }, [value]);
  const commit = () => { const n = Number(text.replace(/[,\s€]/g, '')); if (!Number.isFinite(n) || n < min || n > max || text.trim() === '') { setBad(true); return; } setBad(false); if (n !== value) onCommit(n); };
  return <><input className="input" type="text" inputMode="numeric" aria-label={label} aria-invalid={bad} data-step={step} value={text} disabled={disabled} onChange={(e) => setText(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === 'Enter' && commit()} />{bad && <span className="tiny t-exposed">Enter a number from {min.toLocaleString('en-GB')} to {max.toLocaleString('en-GB')}.</span>}</>;
}

export function Overlay({ onClose, children, kind = 'modal', label, wide, flush }: { onClose: () => void; children: ReactNode; kind?: 'modal' | 'drawer'; label: string; wide?: boolean; flush?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const el = ref.current!; (el.querySelector<HTMLElement>('[data-autofocus]') ?? el).focus();
    return () => before?.focus?.();
  }, []);
  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
    if (e.key === 'Tab') {
      const f = [...ref.current!.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select,textarea,a[href]')];
      if (!f.length) return; const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };
  return <div className={`scrim ${kind === 'modal' ? 'center' : ''}`} onMouseDown={(e) => e.target === e.currentTarget && onClose()}><div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={label} className={`${kind} ${wide ? 'wide' : ''} ${flush ? 'flush' : ''}`} onKeyDown={key}>{children}</div></div>;
}
export const OverlayHead = ({ title, onClose }: { title: ReactNode; onClose: () => void }) => <div className="row between" style={{ marginBottom: 14 }}><h2 style={{ fontSize: 18 }}>{title}</h2><button type="button" className="icon-btn" aria-label="Close" onClick={onClose}><Icon n="close" /></button></div>;

/** Tooltip shared by every chart. Positioned inside the app root. */
export function useTip() {
  const root = useContext(RootCtx);
  const [tip, setTip] = useState<{ x: number; y: number; body: ReactNode } | null>(null);
  const bind = (body: ReactNode) => ({
    onPointerMove: (e: React.PointerEvent) => { const b = root?.current?.getBoundingClientRect(); if (!b) return; const k = b.width / (root!.current!.offsetWidth || b.width); setTip({ x: (e.clientX - b.left) / k, y: (e.clientY - b.top) / k, body }); },
    onPointerLeave: () => setTip(null),
  });
  const width = root?.current?.offsetWidth ?? 1000;
  return { bind, tip: tip && <TipBox x={tip.x > width - 300 ? tip.x - 292 : tip.x + 14} y={tip.y + 14}>{tip.body}</TipBox> };
}
function TipBox({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  const root = useContext(RootCtx); const ref = useRef<HTMLDivElement>(null);
  // Rendered in place, moved with fixed offsets relative to the root by subtracting the offset parent.
  useEffect(() => { const el = ref.current, r = root?.current; if (!el || !r) return; const p = (el.offsetParent as HTMLElement).getBoundingClientRect(), b = r.getBoundingClientRect(), k = b.width / r.offsetWidth, sc = el.offsetParent as HTMLElement; const h = el.offsetHeight; const yy = y + h > r.offsetHeight ? y - h - 26 : y; el.style.left = `${x - (p.left - b.left) / k + sc.scrollLeft}px`; el.style.top = `${yy - (p.top - b.top) / k + sc.scrollTop}px`; });
  return <div ref={ref} className="tip" role="status">{children}</div>;
}
export function useWidth<T extends HTMLElement>(): [RefObject<T>, number] {
  const ref = useRef<T>(null); const [w, setW] = useState(600);
  useEffect(() => { const el = ref.current; if (!el) return; const set = () => setW(Math.max(200, el.clientWidth)); set(); const o = new ResizeObserver(set); o.observe(el); return () => o.disconnect(); }, []);
  return [ref, w];
}
export const useUid = () => useId().replace(/:/g, '');

export class Boundary extends Component<{ children: ReactNode; onReset: () => void }, { error: string | null }> {
  state = { error: null as string | null };
  static getDerivedStateFromError(e: Error) { return { error: e.message }; }
  render() {
    if (!this.state.error) return this.props.children;
    return <Empty action={<div className="row"><button type="button" className="btn" onClick={() => this.setState({ error: null })}>Try again</button><button type="button" className="btn danger" onClick={() => { this.props.onReset(); this.setState({ error: null }); }}>Reset demo data</button></div>}>This module could not be shown. {this.state.error}</Empty>;
  }
}

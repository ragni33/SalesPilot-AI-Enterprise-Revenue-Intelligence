import { useState } from 'react';
import type { Stakeholder, StakeholderRole } from '../types';
import { useApp } from '../state/store';
import { Slider } from './ui';

const ROLES: StakeholderRole[] = ['Economic buyer', 'Champion', 'Technical evaluator', 'Procurement', 'User lead', 'Sceptic'];
/** People placed by support (left to right) and influence (bottom to top). Editing a person re-scores the deal. */
export function InfluenceMap({ people }: { people: Stakeholder[] }) {
  const { dispatch, allowed, mask } = useApp(); const [id, setId] = useState(people[0]?.id), [draft, setDraft] = useState<Partial<Stakeholder>>({});
  const p = people.find((x) => x.id === id) ?? people[0]; if (!p) return null;
  const pos = (x: Stakeholder) => { const s = x.id === p.id ? { ...x, ...draft } : x; return { left: `${8 + ((s.support + 100) / 200) * 84}%`, top: `${92 - s.influence * 0.86}%` }; };
  const commit = () => { if (Object.keys(draft).length) { dispatch({ type: 'person/update', id: p.id, patch: draft }, `${p.name} updated`); setDraft({}); } };
  const off = !allowed('deal.edit'), v = { ...p, ...draft };
  return <div className="stack lg"><div className="influence" role="group" aria-label="Stakeholder influence map"><span style={{ left: 8, top: 6 }}>High influence</span><span style={{ left: 0, bottom: -21 }}>Against</span><span style={{ right: 0, bottom: -21 }}>In favour</span>
    <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0 }} aria-hidden="true">{people.filter((x) => x.reportsTo).map((x) => { const b = people.find((y) => y.id === x.reportsTo); if (!b) return null; const a = pos(x), c = pos(b); return <line key={x.id} x1={a.left} y1={a.top} x2={c.left} y2={c.top} stroke="#5B6477" />; })}</svg>
    {people.map((x) => <button type="button" key={x.id} className="person" style={pos(x)} aria-pressed={x.id === p.id} onClick={() => { setDraft({}); setId(x.id); }}><i /><em>{x.name}</em></button>)}</div>
    <div className="stack"><div><h3>{p.name}</h3><p className="muted small">{p.title}</p><p className="muted small">{mask(p.email)}, {mask(p.phone)}</p></div>
      <label className="field"><span>Role in the decision</span><select value={p.role} disabled={off} onChange={(e) => dispatch({ type: 'person/update', id: p.id, patch: { role: e.target.value as StakeholderRole } }, `${p.name} updated`)}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select></label>
      <div className="panes c2" style={{ background: 'none', border: 0, gap: 16 }} onPointerUp={commit} onKeyUp={commit}><Slider label="Influence" min={0} max={100} step={1} value={v.influence} disabled={off} format={String} onChange={(influence) => setDraft((d) => ({ ...d, influence }))} /><Slider label="Support" min={-100} max={100} step={5} value={v.support} disabled={off} format={(n) => (n > 0 ? `+${n}` : String(n))} onChange={(support) => setDraft((d) => ({ ...d, support }))} /></div></div></div>;
}

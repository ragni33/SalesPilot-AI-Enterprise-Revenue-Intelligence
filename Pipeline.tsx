import { useMemo, useState } from 'react';
import type { Deal, OpenStage, Stage } from '../types';
import { accounts } from '../data/accounts';
import { communications } from '../data/communications';
import { CURRENT_QUARTER, repById, reps } from '../data/company';
import { daysSince, quarterLabel, quarterOf, shiftQuarter } from '../domain/dates';
import { day, eurShort, pct, plural, stamp } from '../domain/format';
import { checkTransition, isOpen, STAGE_LABEL, STAGE_LIMIT, STAGES } from '../domain/pipeline';
import { sum, weighted } from '../domain/revenue';
import { DealFields, LOST_REASONS } from '../components/DealFields';
import { ExportDialog } from '../components/ExportDialog';
import { Empty, Head, Icon, Overlay, OverlayHead, Risk } from '../components/ui';
import { useApp } from '../state/store';

const accountName = (id: string) => accounts.find((a) => a.id === id)!.name;
export function Pipeline() {
  const { state, scoped, risks, dispatch, allowed, say, target, territory, setTerritory } = useApp();
  const [q, setQ] = useState(''), [owner, setOwner] = useState('all'), [quarter, setQuarter] = useState('all'), [level, setLevel] = useState('all'), [sort, setSort] = useState('value');
  const [open, setOpen] = useState<string | null>(target ?? null), [drag, setDrag] = useState<string | null>(null), [over, setOver] = useState<Stage | null>(null), [losing, setLosing] = useState<Deal | null>(null), [exporting, setExporting] = useState(false);
  const list = useMemo(() => scoped.filter((d) => (!q || `${d.name} ${accountName(d.accountId)} ${d.id}`.toLowerCase().includes(q.toLowerCase())) && (owner === 'all' || (owner === 'none' ? !d.ownerId : d.ownerId === owner)) && (quarter === 'all' || quarterOf(d.closeDate) === quarter) && (level === 'all' || (isOpen(d) && risks.get(d.id)!.level === level)))
    .sort((a, b) => (sort === 'value' ? b.value - a.value : sort === 'close' ? a.closeDate.localeCompare(b.closeDate) : risks.get(b.id)!.score - risks.get(a.id)!.score)), [scoped, q, owner, quarter, level, sort, risks]);
  const dragged = state.deals.find((d) => d.id === drag), deal = state.deals.find((d) => d.id === open);
  const slowest = STAGES.filter((s) => s !== 'won' && s !== 'lost').map((s) => { const ds = list.filter((d) => d.stage === s); return { s: s as OpenStage, late: ds.filter((d) => daysSince(d.stageEntered) > STAGE_LIMIT[s as OpenStage]).length, n: ds.length }; }).sort((a, b) => b.late - a.late)[0];
  const move = (d: Deal, to: Stage) => { const c = checkTransition(d, to, state.settings); if (d.stage === to) return; if (!c.ok) { say(c.reason!, true); return; } if (to === 'lost') { setLosing(d); return; } dispatch({ type: 'deal/move', id: d.id, to }, c.needsApproval ? 'Sent for approval in Governance' : `${d.name} moved to ${STAGE_LABEL[to]}`); };
  const filtered = q || owner !== 'all' || quarter !== 'all' || level !== 'all' || territory !== 'all';
  return <>
    <Head title={slowest && slowest.late > 0 ? `${STAGE_LABEL[slowest.s]} is the bottleneck: ${slowest.late} of ${slowest.n} deals are over the time limit` : 'No stage is over its time limit'} action={<button type="button" className="btn" onClick={() => setExporting(true)}><Icon n="download" size={14} />Export CSV</button>}>Drag a deal to another stage, or select it to edit. The quarter bar above recalculates straight away.</Head>
    <div className="row wrap" style={{ padding: '0 16px 14px', gap: 8 }}>
      <input className="input" type="search" aria-label="Search deals" placeholder="Search deals" style={{ width: 200 }} value={q} onChange={(e) => setQ(e.target.value)} />
      <select aria-label="Owner" style={{ width: 170 }} value={owner} onChange={(e) => setOwner(e.target.value)}><option value="all">All owners</option><option value="none">No owner</option>{reps.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
      <select aria-label="Closing quarter" style={{ width: 160 }} value={quarter} onChange={(e) => setQuarter(e.target.value)}><option value="all">Any closing date</option>{[0, 1, 2].map((n) => shiftQuarter(CURRENT_QUARTER, n)).map((x) => <option key={x} value={x}>{quarterLabel(x)}</option>)}</select>
      <select aria-label="Risk" style={{ width: 130 }} value={level} onChange={(e) => setLevel(e.target.value)}><option value="all">Any risk</option><option value="exposed">Exposed</option><option value="watch">Watch</option><option value="clear">Clear</option></select>
      <select aria-label="Sort by" style={{ width: 170 }} value={sort} onChange={(e) => setSort(e.target.value)}><option value="value">Largest first</option><option value="close">Closing soonest</option><option value="risk">Highest risk first</option></select>
      {filtered && <button type="button" className="btn quiet" onClick={() => { setQ(''); setOwner('all'); setQuarter('all'); setLevel('all'); setTerritory('all'); }}>Clear filters</button>}
    </div>
    {list.length === 0 ? <Empty>No deal matches these filters.</Empty> : <div className="board">{STAGES.map((s) => {
      const ds = list.filter((d) => d.stage === s), openStage = s !== 'won' && s !== 'lost', avg = ds.length ? sum(ds.map((d) => daysSince(d.stageEntered))) / ds.length : 0, late = openStage && avg > STAGE_LIMIT[s as OpenStage], can = dragged ? dragged.stage === s || checkTransition(dragged, s, state.settings).ok : true;
      return <section key={s} className={`col ${over === s && can ? 'over' : ''} ${dragged && !can ? 'no' : ''}`} aria-label={STAGE_LABEL[s]} onDragOver={(e) => { if (can) e.preventDefault(); setOver(s); }} onDrop={(e) => { e.preventDefault(); if (dragged) move(dragged, s); setDrag(null); setOver(null); }}>
        <header><div className="row between"><h2>{STAGE_LABEL[s]}</h2><span className="muted small">{ds.length}</span></div><p className="small" style={{ marginTop: 4 }}><b className="strong">{eurShort(sum(ds.map((d) => d.value)))}</b>{openStage && <span className="muted">, weighted {eurShort(sum(ds.map(weighted)))}</span>}</p>{openStage && <p className={`tiny ${late ? 't-watch' : 'muted'}`}>{ds.length ? `${Math.round(avg)} days on average, limit ${STAGE_LIMIT[s as OpenStage]}` : `Limit ${STAGE_LIMIT[s as OpenStage]} days`}</p>}</header>
        {ds.map((d) => <button type="button" key={d.id} className="deal" aria-pressed={open === d.id} draggable={allowed('deal.edit')} onDragStart={(e) => { setDrag(d.id); e.dataTransfer.setData('text/plain', d.id); e.dataTransfer.effectAllowed = 'move'; }} onDragEnd={() => { setDrag(null); setOver(null); }} onClick={() => setOpen(d.id)}>
          <span className="name" style={{ display: 'block' }}>{d.name}</span><span className="muted small clip" style={{ display: 'block' }}>{accountName(d.accountId)}</span>
          <span className="row between small" style={{ marginTop: 6 }}><span className="val">{eurShort(d.value)}</span>{isOpen(d) ? <span className="muted">{pct(d.probability)}</span> : <span className="muted">{day(d.closeDate)}</span>}</span>
          {isOpen(d) ? <span className="row between tiny" style={{ marginTop: 4 }}><Risk r={risks.get(d.id)!} /><span className={daysSince(d.stageEntered) > STAGE_LIMIT[s as OpenStage] ? 't-watch' : 'muted'}>{daysSince(d.stageEntered)} d in stage</span></span> : d.lostReason && <span className="tiny muted" style={{ display: 'block', marginTop: 4 }}>{d.lostReason}</span>}
          {isOpen(d) && <span className="tiny muted" style={{ display: 'block', marginTop: 4 }}>{repById(d.ownerId)?.name ?? 'No owner'}, {day(d.closeDate)}</span>}
        </button>)}</section>;
    })}</div>}
    {deal && <Overlay kind="drawer" label={deal.name} onClose={() => setOpen(null)}><DealDrawer deal={deal} close={() => setOpen(null)} /></Overlay>}
    {losing && <LostDialog deal={losing} close={() => setLosing(null)} />}
    {exporting && <ExportDialog onClose={() => setExporting(false)} table={{ file: 'pipeline.csv', head: ['ID', 'Deal', 'Account', 'Stage', 'Value EUR', 'Probability', 'Weighted EUR', 'Closing date', 'Owner', 'Risk score'], rows: list.map((d) => [d.id, d.name, accountName(d.accountId), STAGE_LABEL[d.stage], d.value, d.probability, Math.round(weighted(d)), d.closeDate, repById(d.ownerId)?.name ?? '', risks.get(d.id)!.score]) }} />}
  </>;
}

function LostDialog({ deal, close }: { deal: Deal; close: () => void }) {
  const { dispatch } = useApp(); const [reason, setReason] = useState(LOST_REASONS[0]);
  return <Overlay label="Close as lost" onClose={close}><OverlayHead title={`Close ${deal.name} as lost`} onClose={close} /><div className="stack lg"><p className="muted">{eurShort(weighted(deal))} leaves the weighted pipeline. The reason feeds the win and loss analysis.</p><label className="field"><span>Reason</span><select data-autofocus value={reason} onChange={(e) => setReason(e.target.value)}>{LOST_REASONS.map((r) => <option key={r}>{r}</option>)}</select></label><div className="row"><button type="button" className="btn danger" onClick={() => { dispatch({ type: 'deal/move', id: deal.id, to: 'lost', reason }, 'Closed as lost'); close(); }}>Close as lost</button><button type="button" className="btn quiet" onClick={close}>Cancel</button></div></div></Overlay>;
}

function DealDrawer({ deal, close }: { deal: Deal; close: () => void }) {
  const { go, risks, state } = useApp(); const r = risks.get(deal.id)!;
  const items = [...state.audit.filter((a) => a.dealId === deal.id).map((a) => ({ at: a.at, text: `${a.action}. ${a.detail}` })), ...communications.filter((c) => c.dealId === deal.id).map((c) => ({ at: c.date, text: `${c.channel}: ${c.subject}` })), { at: deal.created, text: 'Deal created' }].sort((a, b) => b.at.localeCompare(a.at));
  return <><OverlayHead title={deal.name} onClose={close} /><div className="stack lg"><div className="row between"><span className="muted">{accountName(deal.accountId)}, {deal.id}</span>{isOpen(deal) && <Risk r={r} />}</div><button type="button" className="btn primary" onClick={() => go('deal', deal.id)}>Open deal room</button><DealFields deal={deal} />
    <div><h3 style={{ marginBottom: 6 }}>Activity history</h3><p className="muted small">{plural(items.length, 'entry', 'entries')}</p><ul className="timeline">{items.slice(0, 14).map((x, i) => <li key={i}><time>{day(x.at)}</time><span>{x.text}{x.at.length > 10 && <span className="muted tiny"> {stamp(x.at).split(', ')[1]}</span>}</span></li>)}</ul></div></div></>;
}

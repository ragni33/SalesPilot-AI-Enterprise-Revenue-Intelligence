import { useState } from 'react';
import type { Deal, Stage } from '../types';
import { reps } from '../data/company';
import { isDate } from '../domain/dates';
import { eur } from '../domain/format';
import { checkTransition, isOpen, STAGE_LABEL, STAGES } from '../domain/pipeline';
import { useApp } from '../state/store';
import { NumberInput, Slider } from './ui';

export const LOST_REASONS = ['Chose a competitor', 'No budget', 'No decision', 'Price', 'Missing feature'];

/** Stage control used by the pipeline and the deal room. Blocked moves explain why. */
export function StageControl({ deal }: { deal: Deal }) {
  const { dispatch, state } = useApp(); const [losing, setLosing] = useState(false), [reason, setReason] = useState(LOST_REASONS[0]);
  const waiting = state.approvals.some((a) => a.status === 'pending' && a.payload.kind === 'stage' && a.payload.dealId === deal.id);
  const move = (to: Stage) => { if (to === 'lost') { setLosing(true); return; } const c = checkTransition(deal, to, state.settings); dispatch({ type: 'deal/move', id: deal.id, to }, c.needsApproval ? 'Sent for approval in Governance' : `Moved to ${STAGE_LABEL[to]}`); };
  return <div className="stack"><label className="field"><span>Stage</span><select value={deal.stage} onChange={(e) => move(e.target.value as Stage)}>{STAGES.map((s) => { const c = checkTransition(deal, s, state.settings); return <option key={s} value={s} disabled={s !== deal.stage && !c.ok}>{STAGE_LABEL[s]}{c.ok && c.needsApproval ? ' (needs approval)' : ''}</option>; })}</select></label>
    {waiting && <p className="small t-watch">Waiting for approval to close as won.</p>}
    {losing && <div className="quote stack"><label className="field"><span>Why was it lost?</span><select value={reason} onChange={(e) => setReason(e.target.value)}>{LOST_REASONS.map((r) => <option key={r}>{r}</option>)}</select></label><div className="row"><button type="button" className="btn sm danger" onClick={() => { dispatch({ type: 'deal/move', id: deal.id, to: 'lost', reason }, 'Closed as lost'); setLosing(false); }}>Close as lost</button><button type="button" className="btn sm quiet" onClick={() => setLosing(false)}>Cancel</button></div></div>}
  </div>;
}

export function DealFields({ deal }: { deal: Deal }) {
  const { dispatch, allowed } = useApp(); const off = !allowed('deal.edit') || !isOpen(deal);
  const [p, setP] = useState<number | null>(null), [next, setNext] = useState<string | null>(null);
  const shown = p ?? Math.round(deal.probability * 100);
  const commit = () => { if (p !== null && p !== Math.round(deal.probability * 100)) dispatch({ type: 'deal/update', id: deal.id, patch: { probability: p / 100 } }, 'Probability updated'); setP(null); };
  return <div className="stack lg"><StageControl deal={deal} />
    <label className="field"><span>Value in euros <b>{eur(deal.value)}</b></span><NumberInput label="Value in euros" value={deal.value} min={1} max={100_000_000} disabled={off} onCommit={(value) => dispatch({ type: 'deal/update', id: deal.id, patch: { value } }, 'Value updated')} /></label>
    <div onPointerUp={commit} onKeyUp={commit} onBlur={commit}><Slider label="Probability" min={0} max={100} step={5} value={shown} disabled={off} onChange={setP} format={(n) => `${n}%, counts as ${eur(deal.value * n / 100)}`} /></div>
    <label className="field"><span>Expected closing date</span><input className="input" type="date" disabled={off} value={deal.closeDate} onChange={(e) => isDate(e.target.value) && dispatch({ type: 'deal/update', id: deal.id, patch: { closeDate: e.target.value } }, 'Closing date updated')} /></label>
    <label className="field"><span>Owner</span><select disabled={off} value={deal.ownerId ?? ''} onChange={(e) => dispatch({ type: 'deal/update', id: deal.id, patch: { ownerId: e.target.value || null } }, 'Owner updated')}><option value="">No owner</option>{reps.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
    <label className="field"><span>Next step</span><input className="input" disabled={off} value={next ?? deal.nextStep} placeholder="Not set" onChange={(e) => setNext(e.target.value)} onBlur={() => { if (next !== null) dispatch({ type: 'deal/update', id: deal.id, patch: { nextStep: next.trim() } }, 'Next step updated'); setNext(null); }} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} /></label>
  </div>;
}

import { useMemo, useState } from 'react';
import type { Deal, Recommendation } from '../types';
import { accounts } from '../data/accounts';
import { simulatedAi } from '../services/ai';
import { useApp } from '../state/store';
import { AiTag, Empty, Meter } from './ui';

export function useRecommendations(deal: Deal) {
  const { state, risks } = useApp();
  return useMemo(() => simulatedAi.recommend(deal, risks.get(deal.id)!, accounts.find((a) => a.id === deal.accountId)!, state.people.filter((p) => p.accountId === deal.accountId)), [deal, risks, state.people]);
}

/** Suggestion with its trigger, evidence and confidence. Nothing happens until a person decides. */
export function RecommendationItem({ rec }: { rec: Recommendation }) {
  const { state, dispatch } = useApp(); const [open, setOpen] = useState(false), [mode, setMode] = useState<'edit' | 'reject' | null>(null), [text, setText] = useState('');
  const past = state.decisions.find((d) => d.recommendationId === rec.id), weak = rec.confidence < state.settings.confidenceFloor;
  const decide = (verdict: 'accepted' | 'edited' | 'rejected') => {
    dispatch({ type: 'rec/decide', rec, verdict, title: verdict === 'edited' ? text.trim() : rec.title, note: verdict === 'rejected' ? text.trim() : verdict === 'edited' ? `Original: ${rec.title}` : '' }, verdict === 'rejected' ? 'Suggestion rejected' : 'Added to tasks'); setMode(null); setText('');
  };
  return <li>
    <div className="stack">
      <h3>{rec.title}</h3>
      <p className="small muted">{rec.why}</p>
      <button type="button" className="link small" aria-expanded={open} style={{ width: 'fit-content' }} onClick={() => setOpen(!open)}>{open ? 'Hide the reasoning' : `Why this appears (${rec.evidence.length} pieces of evidence)`}</button>
      {open && <div className="quote stack"><p><span className="muted">Triggered by</span> {rec.trigger}</p><ul className="stack sm">{rec.evidence.map((e) => <li key={e}>{e}</li>)}</ul><div style={{ marginTop: 4 }}><div className="row between small"><span>Confidence score</span><b>{rec.confidence} of 100{weak ? ', below your floor' : ''}</b></div><div style={{ margin: '6px 0' }}><Meter value={rec.confidence / 100} kind="hatch" mark={state.settings.confidenceFloor / 100} /></div><p className="muted tiny">{rec.confidenceBasis}</p></div></div>}
      {past ? <p className="small"><span className={past.verdict === 'rejected' ? 't-watch' : 't-clear'}>{past.verdict === 'accepted' ? 'Accepted' : past.verdict === 'edited' ? 'Changed and accepted' : 'Rejected'}</span><span className="muted">{past.verdict === 'edited' ? `: ${past.title}` : past.note ? `: ${past.note}` : ''}</span></p>
        : mode ? <form className="stack" onSubmit={(e) => { e.preventDefault(); if (text.trim()) decide(mode === 'edit' ? 'edited' : 'rejected'); }}><label className="field"><span>{mode === 'edit' ? 'Your version of the action' : 'What was wrong with it?'}</span><input className="input" autoFocus value={text} onChange={(e) => setText(e.target.value)} /></label><div className="row"><button className="btn sm primary" disabled={!text.trim()}>{mode === 'edit' ? 'Save as task' : 'Reject'}</button><button type="button" className="btn sm quiet" onClick={() => setMode(null)}>Cancel</button></div></form>
          : <div className="row wrap"><button type="button" className="btn sm" onClick={() => decide('accepted')}>Accept as task</button><button type="button" className="btn sm quiet" onClick={() => { setMode('edit'); setText(rec.title); }}>Change</button><button type="button" className="btn sm quiet" onClick={() => { setMode('reject'); setText(''); }}>Reject</button><span className="muted tiny">{rec.effort}</span></div>}
    </div></li>;
}
export function RecommendationList({ deal, limit = 4 }: { deal: Deal; limit?: number }) {
  const recs = useRecommendations(deal);
  return recs.length ? <ul className="list">{recs.slice(0, limit).map((r) => <RecommendationItem key={r.id} rec={r} />)}</ul> : <Empty>No suggestions. None of the risk rules apply to this deal.</Empty>;
}
export const AiNote = () => <span className="row wrap" style={{ gap: 8 }}><AiTag /><span className="muted small">Fixed rules and templates. No model is called.</span></span>;

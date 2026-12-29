import { useEffect, useRef, useState } from 'react';
import type { DraftType, Tone } from '../types';
import { accounts } from '../data/accounts';
import { communications } from '../data/communications';
import { repById } from '../data/company';
import { stamp } from '../domain/format';
import { STAGE_LABEL } from '../domain/pipeline';
import { DRAFT_LABEL, generateDraft, isExternal } from '../services/copilot';
import { useApp } from '../state/store';
import { AiNote } from '../components/Recommendations';
import { AiTag, Empty, Head, Icon, Pane, Segmented } from '../components/ui';

export function Copilot() {
  const { state, target, territory, dispatch, go, mask, say, allowed } = useApp();
  const targetDeal = state.deals.find((d) => d.id === target);
  const [accountId, setAccount] = useState(targetDeal?.accountId ?? (accounts.some((a) => a.id === target) ? target! : 'brenndorf'));
  const deals = state.deals.filter((d) => d.accountId === accountId && d.stage !== 'lost'), people = state.people.filter((p) => p.accountId === accountId), account = accounts.find((a) => a.id === accountId)!;
  const [dealId, setDeal] = useState(targetDeal?.id ?? deals[0]?.id ?? ''), [personId, setPerson] = useState(people[0].id);
  const person = people.find((p) => p.id === personId) ?? people[0], deal = deals.find((d) => d.id === dealId) ?? deals[0];
  const [type, setType] = useState<DraftType>('followup'), [tone, setTone] = useState<Tone>('warm'), [language, setLang] = useState<'en' | 'de'>(person.language), [busy, setBusy] = useState(false), [failed, setFailed] = useState(false), [fail, setFail] = useState(false);
  const [openId, setOpen] = useState<string | null>(state.drafts[0]?.id ?? null), draft = state.drafts.find((d) => d.id === openId);
  const [subject, setSubject] = useState(''), [body, setBody] = useState(''); const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => { setSubject(draft?.subject ?? ''); setBody(draft?.body ?? ''); }, [draft?.id, draft?.subject, draft?.body]);
  useEffect(() => () => clearTimeout(timer.current), []);
  // After a draft is generated the newest one opens by itself.
  const count = useRef(state.drafts.length); useEffect(() => { if (state.drafts.length > count.current) setOpen(state.drafts[0].id); count.current = state.drafts.length; }, [state.drafts]);
  const pickAccount = (id: string) => { setAccount(id); const p = state.people.find((x) => x.accountId === id)!; setPerson(p.id); setLang(p.language); setDeal(state.deals.find((d) => d.accountId === id && d.stage !== 'lost')?.id ?? ''); };
  const generate = () => {
    setBusy(true); setFailed(false);
    timer.current = setTimeout(() => { setBusy(false); if (fail) { setFailed(true); return; }
      const out = generateDraft({ type, tone, language, account, deal, person, people, comms: communications, sender: repById(deal?.ownerId ?? null)?.name ?? 'Halvorn account team' });
      dispatch({ type: 'draft/create', draft: { type, tone, language, accountId, dealId: deal?.id, stakeholderId: person.id, subject: out.subject, body: out.body, context: out.context } });
    }, 650);
  };
  const dirty = draft && (subject !== draft.subject || body !== draft.body), save = () => draft && dispatch({ type: 'draft/edit', id: draft.id, subject, body }, 'Draft saved');
  const list = accounts.filter((a) => territory === 'all' || a.territory === territory || a.id === accountId);
  return <>
    <Head title="Prepare the conversation, then decide what goes out" action={<AiNote />}>Drafts are filled from the records you select. Customer messages need a person's approval, and this prototype cannot send anything.</Head>
    <div className="panes c131" style={{ flex: 1 }}>
      <Pane title="New draft">
        <label className="field"><span>Kind</span><select value={type} onChange={(e) => setType(e.target.value as DraftType)}>{(Object.keys(DRAFT_LABEL) as DraftType[]).map((t) => <option key={t} value={t}>{DRAFT_LABEL[t]}{isExternal(t) ? '' : ' (internal)'}</option>)}</select></label>
        <label className="field"><span>Account</span><select value={accountId} onChange={(e) => pickAccount(e.target.value)}>{list.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
        <label className="field"><span>Deal</span><select value={deal?.id ?? ''} onChange={(e) => setDeal(e.target.value)}>{deals.length === 0 && <option value="">No deal</option>}{deals.map((d) => <option key={d.id} value={d.id}>{d.name} ({STAGE_LABEL[d.stage]})</option>)}</select></label>
        <label className="field"><span>Person</span><select value={person.id} onChange={(e) => setPerson(e.target.value)}>{people.map((p) => <option key={p.id} value={p.id}>{p.name}, {p.role}</option>)}</select></label>
        <div className="field"><span>Language</span><Segmented label="Language" value={language} onChange={setLang} options={[['en', 'English'], ['de', 'Deutsch']]} /></div>
        <div className="field"><span>Tone</span><Segmented label="Tone" value={tone} onChange={setTone} options={[['formal', 'Formal'], ['warm', 'Warm'], ['direct', 'Direct']]} /></div>
        <button type="button" className="btn primary" disabled={busy || !allowed('draft.edit')} onClick={generate}>{busy ? 'Writing' : 'Generate draft'}</button>
        <label className="check small muted"><input type="checkbox" checked={fail} onChange={() => setFail(!fail)} /><span>Make the next draft fail, to see the error state</span></label>
      </Pane>
      <div className="pane" style={{ minHeight: 480 }} aria-live="polite">
        {busy ? <div className="stack lg" role="status"><span className="vh">Writing the draft</span>{[60, 95, 88, 92, 40, 90, 70].map((w, i) => <div key={i} className="skeleton" style={{ width: `${w}%` }} />)}</div>
          : failed ? <Empty action={<button type="button" className="btn" onClick={() => { setFail(false); setFailed(false); }}>Turn off the error and go back</button>}>The draft could not be generated. This is a simulated error, and nothing was lost.</Empty>
          : draft ? <><div className="row between wrap"><div className="row wrap" style={{ gap: 12 }}><AiTag>{draft.edited ? 'Simulated AI, edited by a person' : 'Simulated AI draft'}</AiTag><span className={`small ${draft.status === 'approved' ? 't-clear' : draft.status === 'rejected' ? 't-exposed' : draft.status === 'in review' ? 't-watch' : 'muted'}`}>{{ draft: 'Not submitted', 'in review': 'Waiting for approval', approved: isExternal(draft.type) ? 'Approved, not sent' : 'Final', rejected: 'Rejected' }[draft.status]}</span></div><button type="button" className="btn quiet sm" onClick={() => { dispatch({ type: 'draft/delete', id: draft.id }, 'Draft deleted'); setOpen(state.drafts.find((d) => d.id !== draft.id)?.id ?? null); }}>Delete</button></div>
            <label className="field"><span>Subject</span><input className="input" lang={draft.language} value={subject} onChange={(e) => setSubject(e.target.value)} /></label><label className="field grow" style={{ display: 'flex' }}><span>Text</span><textarea lang={draft.language} style={{ flex: 1, minHeight: 340, fontSize: 15 }} value={body} onChange={(e) => setBody(e.target.value)} /></label>
            <div className="row wrap">{dirty && <button type="button" className="btn" onClick={save}>Save changes</button>}{(draft.status === 'draft' || draft.status === 'rejected') && <button type="button" className="btn primary" disabled={!!dirty || !body.trim()} onClick={() => dispatch({ type: 'draft/submit', id: draft.id }, isExternal(draft.type) && state.settings.approvals.message ? 'Sent for approval' : 'Marked as final')}>{isExternal(draft.type) && state.settings.approvals.message ? 'Submit for approval' : 'Mark as final'}</button>}{draft.status === 'in review' && <button type="button" className="btn primary" onClick={() => go('governance', 'approvals')}>Review in Governance</button>}<button type="button" className="btn" onClick={async () => { try { await navigator.clipboard.writeText(`${subject}\n\n${body}`); say('Copied'); } catch { say('Copying is blocked here. Select the text and copy it by hand.', true); } }}>Copy text</button>{dirty && draft.status !== 'draft' && <span className="muted small">Saving returns the draft to the start of the review.</span>}</div></>
          : <Empty>Choose a person and generate a draft. It opens here for editing.</Empty>}
      </div>
      <Pane title="Context used">{draft ? <ul className="list">{draft.context.map((c) => <li key={c}>{mask(c)}</li>)}</ul> : <p className="muted">The records behind a draft are listed here.</p>}{draft?.dealId && <button type="button" className="btn sm" style={{ width: 'fit-content' }} onClick={() => go('deal', draft.dealId)}><Icon n="arrow" size={13} />Open deal room</button>}
        <h2 style={{ marginTop: 10 }}>Your drafts</h2>{state.drafts.length ? <ul className="list">{state.drafts.map((d) => <li key={d.id}><button type="button" aria-pressed={d.id === openId} style={{ width: '100%' }} onClick={() => setOpen(d.id)}><span className={d.id === openId ? 'strong' : ''}>{d.subject}</span><span className="muted small" style={{ display: 'block' }}>{DRAFT_LABEL[d.type]}, {d.language === 'de' ? 'German' : 'English'}, {stamp(d.createdAt)}</span></button></li>)}</ul> : <p className="muted">No drafts yet.</p>}</Pane>
    </div></>;
}

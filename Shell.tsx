import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { accounts } from '../data/accounts';
import { COMPANY, CURRENT_QUARTER, PROFILE, territories, TODAY } from '../data/company';
import { day, dayYear, eur, eurShort, plural, stamp } from '../domain/format';
import { quarterLabel } from '../domain/dates';
import { ROLES } from '../state/permissions';
import { useApp } from '../state/store';
import type { ScreenId, TerritoryFilter } from '../state/store';
import { Icon, Mark, Overlay, OverlayHead, RootCtx, Empty } from './ui';
import { addDays } from '../domain/dates';

export const SCREENS: [ScreenId, string, string][] = [
  ['command', 'Command', 'Revenue Command Center'], ['map', 'Opportunity Map', 'Revenue Opportunity Map'], ['pipeline', 'Pipeline', 'Intelligent Sales Pipeline'], ['accounts', 'Accounts', 'Enterprise Account Intelligence'],
  ['deal', 'Deal Room', 'Deal Intelligence Room'], ['simulator', 'Simulator', 'Revenue Scenario Simulator'], ['copilot', 'Copilot', 'Sales Communication Copilot'], ['automation', 'Automation', 'Sales Workflow Automation'],
  ['analytics', 'Analytics', 'Revenue Analytics'], ['governance', 'Governance', 'AI Governance and Settings'],
];
type Panel = 'search' | 'notices' | 'tasks' | 'profile' | 'forecast' | null;

export function Shell({ children, globalKeys }: { children: ReactNode; globalKeys?: boolean }) {
  const { state, screen, go, territory, setTerritory, summary: s, toast, undo, hush, storageOk } = useApp();
  const root = useRef<HTMLDivElement>(null), nav = useRef<HTMLElement>(null), main = useRef<HTMLElement>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const unread = state.notices.filter((n) => !n.read).length, openTasks = state.tasks.filter((t) => !t.done).length;
  const { target } = useApp();
  const openSearch = (e: { ctrlKey: boolean; metaKey: boolean; key: string; preventDefault: () => void }) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPanel('search'); } };
  // Only the standalone app may listen on the whole document. An embedding host keeps its own shortcuts.
  useEffect(() => { if (!globalKeys) return; document.addEventListener('keydown', openSearch); return () => document.removeEventListener('keydown', openSearch); }, [globalKeys]);
  useEffect(() => { if (main.current) main.current.scrollTop = 0; const n = nav.current, b = n?.querySelector<HTMLElement>('[aria-current]'); if (n && b) n.scrollLeft = b.offsetLeft - n.clientWidth / 2 + b.offsetWidth / 2; }, [screen, target]);
  const scale = Math.max(s.target, s.forecast), w = (n: number) => `${(n / scale) * 100}%`;
  const openGov = () => { setPanel(null); go('governance'); };
  return <RootCtx.Provider value={root}>
    <div className="sp" ref={root} onKeyDown={(e) => openSearch(e)}>
      <header className="topbar">
        <button type="button" className="brand" onClick={() => go('command')} aria-label="SalesPilot AI, go to Command"><Mark /><span>SalesPilot<span> AI</span></span></button>
        <nav className="nav" ref={nav} aria-label="Modules">{SCREENS.map(([id, label, full]) => <button type="button" key={id} title={full} aria-current={id === screen ? 'page' : undefined} onClick={() => go(id)}>{label}</button>)}</nav>
        <div className="tools">
          <button type="button" className="icon-btn" aria-label="Search and commands, Control K" onClick={() => setPanel('search')}><Icon n="search" /></button>
          <button type="button" className="icon-btn" aria-label={`Tasks, ${openTasks} open`} onClick={() => setPanel('tasks')}><Icon n="tasks" />{openTasks > 0 && <span className="count">{openTasks}</span>}</button>
          <button type="button" className="icon-btn" aria-label={`Notifications, ${unread} unread`} onClick={() => setPanel('notices')}><Icon n="bell" />{unread > 0 && <span className="count">{unread}</span>}</button>
          <button type="button" className="who" onClick={() => setPanel('profile')} aria-label={`${PROFILE.name}, demonstration account`}><b>{PROFILE.initials}</b><span>{PROFILE.name}<i>Demo account</i></span></button>
        </div>
      </header>
      <div className="horizon">
        <label><span className="vh">Territory</span><select value={territory} onChange={(e) => setTerritory(e.target.value as TerritoryFilter)} style={{ minHeight: 30, padding: '3px 28px 3px 9px', width: 156 }}><option value="all">All territories</option>{territories.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
        <div className="hz-bar" role="group" aria-label={`${quarterLabel(CURRENT_QUARTER)}: closed ${eur(s.closed)}, weighted ${eur(s.weighted)}, target ${eur(s.target)}`}>
          <button type="button" className="hz-closed" style={{ width: w(s.closed) }} title={`Closed ${eur(s.closed)}`} onClick={() => setPanel('forecast')}>Closed {eurShort(s.closed)}</button>
          <button type="button" className="hz-w" style={{ width: w(s.weighted) }} title={`Weighted ${eur(s.weighted)}`} onClick={() => setPanel('forecast')}>Weighted {eurShort(s.weighted)}</button>
          {s.gap > 0 && <button type="button" className="hz-gap" style={{ width: w(s.gap) }} title={`Gap ${eur(s.gap)}`} onClick={() => setPanel('forecast')}>{s.gap / scale > 0.09 ? 'Gap' : ''}</button>}
        </div>
        <div className="hz-key"><span>{quarterLabel(CURRENT_QUARTER)} forecast <b>{eurShort(s.forecast)}</b></span><span className="opt">Target <b>{eurShort(s.target)}</b></span><span className="sp-hide">{s.gap > 0 ? 'Gap' : 'Ahead by'} <b className={s.gap > 0 ? 't-watch' : 't-clear'}>{eurShort(Math.abs(s.gap))}</b></span></div>
      </div>
      <main className="main" ref={main}>{children}</main>
      {panel === 'search' && <Search onClose={() => setPanel(null)} />}
      {panel === 'notices' && <Notices onClose={() => setPanel(null)} />}
      {panel === 'tasks' && <Tasks onClose={() => setPanel(null)} />}
      {panel === 'forecast' && <ForecastMath onClose={() => setPanel(null)} />}
      {panel === 'profile' && <Overlay kind="drawer" label="Demonstration account" onClose={() => setPanel(null)}><OverlayHead title={PROFILE.name} onClose={() => setPanel(null)} /><div className="stack lg">
        <p>{ROLES[state.settings.role].label}. This is a demonstration account. Nobody is signed in and no identity is checked.</p>
        <p className="muted">{COMPANY.name}: {COMPANY.about}</p>
        <p className="muted">The demo clock is fixed at {dayYear(TODAY)}, so all intervals stay the same whenever you open it.</p>
        <p className="muted">{storageOk ? 'Your changes are kept in this browser only.' : 'This browser blocks local storage, so changes last until you close the page.'}</p>
        <div className="row wrap"><button type="button" className="btn" onClick={openGov}>Roles and settings</button><ResetButton /></div></div></Overlay>}
      {toast && <div className={`toast ${toast.bad ? 'bad' : ''}`} role="status"><span>{toast.text}</span>{toast.undo ? <button type="button" onClick={undo}>Undo</button> : <button type="button" onClick={hush} aria-label="Dismiss">OK</button>}</div>}
    </div>
  </RootCtx.Provider>;
}

export function ResetButton() {
  const { dispatch } = useApp(); const [sure, setSure] = useState(false);
  return sure ? <><button type="button" className="btn danger" onClick={() => { dispatch({ type: 'reset' }, 'Demo data restored'); setSure(false); }}>Yes, reset everything</button><button type="button" className="btn quiet" onClick={() => setSure(false)}>Keep my changes</button></> : <button type="button" className="btn" onClick={() => setSure(true)}><Icon n="reset" size={14} />Reset demo</button>;
}

function ForecastMath({ onClose }: { onClose: () => void }) {
  const { summary: s, scoped, territory, go } = useApp();
  const rows = scoped.filter((d) => d.stage !== 'lost' && d.closeDate.slice(0, 4) === '2026' && Number(d.closeDate.slice(5, 7)) >= 10).sort((a, b) => Number(b.stage === 'won') - Number(a.stage === 'won') || b.value * b.probability - a.value * a.probability);
  return <Overlay label="How the forecast is calculated" wide onClose={onClose}><OverlayHead title="How the forecast is calculated" onClose={onClose} /><div className="stack lg">
    <p className="formula">{eur(s.closed)} closed + {eur(s.weighted)} weighted = <b className="strong" style={{ color: 'var(--text)' }}>{eur(s.forecast)}</b>. Weighted value is each deal's value multiplied by its probability.</p>
    <p className="muted small">Range {eurShort(s.low)} to {eurShort(s.high)}: the 80 percent interval if every deal closes or fails independently. {territory === 'all' ? 'All territories.' : `${territories.find((t) => t.id === territory)!.name} only.`}</p>
    <div className="scroll-x"><table className="table"><thead><tr><th>Deal</th><th>Closing</th><th className="num">Value</th><th className="num">Probability</th><th className="num">Counts as</th></tr></thead><tbody>{rows.map((d) => <tr key={d.id} className="click" onClick={() => { onClose(); go('deal', d.id); }}><td><button type="button" className="link">{d.name}</button></td><td>{day(d.closeDate)}</td><td className="num">{eur(d.value)}</td><td className="num">{Math.round(d.probability * 100)}%</td><td className="num strong">{eur(d.value * d.probability)}</td></tr>)}</tbody></table></div></div></Overlay>;
}

function Search({ onClose }: { onClose: () => void }) {
  const { state, go, setTerritory } = useApp(); const [q, setQ] = useState(''), [i, setI] = useState(0);
  const results = useMemo(() => {
    const t = q.trim().toLowerCase(); type R = { label: string; sub: string; run: () => void };
    const all: R[] = [
      ...SCREENS.map(([id, , full]) => ({ label: full, sub: 'Module', run: () => go(id) })),
      ...state.deals.map((d) => ({ label: d.name, sub: `${d.id}, ${accounts.find((a) => a.id === d.accountId)!.name}`, run: () => go('deal', d.id) })),
      ...accounts.map((a) => ({ label: a.name, sub: `Account, ${a.industry}`, run: () => go('accounts', a.id) })),
      ...state.people.map((p) => ({ label: p.name, sub: `${p.title}, ${accounts.find((a) => a.id === p.accountId)!.name}`, run: () => go('accounts', p.accountId) })),
      ...territories.map((x) => ({ label: `Show only ${x.name}`, sub: 'Territory filter', run: () => setTerritory(x.id) })), { label: 'Show all territories', sub: 'Territory filter', run: () => setTerritory('all') },
    ];
    return (t ? all.filter((r) => t.split(/\s+/).every((w) => `${r.label} ${r.sub}`.toLowerCase().includes(w))) : all.slice(0, 10)).slice(0, 12);
  }, [q, state.deals, state.people, go, setTerritory]);
  const pick = (n: number) => { const r = results[n]; if (r) { onClose(); r.run(); } };
  return <Overlay label="Search" flush onClose={onClose}><div className="cmd"><input data-autofocus placeholder="Search deals, accounts, people and modules" aria-label="Search" value={q} onChange={(e) => { setQ(e.target.value); setI(0); }} onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setI(Math.min(results.length - 1, i + 1)); } if (e.key === 'ArrowUp') { e.preventDefault(); setI(Math.max(0, i - 1)); } if (e.key === 'Enter') pick(i); }} />
    {results.length ? <ul style={{ padding: '6px 0' }}>{results.map((r, n) => <li key={r.label + r.sub}><button type="button" aria-selected={n === i} onClick={() => pick(n)}><span className="clip">{r.label}</span><span className="muted small clip">{r.sub}</span></button></li>)}</ul> : <Empty>Nothing matches “{q}”. Try a company, a person or a deal name.</Empty>}</div></Overlay>;
}

function Notices({ onClose }: { onClose: () => void }) {
  const { state, dispatch, go } = useApp();
  return <Overlay kind="drawer" label="Notifications" onClose={onClose}><OverlayHead title="Notifications" onClose={onClose} />
    {state.notices.length === 0 ? <Empty>No notifications.</Empty> : <><button type="button" className="btn quiet sm" onClick={() => dispatch({ type: 'notice/read' })}>Mark all as read</button><ul className="list" style={{ marginTop: 12 }}>{state.notices.slice(0, 60).map((n) => <li key={n.id}><button type="button" style={{ width: '100%' }} onClick={() => { dispatch({ type: 'notice/read', id: n.id }); if (n.link) { go(n.link.screen as ScreenId, n.link.id); onClose(); } }}><span className={n.read ? 'muted' : 'strong'}>{n.text}</span><span className="muted tiny" style={{ display: 'block', marginTop: 2 }}>{stamp(n.at)}{n.read ? '' : ', unread'}</span></button></li>)}</ul></>}</Overlay>;
}

function Tasks({ onClose }: { onClose: () => void }) {
  const { state, dispatch, go } = useApp(); const [title, setTitle] = useState(''), [due, setDue] = useState(addDays(TODAY, 3)), [show, setShow] = useState<'open' | 'done'>('open');
  const list = state.tasks.filter((t) => t.done === (show === 'done')).sort((a, b) => a.due.localeCompare(b.due));
  const add = () => { if (title.trim()) { dispatch({ type: 'task/add', title: title.trim(), due }); setTitle(''); } };
  return <Overlay kind="drawer" label="Tasks" onClose={onClose}><OverlayHead title="Tasks" onClose={onClose} /><div className="stack lg">
    <form className="stack" onSubmit={(e) => { e.preventDefault(); add(); }}><label className="field"><span>New task</span><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What needs doing?" /></label><div className="row"><label className="grow"><span className="vh">Due date</span><input className="input" type="date" value={due} onChange={(e) => e.target.value && setDue(e.target.value)} /></label><button className="btn primary" disabled={!title.trim()}>Add task</button></div></form>
    <div className="row"><button type="button" className="btn sm" aria-pressed={show === 'open'} onClick={() => setShow(show === 'open' ? 'done' : 'open')}>{show === 'open' ? 'Show completed' : 'Show open'}</button><span className="muted small">{plural(list.length, 'task')}</span></div>
    {list.length === 0 ? <Empty>{show === 'open' ? 'Nothing open. Well done.' : 'No completed tasks yet.'}</Empty> : <ul className="list">{list.map((t) => <li key={t.id} className="row top"><label className="check grow"><input type="checkbox" checked={t.done} onChange={() => dispatch({ type: 'task/toggle', id: t.id }, t.done ? 'Task reopened' : 'Task completed')} /><span>{t.title}<span className="tiny muted" style={{ display: 'block' }}>Due {day(t.due)}{t.due < TODAY && !t.done ? ', overdue' : ''}. {t.source === 'automation' ? 'From automation' : t.source === 'recommendation' ? 'From an accepted suggestion' : 'Added by hand'}{t.dealId && <>. <button type="button" className="link" onClick={(e) => { e.preventDefault(); onClose(); go('deal', t.dealId); }}>Open deal</button></>}</span></span></label><button type="button" className="icon-btn" aria-label={`Delete ${t.title}`} onClick={() => dispatch({ type: 'task/delete', id: t.id }, 'Task deleted')}><Icon n="close" size={12} /></button></li>)}</ul>}</div></Overlay>;
}

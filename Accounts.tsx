import { useMemo, useState } from 'react';
import { accounts } from '../data/accounts';
import { communications } from '../data/communications';
import { productById, territoryName } from '../data/company';
import { daysUntil } from '../domain/dates';
import { whiteSpace } from '../domain/expansion';
import { day, dayYear, eur, eurShort, monthYear, plural } from '../domain/format';
import { isOpen, STAGE_LABEL } from '../domain/pipeline';
import { sum } from '../domain/revenue';
import { accountHealth, healthLevel, LEVEL_LABEL } from '../domain/risk';
import { InfluenceMap } from '../components/InfluenceMap';
import { AiNote } from '../components/Recommendations';
import { Empty, Head, Meter, Pane, Risk, RiskMark } from '../components/ui';
import { simulatedAi } from '../services/ai';
import { useApp } from '../state/store';

export function Accounts() {
  const { state, territory, target, go, risks, mask } = useApp();
  const [id, setId] = useState(target ?? 'ashcombe'), [q, setQ] = useState(''), [industry, setIndustry] = useState('all'), [sort, setSort] = useState('health'), [channel, setChannel] = useState('all');
  const list = useMemo(() => accounts.filter((a) => (territory === 'all' || a.territory === territory) && (industry === 'all' || a.industry === industry) && (!q || `${a.name} ${a.city}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => sort === 'health' ? accountHealth(a) - accountHealth(b) : sort === 'renewal' ? (a.renewalDate ?? '9').localeCompare(b.renewalDate ?? '9') : a.name.localeCompare(b.name)), [territory, industry, q, sort]);
  const a = list.find((x) => x.id === id) ?? (target ? accounts.find((x) => x.id === id) : undefined) ?? list[0];
  const deals = a ? state.deals.filter((d) => d.accountId === a.id) : [], open = deals.filter(isOpen), people = a ? state.people.filter((p) => p.accountId === a.id) : [];
  const comms = a ? communications.filter((c) => c.accountId === a.id && (channel === 'all' || c.channel === channel)).sort((x, y) => y.date.localeCompare(x.date)) : [];
  const h = a ? accountHealth(a) : 0;
  return <div className="panes c12" style={{ flex: 1, borderTop: 0 }}>
    <div className="pane"><h1>Accounts</h1><input className="input" type="search" aria-label="Search accounts" placeholder="Search accounts" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="row"><select aria-label="Industry" value={industry} onChange={(e) => setIndustry(e.target.value)}><option value="all">All industries</option>{[...new Set(accounts.map((x) => x.industry))].map((x) => <option key={x}>{x}</option>)}</select><select aria-label="Sort accounts" value={sort} onChange={(e) => setSort(e.target.value)}><option value="health">Weakest health</option><option value="renewal">Next renewal</option><option value="name">Name</option></select></div>
      {list.length ? <ul className="list" style={{ margin: '0 -16px' }}>{list.map((x) => <li key={x.id} style={{ padding: 0 }}><button type="button" aria-pressed={x.id === a?.id} onClick={() => setId(x.id)} style={{ width: '100%', padding: '10px 16px', background: x.id === a?.id ? 'var(--blue-wash)' : undefined }}><span className="row between"><span className="strong clip">{x.name}</span><span className="tag"><RiskMark level={healthLevel(accountHealth(x))} />{accountHealth(x)}</span></span><span className="muted small">{sort === 'renewal' ? (x.renewalDate ? `Renews ${dayYear(x.renewalDate)}` : 'No contract yet') : `${x.industry}, ${x.city}`}</span></button></li>)}</ul> : <Empty>No account matches.</Empty>}</div>
    {a ? <div style={{ background: 'var(--pane)', minWidth: 0 }}>
      <Head title={a.name} action={<><button type="button" className="btn" onClick={() => go('map', a.id)}>Relationship map</button><button type="button" className="btn" onClick={() => go('copilot', a.id)}>Write a message</button></>}>{a.profile} {a.customerSince ? `Customer since ${a.customerSince}.` : 'Not a customer yet.'}</Head>
      <div className="panes c2">
        <Pane ai title="Account summary" action={<AiNote />}><div className="stack">{simulatedAi.summariseAccount(a, state.deals, communications).map((t) => <p key={t}>{t}</p>)}</div></Pane>
        <Pane title={<span className="row"><RiskMark level={healthLevel(h)} />Health {h}, {LEVEL_LABEL[healthLevel(h)].toLowerCase()}</span>} note="40% product usage + 30% support satisfaction + 30% engagement"><div className="stack lg">{([['Product usage', a.usage], ['Support satisfaction', a.support], ['Engagement', a.engagement]] as const).map(([l, v]) => <div key={l}><div className="row between small" style={{ marginBottom: 5 }}><span>{l}</span><b>{v}</b></div><Meter value={v / 100} /></div>)}</div></Pane>
        <Pane title="Profile"><dl className="ledger">{([['Industry', a.industry], ['Territory', `${territoryName(a.territory)}, ${a.city}`], ['Employees', a.employees.toLocaleString('en-GB')], ['Annual revenue', `€${a.revenueM.toLocaleString('en-GB')} million`], ['Contracts with us', a.annualValue ? `${eur(a.annualValue)} a year` : 'None'], ['Products in use', a.products.map((p) => productById(p).name).join(', ') || 'None'], ['Contract renewal', a.renewalDate ? `${dayYear(a.renewalDate)}, in ${daysUntil(a.renewalDate)} days` : 'No contract']] as const).map(([k, v]) => <div key={k}><dt className="muted">{k}</dt><dd className={k === 'Contract renewal' && a.renewalDate && daysUntil(a.renewalDate) < 60 ? 't-watch' : ''}>{v}</dd></div>)}</dl></Pane>
        <Pane title="Customer concerns"><ul className="list">{a.concerns.map((c) => <li key={c}>{c}</li>)}</ul><h2 style={{ marginTop: 8 }}>Account history</h2><ul className="timeline">{[...a.history].reverse().map((x) => <li key={x.date}><time>{monthYear(x.date + '-01')}</time><span>{x.text}</span></li>)}</ul></Pane>
        <Pane title="Deals" note={open.length ? `${plural(open.length, 'open deal')} worth ${eur(sum(open.map((d) => d.value)))}` : 'No open deals'}>{deals.length ? <div className="scroll-x"><table className="table"><thead><tr><th>Deal</th><th>Stage</th><th className="num">Value</th><th>Risk</th></tr></thead><tbody>{deals.map((d) => <tr key={d.id} className="click" onClick={() => go('deal', d.id)}><td><button type="button" className="link">{d.name}</button></td><td>{STAGE_LABEL[d.stage]}</td><td className="num">{eurShort(d.value)}</td><td>{isOpen(d) ? <Risk r={risks.get(d.id)!} compact /> : ''}</td></tr>)}</tbody></table></div> : <Empty>No deals yet.</Empty>}</Pane>
        <Pane title="Expansion opportunities" note="Products that fit the industry and are neither in use nor under discussion">{(() => { const ws = whiteSpace(a, state.deals); return ws.length ? <ul className="list">{ws.map((w) => <li key={w.productId}><div className="row between"><b className="strong">{productById(w.productId).name}</b><span>{eurShort(w.potential)} typical value</span></div><p className="muted small" style={{ margin: '2px 0 6px' }}>{w.reason}</p><div className="row small"><span className="muted">Fit {w.fit}</span><div className="grow"><Meter value={w.fit / 100} /></div></div></li>)}</ul> : <Empty>Every fitting product is already in use or under discussion.</Empty>; })()}</Pane>
        <Pane title="Stakeholders" note="Position shows support and influence. Lines show who reports to whom."><InfluenceMap key={a.id} people={people} /></Pane>
        <Pane title="Communication" action={<select aria-label="Channel" style={{ width: 130 }} value={channel} onChange={(e) => setChannel(e.target.value)}><option value="all">All channels</option><option>Email</option><option>Call</option><option>Meeting</option></select>}>{comms.length ? <ul className="list">{comms.map((c) => <li key={c.id} lang={c.language}><div className="row between"><b className="strong">{c.subject}</b><span className="muted small">{day(c.date)}</span></div><p className="muted small" lang="en">{c.channel} {c.direction === 'in' ? 'from' : c.channel === 'Email' ? 'to' : 'with'} {people.find((p) => p.id === c.stakeholderId)?.name}</p><p style={{ marginTop: 4 }}>{mask(c.body)}</p></li>)}</ul> : <Empty>No {channel === 'all' ? 'conversations' : `${channel.toLowerCase()}s`} recorded.</Empty>}</Pane>
      </div></div> : <div className="pane"><Empty>Select another territory or clear the filters to see accounts.</Empty></div>}
  </div>;
}

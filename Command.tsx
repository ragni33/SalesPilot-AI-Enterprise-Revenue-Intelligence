import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { accounts } from '../data/accounts';
import { CURRENT_QUARTER, territories } from '../data/company';
import { allClosed } from '../domain/analytics';
import { daysUntil, quarterLabel, quarterOf } from '../domain/dates';
import { day, eur, eurShort, pct, plural } from '../domain/format';
import { isOpen, OPEN_STAGES, STAGE_LABEL } from '../domain/pipeline';
import { performance, sum, summarise, trailingYear, weighted } from '../domain/revenue';
import { revenueAtRisk } from '../domain/risk';
import { Key, Waterfall, ChartPane, COLORS } from '../components/charts';
import type { Step } from '../components/charts';
import { AiNote, RecommendationItem } from '../components/Recommendations';
import { Empty, Head, Pane, Risk, useTip } from '../components/ui';
import { simulatedAi } from '../services/ai';
import { territoryOf, useApp } from '../state/store';

export function Command() {
  const { state, scoped, summary: s, risks, go, territory, setTerritory, targetFor } = useApp();
  const inQ = scoped.filter((d) => isOpen(d) && quarterOf(d.closeDate) === CURRENT_QUARTER);
  const perf = useMemo(() => performance(trailingYear(allClosed(scoped).filter((r) => territory === 'all' || territoryOf(r.accountId) === territory), CURRENT_QUARTER)), [scoped, territory]);
  const risk = revenueAtRisk(inQ, (d) => risks.get(d.id)!.score);
  const steps: Step[] = [
    { label: 'Closed', value: s.closed, kind: 'total', tone: 'silver' },
    ...[...OPEN_STAGES].reverse().map((st) => ({ st, v: sum(inQ.filter((d) => d.stage === st).map(weighted)) })).filter((x) => x.v > 0).map((x): Step => ({ label: STAGE_LABEL[x.st], value: x.v, kind: 'add', tip: `${plural(inQ.filter((d) => d.stage === x.st).length, 'deal')}, weighted by probability`, onClick: () => go('pipeline') })),
    ...(s.gap > 0 ? [{ label: 'Gap', value: s.gap, kind: 'gap', tip: 'Still needed to reach the target' } as Step] : []),
    { label: 'Target', value: s.target, kind: 'total', tone: 'target' },
  ];
  const milestones = scoped.filter(isOpen).flatMap((d) => d.milestones.filter((m) => !m.done).slice(0, 1).map((m) => ({ d, m }))).sort((a, b) => a.m.date.localeCompare(b.m.date)).slice(0, 6);
  const insights = useMemo(() => scoped.filter((d) => isOpen(d) && risks.get(d.id)!.signals.length).sort((a, b) => weighted(b) * risks.get(b.id)!.score - weighted(a) * risks.get(a.id)!.score).slice(0, 3).map((d) => simulatedAi.recommend(d, risks.get(d.id)!, accounts.find((a) => a.id === d.accountId)!, state.people.filter((p) => p.accountId === d.accountId))[0]), [scoped, risks, state.people]);

  return <>
    <Head title={s.gap > 0 ? `${quarterLabel(CURRENT_QUARTER)} is on course to finish ${eurShort(s.gap)} below target` : `${quarterLabel(CURRENT_QUARTER)} is on course to finish ${eurShort(-s.gap)} above target`}>
      {plural(inQ.length, 'open deal')} can still close by 31 December. {risk > 0 ? `${eurShort(risk)} of their weighted value sits in exposed deals.` : 'None of them is exposed.'}
    </Head>
    <div className="panes c21">
      <ChartPane title="From closed revenue to target" note="Each blue step is deal value multiplied by probability." table={{ head: ['Step', 'EUR'], rows: steps.map((x) => [x.label, Math.round(x.value)]), file: 'forecast-bridge.csv' }}
        legend={<><Key color={COLORS.silver}>Closed</Key><Key color={COLORS.blue}>Weighted open deals</Key></>}><Waterfall steps={steps} height={320} /></ChartPane>
      <Ledger rows={[
        ['Revenue target', eur(s.target), `Sum of the territory targets for ${quarterLabel(CURRENT_QUARTER)}. Change them in Governance.`],
        ['Closed revenue', eur(s.closed), 'Value of all deals closed as won this quarter.'],
        ['Weighted pipeline', eur(s.weighted), `Value × probability for ${s.openCount} open deals with a closing date this quarter.`],
        ['Forecast', eur(s.forecast), 'Closed revenue + weighted pipeline.'],
        ['Forecast range', `${eurShort(s.low)} to ${eurShort(s.high)}`, '80 percent interval, assuming deals close independently of each other.'],
        ['Pipeline coverage', s.coverage === null ? 'Target met' : `${s.coverage.toFixed(2)}×`, `Open pipeline of ${eurShort(s.open)} ÷ the ${eurShort(Math.max(0, s.target - s.closed))} still missing after closed revenue.`],
        ['Revenue at risk', eur(risk), 'Weighted value of open deals this quarter with a risk score of 60 or more.'],
        ['Average deal size', eur(perf.avgDeal), `Mean value of ${perf.won} deals won in the last four quarters.`],
        ['Win rate', pct(perf.winRate, 1), `${perf.won} won ÷ ${perf.won + perf.lost} closed in the last four quarters.`],
        ['Sales cycle', `${Math.round(perf.cycle)} days`, 'Mean days from creation to signature, deals won in the last four quarters.'],
      ]} />
    </div>
    <div className="panes c21" style={{ borderTop: 0 }}>
      <Regions rows={territories.map((t) => ({ t, s: summarise(state.deals.filter((d) => territoryOf(d.accountId) === t.id), CURRENT_QUARTER, targetFor(t.id)), risk: revenueAtRisk(state.deals.filter((d) => territoryOf(d.accountId) === t.id && quarterOf(d.closeDate) === CURRENT_QUARTER), (d) => risks.get(d.id)!.score) }))} active={territory} pick={(id) => setTerritory(territory === id ? 'all' : id as typeof territory)} />
      <Pane title="Next milestones">{milestones.length ? <ul className="timeline">{milestones.map(({ d, m }) => <li key={m.id}><time dateTime={m.date} className={daysUntil(m.date) < 0 ? 't-watch' : ''}>{day(m.date)}</time><div className="row between top"><div style={{ minWidth: 0 }}><button type="button" className="link" onClick={() => go('deal', d.id)}>{d.name}</button><p className="muted small">{m.label}{daysUntil(m.date) < 0 ? `, ${-daysUntil(m.date)} days late` : ''}</p></div><Risk r={risks.get(d.id)!} compact /></div></li>)}</ul> : <Empty>No open milestones.</Empty>}</Pane>
    </div>
    <div className="panes" style={{ borderTop: 0 }}><Pane ai title="Where attention could help most" note="Ranked by weighted value and risk score." action={<AiNote />}>{insights.length ? <ul className="panes c3" style={{ background: 'none', border: 0, gap: 28 }}>{insights.map((r) => <div key={r.id} className="stack"><button type="button" className="link small" style={{ width: 'fit-content' }} onClick={() => go('deal', r.dealId)}>{state.deals.find((d) => d.id === r.dealId)!.name}</button><ul><RecommendationItem rec={r} /></ul></div>)}</ul> : <Empty>No open deal in this territory triggers a risk rule.</Empty>}</Pane></div>
  </>;
}

function Ledger({ rows }: { rows: [string, ReactNode, string][] }) {
  const [open, setOpen] = useState<string | null>(null);
  return <Pane title="Quarter in figures" note="Select a name to see how it is worked out."><dl className="ledger">{rows.map(([k, v, how]) => <div key={k}><dt><button type="button" aria-expanded={open === k} style={{ fontSize: 14, color: 'var(--text)' }} onClick={() => setOpen(open === k ? null : k)}>{k}</button>{open === k && <p className="muted small" style={{ marginTop: 4, maxWidth: '44ch' }}>{how}</p>}</dt><dd>{v}</dd></div>)}</dl></Pane>;
}

function Regions({ rows, active, pick }: { rows: { t: (typeof territories)[number]; s: ReturnType<typeof summarise>; risk: number }[]; active: string; pick: (id: string) => void }) {
  const { bind, tip } = useTip(); const max = Math.max(...rows.map((r) => Math.max(r.s.target, r.s.forecast)));
  return <ChartPane title="Regional performance" note="Closed and weighted revenue against each territory target. Select a row to filter every module." table={{ head: ['Territory', 'Target', 'Closed', 'Weighted', 'Forecast', 'Gap', 'At risk'], rows: rows.map(({ t, s, risk }) => [t.name, ...[s.target, s.closed, s.weighted, s.forecast, s.gap, risk].map(Math.round)]), file: 'regional-performance.csv' }} legend={<><Key color={COLORS.silver}>Closed</Key><Key color={COLORS.blue}>Weighted</Key><Key color="#E9ECF3" line>Target</Key></>}>
    <div className="scroll-x"><table className="table" style={{ minWidth: 330 }}><thead><tr><th>Territory</th><th style={{ width: '40%' }}><span className="vh">Progress</span></th><th className="num">Forecast</th><th className="num">To target</th></tr></thead><tbody>{rows.map(({ t, s, risk }) => <tr key={t.id} className="click" style={active === t.id ? { background: 'var(--blue-wash)' } : undefined} onClick={() => pick(t.id)} {...bind(<><b>{t.name}</b>Closed {eur(s.closed)}<br />Weighted {eur(s.weighted)}<br />Target {eur(s.target)}<br />At risk {eur(risk)}</>)}><td><button type="button" aria-pressed={active === t.id}>{t.name}</button></td>
      <td><div style={{ position: 'relative', height: 14, display: 'flex', gap: 2 }}><i style={{ width: `${(s.closed / max) * 100}%`, background: 'var(--silver)', transition: 'width .4s' }} /><i style={{ width: `${(s.weighted / max) * 100}%`, background: 'var(--blue)', transition: 'width .4s' }} /><i style={{ position: 'absolute', left: `${(s.target / max) * 100}%`, marginLeft: -2, top: -4, bottom: -4, borderLeft: '2px dashed var(--text)' }} /></div></td>
      <td className="num strong">{eurShort(s.forecast)}</td><td className={`num ${s.gap > 0 ? 't-watch' : 't-clear'}`}>{s.gap > 0 ? '−' : '+'}{eurShort(Math.abs(s.gap))}</td></tr>)}</tbody></table></div>{tip}</ChartPane>;
}

import { useMemo, useState } from 'react';
import type { OpenStage } from '../types';
import { accounts } from '../data/accounts';
import { CURRENT_QUARTER, territories } from '../data/company';
import { quarterLabel, quarterOf, shiftQuarter, isDate } from '../domain/dates';
import { chanceText, eur, eurShort, pct, signed } from '../domain/format';
import { isOpen, OPEN_STAGES, STAGE_LABEL } from '../domain/pipeline';
import { applyScenario, chanceOfReaching, flatConversion, histogram, newScenario, outcomeDistribution, runScenario, sensitivity } from '../domain/scenario';
import { sum, summarise, weighted } from '../domain/revenue';
import { ChartPane, COLORS, Key, OutcomeChart, RangeRow, Tornado, Waterfall } from '../components/charts';
import type { Step } from '../components/charts';
import { AiTag, CalcTag, Empty, Head, Icon, NumberInput, Pane, Slider } from '../components/ui';
import { simulatedAi } from '../services/ai';
import { totalTarget } from '../state/reducer';
import { territoryOf, useApp } from '../state/store';

export function Simulator() {
  const { state, dispatch, risks, territory, targetFor, go } = useApp(); const sc = state.working;
  const [ai, setAi] = useState(false), [name, setName] = useState(''), [saving, setSaving] = useState(false), [all, setAll] = useState(false);
  const set = (patch: Partial<typeof sc>) => dispatch({ type: 'scenario/set', patch });
  const scoped = useMemo(() => state.deals.filter((d) => territory === 'all' || territoryOf(d.accountId) === territory), [state.deals, territory]);
  const base = targetFor(territory), scale = totalTarget(state.settings) ? sc.target / totalTarget(state.settings) : 1;
  const local = useMemo(() => ({ ...sc, target: base * scale }), [sc, base, scale]);
  const res = useMemo(() => runScenario(scoped, local, base), [scoped, local, base]);
  const applied = useMemo(() => applyScenario(scoped, local), [scoped, local]);
  const dist = useMemo(() => outcomeDistribution(applied, sc.quarter), [applied, sc.quarter]);
  const aiDeals = useMemo(() => applied.map((d) => (isOpen(d) ? { ...d, probability: d.probability === 0 ? 0 : simulatedAi.suggestProbability(d, risks.get(d.id)!, state.people.filter((p) => p.accountId === d.accountId)).value } : d)), [applied, risks, state.people]);
  const aiDist = useMemo(() => outcomeDistribution(aiDeals, sc.quarter), [aiDeals, sc.quarter]), aiSum = summarise(aiDeals, sc.quarter, local.target);
  const bars = useMemo(() => histogram(dist), [dist]), aiBars = useMemo(() => histogram(aiDist), [aiDist]);
  const chance = chanceOfReaching(dist, local.target), e = res.expected, changed = Object.keys(sc.overrides).length;
  const qs = [0, 1, 2].map((n) => shiftQuarter(CURRENT_QUARTER, n));
  const rows = scoped.filter((d) => isOpen(d) && (all || quarterOf(sc.overrides[d.id]?.closeDate ?? d.closeDate) === sc.quarter || quarterOf(d.closeDate) === sc.quarter)).sort((a, b) => b.value - a.value);
  const sens = sensitivity(applied, sc.quarter).slice(0, 8);
  const bridge: Step[] = [{ label: 'Pipeline today', value: res.baseline.forecast, kind: 'total' }, ...res.drivers.map((d): Step => ({ label: d.label, value: d.delta, kind: 'delta' })), { label: 'Scenario', value: e.forecast, kind: 'total' }];
  const touched = Math.abs(e.forecast - res.baseline.forecast) > 1;
  const terr = territories.filter((t) => territory === 'all' || t.id === territory).map((t) => ({ t, r: runScenario(state.deals.filter((d) => territoryOf(d.accountId) === t.id), { ...sc, target: targetFor(t.id) * scale }, targetFor(t.id)) }));
  const tMax = Math.max(...terr.map((x) => Math.max(x.r.best, x.r.expected.target))) * 1.05;
  const compare = [{ ...newScenario(sc.quarter, totalTarget(state.settings), 'Pipeline today'), id: 'base' }, { ...sc, id: 'working', name: 'Working scenario' }, ...state.scenarios].map((x) => { const f = totalTarget(state.settings) ? x.target / totalTarget(state.settings) : 1; const s = { ...x, target: base * f }; return { x, r: runScenario(scoped, s, base), chance: chanceOfReaching(outcomeDistribution(applyScenario(scoped, s), x.quarter), s.target) }; });
  const cMax = Math.max(...compare.map((c) => Math.max(c.r.best, c.r.expected.target))) * 1.04;
  const preset = (v: number) => set({ conversion: Object.fromEntries(OPEN_STAGES.map((s) => [s, v])) as Record<OpenStage, number> });

  return <>
    <Head title={`${quarterLabel(sc.quarter)}: ${chanceText(chance)} calculated chance of reaching ${eurShort(local.target)}`} action={<><button type="button" className="btn" disabled={!touched && !changed && sc.target === totalTarget(state.settings)} onClick={() => dispatch({ type: 'scenario/reset' }, 'Scenario reset')}><Icon n="reset" size={14} />Reset</button><button type="button" className="btn primary" onClick={() => setSaving(true)}>Save scenario</button></>}>
      Change anything below. The pipeline itself stays untouched until someone approves the change.
    </Head>
    {saving && <form className="row wrap" style={{ padding: '0 16px 16px' }} onSubmit={(x) => { x.preventDefault(); if (name.trim()) { dispatch({ type: 'scenario/save', name: name.trim() }, 'Scenario saved'); setName(''); setSaving(false); } }}><input className="input" autoFocus style={{ width: 280 }} aria-label="Scenario name" placeholder="Name, for example Ashcombe slips" value={name} onChange={(x) => setName(x.target.value)} /><button className="btn primary" disabled={!name.trim()}>Save</button><button type="button" className="btn quiet" onClick={() => setSaving(false)}>Cancel</button></form>}
    <div className="panes c12">
      <Pane title="Assumptions" action={<CalcTag />}>
        <label className="field"><span>Quarter</span><select value={sc.quarter} onChange={(x) => set({ quarter: x.target.value })}>{qs.map((q) => <option key={q} value={q}>{quarterLabel(q)}</option>)}</select></label>
        <Slider label="Revenue target, all territories" min={8_000_000} max={20_000_000} step={10_000} value={sc.target} onChange={(target) => set({ target })} format={eurShort} />
        <hr style={{ border: 0, borderTop: '1px solid var(--line)', width: '100%', margin: 0 }} />
        <div className="row between"><h3>Conversion by stage</h3><button type="button" className="link small" onClick={() => set({ conversion: flatConversion() })}>Set to 100%</button></div>
        <p className="muted small">Multiplies the probability of every deal in the stage.</p>
        {OPEN_STAGES.map((s) => <Slider key={s} label={STAGE_LABEL[s]} min={0} max={1.5} step={0.05} value={sc.conversion[s]} onChange={(v) => set({ conversion: { ...sc.conversion, [s]: v } })} format={(v) => pct(v)} />)}
        <div className="row wrap"><button type="button" className="btn sm" onClick={() => preset(0.8)}>All at 80%</button><button type="button" className="btn sm" onClick={() => preset(1.15)}>All at 115%</button></div>
        <hr style={{ border: 0, borderTop: '1px solid var(--line)', width: '100%', margin: 0 }} />
        <h3>Best and worst case</h3>
        <Slider label="Best case lifts probabilities by" min={0} max={0.6} step={0.05} value={sc.bestLift} onChange={(bestLift) => set({ bestLift })} format={(v) => pct(v)} />
        <Slider label="Worst case cuts them by" min={0} max={1} step={0.05} value={sc.worstDrop} onChange={(worstDrop) => set({ worstDrop })} format={(v) => pct(v)} />
      </Pane>
      <div className="vstack">
        <div className="pane"><div className="panes" style={{ background: 'none', border: 0, gap: 20, gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))' }}>{([['Worst case', res.worst, ''], ['Expected', e.forecast, touched ? `${signed(e.forecast - res.baseline.forecast)} against today` : 'Same as the pipeline'], ['Best case', res.best, ''], [e.gap > 0 ? 'Gap to target' : 'Above target', Math.abs(e.gap), `Target ${eurShort(local.target)}`]] as const).map(([l, v, sub], i) => <div key={l}><p className="muted small">{l}</p><p style={{ fontSize: i === 1 ? 32 : 24, lineHeight: 1.15, fontWeight: 550, letterSpacing: '-.02em', color: i === 3 ? (e.gap > 0 ? 'var(--watch)' : 'var(--clear)') : undefined }}>{eurShort(v)}</p>{sub && <p className="muted small">{sub}</p>}</div>)}</div></div>
        <ChartPane title="Every possible quarter" note="Exact probability of each revenue outcome if deals close independently of each other. Bright columns reach the target." table={{ file: 'outcome-distribution.csv', head: ['From EUR', 'To EUR', 'Calculated %', 'Simulated AI %'], rows: bars.map((b, i) => [Math.round(b.from), Math.round(b.to), +(b.p * 100).toFixed(2), +((aiBars[i]?.p ?? 0) * 100).toFixed(2)]) }}
          legend={<><Key color={COLORS.blue}>Reaches the target</Key><Key color="#2A4FA8">Falls short</Key>{ai && <Key hatch>With simulated AI probabilities</Key>}</>} controls={<label className="check"><input type="checkbox" checked={ai} onChange={() => setAi(!ai)} /><span>Overlay the simulated AI view</span></label>}>
          <OutcomeChart bars={bars} ai={ai ? aiBars : undefined} target={local.target} forecast={e.forecast} />
          {ai && <div className="quote row wrap between" style={{ background: 'var(--violet-wash)' }}><AiTag>Simulated AI prediction</AiTag><span>Expected {eurShort(aiSum.forecast)}, {chanceText(chanceOfReaching(aiDist, local.target))} chance of reaching the target. It lowers or raises each probability by a fixed heuristic and is not a trained model.</span></div>}
        </ChartPane>
        <ChartPane title="What changed the forecast" note={touched ? 'Drivers are applied from left to right and always add up to the difference.' : 'Change a deal or an assumption and its effect appears here.'} table={{ file: 'scenario-bridge.csv', head: ['Driver', 'EUR'], rows: bridge.map((b) => [b.label, Math.round(b.value)]) }}>{touched ? <><Waterfall steps={bridge} height={230} from={Math.floor(Math.min(res.baseline.forecast, e.forecast) * 0.6 / 1e6) * 1e6} /><p className="muted tiny">The axis is shortened so that small changes stay visible.</p></> : <Empty>The scenario matches the pipeline.</Empty>}</ChartPane>
      </div>
    </div>
    <div className="panes" style={{ borderTop: 0 }}><Pane title={`Deals closing in ${quarterLabel(sc.quarter)}`} note={changed ? `${changed === 1 ? 'One deal differs' : `${changed} deals differ`} from the pipeline.` : 'All values match the pipeline.'} action={<div className="row wrap" style={{ justifyContent: 'flex-end' }}><label className="check small"><input type="checkbox" checked={all} onChange={() => setAll(!all)} /><span>Show all open deals</span></label><button type="button" className="btn sm" disabled={!changed} onClick={() => dispatch({ type: 'scenario/propose' }, 'Sent for approval in Governance')}>Propose for the pipeline</button></div>}>
      {rows.length ? <div className="scroll-x"><table className="table" style={{ minWidth: 860 }}><thead><tr><th>Include</th><th>Deal</th><th style={{ width: 130 }}>Value in euros</th><th style={{ width: 220 }}>Probability</th><th style={{ width: 150 }}>Closing date</th><th className="num">Counts as</th><th><span className="vh">Reset</span></th></tr></thead><tbody>{rows.map((d) => { const o = sc.overrides[d.id] ?? {}, p = o.probability ?? d.probability, x = applied.find((y) => y.id === d.id)!, inQ = quarterOf(x.closeDate) === sc.quarter, ov = (patch: typeof o) => dispatch({ type: 'scenario/override', dealId: d.id, patch });
        return <tr key={d.id} style={{ opacity: o.excluded ? 0.55 : 1 }}><td><input type="checkbox" aria-label={`Include ${d.name}`} checked={!o.excluded} onChange={() => ov({ excluded: !o.excluded })} /></td><td><button type="button" className="link" onClick={() => go('deal', d.id)}>{d.name}</button><p className="muted small">{accounts.find((a) => a.id === d.accountId)!.name}, {STAGE_LABEL[d.stage]}</p></td><td><NumberInput label={`Value of ${d.name}`} min={1} max={100_000_000} value={o.value ?? d.value} onCommit={(value) => ov({ value })} /></td><td><Slider label={<span className="vh">Probability of {d.name}</span>} min={0} max={100} step={5} value={Math.round(p * 100)} onChange={(n) => ov({ probability: n / 100 })} format={(n) => (Math.abs(x.probability - p) > 0.001 && !o.excluded ? `${n}%, ${pct(x.probability)} after conversion` : `${n}%`)} /></td><td><input className="input" type="date" aria-label={`Closing date of ${d.name}`} value={o.closeDate ?? d.closeDate} onChange={(ev) => isDate(ev.target.value) && ov({ closeDate: ev.target.value })} /></td><td className="num strong">{inQ ? eur(weighted(x)) : <span className="muted">Moves to {quarterLabel(quarterOf(x.closeDate))}</span>}</td><td className="num">{sc.overrides[d.id] && <button type="button" className="link small" onClick={() => dispatch({ type: 'scenario/override', dealId: d.id, patch: null })}>Reset</button>}</td></tr>; })}</tbody></table></div> : <Empty>No open deals close in this quarter{territory === 'all' ? '' : ' in the selected territory'}.</Empty>}</Pane></div>
    <div className="panes c2" style={{ borderTop: 0 }}>
      <ChartPane title="Which deals matter most" note="Forecast change if one probability moves by 15 points, everything else unchanged." legend={<><Key color="#7B8498">15 points lower</Key><Key color={COLORS.blue}>15 points higher</Key></>} table={{ file: 'sensitivity.csv', head: ['Deal', 'Minus 15 points', 'Plus 15 points', 'Slips out of quarter'], rows: sens.map((s) => [s.deal.name, Math.round(s.down), Math.round(s.up), Math.round(s.slip)]) }}>{sens.length ? <Tornado rows={sens.map((s) => ({ label: s.deal.name, down: s.down, up: s.up, onClick: () => go('deal', s.deal.id), tip: <><b>{s.deal.name}</b>Down {eurShort(s.down)}, up {eurShort(s.up)}<br />If it slips: {eurShort(s.slip)}</> }))} /> : <Empty>No open deals in this quarter.</Empty>}</ChartPane>
      <ChartPane title="Territory forecasts" note="Bar from worst to best case. White mark: expected. Dashed line: target." table={{ file: 'territory-scenario.csv', head: ['Territory', 'Worst', 'Expected', 'Best', 'Target', 'Gap'], rows: terr.map(({ t, r }) => [t.name, ...[r.worst, r.expected.forecast, r.best, r.expected.target, r.expected.gap].map(Math.round)]) }}><div className="stack" style={{ gap: 16 }}>{terr.map(({ t, r }) => <RangeRow key={t.id} label={t.name} worst={r.worst} expected={r.expected.forecast} best={r.best} target={r.expected.target} max={tMax} sub={r.expected.gap > 0 ? `${eurShort(r.expected.gap)} short` : `${eurShort(-r.expected.gap)} ahead`} />)}</div></ChartPane>
    </div>
    <div className="panes" style={{ borderTop: 0 }}><ChartPane title="Compare scenarios" note="Saved scenarios are recalculated against the current pipeline." table={{ file: 'scenario-comparison.csv', head: ['Scenario', 'Quarter', 'Worst', 'Expected', 'Best', 'Target', 'Chance %'], rows: compare.map((c) => [c.x.name, quarterLabel(c.x.quarter), ...[c.r.worst, c.r.expected.forecast, c.r.best, c.r.expected.target].map(Math.round), Math.round(c.chance * 100)]) }}>
      <div className="stack" style={{ gap: 18 }}>{compare.map((c) => <div key={c.x.id} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto', gap: 16, alignItems: 'end' }}><RangeRow label={c.x.name} worst={c.r.worst} expected={c.r.expected.forecast} best={c.r.best} target={c.r.expected.target} max={cMax} sub={`${quarterLabel(c.x.quarter)}, ${chanceText(c.chance)} chance`} /><div className="row" style={{ minWidth: 118 }}>{c.x.savedAt && c.x.id !== 'working' && <><button type="button" className="btn sm" onClick={() => dispatch({ type: 'scenario/load', id: c.x.id }, 'Scenario loaded')}>Load</button><button type="button" className="icon-btn" style={{ width: 28, height: 28 }} aria-label={`Delete ${c.x.name}`} onClick={() => dispatch({ type: 'scenario/delete', id: c.x.id }, 'Scenario deleted')}><Icon n="close" size={12} /></button></>}</div></div>)}</div>{state.scenarios.length === 0 && <p className="muted small">Save a scenario to compare it here.</p>}</ChartPane></div>
    <p className="muted small" style={{ padding: 16, maxWidth: '80ch' }}>These figures follow from the assumptions above and from invented data. They are not a prediction of real revenue. {sum(rows.map((d) => d.value)) > 0 && 'Real deals influence each other, so true uncertainty would be wider.'}</p>
  </>;
}

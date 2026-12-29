import type { Approval, ApprovalPayload, AuditEntry, Deal, Draft, Notice, Permission, Recommendation, RecommendationDecision, Rule, RuleRun, Scenario, Settings, Stage, Stakeholder, Task } from '../types';
import { accounts } from '../data/accounts';
import { stakeholders } from '../data/accounts';
import { communications } from '../data/communications';
import { CURRENT_QUARTER, defaultTerritoryOwners, defaultTerritoryTargets, PROFILE, TODAY } from '../data/company';
import { deals } from '../data/deals';
import { defaultRules } from '../data/rules';
import { executeRule } from '../automation/engine';
import { assessDeal } from '../domain/risk';
import { addDays } from '../domain/dates';
import { eur, pct, dayYear } from '../domain/format';
import { checkTransition, moveDeal, STAGE_LABEL } from '../domain/pipeline';
import { newScenario } from '../domain/scenario';
import { sum } from '../domain/revenue';
import { generateDraft, isExternal, DRAFT_LABEL } from '../services/copilot';
import { can, ROLES } from './permissions';

export const STATE_VERSION = 1;
export interface AppState {
  version: number; seq: number; deals: Deal[]; people: Stakeholder[]; tasks: Task[]; approvals: Approval[]; drafts: Draft[];
  decisions: RecommendationDecision[]; rules: Rule[]; runs: RuleRun[]; working: Scenario; scenarios: Scenario[];
  notices: Notice[]; audit: AuditEntry[]; settings: Settings; refused: string | null;
}

export type Action = { at?: string } & (
  | { type: 'deal/update'; id: string; patch: Partial<Pick<Deal, 'value' | 'probability' | 'closeDate' | 'nextStep' | 'ownerId'>> }
  | { type: 'deal/move'; id: string; to: Stage; reason?: string }
  | { type: 'deal/note'; id: string; text: string }
  | { type: 'deal/objection'; id: string; objectionId: string }
  | { type: 'deal/addObjection'; id: string; topic: Deal['objections'][number]['topic']; text: string; raisedBy: string }
  | { type: 'deal/milestone'; id: string; milestoneId: string }
  | { type: 'person/update'; id: string; patch: Partial<Pick<Stakeholder, 'influence' | 'support' | 'role'>> }
  | { type: 'task/add'; title: string; due: string; dealId?: string; accountId?: string }
  | { type: 'task/toggle'; id: string } | { type: 'task/delete'; id: string }
  | { type: 'rec/decide'; rec: Recommendation; verdict: RecommendationDecision['verdict']; note: string; title: string }
  | { type: 'approval/decide'; id: string; approve: boolean }
  | { type: 'draft/create'; draft: Omit<Draft, 'id' | 'createdAt' | 'status' | 'edited'> }
  | { type: 'draft/edit'; id: string; subject: string; body: string }
  | { type: 'draft/submit'; id: string } | { type: 'draft/delete'; id: string }
  | { type: 'rule/save'; rule: Rule } | { type: 'rule/toggle'; id: string } | { type: 'rule/delete'; id: string }
  | { type: 'rule/run'; id: string; failures: number } | { type: 'rule/runAll' }
  | { type: 'scenario/set'; patch: Partial<Scenario> } | { type: 'scenario/override'; dealId: string; patch: Scenario['overrides'][string] | null }
  | { type: 'scenario/save'; name: string } | { type: 'scenario/load'; id: string } | { type: 'scenario/delete'; id: string } | { type: 'scenario/reset' }
  | { type: 'scenario/propose' }
  | { type: 'settings/update'; patch: Partial<Settings> }
  | { type: 'notice/read'; id?: string }
  | { type: 'audit/log'; action: string; detail: string }
  | { type: 'refused/clear' } | { type: 'reset' } | { type: 'restore'; state: AppState }
);

const NEEDS: Partial<Record<Action['type'], Permission>> = {
  'deal/update': 'deal.edit', 'deal/move': 'deal.edit', 'deal/note': 'deal.edit', 'deal/objection': 'deal.edit', 'deal/addObjection': 'deal.edit', 'deal/milestone': 'deal.edit', 'person/update': 'deal.edit',
  'task/add': 'deal.edit', 'task/toggle': 'deal.edit', 'task/delete': 'deal.edit', 'rec/decide': 'deal.edit', 'approval/decide': 'approve',
  'draft/create': 'draft.edit', 'draft/edit': 'draft.edit', 'draft/submit': 'draft.edit', 'draft/delete': 'draft.edit',
  'rule/save': 'automation.edit', 'rule/toggle': 'automation.edit', 'rule/delete': 'automation.edit', 'rule/run': 'automation.edit', 'rule/runAll': 'automation.edit', 'scenario/propose': 'deal.edit',
};

export const totalTarget = (s: Settings) => sum(Object.values(s.territoryTargets));

export function initialState(): AppState {
  const at = `${TODAY}T08:00:00`;
  const settings: Settings = {
    role: 'admin', masking: true, approvalThreshold: 1_000_000, approvals: { message: true, stage: true, scenario: true, automation: true },
    retentionDays: 365, territoryTargets: { ...defaultTerritoryTargets }, territoryOwners: { ...defaultTerritoryOwners }, minutesPerAutomation: 6, confidenceFloor: 55,
  };
  // One finished example so that Copilot and Governance show the review step straight away.
  const person = stakeholders.find((p) => p.id === 'brenndorf-s2')!;
  const example = generateDraft({ type: 'followup', tone: 'warm', language: 'de', account: accounts.find((a) => a.id === 'brenndorf')!, deal: deals.find((d) => d.id === 'D-101'), person, people: stakeholders.filter((p) => p.accountId === 'brenndorf'), comms: communications, sender: 'Jonas Reimold' });
  return {
    version: STATE_VERSION, seq: 1, deals: structuredClone(deals), people: structuredClone(stakeholders), drafts: [{ id: 'M-1', type: 'followup', tone: 'warm', language: 'de', accountId: 'brenndorf', dealId: 'D-101', stakeholderId: person.id, ...example, status: 'in review', createdAt: `${TODAY}T07:45:00`, edited: false }], decisions: [], scenarios: [], refused: null,
    rules: structuredClone(defaultRules), settings, working: newScenario(CURRENT_QUARTER, totalTarget(settings)),
    tasks: [
      { id: 'T-1', title: 'Send camera-use wording to Holger Wenzke', dealId: 'D-101', accountId: 'brenndorf', due: '2026-11-11', done: false, source: 'manual', ownerId: 'r2' },
      { id: 'T-2', title: 'Name the project lead for three mills', dealId: 'D-110', accountId: 'varenne', due: '2026-11-10', done: false, source: 'manual', ownerId: 'r4' },
      { id: 'T-3', title: 'Request the signed data processing annex', dealId: 'D-105', accountId: 'rheinbrueck', due: '2026-11-12', done: false, source: 'manual', ownerId: 'r1' },
      { id: 'T-4', title: 'Compare included services for the renewal', dealId: 'D-113', accountId: 'lorenzana', due: '2026-11-13', done: false, source: 'manual', ownerId: 'r7' },
    ],
    approvals: [{ id: 'P-1', title: `Message: ${example.subject}`, detail: 'Approval records the decision. This prototype cannot send messages.', requestedAt: `${TODAY}T07:50:00`, requestedBy: 'Jonas Reimold', status: 'pending', payload: { kind: 'message', draftId: 'M-1' } }],
    runs: [
      { id: 'RUN-0', ruleId: 'R-3', ruleName: 'Renewal in the next 60 days', at: '2026-11-06T07:00:00', matched: 3, created: 0, status: 'recovered', attempts: [{ n: 1, ok: false, waitMs: 0, message: 'Simulated error 503: service unavailable' }, { n: 2, ok: true, waitMs: 500, message: 'Accepted' }] },
    ],
    notices: [
      { id: 'N-1', at, text: 'Ashcombe Mutual is still waiting for the model audit file', tone: 'warn', read: false, link: { screen: 'deal', id: 'D-102' } },
      { id: 'N-2', at, text: 'Moulins Varenne is ready to sign', tone: 'good', read: false, link: { screen: 'deal', id: 'D-110' } },
      { id: 'N-3', at, text: 'Two new leads have no owner', tone: 'info', read: false, link: { screen: 'pipeline' } },
    ],
    audit: [
      { id: 'A-3', at: `${TODAY}T07:50:00`, actor: 'Jonas Reimold', origin: 'person', action: 'Submitted draft for approval', detail: example.subject, dealId: 'D-101' },
      { id: 'A-2', at: '2026-11-04T15:20:00', actor: 'Sanne Verhoeck', origin: 'person', action: 'Moved deal', detail: 'Bill of lading extraction: Contract review to Closed won', dealId: 'D-095' },
      { id: 'A-1', at: '2026-11-02T10:05:00', actor: 'Mikkel Thorsager', origin: 'person', action: 'Moved deal', detail: 'Shelf inspection cameras: Discovery to Closed lost. Reason: No budget', dealId: 'D-098' },
    ],
  };
}

export const risksOf = (state: Pick<AppState, 'deals' | 'people'>) => new Map(state.deals.map((d) => [d.id, assessDeal(d, {
  account: accounts.find((a) => a.id === d.accountId)!, people: state.people.filter((p) => p.accountId === d.accountId), comms: communications,
})]));

export function reducer(state: AppState, action: Action): AppState {
  if (action.type === 'reset') return initialState();
  if (action.type === 'restore') return action.state;
  if (action.type === 'refused/clear') return state.refused ? { ...state, refused: null } : state;
  const need = NEEDS[action.type];
  if (need && !can(state.settings.role, need)) return { ...state, refused: `${ROLES[state.settings.role].label} cannot do this. Switch role in Governance to try it.` };

  const at = action.at ?? `${TODAY}T12:00:00`;
  const actor = `${PROFILE.name}, demo`;
  let s: AppState = { ...state, seq: state.seq + 1, refused: null };
  const id = (p: string) => `${p}-${state.seq + 100}`;
  const log = (a: string, detail: string, dealId?: string, origin: AuditEntry['origin'] = 'person') => {
    s = { ...s, audit: [{ id: `${id('A')}-${s.audit.length}`, at, actor: origin === 'person' ? actor : origin === 'automation' ? 'Automation' : 'Simulated AI', origin, action: a, detail, dealId }, ...s.audit].slice(0, 500) };
  };
  const setDeal = (dealId: string, f: (d: Deal) => Deal) => { s = { ...s, deals: s.deals.map((d) => (d.id === dealId ? f(d) : d)) }; };
  const deal = (dealId: string) => state.deals.find((d) => d.id === dealId)!;
  const ask = (title: string, detail: string, payload: ApprovalPayload) => {
    s = { ...s, approvals: [{ id: id('P'), title, detail, requestedAt: at, requestedBy: actor, status: 'pending', payload }, ...s.approvals],
      notices: [{ id: id('N'), at, text: `Approval needed: ${title}`, tone: 'info', read: false, link: { screen: 'governance', id: 'approvals' } }, ...s.notices] };
  };
  const refuse = (why: string): AppState => ({ ...state, refused: why });

  switch (action.type) {
    case 'deal/update': {
      const d = deal(action.id), p = { ...action.patch };
      if (p.value !== undefined && !(p.value > 0 && p.value <= 100_000_000)) return refuse('Enter a value between €1 and €100,000,000.');
      if (p.probability !== undefined) p.probability = Math.min(1, Math.max(0, p.probability));
      if (d.stage === 'won' || d.stage === 'lost') return refuse('Closed deals cannot be edited. Reopen the deal first.');
      const parts = [
        p.value !== undefined && p.value !== d.value && `value ${eur(d.value)} to ${eur(p.value)}`,
        p.probability !== undefined && p.probability !== d.probability && `probability ${pct(d.probability)} to ${pct(p.probability)}`,
        p.closeDate !== undefined && p.closeDate !== d.closeDate && `closing date ${dayYear(d.closeDate)} to ${dayYear(p.closeDate)}`,
        p.nextStep !== undefined && p.nextStep !== d.nextStep && `next step “${p.nextStep}”`, p.ownerId !== undefined && p.ownerId !== d.ownerId && 'owner',
      ].filter(Boolean);
      if (!parts.length) return state;
      setDeal(d.id, (x) => ({ ...x, ...p, lastActivity: TODAY })); log('Edited deal', `${d.name}: ${parts.join(', ')}`, d.id); return s;
    }
    case 'deal/move': {
      const d = deal(action.id), check = checkTransition(d, action.to, state.settings);
      if (!check.ok) return refuse(check.reason!);
      if (check.needsApproval) {
        if (state.approvals.some((a) => a.status === 'pending' && a.payload.kind === 'stage' && a.payload.dealId === d.id)) return refuse('This deal is already waiting for approval.');
        ask(`Close ${d.name} as won`, `${eur(d.value)} is at or above the approval limit of ${eur(state.settings.approvalThreshold)}.`, { kind: 'stage', dealId: d.id, to: action.to });
        log('Requested approval', `Close ${d.name} as won`, d.id); return s;
      }
      setDeal(d.id, (x) => moveDeal(x, action.to, action.reason));
      log('Moved deal', `${d.name}: ${STAGE_LABEL[d.stage]} to ${STAGE_LABEL[action.to]}${action.reason ? `. Reason: ${action.reason}` : ''}`, d.id); return s;
    }
    case 'deal/note': setDeal(action.id, (d) => ({ ...d, lastActivity: TODAY, notes: [{ id: id('NT'), at, author: actor, text: action.text }, ...d.notes] })); log('Added note', deal(action.id).name, action.id); return s;
    case 'deal/objection': { const o = deal(action.id).objections.find((x) => x.id === action.objectionId)!; setDeal(action.id, (d) => ({ ...d, objections: d.objections.map((x) => (x.id === o.id ? { ...x, status: x.status === 'open' ? 'answered' : 'open' } : x)) })); log(o.status === 'open' ? 'Answered objection' : 'Reopened objection', `${deal(action.id).name}: ${o.text}`, action.id); return s; }
    case 'deal/addObjection': setDeal(action.id, (d) => ({ ...d, objections: [...d.objections, { id: id('O'), topic: action.topic, text: action.text, status: 'open', raisedBy: action.raisedBy }] })); log('Recorded objection', `${deal(action.id).name}: ${action.text}`, action.id); return s;
    case 'deal/milestone': { const m = deal(action.id).milestones.find((x) => x.id === action.milestoneId)!; setDeal(action.id, (d) => ({ ...d, milestones: d.milestones.map((x) => (x.id === m.id ? { ...x, done: !x.done } : x)) })); log(m.done ? 'Reopened milestone' : 'Completed milestone', `${deal(action.id).name}: ${m.label}`, action.id); return s; }
    case 'person/update': { const p = state.people.find((x) => x.id === action.id)!; s = { ...s, people: s.people.map((x) => (x.id === p.id ? { ...x, ...action.patch } : x)) }; log('Edited stakeholder', `${p.name}: ${Object.entries(action.patch).map(([k, v]) => `${k} ${v}`).join(', ')}`); return s; }

    case 'task/add': s = { ...s, tasks: [{ id: id('T'), title: action.title, due: action.due, dealId: action.dealId, accountId: action.accountId, done: false, source: 'manual', ownerId: null }, ...s.tasks] }; log('Created task', action.title, action.dealId); return s;
    case 'task/toggle': { const t = state.tasks.find((x) => x.id === action.id)!; s = { ...s, tasks: s.tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)) }; log(t.done ? 'Reopened task' : 'Completed task', t.title, t.dealId); return s; }
    case 'task/delete': { const t = state.tasks.find((x) => x.id === action.id)!; s = { ...s, tasks: s.tasks.filter((x) => x.id !== t.id) }; log('Deleted task', t.title, t.dealId); return s; }

    case 'rec/decide': {
      const { rec } = action;
      s = { ...s, decisions: [{ id: id('F'), recommendationId: rec.id, dealId: rec.dealId, title: action.title, verdict: action.verdict, note: action.note, at, by: actor }, ...s.decisions] };
      if (action.verdict !== 'rejected') s = { ...s, tasks: [{ id: id('T'), title: action.title, dealId: rec.dealId, accountId: deal(rec.dealId).accountId, due: addDays(TODAY, rec.dueInDays), done: false, source: 'recommendation', ownerId: deal(rec.dealId).ownerId }, ...s.tasks] };
      log(`${action.verdict === 'accepted' ? 'Accepted' : action.verdict === 'edited' ? 'Changed and accepted' : 'Rejected'} suggestion`, `${action.title}${action.note ? `. ${action.note}` : ''}`, rec.dealId); return s;
    }
    case 'approval/decide': {
      const a = state.approvals.find((x) => x.id === action.id);
      if (!a || a.status !== 'pending') return state;
      s = { ...s, approvals: s.approvals.map((x) => (x.id === a.id ? { ...x, status: action.approve ? 'approved' : 'rejected', decidedAt: at, decidedBy: actor } : x)) };
      log(action.approve ? 'Approved' : 'Rejected', a.title, 'dealId' in a.payload ? a.payload.dealId : undefined);
      const p = a.payload;
      if (p.kind === 'message') s = { ...s, drafts: s.drafts.map((d) => (d.id === p.draftId ? { ...d, status: action.approve ? 'approved' : 'rejected' } : d)) };
      if (!action.approve) return s;
      if (p.kind === 'stage') {
        const d = s.deals.find((x) => x.id === p.dealId)!;
        if (!checkTransition(d, p.to, { ...state.settings, approvals: { ...state.settings.approvals, stage: false } }).ok) return refuse('The deal has moved since this request. Reject it and ask again.');
        setDeal(p.dealId, (x) => moveDeal(x, p.to)); log('Moved deal', `${d.name}: ${STAGE_LABEL[d.stage]} to ${STAGE_LABEL[p.to]}`, d.id);
      }
      if (p.kind === 'scenario') { for (const [dealId, o] of Object.entries(p.overrides)) setDeal(dealId, (x) => (x.stage === 'won' || x.stage === 'lost' ? x : { ...x, value: o.value ?? x.value, probability: o.excluded ? 0 : o.probability ?? x.probability, closeDate: o.closeDate ?? x.closeDate })); log('Applied scenario to pipeline', `${Object.keys(p.overrides).length} deals changed`); }
      if (p.kind === 'automation') s = { ...s, tasks: [{ id: id('T'), title: p.title, dealId: p.dealId, accountId: p.accountId, due: addDays(TODAY, 3), done: false, source: 'automation', ownerId: null }, ...s.tasks] };
      return s;
    }
    case 'draft/create': { const draft: Draft = { ...action.draft, id: id('M'), createdAt: at, status: 'draft', edited: false }; s = { ...s, drafts: [draft, ...s.drafts] }; log('Generated draft', `${DRAFT_LABEL[draft.type]}: ${draft.subject}`, draft.dealId, 'simulated AI'); return s; }
    case 'draft/edit': s = { ...s, drafts: s.drafts.map((d) => (d.id === action.id ? { ...d, subject: action.subject, body: action.body, edited: true, status: 'draft' } : d)),
      approvals: s.approvals.filter((a) => !(a.status === 'pending' && a.payload.kind === 'message' && a.payload.draftId === action.id)) }; return s;
    case 'draft/submit': {
      const d = state.drafts.find((x) => x.id === action.id)!;
      if (d.status === 'in review' || d.status === 'approved') return state;
      const gate = isExternal(d.type) && state.settings.approvals.message;
      s = { ...s, drafts: s.drafts.map((x) => (x.id === d.id ? { ...x, status: gate ? 'in review' : 'approved' } : x)) };
      if (gate) ask(`Message: ${d.subject}`, 'Approval records the decision. This prototype cannot send messages.', { kind: 'message', draftId: d.id });
      log(gate ? 'Submitted draft for approval' : 'Marked draft as final', d.subject, d.dealId); return s;
    }
    case 'draft/delete': s = { ...s, drafts: s.drafts.filter((d) => d.id !== action.id), approvals: s.approvals.filter((a) => !(a.status === 'pending' && a.payload.kind === 'message' && a.payload.draftId === action.id)) }; log('Deleted draft', state.drafts.find((d) => d.id === action.id)?.subject ?? ''); return s;

    case 'rule/save': { const known = state.rules.some((r) => r.id === action.rule.id), rule = known ? action.rule : { ...action.rule, id: id('R') }; s = { ...s, rules: known ? s.rules.map((r) => (r.id === rule.id ? rule : r)) : [...s.rules, rule] }; log(known ? 'Edited rule' : 'Created rule', rule.name); return s; }
    case 'rule/toggle': { const r = state.rules.find((x) => x.id === action.id)!; s = { ...s, rules: s.rules.map((x) => (x.id === r.id ? { ...x, active: !x.active } : x)) }; log(r.active ? 'Paused rule' : 'Activated rule', r.name); return s; }
    case 'rule/delete': s = { ...s, rules: s.rules.filter((r) => r.id !== action.id) }; log('Deleted rule', state.rules.find((r) => r.id === action.id)?.name ?? ''); return s;
    case 'rule/run': case 'rule/runAll': {
      const todo = action.type === 'rule/run' ? state.rules.filter((r) => r.id === action.id) : state.rules.filter((r) => r.active);
      todo.forEach((rule, i) => {
        const existing = new Set([...s.tasks.filter((t) => !t.done).map((t) => t.id), ...s.notices.map((n) => n.id), ...s.approvals.filter((a) => a.status === 'pending').map((a) => a.id)]);
        const { run, effects } = executeRule(rule, { deals: s.deals, accounts, people: s.people, risks: risksOf(s), territoryOwners: s.settings.territoryOwners }, { failures: action.type === 'rule/run' ? action.failures : 0, at, runId: `${id('RUN')}-${i}`, existing });
        const fresh = new Set(effects.tasks.map((t) => t.id));
        s = { ...s, runs: [run, ...s.runs].slice(0, 100), tasks: [...effects.tasks, ...s.tasks.filter((t) => !fresh.has(t.id))], notices: [...effects.notices, ...s.notices],
          approvals: [...effects.approvals, ...s.approvals.filter((a) => !effects.approvals.some((e) => e.id === a.id))], deals: s.deals.map((d) => { const as = effects.assignments.find((x) => x.dealId === d.id); return as ? { ...d, ownerId: as.ownerId } : d; }) };
        log(run.status === 'failed' ? 'Rule failed' : 'Ran rule', `${rule.name}: ${run.matched} matched, ${run.created} created${run.attempts.length > 1 ? `, ${run.attempts.length} attempts` : ''}`, undefined, 'automation');
      });
      return s;
    }
    case 'scenario/set': return { ...s, working: { ...s.working, ...action.patch } };
    case 'scenario/override': { const o = { ...s.working.overrides }; if (action.patch === null) delete o[action.dealId]; else o[action.dealId] = { ...o[action.dealId], ...action.patch }; return { ...s, working: { ...s.working, overrides: o } }; }
    case 'scenario/save': s = { ...s, scenarios: [{ ...structuredClone(s.working), id: id('S'), name: action.name, savedAt: at }, ...s.scenarios].slice(0, 8) }; log('Saved scenario', action.name); return s;
    case 'scenario/load': { const x = state.scenarios.find((y) => y.id === action.id)!; return { ...s, working: { ...structuredClone(x), id: 'working' } }; }
    case 'scenario/delete': s = { ...s, scenarios: s.scenarios.filter((x) => x.id !== action.id) }; log('Deleted scenario', state.scenarios.find((x) => x.id === action.id)?.name ?? ''); return s;
    case 'scenario/reset': return { ...s, working: newScenario(CURRENT_QUARTER, totalTarget(s.settings)) };
    case 'scenario/propose': {
      const o = s.working.overrides, n = Object.keys(o).length;
      if (!n) return refuse('Change at least one deal in the scenario first.');
      const payload: ApprovalPayload = { kind: 'scenario', scenarioId: s.working.id, overrides: structuredClone(o) };
      ask(`Apply scenario to ${n === 1 ? 'one deal' : `${n} deals`}`, 'Deal values, dates and probabilities will change in the live pipeline. Conversion assumptions are not applied.', payload);
      log('Requested approval', 'Apply scenario to the pipeline'); return s;
    }
    case 'settings/update': {
      const keys = Object.keys(action.patch);
      if (!(keys.length === 1 && keys[0] === 'role') && !can(state.settings.role, 'settings.edit')) return refuse(`${ROLES[state.settings.role].label} cannot change settings.`);
      const old = totalTarget(s.settings);
      s = { ...s, settings: { ...s.settings, ...action.patch } };
      if (s.working.target === old) s = { ...s, working: { ...s.working, target: totalTarget(s.settings) } };
      if (action.patch.retentionDays) { const keep = addDays(TODAY, -action.patch.retentionDays); s = { ...s, audit: s.audit.filter((a) => a.at.slice(0, 10) >= keep) }; }
      log('Changed settings', keys.map((k) => ({ role: `role to ${ROLES[s.settings.role].label}`, masking: `masking ${s.settings.masking ? 'on' : 'off'}`, approvals: 'approval requirements', approvalThreshold: `approval limit ${eur(s.settings.approvalThreshold)}`, retentionDays: `retention ${s.settings.retentionDays} days`, territoryTargets: 'territory targets', territoryOwners: 'territory owners', minutesPerAutomation: 'time-saving assumption', confidenceFloor: 'confidence floor' }[k] ?? k)).join(', ')); return s;
    }
    case 'notice/read': return { ...s, notices: s.notices.map((n) => (!action.id || n.id === action.id ? { ...n, read: true } : n)) };
    case 'audit/log': log(action.action, action.detail); return s;
  }
}

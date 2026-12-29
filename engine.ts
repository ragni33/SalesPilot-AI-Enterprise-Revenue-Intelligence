import type { Account, Approval, Deal, Notice, RiskAssessment, Rule, RuleCondition, RuleField, RuleRun, Stakeholder, Task, TerritoryId } from '../types';
import { territoryName, TODAY } from '../data/company';
import { addDays, daysSince, daysUntil } from '../domain/dates';
import { isOpen, STAGE_LABEL } from '../domain/pipeline';
import { accountHealth } from '../domain/risk';

export interface EngineInput { deals: Deal[]; accounts: Account[]; people: Stakeholder[]; risks: Map<string, RiskAssessment>; territoryOwners: Record<TerritoryId, string> }

export const FIELDS: Record<RuleField, { label: string; entity: 'deal' | 'account'; type: 'number' | 'stage' | 'territory' | 'flag'; unit?: string }> = {
  stage: { label: 'Stage', entity: 'deal', type: 'stage' }, territory: { label: 'Territory', entity: 'deal', type: 'territory' },
  value: { label: 'Deal value', entity: 'deal', type: 'number', unit: '€' }, probability: { label: 'Probability', entity: 'deal', type: 'number', unit: '%' },
  daysInStage: { label: 'Days in stage', entity: 'deal', type: 'number', unit: 'days' }, daysSinceActivity: { label: 'Days since activity', entity: 'deal', type: 'number', unit: 'days' },
  daysToClose: { label: 'Days to closing date', entity: 'deal', type: 'number', unit: 'days' }, riskScore: { label: 'Risk score', entity: 'deal', type: 'number', unit: 'points' },
  ownerMissing: { label: 'Owner is missing', entity: 'deal', type: 'flag' }, nextStepMissing: { label: 'Next step is missing', entity: 'deal', type: 'flag' }, buyerMissing: { label: 'Economic buyer is missing', entity: 'deal', type: 'flag' },
  daysToRenewal: { label: 'Days to renewal', entity: 'account', type: 'number', unit: 'days' }, health: { label: 'Account health', entity: 'account', type: 'number', unit: 'points' },
};

export function fieldValue(field: RuleField, e: { deal?: Deal; account: Account }, x: EngineInput): string | number | boolean | null {
  const d = e.deal, a = e.account;
  switch (field) {
    case 'territory': return a.territory;
    case 'daysToRenewal': return a.renewalDate ? daysUntil(a.renewalDate) : null;
    case 'health': return accountHealth(a);
    case 'buyerMissing': return !x.people.some((p) => p.accountId === a.id && p.role === 'Economic buyer');
  }
  if (!d) return null;
  switch (field) {
    case 'stage': return d.stage;
    case 'value': return d.value;
    case 'probability': return Math.round(d.probability * 100);
    case 'daysInStage': return daysSince(d.stageEntered);
    case 'daysSinceActivity': return daysSince(d.lastActivity);
    case 'daysToClose': return daysUntil(d.closeDate);
    case 'riskScore': return x.risks.get(d.id)?.score ?? 0;
    case 'ownerMissing': return d.ownerId === null;
    case 'nextStepMissing': return d.nextStep.trim() === '';
  }
}

export function testCondition(c: RuleCondition, actual: string | number | boolean | null): boolean {
  if (actual === null) return false;
  switch (c.op) {
    case 'eq': return actual === c.value;
    case 'neq': return actual !== c.value;
    case 'gt': return Number(actual) > Number(c.value);
    case 'lt': return Number(actual) < Number(c.value);
  }
}

export interface Match { id: string; label: string; deal?: Deal; account: Account; trace: { field: RuleField; actual: string | number | boolean | null; ok: boolean }[] }

/** Dry run: which records match, and the value each condition saw. */
export function evaluateRule(rule: Rule, x: EngineInput): Match[] {
  if (rule.conditions.length === 0) return [];
  const byId = new Map(x.accounts.map((a) => [a.id, a]));
  const entities = rule.entity === 'deal' ? x.deals.filter(isOpen).map((deal) => ({ deal, account: byId.get(deal.accountId)! })) : x.accounts.map((account) => ({ account, deal: undefined }));
  return entities.flatMap((e) => {
    const trace = rule.conditions.map((c) => { const actual = fieldValue(c.field, e, x); return { field: c.field, actual, ok: testCondition(c, actual) }; });
    const ok = rule.match === 'all' ? trace.every((t) => t.ok) : trace.some((t) => t.ok);
    return ok ? [{ id: e.deal?.id ?? e.account.id, label: e.deal ? `${e.deal.name}, ${e.account.name}` : e.account.name, ...e, trace }] : [];
  });
}

export const fillText = (text: string, m: Match) => text
  .replace('{deal}', m.deal?.name ?? '').replace('{account}', m.account.name).replace('{territory}', territoryName(m.account.territory))
  .replace('{stage}', m.deal ? STAGE_LABEL[m.deal.stage] : '').replace('{daysInStage}', m.deal ? String(daysSince(m.deal.stageEntered)) : '');

export const MAX_ATTEMPTS = 3;
/** Exponential backoff with a simulated failing endpoint. `failures` = how many attempts fail first. */
export function simulateDelivery(failures: number): RuleRun['attempts'] {
  const out: RuleRun['attempts'] = [];
  for (let n = 1; n <= MAX_ATTEMPTS; n++) {
    const ok = n > failures;
    out.push({ n, ok, waitMs: n === 1 ? 0 : 500 * 2 ** (n - 2), message: ok ? 'Accepted' : 'Simulated error 503: service unavailable' });
    if (ok) break;
  }
  return out;
}

export interface Effects { tasks: Task[]; notices: Notice[]; approvals: Approval[]; assignments: { dealId: string; ownerId: string }[] }

/** Runs a rule. A record that already has an open result from the same rule is skipped, so reruns are safe. */
export function executeRule(rule: Rule, x: EngineInput, opts: { failures: number; at: string; runId: string; existing: Set<string> }): { run: RuleRun; effects: Effects } {
  const attempts = simulateDelivery(opts.failures);
  const delivered = attempts[attempts.length - 1].ok;
  const matches = evaluateRule(rule, x);
  const effects: Effects = { tasks: [], notices: [], approvals: [], assignments: [] };
  if (delivered) for (const m of matches) {
    const id = `${rule.id}:${m.id}`;
    if (opts.existing.has(id)) continue;
    const text = fillText(rule.action.text, m);
    if (rule.action.type === 'task') effects.tasks.push({ id, title: text, dealId: m.deal?.id, accountId: m.account.id, due: addDays(TODAY, rule.action.dueInDays), done: false, source: 'automation', ownerId: m.deal?.ownerId ?? x.territoryOwners[m.account.territory] });
    if (rule.action.type === 'notify') effects.notices.push({ id, at: opts.at, text, tone: 'warn', read: false, link: m.deal ? { screen: 'deal', id: m.deal.id } : { screen: 'accounts', id: m.account.id } });
    if (rule.action.type === 'approval') effects.approvals.push({ id, title: text, detail: `Requested by the rule “${rule.name}”.`, requestedAt: opts.at, requestedBy: 'Automation', status: 'pending', payload: { kind: 'automation', ruleId: rule.id, title: text, dealId: m.deal?.id, accountId: m.account.id } });
    if (rule.action.type === 'assign' && m.deal) effects.assignments.push({ dealId: m.deal.id, ownerId: x.territoryOwners[m.account.territory] });
  }
  const created = effects.tasks.length + effects.notices.length + effects.approvals.length + effects.assignments.length;
  return { effects, run: { id: opts.runId, ruleId: rule.id, ruleName: rule.name, at: opts.at, matched: matches.length, created, status: delivered ? (opts.failures > 0 ? 'recovered' : 'success') : 'failed', attempts } };
}

import type { Account, Communication, Deal, Recommendation, RiskAssessment, Stakeholder } from '../types';
import { STAGE_LABEL } from '../domain/pipeline';
import { accountHealth } from '../domain/risk';
import { day, eurShort } from '../domain/format';
import { daysUntil } from '../domain/dates';

/**
 * SIMULATED AI. No model is called anywhere in this file.
 * Output comes from templates and fixed heuristics over the synthetic records, so it is repeatable and testable.
 * Replace this interface with a real provider to go live: see docs/BACKEND_ROADMAP.md.
 */
export interface AiProvider {
  recommend(deal: Deal, risk: RiskAssessment, account: Account, people: Stakeholder[]): Recommendation[];
  suggestProbability(deal: Deal, risk: RiskAssessment, people: Stakeholder[]): { value: number; factors: { label: string; delta: number }[] };
  summariseAccount(account: Account, deals: Deal[], comms: Communication[]): string[];
}

const play: Record<string, { title: (d: Deal, p: Stakeholder[]) => string; why: string; effort: string; due: number }> = {
  quiet: { title: (_, p) => `Call ${champion(p).name} this week`, why: 'Silence makes every other assumption about this deal less reliable. A direct call is the cheapest way to find out where it stands.', effort: '20 minutes', due: 2 },
  stalled: { title: () => 'Book a joint review of what blocks this stage', why: 'The deal has stayed in its stage longer than comparable ones. Naming the blocker with the customer usually shows whether the date is realistic.', effort: '45 minutes', due: 5 },
  slipped: { title: (d) => `Agree a dated plan that ends on ${day(d.closeDate)}`, why: 'The date has already moved once. A shared plan with named owners shows early if it will move again.', effort: '1 hour', due: 4 },
  nobuyer: { title: (_, p) => `Ask ${p[0].name} who approves the budget`, why: 'Nobody in the record can sign off the money. Until that person is known, the probability has little to stand on.', effort: '15 minutes', due: 2 },
  buyer: { title: (_, p) => `Prepare a meeting with ${buyer(p)?.name ?? 'the economic buyer'}`, why: 'The person who controls the budget is not in favour yet. Support from others will not replace theirs.', effort: '2 hours', due: 5 },
  blocker: { title: (_, p) => `Speak with ${blocker(p)?.name ?? 'the opponent'} before the next group meeting`, why: 'An influential person is against the project. Hearing the concern in private avoids a public no.', effort: '1 hour', due: 4 },
  rival: { title: (d) => `Write a side-by-side comparison with ${d.competitors[0]?.name ?? 'the competitor'}`, why: 'The customer is comparing. A factual comparison gives your champion something to use internally.', effort: '2 hours', due: 5 },
  objections: { title: (d) => `Answer the ${d.objections.filter((o) => o.status === 'open').length} open objections in one document`, why: 'Several concerns are unanswered at the same time. One written answer is easier to pass on than separate emails.', effort: '90 minutes', due: 3 },
  tone: { title: () => 'Reply to the last customer message today', why: 'The last thing the customer wrote was critical and no reply is recorded.', effort: '30 minutes', due: 1 },
  nonext: { title: () => 'Agree and record a next step', why: 'Without a next step nobody notices when the deal stops moving.', effort: '5 minutes', due: 1 },
  overdue: { title: () => 'Set a new closing date with the customer', why: 'The recorded date is in the past, so this deal distorts the forecast.', effort: '10 minutes', due: 1 },
};
const champion = (p: Stakeholder[]) => p.find((x) => x.role === 'Champion') ?? [...p].sort((a, b) => b.support - a.support)[0];
const buyer = (p: Stakeholder[]) => p.find((x) => x.role === 'Economic buyer');
const blocker = (p: Stakeholder[]) => p.find((x) => x.role !== 'Economic buyer' && x.influence >= 50 && x.support <= -20);

export const simulatedAi: AiProvider = {
  recommend(deal, risk, account, people) {
    return risk.signals.slice(0, 4).map((s) => {
      const p = play[s.id];
      const second = risk.signals.find((x) => x.id !== s.id);
      const confidence = Math.min(92, 48 + s.points + Math.min(3, risk.signals.length) * 5);
      return {
        id: `${deal.id}:${s.id}`, dealId: deal.id, title: p.title(deal, people), why: p.why, trigger: s.label,
        evidence: [s.evidence, ...(second ? [`Related signal: ${second.evidence}`] : []), `${account.name} is worth ${eurShort(deal.value)} in ${STAGE_LABEL[deal.stage].toLowerCase()}, due in ${daysUntil(deal.closeDate)} days.`],
        confidence, confidenceBasis: `48 base + ${s.points} for the strength of this signal + ${Math.min(3, risk.signals.length) * 5} for ${Math.min(3, risk.signals.length)} related signals. A heuristic score, not a measured accuracy.`,
        effort: p.effort, dueInDays: p.due,
      };
    });
  },
  suggestProbability(deal, risk, people) {
    const factors: { label: string; delta: number }[] = [];
    if (risk.score) factors.push({ label: `Risk score ${risk.score}`, delta: -risk.score * 0.004 });
    const c = people.find((p) => p.role === 'Champion');
    if (c && c.support >= 75) factors.push({ label: `Strong champion, ${c.name}`, delta: 0.05 });
    const b = buyer(people);
    if (b && b.support >= 55) factors.push({ label: `Supportive economic buyer, ${b.name}`, delta: 0.04 });
    const value = Math.min(0.97, Math.max(0.03, deal.probability + factors.reduce((a, f) => a + f.delta, 0)));
    return { value: Math.round(value * 100) / 100, factors };
  },
  summariseAccount(account, deals, comms) {
    const h = accountHealth(account), open = deals.filter((d) => d.accountId === account.id && d.stage !== 'won' && d.stage !== 'lost');
    const mine = comms.filter((c) => c.accountId === account.id).sort((a, b) => b.date.localeCompare(a.date));
    const total = open.reduce((a, d) => a + d.value, 0);
    const weakest = ([['product usage', account.usage], ['support satisfaction', account.support], ['engagement', account.engagement]] as [string, number][]).sort((a, b) => a[1] - b[1])[0];
    return [
      account.customerSince ? `Customer since ${account.customerSince}, with ${eurShort(account.annualValue)} in annual contracts. Health is ${h}, held back most by ${weakest[0]} at ${weakest[1]}.` : `Not a customer yet. The relationship rests on ${mine.length} recorded conversations.`,
      open.length ? `${open.length === 1 ? 'One open deal' : `${open.length} open deals`} worth ${eurShort(total)}. The largest is ${[...open].sort((a, b) => b.value - a.value)[0].name}.` : 'No open deals at the moment.',
      mine[0] ? `Latest contact on ${day(mine[0].date)}: ${mine[0].subject}. ${mine[0].sentiment < 0 ? 'The tone was critical.' : mine[0].sentiment > 0 ? 'The tone was positive.' : 'The tone was neutral.'}` : 'No conversations recorded.',
      `Watch out for: ${account.concerns[0].charAt(0).toLowerCase()}${account.concerns[0].slice(1)}.`,
    ];
  },
};

/** Fixed examples used to show how suggestions would be evaluated. Illustrative, not a benchmark. */
export const evaluationExamples = [
  { input: 'Deal without an economic buyer', expected: 'Identify the budget holder', produced: 'Ask Uwe Brachmann who approves the budget', pass: true },
  { input: 'Healthy deal, all milestones on time', expected: 'No recommendation', produced: 'No recommendation', pass: true },
  { input: 'Critical message answered by phone, not logged', expected: 'No reply reminder', produced: 'Reply to the last customer message today', pass: false },
  { input: 'Deal moved from September to December', expected: 'Dated closing plan', produced: 'Agree a dated plan that ends on 11 Dec', pass: true },
];

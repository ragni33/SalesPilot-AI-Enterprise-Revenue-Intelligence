import type { Account, Communication, Deal, OpenStage, RiskAssessment, RiskLevel, RiskSignal, Stakeholder } from '../types';
import { daysBetween, daysSince, daysUntil } from './dates';
import { day, eurShort } from './format';
import { isOpen, STAGE_LABEL, STAGE_LIMIT } from './pipeline';

export interface RiskContext { account: Account; people: Stakeholder[]; comms: Communication[] }

export const levelOf = (score: number): RiskLevel => (score >= 60 ? 'exposed' : score >= 30 ? 'watch' : 'clear');
export const LEVEL_LABEL: Record<RiskLevel, string> = { clear: 'Clear', watch: 'Watch', exposed: 'Exposed' };

/** Additive rule set. Each signal carries its points and the record that triggered it. Capped at 100. */
export function assessDeal(deal: Deal, ctx: RiskContext): RiskAssessment {
  if (!isOpen(deal)) return { score: 0, level: 'clear', signals: [] };
  const s: RiskSignal[] = [];
  const add = (id: string, label: string, points: number, evidence: string, fix: string) => s.push({ id, label, points, evidence, fix });

  const quiet = daysSince(deal.lastActivity);
  if (quiet > 14) add('quiet', 'No recent contact', quiet > 28 ? 22 : 15, `Last recorded activity was ${quiet} days ago, on ${day(deal.lastActivity)}.`, 'Re-establish contact');
  const inStage = daysSince(deal.stageEntered), limit = STAGE_LIMIT[deal.stage as OpenStage];
  if (inStage > limit) add('stalled', 'Slow in stage', 15, `${inStage} days in ${STAGE_LABEL[deal.stage]}. The usual limit is ${limit}.`, 'Unblock the current stage');
  const slip = daysBetween(deal.originalCloseDate, deal.closeDate);
  if (slip > 0) add('slipped', 'Closing date moved', slip > 30 ? 18 : 8, `Originally planned for ${day(deal.originalCloseDate)}, now ${day(deal.closeDate)}: ${slip} days later.`, 'Agree a dated closing plan');
  const buyer = ctx.people.find((p) => p.role === 'Economic buyer');
  if (!buyer) add('nobuyer', 'No economic buyer', 20, `None of the ${ctx.people.length} known contacts can approve the budget.`, 'Identify the budget holder');
  else if (buyer.support < 0) add('buyer', 'Economic buyer not convinced', 18, `${buyer.name} has a support score of ${buyer.support}.`, 'Win over the economic buyer');
  const blocker = ctx.people.find((p) => p.role !== 'Economic buyer' && p.influence >= 50 && p.support <= -20);
  if (blocker) add('blocker', 'Influential opponent', 12, `${blocker.name}, ${blocker.title}, has influence ${blocker.influence} and support ${blocker.support}.`, 'Address the opponent directly');
  const rival = deal.competitors.find((c) => c.threat === 'high');
  if (rival) add('rival', 'Strong competitor', 12, `${rival.name}: ${rival.position.charAt(0).toLowerCase()}${rival.position.slice(1)}.`, 'Prepare a side-by-side comparison');
  const openObjections = deal.objections.filter((o) => o.status === 'open');
  if (openObjections.length >= 2) add('objections', 'Unanswered objections', 10, `${openObjections.length} open: ${openObjections.map((o) => o.topic.toLowerCase()).join(', ')}.`, 'Answer the open objections');
  const lastIn = ctx.comms.filter((c) => c.dealId === deal.id && c.direction === 'in').sort((a, b) => b.date.localeCompare(a.date))[0];
  if (lastIn?.sentiment === -1) add('tone', 'Last customer message was negative', 10, `${lastIn.channel} on ${day(lastIn.date)}: “${lastIn.subject}”.`, 'Respond to the last message');
  if (deal.nextStep.trim() === '') add('nonext', 'No next step', 8, 'The next-step field is empty.', 'Agree a next step');
  const left = daysUntil(deal.closeDate);
  if (left < 0) add('overdue', 'Closing date has passed', 20, `Expected ${day(deal.closeDate)}.`, 'Set a realistic closing date');

  const score = Math.min(100, s.reduce((a, x) => a + x.points, 0));
  return { score, level: levelOf(score), signals: s.sort((a, b) => b.points - a.points) };
}

/** Health = 40% product usage + 30% support satisfaction + 30% engagement. */
export const accountHealth = (a: Account) => Math.round(a.usage * 0.4 + a.support * 0.3 + a.engagement * 0.3);
export const healthLevel = (h: number): RiskLevel => (h >= 70 ? 'clear' : h >= 55 ? 'watch' : 'exposed');

/** Fields a deal record needs before it can be trusted. */
export function missingInformation(deal: Deal, ctx: RiskContext): string[] {
  const out: string[] = [];
  if (!deal.ownerId) out.push('Deal owner');
  if (!deal.nextStep.trim()) out.push('Next step');
  if (!ctx.people.some((p) => p.role === 'Economic buyer')) out.push('Economic buyer');
  if (!ctx.people.some((p) => p.role === 'Procurement')) out.push('Procurement contact');
  if (deal.competitors.length === 0) out.push('Competitor information');
  if (deal.negotiation.length === 0 && ['negotiation', 'contract'].includes(deal.stage)) out.push('Negotiation record');
  return out;
}

export const revenueAtRisk = (deals: Deal[], score: (d: Deal) => number) =>
  deals.filter((d) => isOpen(d) && levelOf(score(d)) === 'exposed').reduce((a, d) => a + d.value * d.probability, 0);
export const describeExposure = (n: number) => `${eurShort(n)} weighted value in exposed deals`;

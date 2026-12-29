import type { Deal, OpenStage, Settings, Stage } from '../types';
import { TODAY } from '../data/company';

export const OPEN_STAGES: OpenStage[] = ['qualification', 'discovery', 'proposal', 'negotiation', 'contract'];
export const STAGES: Stage[] = [...OPEN_STAGES, 'won', 'lost'];
export const STAGE_LABEL: Record<Stage, string> = {
  qualification: 'Qualification', discovery: 'Discovery', proposal: 'Proposal', negotiation: 'Negotiation',
  contract: 'Contract review', won: 'Closed won', lost: 'Closed lost',
};
/** Probability a deal receives when it enters a stage. People can adjust it afterwards. */
export const STAGE_DEFAULT: Record<Stage, number> = { qualification: 0.1, discovery: 0.25, proposal: 0.45, negotiation: 0.65, contract: 0.85, won: 1, lost: 0 };
/** Days after which a stage counts as slow. */
export const STAGE_LIMIT: Record<OpenStage, number> = { qualification: 21, discovery: 35, proposal: 35, negotiation: 40, contract: 21 };

export const isOpen = (d: Pick<Deal, 'stage'>) => d.stage !== 'won' && d.stage !== 'lost';

export interface TransitionCheck { ok: boolean; reason?: string; needsApproval?: boolean }

export function checkTransition(deal: Deal, to: Stage, settings: Pick<Settings, 'approvalThreshold' | 'approvals'>): TransitionCheck {
  if (deal.stage === to) return { ok: false, reason: 'The deal is already in this stage.' };
  if (!isOpen(deal)) return to === 'negotiation' ? { ok: true } : { ok: false, reason: 'A closed deal can only be reopened in Negotiation.' };
  if (to === 'lost') return { ok: true };
  if (to === 'won') {
    if (deal.stage !== 'contract') return { ok: false, reason: 'Only a deal in Contract review can be closed as won.' };
    return { ok: true, needsApproval: settings.approvals.stage && deal.value >= settings.approvalThreshold };
  }
  const from = OPEN_STAGES.indexOf(deal.stage as OpenStage), next = OPEN_STAGES.indexOf(to);
  if (next > from + 1) return { ok: false, reason: `Move through ${STAGE_LABEL[OPEN_STAGES[from + 1]]} first.` };
  return { ok: true };
}

/** Pure transition. Callers run checkTransition first. */
export function moveDeal(deal: Deal, to: Stage, lostReason?: string): Deal {
  const closing = to === 'won' || to === 'lost';
  return {
    ...deal, stage: to, probability: STAGE_DEFAULT[to], stageEntered: TODAY, lastActivity: TODAY,
    closeDate: closing ? TODAY : deal.closeDate < TODAY ? TODAY : deal.closeDate,
    closedAt: closing ? TODAY : undefined, lostReason: to === 'lost' ? lostReason ?? 'No reason recorded' : undefined,
    milestones: to === 'won' ? deal.milestones.map((m) => ({ ...m, done: true })) : deal.milestones,
  };
}

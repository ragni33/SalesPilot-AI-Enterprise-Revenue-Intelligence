/** Shared domain model. Every module reads these shapes; nothing keeps a private copy. */

export type TerritoryId = 'DE' | 'UK' | 'FR' | 'NL' | 'NO' | 'SE';
export type Industry =
  | 'Manufacturing' | 'Financial services' | 'Logistics'
  | 'Telecommunications' | 'Retail' | 'Enterprise technology';
export type BusinessUnitId = 'SW' | 'IT' | 'AI';
export type OpenStage = 'qualification' | 'discovery' | 'proposal' | 'negotiation' | 'contract';
export type Stage = OpenStage | 'won' | 'lost';
export type Quarter = string; // "2026-Q4"

export interface Territory { id: TerritoryId; name: string; countries: string; ownerId: string; targetShare: number }
export interface Rep { id: string; name: string; title: string; territory: TerritoryId }
export interface BusinessUnit { id: BusinessUnitId; name: string }
export interface Product { id: string; name: string; unit: BusinessUnitId; blurb: string; fits: Industry[]; typicalValue: number }

export type StakeholderRole = 'Economic buyer' | 'Champion' | 'Technical evaluator' | 'Procurement' | 'User lead' | 'Sceptic';
export interface Stakeholder {
  id: string; accountId: string; name: string; title: string; role: StakeholderRole;
  influence: number; // 0-100
  support: number;   // -100 (opposed) to 100 (advocate)
  reportsTo?: string; email: string; phone: string; language: 'en' | 'de';
}

export interface Account {
  id: string; name: string; industry: Industry; territory: TerritoryId; city: string;
  employees: number; revenueM: number; customerSince: number | null;
  products: string[]; annualValue: number; renewalDate: string | null;
  usage: number; support: number; engagement: number; // health inputs, 0-100
  concerns: string[]; profile: string; history: { date: string; text: string }[];
}

export type CommsChannel = 'Email' | 'Call' | 'Meeting';
export interface Communication {
  id: string; accountId: string; dealId?: string; stakeholderId: string; date: string;
  channel: CommsChannel; direction: 'in' | 'out'; language: 'en' | 'de';
  subject: string; body: string; sentiment: -1 | 0 | 1;
}

export interface Objection { id: string; topic: 'Price' | 'Security' | 'Integration' | 'Timing' | 'Competition'; text: string; status: 'open' | 'answered'; raisedBy: string }
export interface Milestone { id: string; label: string; date: string; done: boolean }
export interface NegotiationEntry { date: string; party: 'Us' | 'Customer'; text: string; amount?: number }
export interface Competitor { name: string; position: string; threat: 'low' | 'medium' | 'high' }
export interface Note { id: string; at: string; author: string; text: string }

export interface Deal {
  id: string; name: string; accountId: string; ownerId: string | null; products: string[];
  stage: Stage; value: number; probability: number; // 0-1
  created: string; stageEntered: string; closeDate: string; originalCloseDate: string;
  lastActivity: string; nextStep: string; kind: 'New business' | 'Expansion' | 'Renewal';
  competitors: Competitor[]; objections: Objection[]; milestones: Milestone[];
  negotiation: NegotiationEntry[]; notes: Note[]; lostReason?: string; closedAt?: string;
}

/** Closed opportunities before the current quarter. Used for trends, win rate and cycle time. */
export interface HistoricDeal {
  id: string; accountId: string; territory: TerritoryId; productId: string; ownerId: string;
  value: number; created: string; closed: string; won: boolean; reason: string;
  kind: 'New business' | 'Expansion'; touches: { Email: number; Call: number; Meeting: number };
  stageDays: Record<OpenStage, number>;
}

export type RiskLevel = 'clear' | 'watch' | 'exposed';
export interface RiskSignal { id: string; label: string; points: number; evidence: string; fix: string }
export interface RiskAssessment { score: number; level: RiskLevel; signals: RiskSignal[] }

export type RoleId = 'admin' | 'manager' | 'rep' | 'viewer';
export type Permission = 'deal.edit' | 'approve' | 'automation.edit' | 'settings.edit' | 'export' | 'unmask' | 'draft.edit';

export interface Task { id: string; title: string; dealId?: string; accountId?: string; due: string; done: boolean; source: 'manual' | 'recommendation' | 'automation'; ownerId: string | null }

export type ApprovalKind = 'message' | 'stage' | 'scenario' | 'automation';
export type ApprovalPayload =
  | { kind: 'message'; draftId: string }
  | { kind: 'stage'; dealId: string; to: Stage }
  | { kind: 'scenario'; scenarioId: string; overrides: Record<string, DealOverride> }
  | { kind: 'automation'; ruleId: string; title: string; dealId?: string; accountId?: string };
export interface Approval {
  id: string; title: string; detail: string; requestedAt: string; requestedBy: string;
  status: 'pending' | 'approved' | 'rejected'; decidedAt?: string; decidedBy?: string; payload: ApprovalPayload;
}

export type DraftType = 'outreach' | 'followup' | 'meeting' | 'objection' | 'proposal' | 'summary';
export type Tone = 'formal' | 'warm' | 'direct';
export interface Draft {
  id: string; type: DraftType; tone: Tone; language: 'en' | 'de'; accountId: string; dealId?: string; stakeholderId: string;
  subject: string; body: string; status: 'draft' | 'in review' | 'approved' | 'rejected'; createdAt: string; edited: boolean; context: string[];
}

export interface Recommendation {
  id: string; dealId: string; title: string; why: string; evidence: string[]; trigger: string;
  confidence: number; confidenceBasis: string; effort: string; dueInDays: number;
}
export interface RecommendationDecision { id: string; recommendationId: string; dealId: string; title: string; verdict: 'accepted' | 'edited' | 'rejected'; note: string; at: string; by: string }

export interface DealOverride { probability?: number; closeDate?: string; value?: number; excluded?: boolean }
export interface Scenario {
  id: string; name: string; quarter: Quarter; target: number;
  conversion: Record<OpenStage, number>; // multiplier on probability
  bestLift: number; worstDrop: number;   // e.g. 0.25 and 0.35
  overrides: Record<string, DealOverride>; savedAt?: string;
}

export type RuleField =
  | 'stage' | 'territory' | 'value' | 'probability' | 'daysInStage' | 'daysSinceActivity' | 'daysToClose' | 'riskScore'
  | 'ownerMissing' | 'nextStepMissing' | 'buyerMissing' | 'daysToRenewal' | 'health';
export type RuleOp = 'gt' | 'lt' | 'eq' | 'neq';
export interface RuleCondition { field: RuleField; op: RuleOp; value: string | number | boolean }
export type RuleActionType = 'task' | 'notify' | 'assign' | 'approval';
export interface Rule {
  id: string; name: string; entity: 'deal' | 'account'; match: 'all' | 'any'; conditions: RuleCondition[];
  action: { type: RuleActionType; text: string; dueInDays: number }; active: boolean; category: string;
}
export interface RuleRun {
  id: string; ruleId: string; ruleName: string; at: string; matched: number; created: number;
  status: 'success' | 'recovered' | 'failed'; attempts: { n: number; ok: boolean; waitMs: number; message: string }[];
}

export interface Notice { id: string; at: string; text: string; tone: 'info' | 'warn' | 'good'; read: boolean; link?: { screen: string; id?: string } }
export interface AuditEntry { id: string; at: string; actor: string; origin: 'person' | 'automation' | 'simulated AI'; action: string; detail: string; dealId?: string }

export interface Settings {
  role: RoleId; masking: boolean; approvalThreshold: number; approvals: Record<ApprovalKind, boolean>;
  retentionDays: number; territoryTargets: Record<TerritoryId, number>; territoryOwners: Record<TerritoryId, string>;
  minutesPerAutomation: number; confidenceFloor: number;
}

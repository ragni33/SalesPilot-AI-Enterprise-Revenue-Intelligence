import type { Competitor, Deal, Milestone, NegotiationEntry, Objection, OpenStage, Stage } from '../types';
import { stakeholders } from './accounts';

type Row = [id: string, name: string, accountId: string, owner: string | null, products: string[], stage: Stage, valueK: number, prob: number,
  created: string, stageEntered: string, close: string, original: string, lastActivity: string, nextStep: string, kind: Deal['kind'], rival: string | null, reason?: string];

const rows: Row[] = [
  // Open, closing in Q4 2026
  ['D-101', 'LineSight rollout, six plants', 'brenndorf', 'r2', ['sight', 'edge'], 'contract', 1840, .85, '2026-05-11', '2026-10-26', '2026-11-27', '2026-11-27', '2026-11-06', 'Agree camera-use wording with the works council', 'Expansion', 'Optrix'],
  ['D-102', 'Claims automation programme', 'ashcombe', 'r3', ['docs', 'decide'], 'negotiation', 2150, .60, '2026-02-16', '2026-09-28', '2026-12-11', '2026-09-30', '2026-10-30', 'Send the model audit file to governance', 'Expansion', 'Claimwise'],
  ['D-103', 'Port operations control', 'waterpoort', 'r5', ['core', 'edge'], 'negotiation', 1620, .65, '2026-04-07', '2026-10-12', '2026-12-04', '2026-11-20', '2026-11-05', 'Answer procurement on the payment schedule', 'Expansion', 'Portica'],
  ['D-104', 'Network condition monitoring', 'tellmark', 'r3', ['sentry'], 'proposal', 1280, .45, '2026-06-01', '2026-09-14', '2026-12-18', '2026-12-18', '2026-10-14', 'Find a new sponsor after the reorganisation', 'New business', 'Netpulse'],
  ['D-105', 'Regulatory reporting suite', 'rheinbrueck', 'r1', ['ledger'], 'contract', 960, .85, '2026-05-26', '2026-10-29', '2026-11-20', '2026-11-20', '2026-11-06', 'Return the signed data processing annex', 'Expansion', null],
  ['D-106', 'Store replenishment decisions', 'corvelle', 'r4', ['decide'], 'negotiation', 740, .55, '2026-05-04', '2026-10-05', '2026-12-15', '2026-12-01', '2026-11-03', 'Walk the buying director through pilot results', 'Expansion', 'Stockwise'],
  ['D-107', 'Workflow for five warehouses', 'gronmark', 'r6', ['flow'], 'proposal', 520, .50, '2026-07-13', '2026-10-19', '2026-12-09', '2026-12-09', '2026-11-04', 'Present the revised rollout plan', 'Expansion', null],
  ['D-108', 'Field service platform', 'ostkabel', 'r2', ['flow', 'sentry'], 'proposal', 890, .40, '2026-05-18', '2026-08-31', '2026-12-18', '2026-10-31', '2026-10-07', '', 'New business', 'Netpulse'],
  ['D-109', 'Halvorn Core reseller agreement', 'datavelde', 'r5', ['core'], 'negotiation', 680, .70, '2026-06-22', '2026-10-21', '2026-11-30', '2026-11-30', '2026-11-05', 'Close the resale clause with legal', 'Expansion', null],
  ['D-110', 'EdgeGate retrofit, three mills', 'varenne', 'r4', ['edge'], 'contract', 610, .90, '2026-04-20', '2026-10-30', '2026-11-18', '2026-11-18', '2026-11-06', 'Confirm the named project lead', 'New business', null],
  ['D-111', 'Demand planning support', 'fenwright', 'r3', ['decide'], 'discovery', 430, .25, '2026-07-27', '2026-08-24', '2026-12-22', '2026-12-22', '2026-10-09', '', 'Expansion', 'Stockwise'],
  ['D-112', 'Fleet monitoring renewal and extension', 'nordlinje', 'r6', ['sentry'], 'negotiation', 790, .60, '2026-05-06', '2026-09-21', '2026-12-16', '2026-10-30', '2026-10-28', 'Meet the new CFO with a service recovery plan', 'Renewal', 'Railsense'],
  ['D-113', 'Delivery workflow renewal', 'lorenzana', 'r7', ['flow'], 'proposal', 360, .50, '2026-08-17', '2026-10-15', '2026-12-10', '2026-12-10', '2026-11-02', 'Send the comparison procurement asked for', 'Renewal', 'Taskora'],
  // Open, closing in 2027
  ['D-114', 'Machining quality decisions', 'kaltenfeld', 'r1', ['decide'], 'discovery', 1120, .25, '2026-08-10', '2026-09-30', '2027-02-12', '2027-02-12', '2026-10-27', 'Collect scrap data from two cells', 'Expansion', null],
  ['D-115', 'Reconciliation programme', 'ardelin', 'r4', ['ledger'], 'proposal', 1350, .40, '2026-07-06', '2026-10-13', '2027-01-29', '2027-01-29', '2026-11-04', 'Price the fixed-fee option', 'Expansion', 'Finloom'],
  ['D-116', 'Mast condition monitoring', 'iberlink', 'r7', ['sentry'], 'discovery', 980, .30, '2026-08-24', '2026-10-06', '2027-02-26', '2027-02-26', '2026-11-03', 'Site visit in Toledo', 'Expansion', null],
  ['D-117', 'ERP integration backbone', 'brenndorf', 'r2', ['core'], 'discovery', 2400, .25, '2026-07-20', '2026-10-02', '2027-03-19', '2027-03-19', '2026-10-29', 'Map interfaces with IT operations', 'Expansion', 'Interlace'],
  ['D-118', 'Policy platform renewal', 'ashcombe', 'r3', ['core'], 'qualification', 1050, .15, '2026-09-14', '2026-09-14', '2027-03-30', '2027-03-30', '2026-10-30', 'Separate the renewal from the claims budget', 'Renewal', null],
  ['D-119', 'Capacity decisions', 'datavelde', 'r5', ['decide'], 'proposal', 540, .45, '2026-08-03', '2026-10-20', '2027-01-22', '2027-01-22', '2026-11-05', 'Agree success measures', 'Expansion', null],
  ['D-120', 'Trackside data gateway', 'nordlinje', 'r6', ['edge'], 'qualification', 460, .10, '2026-10-05', '2026-10-05', '2027-03-05', '2027-03-05', '2026-10-28', 'Wait for the service recovery meeting', 'Expansion', null],
  ['D-121', 'Packaging line inspection', 'varenne', 'r4', ['sight'], 'discovery', 870, .25, '2026-09-07', '2026-10-16', '2027-02-19', '2027-02-19', '2026-11-06', 'Record sample footage at the Lyon mill', 'Expansion', 'Optrix'],
  ['D-122', 'Supplier document intake', 'fenwright', null, ['docs'], 'qualification', 290, .10, '2026-10-26', '2026-10-26', '2027-03-12', '2027-03-12', '2026-10-26', '', 'Expansion', null],
  ['D-123', 'Contract archive digitisation', 'ostkabel', null, ['docs'], 'qualification', 410, .10, '2026-10-30', '2026-10-30', '2027-03-26', '2027-03-26', '2026-10-30', '', 'New business', null],
  ['D-124', 'Bid decision support', 'lorenzana', 'r7', ['decide'], 'qualification', 620, .10, '2026-10-12', '2026-10-12', '2027-04-23', '2027-04-23', '2026-11-02', 'Qualify budget with operations', 'Expansion', null],
  ['D-125', 'Crane condition monitoring', 'waterpoort', 'r5', ['sentry'], 'discovery', 1240, .20, '2026-09-21', '2026-10-23', '2027-05-14', '2027-05-14', '2026-11-05', 'Install trial sensors on two cranes', 'Expansion', null],
  // Closed in Q4 2026
  ['D-091', 'Sentry for all machining cells', 'kaltenfeld', 'r1', ['sentry'], 'won', 1450, 1, '2026-04-14', '2026-10-08', '2026-10-08', '2026-10-15', '2026-10-08', '', 'Expansion', null],
  ['D-092', 'Loan file extraction', 'ardelin', 'r4', ['docs'], 'won', 1180, 1, '2026-05-05', '2026-10-21', '2026-10-21', '2026-10-31', '2026-10-21', '', 'Expansion', null],
  ['D-093', 'Group-wide billing integration', 'iberlink', 'r7', ['core'], 'won', 930, 1, '2026-04-27', '2026-10-14', '2026-10-14', '2026-09-30', '2026-10-14', '', 'Expansion', null],
  ['D-094', 'Contractor workflow extension', 'tellmark', 'r3', ['flow'], 'won', 640, 1, '2026-06-08', '2026-10-29', '2026-10-29', '2026-10-29', '2026-10-29', '', 'Expansion', null],
  ['D-095', 'Bill of lading extraction', 'waterpoort', 'r5', ['docs'], 'won', 480, 1, '2026-06-29', '2026-11-04', '2026-11-04', '2026-11-15', '2026-11-04', '', 'Expansion', null],
  ['D-096', 'Ledger module', 'ashcombe', 'r3', ['ledger'], 'won', 410, 1, '2026-05-20', '2026-10-16', '2026-10-16', '2026-10-16', '2026-10-16', '', 'Expansion', null],
  ['D-097', 'Advisory analytics', 'rheinbrueck', 'r1', ['decide'], 'lost', 720, 0, '2026-04-02', '2026-10-23', '2026-10-23', '2026-10-31', '2026-10-23', '', 'Expansion', 'Finloom', 'Chose a competitor'],
  ['D-098', 'Shelf inspection cameras', 'gronmark', 'r6', ['sight'], 'lost', 350, 0, '2026-05-27', '2026-11-02', '2026-11-02', '2026-12-15', '2026-11-02', '', 'Expansion', null, 'No budget'],
];

const rivals: Record<string, Competitor> = {
  Optrix: { name: 'Optrix', position: 'Cheaper cameras, no works-council documentation', threat: 'medium' },
  Claimwise: { name: 'Claimwise', position: 'Already approved by model governance for a smaller project', threat: 'high' },
  Portica: { name: 'Portica', position: 'Offers deferred payment to the following financial year', threat: 'medium' },
  Netpulse: { name: 'Netpulse', position: 'Ran a paid pilot with a neighbouring operator', threat: 'high' },
  Stockwise: { name: 'Stockwise', position: 'Lower entry price, forecasts only', threat: 'medium' },
  Railsense: { name: 'Railsense', position: 'Promises a two-hour support response', threat: 'high' },
  Taskora: { name: 'Taskora', position: 'Quoted 15 percent below the current contract', threat: 'medium' },
  Finloom: { name: 'Finloom', position: 'Strong references among regional banks', threat: 'medium' },
  Interlace: { name: 'Interlace', position: 'Incumbent for two older interfaces', threat: 'low' },
};

const objectionText: Record<string, [Objection['topic'], string, Objection['status']][]> = {
  'D-101': [['Security', 'Cameras must never record identifiable employees', 'open'], ['Integration', 'IT has no capacity before January', 'answered']],
  'D-102': [['Security', 'Governance has not seen how the model reaches a decision', 'open'], ['Price', 'Claims and renewal compete for the same budget', 'open'], ['Competition', 'Claimwise is already approved internally', 'open']],
  'D-103': [['Price', 'Procurement wants 40 percent of the payment moved to 2027', 'open'], ['Timing', 'No go-live during the peak season freeze', 'answered']],
  'D-104': [['Competition', 'A neighbouring operator had good results with Netpulse', 'open'], ['Timing', 'New division wants to review priorities first', 'open']],
  'D-105': [['Security', 'All processing has to stay in Germany', 'answered']],
  'D-106': [['Integration', 'Buyers fear losing control over orders', 'open'], ['Price', 'Asks for payment linked to stock reduction', 'answered']],
  'D-107': [['Timing', 'Two sites move building in January', 'answered']],
  'D-108': [['Price', 'No confirmed budget line for this year', 'open'], ['Timing', 'Merger talk may delay any contract', 'open']],
  'D-109': [['Integration', 'Needs white-label options in the interface', 'answered'], ['Price', 'Wants a volume tier after ten customers', 'open']],
  'D-110': [['Timing', 'Installation only during planned mill shutdowns', 'answered']],
  'D-112': [['Competition', 'Railsense offers faster support', 'open'], ['Price', 'CFO will not renew at the current rate without service credits', 'open']],
  'D-113': [['Price', 'Two cheaper quotes on the table', 'open']],
  'D-115': [['Price', 'Only fixed-price delivery is acceptable', 'open']],
};

const negotiations: Record<string, NegotiationEntry[]> = {
  'D-101': [{ date: '2026-09-22', party: 'Us', text: 'Opening offer for six plants', amount: 1980 }, { date: '2026-10-06', party: 'Customer', text: 'Asked for a volume price across all plants', amount: 1760 }, { date: '2026-10-26', party: 'Us', text: 'Agreed price with a two-phase rollout', amount: 1840 }],
  'D-102': [{ date: '2026-08-18', party: 'Us', text: 'Opening offer for both products', amount: 2380 }, { date: '2026-09-28', party: 'Customer', text: 'Asked to spread the licence over three years', amount: 2050 }, { date: '2026-10-19', party: 'Us', text: 'Offered three-year licence with audit package', amount: 2150 }],
  'D-103': [{ date: '2026-09-15', party: 'Us', text: 'Opening offer', amount: 1720 }, { date: '2026-10-12', party: 'Customer', text: 'Accepts scope, wants a deferred payment', amount: 1580 }, { date: '2026-11-05', party: 'Us', text: 'Holds price, open to splitting the invoice', amount: 1620 }],
  'D-105': [{ date: '2026-10-08', party: 'Us', text: 'Offer with German hosting', amount: 990 }, { date: '2026-10-29', party: 'Customer', text: 'Accepted at a rounded figure', amount: 960 }],
  'D-106': [{ date: '2026-09-17', party: 'Us', text: 'Offer for all 240 stores', amount: 790 }, { date: '2026-10-05', party: 'Customer', text: 'Asked for a results-linked component', amount: 700 }, { date: '2026-10-27', party: 'Us', text: 'Five percent tied to stock reduction', amount: 740 }],
  'D-109': [{ date: '2026-10-07', party: 'Us', text: 'Reseller terms with annual minimum', amount: 720 }, { date: '2026-10-21', party: 'Customer', text: 'Lower minimum, higher tier later', amount: 680 }],
  'D-110': [{ date: '2026-09-29', party: 'Us', text: 'Offer for three mills', amount: 630 }, { date: '2026-10-30', party: 'Customer', text: 'Accepted with a named project lead', amount: 610 }],
  'D-112': [{ date: '2026-09-21', party: 'Us', text: 'Renewal plus 60 locomotives', amount: 840 }, { date: '2026-10-28', party: 'Customer', text: 'New CFO asks for service credits', amount: 690 }],
};

const order: OpenStage[] = ['qualification', 'discovery', 'proposal', 'negotiation', 'contract'];
const steps: [string, number][] = [['Budget confirmed', 1], ['Technical review passed', 2], ['Proposal delivered', 2], ['Commercial terms agreed', 4], ['Legal review complete', 5], ['Signature', 6]];

const addDays = (iso: string, n: number) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 86_400_000).toISOString().slice(0, 10);

function milestones(id: string, stage: Stage, close: string): Milestone[] {
  const at = stage === 'won' ? 6 : stage === 'lost' ? 2 : order.indexOf(stage as OpenStage);
  const lead = [-56, -42, -30, -14, -6, 0];
  return steps.map(([label, needs], i) => ({ id: `${id}-m${i}`, label, date: addDays(close, lead[i]), done: at >= needs }));
}

export const deals: Deal[] = rows.map(([id, name, accountId, ownerId, products, stage, valueK, probability, created, stageEntered, closeDate, originalCloseDate, lastActivity, nextStep, kind, rival, lostReason]) => {
  const people = stakeholders.filter((s) => s.accountId === accountId);
  const least = [...people].sort((a, b) => a.support - b.support);
  return {
    id, name, accountId, ownerId, products, stage, value: valueK * 1000, probability, created, stageEntered, closeDate, originalCloseDate, lastActivity, nextStep, kind,
    competitors: rival ? [rivals[rival]] : [],
    objections: (objectionText[id] ?? []).map(([topic, text, status], i) => ({ id: `${id}-o${i}`, topic, text, status, raisedBy: least[i % least.length].id })),
    milestones: milestones(id, stage, closeDate),
    negotiation: (negotiations[id] ?? []).map((n) => ({ ...n, amount: n.amount === undefined ? undefined : n.amount * 1000 })),
    notes: [], lostReason, closedAt: stage === 'won' || stage === 'lost' ? closeDate : undefined,
  };
});

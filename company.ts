import type { BusinessUnit, Product, Rep, Territory, TerritoryId } from '../types';

/** Fixed demo clock. Every "days since" figure is measured from here, so the demo never ages. */
export const TODAY = '2026-11-09';
export const CURRENT_QUARTER = '2026-Q4';

export const COMPANY = {
  name: 'Halvorn Systems SE',
  about: 'Fictional B2B technology group selling enterprise software, industrial technology and AI solutions across Europe.',
};
export const PROFILE = { name: 'Ragni Chawala', initials: 'RC', title: 'Demo Administrator' };

export const territories: Territory[] = [
  { id: 'DE', name: 'Germany', countries: 'Germany, Austria', ownerId: 'r1', targetShare: 4_600_000 },
  { id: 'UK', name: 'United Kingdom', countries: 'United Kingdom, Ireland', ownerId: 'r3', targetShare: 3_100_000 },
  { id: 'FR', name: 'France', countries: 'France, Luxembourg', ownerId: 'r4', targetShare: 2_200_000 },
  { id: 'NL', name: 'Netherlands', countries: 'Netherlands, Belgium', ownerId: 'r5', targetShare: 1_700_000 },
  { id: 'NO', name: 'Nordics', countries: 'Denmark, Sweden, Norway, Finland', ownerId: 'r6', targetShare: 1_380_000 },
  { id: 'SE', name: 'Southern Europe', countries: 'Italy, Spain, Portugal', ownerId: 'r7', targetShare: 1_300_000 },
];

export const reps: Rep[] = [
  { id: 'r1', name: 'Katrin Vossberg', title: 'Regional Director', territory: 'DE' },
  { id: 'r2', name: 'Jonas Reimold', title: 'Senior Account Executive', territory: 'DE' },
  { id: 'r3', name: 'Imogen Hartley', title: 'Regional Director', territory: 'UK' },
  { id: 'r4', name: 'Luc Delamare', title: 'Regional Director', territory: 'FR' },
  { id: 'r5', name: 'Sanne Verhoeck', title: 'Account Executive', territory: 'NL' },
  { id: 'r6', name: 'Mikkel Thorsager', title: 'Account Executive', territory: 'NO' },
  { id: 'r7', name: 'Chiara Bellandi', title: 'Account Executive', territory: 'SE' },
];

export const businessUnits: BusinessUnit[] = [
  { id: 'SW', name: 'Enterprise Software' },
  { id: 'IT', name: 'Industrial Technology' },
  { id: 'AI', name: 'AI Solutions' },
];

export const products: Product[] = [
  { id: 'core', name: 'Halvorn Core', unit: 'SW', blurb: 'Integration backbone between ERP, planning and operations.', fits: ['Manufacturing', 'Logistics', 'Telecommunications', 'Enterprise technology', 'Financial services', 'Retail'], typicalValue: 1_100_000 },
  { id: 'ledger', name: 'Ledger', unit: 'SW', blurb: 'Regulatory reporting and reconciliation.', fits: ['Financial services', 'Enterprise technology'], typicalValue: 800_000 },
  { id: 'flow', name: 'Flow', unit: 'SW', blurb: 'Workflow orchestration for back-office and field teams.', fits: ['Telecommunications', 'Retail', 'Enterprise technology', 'Logistics'], typicalValue: 480_000 },
  { id: 'edge', name: 'EdgeGate', unit: 'IT', blurb: 'Industrial gateway for machine and sensor data.', fits: ['Manufacturing', 'Logistics'], typicalValue: 560_000 },
  { id: 'sight', name: 'LineSight', unit: 'IT', blurb: 'Camera-based quality inspection.', fits: ['Manufacturing', 'Retail'], typicalValue: 900_000 },
  { id: 'sentry', name: 'Sentry', unit: 'IT', blurb: 'Condition monitoring and maintenance planning.', fits: ['Manufacturing', 'Logistics', 'Telecommunications'], typicalValue: 950_000 },
  { id: 'decide', name: 'Decision Studio', unit: 'AI', blurb: 'Decision support models with human sign-off.', fits: ['Retail', 'Financial services', 'Manufacturing', 'Enterprise technology'], typicalValue: 780_000 },
  { id: 'docs', name: 'DocReader', unit: 'AI', blurb: 'Document extraction for claims, freight and contracts.', fits: ['Financial services', 'Logistics', 'Telecommunications', 'Retail'], typicalValue: 520_000 },
];

export const defaultTerritoryTargets = Object.fromEntries(territories.map((t) => [t.id, t.targetShare])) as Record<TerritoryId, number>;
export const defaultTerritoryOwners = Object.fromEntries(territories.map((t) => [t.id, t.ownerId])) as Record<TerritoryId, string>;

export const territoryName = (id: TerritoryId) => territories.find((t) => t.id === id)!.name;
export const productById = (id: string) => products.find((p) => p.id === id)!;
export const repById = (id: string | null) => reps.find((r) => r.id === id);

import type { Account, Industry, Stakeholder, StakeholderRole, TerritoryId } from '../types';

type Row = [id: string, name: string, industry: Industry, territory: TerritoryId, city: string, employees: number, revenueM: number,
  since: number | null, products: string[], annualValue: number, renewal: string | null,
  health: [usage: number, support: number, engagement: number], concerns: string[], profile: string, history: [string, string][]];

const rows: Row[] = [
  ['brenndorf', 'Brenndorf Antriebstechnik', 'Manufacturing', 'DE', 'Stuttgart', 8400, 2100, 2021, ['edge', 'sentry'], 640_000, '2027-04-30', [84, 78, 88],
    ['Works council wants written limits on camera use', 'IT capacity is tight until January'], 'Makes electric drive units in six plants across Germany and Austria.',
    [['2021-05', 'First EdgeGate contract, two plants'], ['2023-02', 'Sentry added after bearing failures in Plant 3'], ['2026-06', 'LineSight pilot met its defect-rate target in Plant 1']]],
  ['kaltenfeld', 'Kaltenfeld Präzision', 'Manufacturing', 'DE', 'Chemnitz', 2900, 540, 2022, ['edge', 'sentry', 'sight'], 410_000, '2027-02-15', [71, 64, 74],
    ['Two open support tickets on alarm noise'], 'Supplies milled parts to rail and aerospace customers.',
    [['2022-09', 'EdgeGate installed at main site'], ['2026-10', 'Sentry contract signed for all machining cells']]],
  ['varenne', 'Moulins Varenne', 'Manufacturing', 'FR', 'Lyon', 3600, 780, null, [], 0, null, [50, 60, 72],
    ['First purchase from us, wants a named project lead'], 'Runs eleven flour and food-ingredient mills.',
    [['2026-03', 'Met at a food-processing trade fair'], ['2026-07', 'Site survey of three mills']]],
  ['ashcombe', 'Ashcombe Mutual', 'Financial services', 'UK', 'London', 11200, 3900, 2020, ['core', 'ledger'], 890_000, '2026-12-31', [68, 58, 63],
    ['Model governance team needs an audit file', 'Renewal and new project run on the same budget line'], 'Mutual insurer with 2.3 million policyholders.',
    [['2020-11', 'Halvorn Core for policy administration'], ['2024-01', 'Renewed for three years'], ['2026-10', 'Ledger module signed']]],
  ['rheinbrueck', 'Rheinbrück Privatbank', 'Financial services', 'DE', 'Düsseldorf', 1900, 620, 2023, ['core'], 370_000, '2027-06-30', [79, 82, 70],
    ['Data must stay in Germany'], 'Private bank for entrepreneurs and family companies.',
    [['2023-04', 'Halvorn Core for account reconciliation'], ['2026-10', 'Chose a competitor for advisory analytics']]],
  ['ardelin', 'Caisse Ardelin', 'Financial services', 'FR', 'Paris', 6700, 1800, 2022, ['docs', 'core', 'decide'], 520_000, '2027-03-31', [86, 81, 84],
    ['Prefers fixed-price delivery'], 'Regional savings bank network with 410 branches.',
    [['2022-06', 'Halvorn Core for branch reporting'], ['2026-10', 'DocReader signed for loan files']]],
  ['waterpoort', 'Waterpoort Logistics', 'Logistics', 'NL', 'Rotterdam', 5200, 1300, 2021, ['flow', 'docs'], 450_000, '2027-01-31', [74, 69, 81],
    ['Peak season freeze from 7 December'], 'Terminal operator and freight forwarder.',
    [['2021-10', 'Flow for customs paperwork'], ['2026-11', 'DocReader signed for bills of lading']]],
  ['nordlinje', 'Nordlinje Frakt', 'Logistics', 'NO', 'Gothenburg', 4100, 960, 2022, ['sentry'], 300_000, '2026-12-15', [55, 47, 52],
    ['Unhappy with response times in August', 'New CFO reviewing all contracts above €250,000'], 'Rail and road freight across Scandinavia.',
    [['2022-12', 'Sentry for 140 locomotives'], ['2026-08', 'Escalation after three late support responses']]],
  ['tellmark', 'Tellmark Networks', 'Telecommunications', 'UK', 'Manchester', 7800, 2400, 2023, ['flow', 'core'], 330_000, '2027-05-31', [72, 75, 48],
    ['Main sponsor moved to another division'], 'Fibre and mobile network operator in northern England.',
    [['2023-07', 'Flow for field engineering'], ['2026-10', 'Flow extended to contractors']]],
  ['ostkabel', 'Ostkabel Telekom', 'Telecommunications', 'DE', 'Leipzig', 3300, 870, null, [], 0, null, [50, 55, 34],
    ['No confirmed budget holder', 'Merger rumours in the trade press'], 'Regional broadband provider in Saxony and Thuringia.',
    [['2026-05', 'Inbound request after a webinar'], ['2026-08', 'Requirements workshop in Leipzig']]],
  ['iberlink', 'Iberlink Móvil', 'Telecommunications', 'SE', 'Madrid', 6100, 1700, 2024, ['core'], 560_000, '2027-10-31', [77, 80, 79],
    ['Wants Spanish-language support hours'], 'Mobile operator with 4.8 million subscribers.',
    [['2024-02', 'Pilot of Halvorn Core in billing'], ['2026-10', 'Core extended group-wide']]],
  ['fenwright', 'Fenwright & Rowe', 'Retail', 'UK', 'Leeds', 9800, 1600, 2024, ['flow'], 180_000, '2027-02-28', [49, 61, 41],
    ['Budget frozen until the Christmas trading update'], 'Homeware chain with 126 stores.',
    [['2024-09', 'Flow for store maintenance'], ['2026-06', 'Usage fell after a reorganisation']]],
  ['corvelle', 'Maison Corvelle', 'Retail', 'FR', 'Lille', 5400, 1100, 2023, ['flow'], 210_000, '2027-04-15', [81, 73, 77],
    ['Needs results before the summer range'], 'Fashion retailer with 240 stores in France and Belgium.',
    [['2023-03', 'Flow for store operations'], ['2026-04', 'Replenishment pilot in twelve stores']]],
  ['gronmark', 'Grønmark Handel', 'Retail', 'NO', 'Copenhagen', 4600, 890, 2022, ['flow', 'docs'], 240_000, '2027-03-15', [83, 77, 80],
    ['Rejected LineSight on budget grounds'], 'Grocery wholesaler and convenience chain.',
    [['2022-05', 'Flow in two distribution centres'], ['2026-11', 'Declined LineSight for this year']]],
  ['datavelde', 'Datavelde', 'Enterprise technology', 'NL', 'Utrecht', 1200, 260, 2023, ['flow', 'ledger'], 290_000, '2027-07-31', [88, 85, 86],
    ['Asks for resale rights in writing'], 'Runs data centres and managed platforms for mid-sized companies.',
    [['2023-08', 'Flow and Ledger for internal finance'], ['2026-09', 'Proposed reselling Halvorn Core']]],
  ['lorenzana', 'Sistemi Lorenzana', 'Enterprise technology', 'SE', 'Milan', 1500, 310, 2021, ['flow'], 160_000, '2026-12-20', [66, 72, 69],
    ['Procurement compares every renewal with two rivals'], 'Systems integrator for Italian public utilities.',
    [['2021-12', 'Flow for project delivery'], ['2024-12', 'Renewed for two years']]],
];

export const accounts: Account[] = rows.map(([id, name, industry, territory, city, employees, revenueM, customerSince, products, annualValue, renewalDate, [usage, support, engagement], concerns, profile, history]) => ({
  id, name, industry, territory, city, employees, revenueM, customerSince, products, annualValue, renewalDate, usage, support, engagement, concerns, profile,
  history: history.map(([date, text]) => ({ date, text })),
}));

type S = [name: string, title: string, role: StakeholderRole, influence: number, support: number, reportsTo?: number];
const people: Record<string, S[]> = {
  brenndorf: [['Dr. Anke Lindhorst', 'Chief Operating Officer', 'Economic buyer', 92, 55], ['Tobias Merkle', 'Head of Quality', 'Champion', 68, 88, 0], ['Sabine Krauthoff', 'Head of IT Operations', 'Technical evaluator', 60, 20, 0], ['Holger Wenzke', 'Works Council Chair', 'Sceptic', 54, -35]],
  kaltenfeld: [['Matthias Oberried', 'Managing Director', 'Economic buyer', 95, 40], ['Yvonne Stahlke', 'Production Manager', 'Champion', 62, 70, 0], ['René Pfaffner', 'Maintenance Lead', 'User lead', 38, 35, 1]],
  varenne: [['Hélène Bastide', 'Industrial Director', 'Economic buyer', 86, 72], ['Rémi Castaing', 'Automation Engineer', 'Champion', 48, 90, 0], ['Odile Marchais', 'Purchasing Manager', 'Procurement', 57, 25, 0]],
  ashcombe: [['Rowena Blakiston', 'Chief Claims Officer', 'Economic buyer', 88, 45], ['Dev Raichand', 'Director of Automation', 'Champion', 66, 82, 0], ['Marcus Ellwood', 'Head of Model Governance', 'Sceptic', 74, -40], ['Philippa Thorne', 'Procurement Lead', 'Procurement', 58, 5]],
  rheinbrueck: [['Friedrich von Aldenrath', 'Chief Financial Officer', 'Economic buyer', 90, 62], ['Claudia Hemmersbach', 'Head of Regulatory Reporting', 'Champion', 70, 85, 0], ['Nils Eickhorst', 'IT Security Officer', 'Technical evaluator', 64, 30]],
  ardelin: [['Bertrand Lescure', 'Deputy Chief Executive', 'Economic buyer', 89, 60], ['Nadia Ferrand', 'Head of Operations', 'Champion', 71, 80, 0], ['Yann Kermadec', 'Enterprise Architect', 'Technical evaluator', 55, 42]],
  waterpoort: [['Pieter van Oostrum', 'Chief Operating Officer', 'Economic buyer', 91, 58], ['Marloes Dijkgraaf', 'Terminal Systems Manager', 'Champion', 67, 76, 0], ['Bram Teunisse', 'Procurement Manager', 'Procurement', 61, -10], ['Femke Rozeboom', 'Terminal Shift Lead', 'User lead', 33, 50, 1]],
  nordlinje: [['Astrid Hallberg', 'Chief Financial Officer', 'Economic buyer', 94, -20], ['Lars Ekström', 'Fleet Director', 'Champion', 65, 54, 0], ['Maja Sundin', 'Maintenance Planner', 'User lead', 36, 15, 1]],
  tellmark: [['Graham Oakshott', 'Network Director', 'Economic buyer', 85, 10], ['Priti Solanki', 'Field Operations Manager', 'Technical evaluator', 52, 48, 0], ['Callum Reddish', 'Finance Partner', 'Procurement', 59, -5]],
  ostkabel: [['Uwe Brachmann', 'Head of Field Service', 'User lead', 50, 45], ['Dana Zschoche', 'IT Project Lead', 'Technical evaluator', 47, 25, 0]],
  iberlink: [['Álvaro Montesdeoca', 'Chief Technology Officer', 'Economic buyer', 90, 64], ['Lucía Barrachina', 'Network Reliability Lead', 'Champion', 63, 78, 0], ['Sergio Olmedilla', 'Sourcing Manager', 'Procurement', 51, 12]],
  fenwright: [['Harriet Colbourne', 'Supply Chain Manager', 'Champion', 45, 40], ['Owen Pritchett', 'IT Business Partner', 'Technical evaluator', 42, 5]],
  corvelle: [['Delphine Auvray', 'Chief Supply Officer', 'Economic buyer', 87, 50], ['Mathis Rouvier', 'Replenishment Lead', 'Champion', 60, 84, 0], ['Inès Cordelier', 'Buying Director', 'Sceptic', 69, -25]],
  gronmark: [['Henrik Balslev', 'Logistics Director', 'Economic buyer', 83, 57], ['Signe Overgaard', 'Process Owner', 'Champion', 56, 79, 0], ['Torben Kjeldsen', 'Finance Controller', 'Procurement', 54, 0]],
  datavelde: [['Joost Wiersinga', 'Founder and Chief Executive', 'Economic buyer', 96, 74], ['Noor Haanstra', 'Platform Director', 'Champion', 72, 83, 0], ['Ruben Slagter', 'Legal Counsel', 'Procurement', 58, 8, 0]],
  lorenzana: [['Paolo Rusconi', 'Operations Director', 'Economic buyer', 81, 38], ['Elena Marchetta', 'Delivery Manager', 'Champion', 55, 66, 0], ['Fabio Trentin', 'Purchasing Lead', 'Procurement', 63, -15]],
};

const ascii = (s: string) => s.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ø/g, 'o').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const dial: Record<TerritoryId, string> = { DE: '+49', UK: '+44', FR: '+33', NL: '+31', NO: '+46', SE: '+34' };

export const stakeholders: Stakeholder[] = accounts.flatMap((a, ai) =>
  people[a.id].map(([name, title, role, influence, support, boss], i) => {
    const parts = ascii(name.replace(/^Dr\. /, '')).split(' ');
    return {
      id: `${a.id}-s${i + 1}`, accountId: a.id, name, title, role, influence, support,
      reportsTo: boss === undefined ? undefined : `${a.id}-s${boss + 1}`,
      email: `${parts[0]}.${parts[parts.length - 1]}@${a.id}.example`, // reserved .example domain
      phone: `${dial[a.territory]} 555 01${String(ai).padStart(2, '0')} ${10 + i}`,
      language: a.territory === 'DE' ? 'de' as const : 'en' as const,
    };
  }));

import type { Communication, CommsChannel } from '../types';

type Row = [account: string, deal: string | null, person: number, date: string, channel: CommsChannel, dir: 'in' | 'out', lang: 'en' | 'de', subject: string, body: string, sentiment: -1 | 0 | 1];

const rows: Row[] = [
  ['brenndorf', 'D-101', 2, '2026-11-06', 'Email', 'in', 'de', 'Freigabe Pflichtenheft LineSight', 'Das Pflichtenheft ist aus Sicht der Qualität freigegeben. Offen ist nur noch die Formulierung zur Kameranutzung. Herr Wenzke möchte sie vor der Unterschrift sehen.', 1],
  ['brenndorf', 'D-101', 4, '2026-10-29', 'Meeting', 'in', 'de', 'Gespräch mit dem Betriebsrat', 'Der Betriebsrat stimmt dem Einsatz nur zu, wenn Personen im Bild unkenntlich gemacht werden und keine Leistungskontrolle möglich ist.', -1],
  ['brenndorf', 'D-117', 3, '2026-10-29', 'Call', 'out', 'de', 'Schnittstellen ERP', 'Frau Krauthoff nennt 14 Schnittstellen. Zwei davon betreut heute Interlace. Kapazität in der IT gibt es erst ab Januar.', 0],
  ['ashcombe', 'D-102', 3, '2026-10-30', 'Email', 'in', 'en', 'Audit file still missing', 'We asked for the model audit file on 9 October and have not received it. Without it governance cannot put the project on the November agenda.', -1],
  ['ashcombe', 'D-102', 2, '2026-10-21', 'Call', 'out', 'en', 'Three-year licence', 'Dev supports the three-year licence and will defend it with the claims board. He asked us to help him with governance.', 1],
  ['ashcombe', 'D-102', 4, '2026-10-19', 'Email', 'in', 'en', 'Budget line', 'Claims automation and the policy platform renewal currently sit on one budget line. Finance will not approve both in full.', -1],
  ['ashcombe', 'D-118', 4, '2026-10-30', 'Email', 'out', 'en', 'Renewal timetable', 'Shared a timetable that treats the renewal separately from the claims project.', 0],
  ['waterpoort', 'D-103', 3, '2026-11-05', 'Meeting', 'in', 'en', 'Payment schedule', 'Bram accepts the price. He wants 40 percent of the invoice in January, after the new budget opens.', 0],
  ['waterpoort', 'D-103', 2, '2026-10-22', 'Call', 'out', 'en', 'Go-live window', 'Marloes confirmed that installation can start on 11 January, after the peak season freeze.', 1],
  ['waterpoort', 'D-125', 4, '2026-11-05', 'Meeting', 'in', 'en', 'Crane sensors', 'Femke showed us the two cranes with the most unplanned stops and offered them for the trial.', 1],
  ['tellmark', 'D-104', 1, '2026-10-14', 'Email', 'in', 'en', 'Change of responsibility', 'Following the reorganisation I am handing network monitoring to a colleague. Please allow a few weeks for the new team to set priorities.', -1],
  ['tellmark', 'D-104', 2, '2026-09-30', 'Meeting', 'out', 'en', 'Requirements review', 'Priti confirmed the technical fit for 340 sites. She has no budget authority.', 1],
  ['rheinbrueck', 'D-105', 2, '2026-11-06', 'Email', 'in', 'de', 'Anlage zur Auftragsverarbeitung', 'Die Anlage zur Auftragsverarbeitung liegt beim Vorstand zur Unterschrift. Ich rechne mit der Rückgabe bis Donnerstag.', 1],
  ['rheinbrueck', 'D-105', 3, '2026-10-27', 'Call', 'out', 'de', 'Rechenzentrum', 'Herr Eickhorst bestätigt, dass der Standort Frankfurt die Vorgabe zur Datenhaltung erfüllt.', 1],
  ['corvelle', 'D-106', 3, '2026-11-03', 'Meeting', 'in', 'en', 'Buying team concerns', 'Inès worries that order proposals will override her buyers. She wants to see the override function in use.', -1],
  ['corvelle', 'D-106', 2, '2026-10-27', 'Email', 'in', 'en', 'Pilot results', 'The twelve pilot stores held less stock with the same availability. Mathis will present the figures internally.', 1],
  ['gronmark', 'D-107', 2, '2026-11-04', 'Call', 'out', 'en', 'Rollout plan', 'Signe prefers to start with the three sites that do not move in January.', 1],
  ['ostkabel', 'D-108', 1, '2026-10-07', 'Email', 'in', 'de', 'Budget noch offen', 'Fachlich passt das Angebot. Ob das Budget in diesem Jahr noch kommt, kann ich derzeit nicht zusagen.', -1],
  ['ostkabel', 'D-108', 2, '2026-09-09', 'Meeting', 'out', 'de', 'Technischer Abgleich', 'Frau Zschoche hat die Anforderungen geprüft. Offen ist die Anbindung an das Störungssystem.', 0],
  ['datavelde', 'D-109', 3, '2026-11-05', 'Email', 'in', 'en', 'Resale clause', 'Section 7 is almost there. Please add that existing customers keep their terms if the agreement ends.', 0],
  ['datavelde', 'D-109', 1, '2026-10-21', 'Meeting', 'in', 'en', 'Reseller terms', 'Joost wants to announce the partnership before the end of the year.', 1],
  ['varenne', 'D-110', 1, '2026-11-06', 'Email', 'in', 'en', 'Ready to sign', 'We are ready to sign once the name of the project lead is in the contract.', 1],
  ['varenne', 'D-121', 2, '2026-11-06', 'Call', 'out', 'en', 'Sample footage', 'Rémi offered a Saturday slot at the Lyon mill to record the packaging line.', 1],
  ['fenwright', 'D-111', 1, '2026-10-09', 'Email', 'in', 'en', 'Spending freeze', 'All new projects are on hold until the Christmas trading update. I am still interested.', -1],
  ['nordlinje', 'D-112', 1, '2026-10-28', 'Meeting', 'in', 'en', 'Contract review', 'Astrid is reviewing every contract above €250,000. She will not renew at the current rate without service credits.', -1],
  ['nordlinje', 'D-112', 2, '2026-10-15', 'Call', 'out', 'en', 'Fleet extension', 'Lars still wants to add 60 locomotives. He expects us to address the August delays first.', 0],
  ['lorenzana', 'D-113', 3, '2026-11-02', 'Email', 'in', 'en', 'Two other quotes', 'We have two lower quotes for the renewal. Please send a comparison of included services by mid-November.', -1],
  ['lorenzana', 'D-124', 1, '2026-11-02', 'Call', 'out', 'en', 'Bid decisions', 'Paolo sees value in bid scoring but has not reserved budget.', 0],
  ['kaltenfeld', 'D-114', 2, '2026-10-27', 'Meeting', 'in', 'de', 'Ausschussdaten', 'Frau Stahlke stellt Ausschussdaten aus zwei Zellen bereit. Die Störmeldungen sollen vorher besser gefiltert werden.', 0],
  ['ardelin', 'D-115', 2, '2026-11-04', 'Email', 'in', 'en', 'Fixed price', 'The board only accepts fixed-price delivery. Could you price the full programme that way?', 0],
  ['iberlink', 'D-116', 2, '2026-11-03', 'Call', 'out', 'en', 'Toledo visit', 'Lucía suggested twelve masts near Toledo for the first site visit.', 1],
  ['gronmark', 'D-098', 3, '2026-11-02', 'Email', 'in', 'en', 'Shelf cameras declined', 'We cannot fund shelf cameras this year. The warehouse project is not affected.', 0],
];

export const communications: Communication[] = rows.map(([accountId, dealId, person, date, channel, direction, language, subject, body, sentiment], i) => ({
  id: `C-${i + 1}`, accountId, dealId: dealId ?? undefined, stakeholderId: `${accountId}-s${person}`, date, channel, direction, language, subject, body, sentiment,
}));

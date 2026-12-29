import type { Account, Communication, Deal, DraftType, Stakeholder, Tone } from '../types';
import { productById, TODAY } from '../data/company';
import { addDays } from '../domain/dates';
import { day } from '../domain/format';
import { STAGE_LABEL } from '../domain/pipeline';

/** SIMULATED drafting. Templates are filled from the selected records; no language model is involved. */
export const DRAFT_LABEL: Record<DraftType, string> = {
  outreach: 'Outreach', followup: 'Follow-up', meeting: 'Meeting preparation', objection: 'Objection response', proposal: 'Proposal outline', summary: 'Conversation summary',
};
/** Internal notes stay in the building; the others would go to a customer and need approval. */
export const isExternal = (t: DraftType) => t === 'outreach' || t === 'followup' || t === 'objection' || t === 'proposal';

export interface DraftInput { type: DraftType; tone: Tone; language: 'en' | 'de'; account: Account; deal?: Deal; person: Stakeholder; people: Stakeholder[]; comms: Communication[]; sender: string }
export interface DraftOutput { subject: string; body: string; context: string[] }

const MONTH_DE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const dayDe = (iso: string) => `${Number(iso.slice(8, 10))}. ${MONTH_DE[Number(iso.slice(5, 7)) - 1]}`;
const eurIn = (n: number, l: 'en' | 'de') => (l === 'de' ? `${n.toLocaleString('de-DE')} €` : `€${n.toLocaleString('en-GB')}`);
const list = (xs: string[], and: string) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${and} ${xs[xs.length - 1]}`);

const answerEn: Record<string, string> = {
  Price: 'We can keep the scope and change how the cost is spread. I have two options in mind and would like to walk you through both.',
  Security: 'We can document exactly which data is processed, where it is stored and who can see it. You would receive that document before any decision.',
  Integration: 'Our team takes on the integration work and only needs short review sessions from yours. Your people keep the final say over every change.',
  Timing: 'We can sign the terms now and start on the date that suits you. Nothing would happen during your busy period.',
  Competition: 'A side-by-side comparison would be fair to both offers. I am happy to prepare one using your own criteria.',
};
const answerDe: Record<string, string> = {
  Price: 'Der Umfang kann bleiben, die Kosten lassen sich anders verteilen. Ich habe dafür zwei Varianten vorbereitet und würde sie Ihnen gern vorstellen.',
  Security: 'Wir dokumentieren genau, welche Daten verarbeitet werden, wo sie liegen und wer sie sehen kann. Sie erhalten diese Unterlage vor jeder Entscheidung.',
  Integration: 'Die Anbindung übernimmt unser Team, von Ihrer Seite reichen kurze Abstimmungen. Über jede Änderung entscheiden weiterhin Ihre Fachleute.',
  Timing: 'Wir können die Bedingungen jetzt festhalten und zu einem Termin starten, der Ihnen passt. In Ihrer Hochphase passiert nichts.',
  Competition: 'Ein direkter Vergleich wäre fair gegenüber beiden Angeboten. Gern erstelle ich ihn anhand Ihrer eigenen Kriterien.',
};

export function generateDraft(i: DraftInput): DraftOutput {
  const { type, tone, language: l, account: a, deal, person } = i;
  const last = i.comms.filter((c) => c.accountId === a.id && (!deal || c.dealId === deal.id)).sort((x, y) => y.date.localeCompare(x.date));
  const latest = last[0];
  const objection = deal?.objections.find((o) => o.status === 'open') ?? deal?.objections[0];
  const names = (deal?.products ?? [a.products[0] ?? 'core']).map((p) => productById(p).name);
  const context = [
    `${a.name}, ${a.industry}, ${a.city}`,
    ...(deal ? [`${deal.name}: ${eurIn(deal.value, 'en')}, ${STAGE_LABEL[deal.stage]}, closing ${day(deal.closeDate)}`] : []),
    `${person.name}: ${person.role}, influence ${person.influence}, support ${person.support}`,
    ...(latest ? [`Last contact ${day(latest.date)}: ${latest.subject}`] : []),
    ...(objection && type === 'objection' ? [`Objection (${objection.topic}): ${objection.text}`] : []),
  ];
  const first = person.name.replace(/^Dr\. /, '').split(' ')[0];
  const topic = deal?.name ?? names[0];
  const meet = addDays(TODAY, 3);

  if (type === 'meeting' || type === 'summary') return { ...internal(i, last, topic), context };

  if (l === 'de') {
    const hello = `Guten Tag ${person.name},`; // neutral on purpose: the record holds no form of address
    const bye = `${tone === 'formal' ? 'Mit freundlichen Grüßen' : 'Beste Grüße'}\n${i.sender}\nHalvorn Systems SE`;
    const ask = tone === 'direct' ? `Passt Ihnen der ${dayDe(meet)} um 10 Uhr für 20 Minuten?` : tone === 'warm' ? `Hätten Sie am ${dayDe(meet)} Zeit für ein kurzes Gespräch? Ich richte mich gern nach Ihnen.` : `Ich würde mich freuen, wenn wir dazu am ${dayDe(meet)} sprechen könnten.`;
    if (type === 'outreach') return { subject: `${topic} bei ${a.name}`, body: `${hello}\n\nich betreue ${a.name} bei Halvorn Systems und habe eine Idee zum Thema „${topic}“. ${names.length > 1 ? 'Infrage kämen' : 'Infrage käme'} ${list(names, 'und')}.\n\nMich interessiert zuerst, wie Sie das heute lösen und was daran gut funktioniert. ${ask}\n\n${bye}`, context };
    if (type === 'followup') return { subject: `Nächster Schritt: ${topic}`, body: `${hello}\n\n${latest ? `vielen Dank für den Austausch am ${dayDe(latest.date)} zum Thema „${latest.subject}“.` : 'vielen Dank für den bisherigen Austausch.'} Damit wir beim geplanten Termin ${deal ? `(${dayDe(deal.closeDate)}) ` : ''}bleiben, möchte ich den nächsten Schritt mit Ihnen festlegen.\n\nFalls bei Ihnen gerade etwas anderes Vorrang hat, sagen Sie es mir bitte offen. Dann passen wir den Plan an. ${ask}\n\n${bye}`, context };
    if (type === 'objection') return { subject: `Ihr Hinweis zu ${topic}`, body: `${hello}\n\ndanke, dass Sie den Punkt offen angesprochen haben. Ich kann gut nachvollziehen, dass er vor einer Entscheidung geklärt sein muss.\n\n${answerDe[objection?.topic ?? 'Price']}\n\n${ask}\n\n${bye}`, context };
    return { subject: `Angebotsgliederung: ${topic}`, body: `${hello}\n\nwie besprochen erhalten Sie die geplante Gliederung unseres Angebots:\n\n1. Ausgangslage bei ${a.name}\n2. Ziele und Messgrößen, die Sie festlegen\n3. Lösung: ${list(names, 'und')}\n4. Zeitplan bis zum Start\n5. Datenschutz und Verantwortlichkeiten\n6. Preis: ${deal ? eurIn(deal.value, 'de') : '[Betrag ergänzen]'}\n7. Offene Punkte\n\nFehlt Ihnen etwas? ${ask}\n\n${bye}`, context };
  }

  const hello = tone === 'formal' ? `Dear ${person.name},` : `Hello ${first},`;
  const bye = `${tone === 'formal' ? 'Kind regards' : 'Best regards'},\n${i.sender}\nHalvorn Systems SE`;
  const ask = tone === 'direct' ? `Does ${day(meet)} at 10:00 work for 20 minutes?` : tone === 'warm' ? `Would you have a few minutes on ${day(meet)}? I am happy to work around you.` : `I would welcome a short conversation on ${day(meet)}, if that suits you.`;
  if (type === 'outreach') return { subject: `${topic} at ${a.name}`, body: `${hello}\n\nI look after ${a.name} at Halvorn Systems, and I have an idea on “${topic}”. It would build on ${list(names, 'and')}.\n\nBefore I suggest anything, I would like to hear how you handle this today and which parts already work well. ${ask}\n\n${bye}`, context };
  if (type === 'followup') return { subject: `Next step: ${topic}`, body: `${hello}\n\n${latest ? `Thank you for the exchange on ${day(latest.date)} about “${latest.subject}”.` : 'Thank you for the conversations so far.'} To keep to the date we have in mind${deal ? `, ${day(deal.closeDate)}` : ''}, I would like to settle the next step with you.\n\nIf something else has taken priority on your side, please tell me openly and we will adjust the plan. ${ask}\n\n${bye}`, context };
  if (type === 'objection') return { subject: `Your point about ${topic}`, body: `${hello}\n\nThank you for raising this openly. I understand that it has to be settled before you can decide.\n\n${answerEn[objection?.topic ?? 'Price']}\n\n${ask}\n\n${bye}`, context };
  return { subject: `Proposal outline: ${topic}`, body: `${hello}\n\nAs discussed, this is how we plan to structure the proposal:\n\n1. Where ${a.name} stands today\n2. Goals and measures that you set\n3. Solution: ${list(names, 'and')}\n4. Schedule up to go-live\n5. Data protection and responsibilities\n6. Price: ${deal ? eurIn(deal.value, 'en') : '[add amount]'}\n7. Open points\n\nIs anything missing? ${ask}\n\n${bye}`, context };
}

function internal(i: DraftInput, comms: Communication[], topic: string): { subject: string; body: string } {
  const { account: a, deal, person, people, language: l } = i;
  const open = deal?.objections.filter((o) => o.status === 'open') ?? [];
  const line = (c: Communication) => `- ${l === 'de' ? dayDe(c.date) : day(c.date)}: ${c.subject}`;
  if (l === 'de') {
    if (i.type === 'summary') return { subject: `Gesprächsübersicht: ${a.name}`, body: `Interne Notiz\n\nLetzte Kontakte\n${comms.slice(0, 5).map(line).join('\n') || '- Keine Einträge'}\n\nStimmung: ${comms.filter((c) => c.sentiment > 0).length} positiv, ${comms.filter((c) => c.sentiment < 0).length} kritisch\n\nOffene Einwände: ${open.length || 'keine'}\nNächster Schritt: ${deal?.nextStep || 'nicht festgelegt'}` };
    return { subject: `Vorbereitung: Gespräch mit ${person.name}`, body: `Interne Notiz\n\nZiel\nVerbindlichen nächsten Schritt zu „${topic}“ vereinbaren.\n\nTeilnehmende\n${people.map((p) => `- ${p.name}, ${p.title}: Einfluss ${p.influence}, Unterstützung ${p.support}`).join('\n')}\n\nZu klären\n${open.map((o) => `- ${o.topic}: ${o.text}`).join('\n') || '- Keine offenen Einwände'}\n\nFragen\n- Was muss bis zur Entscheidung noch passieren?\n- Wer muss zustimmen, der heute nicht dabei ist?\n- Was würde den Termin gefährden?` };
  }
  if (i.type === 'summary') return { subject: `Conversation summary: ${a.name}`, body: `Internal note\n\nRecent contact\n${comms.slice(0, 5).map(line).join('\n') || '- Nothing recorded'}\n\nTone: ${comms.filter((c) => c.sentiment > 0).length} positive, ${comms.filter((c) => c.sentiment < 0).length} critical\n\nOpen objections: ${open.length || 'none'}\nNext step: ${deal?.nextStep || 'not set'}` };
  return { subject: `Preparation: meeting with ${person.name}`, body: `Internal note\n\nGoal\nLeave with an agreed next step for ${topic}.\n\nPeople\n${people.map((p) => `- ${p.name}, ${p.title}: influence ${p.influence}, support ${p.support}`).join('\n')}\n\nTo resolve\n${open.map((o) => `- ${o.topic}: ${o.text}`).join('\n') || '- No open objections'}\n\nQuestions to ask\n- What still has to happen before you can decide?\n- Who needs to agree who is not in the room?\n- What could move the date?` };
}

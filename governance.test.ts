import { describe, expect, it } from 'vitest';
import { accounts } from '../src/data/accounts';
import { communications } from '../src/data/communications';
import { generateDraft } from '../src/services/copilot';
import { simulatedAi } from '../src/services/ai';
import { maskText } from '../src/services/masking';
import { risksOf } from '../src/state/reducer';
import { deal, fresh, run } from './helpers';

const draft = { type: 'followup' as const, tone: 'warm' as const, language: 'en' as const, accountId: 'brenndorf', dealId: 'D-101', stakeholderId: 'brenndorf-s1', subject: 'Hi', body: 'Text', context: [] };

describe('human approval', () => {
  it('holds a large win until someone approves it', () => {
    const a = run(fresh(), { type: 'deal/move', id: 'D-101', to: 'won' });
    expect(deal(a, 'D-101').stage).toBe('contract'); expect(a.approvals[0].status).toBe('pending');
    expect(deal(run(a, { type: 'approval/decide', id: a.approvals[0].id, approve: true }), 'D-101').stage).toBe('won');
    expect(deal(run(a, { type: 'approval/decide', id: a.approvals[0].id, approve: false }), 'D-101').stage).toBe('contract');
  });
  it('sends customer messages to review and withdraws the request after an edit', () => {
    let s = run(fresh(), { type: 'draft/create', draft }); const id = s.drafts[0].id;
    s = run(s, { type: 'draft/submit', id }); expect(s.drafts[0].status).toBe('in review'); expect(s.approvals.filter((a) => a.status === 'pending' && a.payload.kind === 'message' && a.payload.draftId === id)).toHaveLength(1);
    s = run(s, { type: 'draft/edit', id, subject: 'Hi', body: 'New' }); expect(s.drafts[0].status).toBe('draft'); expect(s.approvals.some((a) => a.payload.kind === 'message' && a.payload.draftId === id)).toBe(false);
  });
  it('never applies a scenario without approval', () => {
    let s = run(fresh(), { type: 'scenario/override', dealId: 'D-102', patch: { probability: 0.3 } }, { type: 'scenario/propose' });
    expect(deal(s, 'D-102').probability).toBe(0.6);
    s = run(s, { type: 'approval/decide', id: s.approvals[0].id, approve: true }); expect(deal(s, 'D-102').probability).toBe(0.3);
  });
  it('blocks roles without permission', () => {
    const v = run(fresh(), { type: 'settings/update', patch: { role: 'viewer' } }), after = run(v, { type: 'deal/update', id: 'D-101', patch: { value: 5 } });
    expect(deal(after, 'D-101').value).toBe(1_840_000); expect(after.refused).toBeTruthy();
    const rep = run(fresh(), { type: 'deal/move', id: 'D-101', to: 'won' }, { type: 'settings/update', patch: { role: 'rep' } });
    expect(run(rep, { type: 'approval/decide', id: rep.approvals[0].id, approve: true }).approvals[0].status).toBe('pending');
  });
  it('a suggestion becomes a task only after a decision', () => {
    const s = fresh(), d = deal(s, 'D-102'), rec = simulatedAi.recommend(d, risksOf(s).get(d.id)!, accounts.find((a) => a.id === d.accountId)!, s.people.filter((p) => p.accountId === d.accountId))[0];
    expect(rec.evidence.length).toBeGreaterThan(0); expect(s.tasks.some((t) => t.title === rec.title)).toBe(false);
    expect(run(s, { type: 'rec/decide', rec, verdict: 'accepted', note: '', title: rec.title }).tasks[0].title).toBe(rec.title);
    expect(run(s, { type: 'rec/decide', rec, verdict: 'rejected', note: 'No', title: rec.title }).tasks).toHaveLength(s.tasks.length);
  });
});

describe('masking', () => {
  it('hides email, phone and bank account', () => {
    const m = maskText('Write to rowena.blakiston@ashcombe.example, call +44 20 555 0142, pay DE89 3704 0044 0532 0130 00.');
    expect(m).toContain('r•••@ashcombe.example'); expect(m).not.toContain('blakiston'); expect(m).not.toContain('555'); expect(m).not.toContain('3704');
  });
  it('leaves amounts and dates alone', () => expect(maskText('€1,840,000 due 2026-11-27')).toBe('€1,840,000 due 2026-11-27'));
});

describe('drafts', () => {
  it('fills every kind, tone and language without gaps', () => {
    const s = fresh();
    for (const type of ['outreach', 'followup', 'meeting', 'objection', 'proposal', 'summary'] as const) for (const tone of ['formal', 'warm', 'direct'] as const) for (const language of ['en', 'de'] as const) for (const d of s.deals) {
      const people = s.people.filter((p) => p.accountId === d.accountId), out = generateDraft({ type, tone, language, account: accounts.find((a) => a.id === d.accountId)!, deal: d, person: people[0], people, comms: communications, sender: 'A' });
      expect(out.body).not.toMatch(/undefined|NaN|null/); expect(out.subject.length).toBeGreaterThan(3);
    }
  });
});

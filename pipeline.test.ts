import { describe, expect, it } from 'vitest';
import { checkTransition, STAGE_DEFAULT } from '../src/domain/pipeline';
import { summarise } from '../src/domain/revenue';
import { deal, fresh, run, simple } from './helpers';

describe('deal stage transitions', () => {
  const settings = fresh().settings;
  it('allows one step forward and any step back', () => {
    expect(checkTransition(simple({ stage: 'discovery' }), 'proposal', settings).ok).toBe(true);
    expect(checkTransition(simple({ stage: 'negotiation' }), 'qualification', settings).ok).toBe(true);
  });
  it('blocks skipped stages and explains why', () => {
    const c = checkTransition(simple({ stage: 'qualification' }), 'negotiation', settings);
    expect(c.ok).toBe(false);
    expect(c.reason).toContain('Discovery');
  });
  it('closes as won only from contract review', () => expect(checkTransition(simple({ stage: 'proposal' }), 'won', settings).ok).toBe(false));
  it('reopens closed deals only in negotiation', () => {
    expect(checkTransition(simple({ stage: 'lost' }), 'negotiation', settings).ok).toBe(true);
    expect(checkTransition(simple({ stage: 'won' }), 'proposal', settings).ok).toBe(false);
  });
  it('sets the stage probability and writes the audit trail', () => {
    const s = run(fresh(), { type: 'deal/move', id: 'D-104', to: 'negotiation' });
    expect(deal(s, 'D-104').probability).toBe(STAGE_DEFAULT.negotiation);
    expect(s.audit[0].dealId).toBe('D-104');
  });
  it('moves value from weighted to closed when a deal is won', () => {
    const s0 = fresh(), s1 = run(s0, { type: 'deal/move', id: 'D-110', to: 'won' });
    const a = summarise(s0.deals, '2026-Q4', 1), b = summarise(s1.deals, '2026-Q4', 1);
    expect(b.closed - a.closed).toBe(610_000);
    expect(a.weighted - b.weighted).toBeCloseTo(549_000);
  });
  it('records the reason for a loss', () => expect(deal(run(fresh(), { type: 'deal/move', id: 'D-104', to: 'lost', reason: 'Price' }), 'D-104').lostReason).toBe('Price'));
});

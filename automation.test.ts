import { describe, expect, it } from 'vitest';
import { evaluateRule, executeRule, simulateDelivery, testCondition } from '../src/automation/engine';
import type { Rule } from '../src/types';
import { deal, fresh, input, run } from './helpers';

const rule = (over: Partial<Rule>): Rule => ({ id: 'R-X', name: 'Test', category: 'Custom', entity: 'deal', match: 'all', conditions: [], action: { type: 'task', text: 'Check {deal}', dueInDays: 1 }, active: true, ...over });

describe('rule conditions', () => {
  it('compares numbers strictly', () => { expect(testCondition({ field: 'value', op: 'gt', value: 10 }, 10)).toBe(false); expect(testCondition({ field: 'value', op: 'lt', value: 10 }, 9)).toBe(true); });
  it('never matches a missing value', () => expect(testCondition({ field: 'daysToRenewal', op: 'lt', value: 60 }, null)).toBe(false));
  it('all needs every condition, any needs one', () => {
    const conditions: Rule['conditions'] = [{ field: 'stage', op: 'eq', value: 'contract' }, { field: 'value', op: 'gt', value: 1_000_000 }], x = input(fresh());
    expect(evaluateRule(rule({ conditions }), x).map((m) => m.id)).toEqual(['D-101']);
    expect(evaluateRule(rule({ conditions, match: 'any' }), x).length).toBeGreaterThan(5);
  });
  it('matches nothing without conditions', () => expect(evaluateRule(rule({}), input(fresh()))).toEqual([]));
  it('finds renewals inside 60 days', () => expect(evaluateRule(fresh().rules.find((r) => r.id === 'R-3')!, input(fresh())).map((m) => m.id).sort()).toEqual(['ashcombe', 'lorenzana', 'nordlinje']));
});

describe('execution', () => {
  it('recovers after one failure and gives up after three', () => {
    expect(simulateDelivery(1).map((a) => a.ok)).toEqual([false, true]);
    expect(simulateDelivery(3).map((a) => a.waitMs)).toEqual([0, 500, 1000]);
  });
  it('creates nothing when delivery fails', () => {
    const { run: r, effects } = executeRule(fresh().rules[0], input(fresh()), { failures: 3, at: '', runId: '1', existing: new Set() });
    expect(r.status).toBe('failed'); expect(effects.tasks).toEqual([]);
  });
  it('does not create duplicates when run twice', () => {
    const a = run(fresh(), { type: 'rule/run', id: 'R-1', failures: 0 }), b = run(a, { type: 'rule/run', id: 'R-1', failures: 0 });
    expect(a.runs[0].created).toBeGreaterThan(0); expect(b.runs[0].created).toBe(0); expect(b.tasks.length).toBe(a.tasks.length);
  });
  it('assigns new leads to the territory owner', () => { const s = run(fresh(), { type: 'rule/run', id: 'R-5', failures: 0 }); expect(deal(s, 'D-122').ownerId).toBe('r3'); expect(deal(s, 'D-123').ownerId).toBe('r1'); });
});

import { accounts } from '../src/data/accounts';
import { initialState, reducer, risksOf } from '../src/state/reducer';
import type { Action, AppState } from '../src/state/reducer';
import type { Deal } from '../src/types';

export const fresh = () => initialState();
export const run = (s: AppState, ...actions: Action[]) => actions.reduce(reducer, s);
export const deal = (s: AppState, id: string) => s.deals.find((d) => d.id === id)!;
export const input = (s: AppState) => ({ deals: s.deals, accounts, people: s.people, risks: risksOf(s), territoryOwners: s.settings.territoryOwners });
export const simple = (over: Partial<Deal>): Deal => ({ ...structuredClone(initialState().deals[0]), id: 'X', stage: 'proposal', value: 100_000, probability: 0.5, closeDate: '2026-12-01', ...over });

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { Deal, RiskAssessment, TerritoryId } from '../types';
import { accounts } from '../data/accounts';
import { TODAY } from '../data/company';
import { masker } from '../services/masking';
import { summarise } from '../domain/revenue';
import type { RevenueSummary } from '../domain/revenue';
import { CURRENT_QUARTER } from '../data/company';
import { can } from './permissions';
import type { Permission } from '../types';
import { load, save } from './persistence';
import { initialState, reducer, risksOf, totalTarget } from './reducer';
import type { Action, AppState } from './reducer';

export type ScreenId = 'command' | 'map' | 'pipeline' | 'accounts' | 'deal' | 'simulator' | 'copilot' | 'automation' | 'analytics' | 'governance';
export type TerritoryFilter = TerritoryId | 'all';
interface Toast { text: string; undo?: AppState; bad?: boolean }

export interface App {
  state: AppState; dispatch: (a: Action, toast?: string) => void; undo: () => void;
  risks: Map<string, RiskAssessment>; screen: ScreenId; target?: string; go: (s: ScreenId, id?: string) => void;
  territory: TerritoryFilter; setTerritory: (t: TerritoryFilter) => void;
  /** Deals after the global territory filter */ scoped: Deal[]; summary: RevenueSummary; targetFor: (t: TerritoryFilter) => number;
  mask: (s: string) => string; allowed: (p: Permission) => boolean; toast: Toast | null; say: (text: string, bad?: boolean) => void; hush: () => void; storageOk: boolean;
}
const Ctx = createContext<App | null>(null);
export const useApp = () => useContext(Ctx)!;
export const territoryOf = (accountId: string) => accounts.find((a) => a.id === accountId)!.territory;

export function StoreProvider({ children, start }: { children: ReactNode; start?: ScreenId }) {
  const [state, raw] = useReducer(reducer, null, () => load() ?? initialState());
  const [nav, setNav] = useState<{ screen: ScreenId; target?: string }>({ screen: start ?? 'command' });
  const [territory, setTerritory] = useState<TerritoryFilter>('all');
  const [toast, setToast] = useState<Toast | null>(null);
  const [storageOk, setStorageOk] = useState(true);
  const latest = useRef(state); latest.current = state;

  useEffect(() => { const t = setTimeout(() => setStorageOk(save(state)), 250); return () => clearTimeout(t); }, [state]);
  useEffect(() => { if (state.refused) { setToast({ text: state.refused, bad: true }); raw({ type: 'refused/clear' }); } }, [state.refused]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), toast.undo ? 7000 : 4500); return () => clearTimeout(t); }, [toast]);

  const dispatch = useCallback((a: Action, message?: string) => {
    const before = latest.current;
    const stamped = { ...a, at: `${TODAY}T${new Date().toTimeString().slice(0, 8)}` } as Action;
    const after = reducer(before, stamped); // same pure function; used only to decide whether to confirm
    raw(stamped);
    if (message && !after.refused && after !== before) setToast({ text: message, undo: before });
  }, []);
  const undo = useCallback(() => { setToast((t) => { if (t?.undo) raw({ type: 'restore', state: t.undo }); return null; }); }, []);
  const risks = useMemo(() => risksOf(state), [state.deals, state.people]);
  const scoped = useMemo(() => (territory === 'all' ? state.deals : state.deals.filter((d) => territoryOf(d.accountId) === territory)), [state.deals, territory]);
  const targetFor = useCallback((t: TerritoryFilter) => (t === 'all' ? totalTarget(state.settings) : state.settings.territoryTargets[t]), [state.settings]);
  const summary = useMemo(() => summarise(scoped, CURRENT_QUARTER, targetFor(territory)), [scoped, targetFor, territory]);
  const mask = useMemo(() => masker(state.settings.masking || !can(state.settings.role, 'unmask')), [state.settings.masking, state.settings.role]);

  const value: App = {
    state, dispatch, undo, risks, screen: nav.screen, target: nav.target, go: (screen, target) => setNav({ screen, target }), territory, setTerritory, scoped, summary, targetFor,
    mask, allowed: (p) => can(state.settings.role, p), toast, say: (text, bad) => setToast({ text, bad }), hush: () => setToast(null), storageOk,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

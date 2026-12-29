import type { AppState } from './reducer';
import { STATE_VERSION } from './reducer';

const KEY = 'salespilot-ai:v1';
/** Local storage can be blocked or full. The app keeps working in memory and tells the user. */
export function load(): AppState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as AppState;
    return s.version === STATE_VERSION && Array.isArray(s.deals) && s.settings ? s : null;
  } catch { return null; }
}
export function save(s: AppState): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; }
}

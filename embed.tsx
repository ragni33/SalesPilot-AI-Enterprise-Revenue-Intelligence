/** Library entry for hosts that bring their own React 18. Exposes window.SalesPilot.App. */
import { App as Inner } from './App';
import type { ScreenId } from './state/store';
import tokens from './styles/tokens.css?inline';
import app from './styles/app.css?inline';

export function App({ start }: { start?: ScreenId }) {
  return <><style>{tokens + app}</style><Inner start={start} /></>;
}

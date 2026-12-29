import { useEffect, useState } from 'react';
import { Shell } from './components/Shell';
import { Boundary, Mark } from './components/ui';
import { StoreProvider, useApp } from './state/store';
import type { ScreenId } from './state/store';
import { Command } from './screens/Command';
import { MapScreen } from './screens/MapScreen';
import { Pipeline } from './screens/Pipeline';
import { Accounts } from './screens/Accounts';
import { DealRoom } from './screens/DealRoom';
import { Simulator } from './screens/Simulator';
import { Copilot } from './screens/Copilot';
import { Automation } from './screens/Automation';
import { Analytics } from './screens/Analytics';
import { Governance } from './screens/Governance';

const VIEWS: Record<ScreenId, () => React.ReactNode> = { command: Command, map: MapScreen, pipeline: Pipeline, accounts: Accounts, deal: DealRoom, simulator: Simulator, copilot: Copilot, automation: Automation, analytics: Analytics, governance: Governance };

function Router({ globalKeys }: { globalKeys?: boolean }) {
  const { screen, dispatch } = useApp(); const View = VIEWS[screen];
  return <Shell globalKeys={globalKeys}><Boundary key={screen} onReset={() => dispatch({ type: 'reset' })}><div className="screen"><View /><p className="foot">Interactive front-end prototype. Companies, people and figures are invented. AI output is simulated, forecasts are illustrative, and nothing leaves this browser.</p></div></Boundary></Shell>;
}
/** Short start-up state while the saved session is read. */
export function App({ start, globalKeys }: { start?: ScreenId; globalKeys?: boolean }) {
  const [ready, setReady] = useState(false);
  useEffect(() => { const t = setTimeout(() => setReady(true), 250); return () => clearTimeout(t); }, []);
  if (!ready) return <div className="sp" style={{ alignItems: 'center', justifyContent: 'center', gap: 18 }} role="status"><Mark size={52} /><div className="skeleton" style={{ width: 180, height: 3 }} /><span className="vh">Loading SalesPilot AI</span></div>;
  return <StoreProvider start={start}><Router globalKeys={globalKeys} /></StoreProvider>;
}

# Architecture

```
src/
  data/          Synthetic company, accounts, deals, communications, history
  domain/        Pure calculations: revenue, scenario, risk, pipeline, analytics, expansion
  graph/         Builds and lays out the opportunity network
  services/      Simulated AI, drafting templates, masking, integration previews
  automation/    Rule conditions, dry run, execution, retry
  state/         Reducer, permissions, persistence, React context
  components/    Shell, charts and shared controls
  screens/       One file per module
  styles/        Design tokens and layout
tests/           Unit tests for domain, engine, graph, governance and data
```

## Data flow

```
screen -> dispatch(action) -> permission check -> reducer -> state -> derived values -> every screen
                                                    |
                                                    +-> audit entry
```

- **One source of truth.** `state/reducer.ts` holds deals, people, rules, scenarios, approvals and settings. Risk scores and revenue figures are derived, never stored, so they cannot drift.
- **Pure core.** Nothing in `domain`, `graph` or `automation` imports React or touches the browser. That is why the tests run in plain Node.
- **Permissions live in the reducer.** A hidden button is a courtesy. The reducer refuses the action even if a screen forgets to hide it.
- **Undo** restores the previous state object.
- **Persistence** uses local storage with a version number. If storage is blocked, the app continues in memory and says so.

## Calculations

| Figure | Formula |
| --- | --- |
| Weighted value | value × probability |
| Forecast | closed + sum of weighted values closing in the quarter |
| Range | forecast ± 1.2816 × √Σ v²p(1−p), limited to what is possible |
| Coverage | open pipeline ÷ (target − closed) |
| Win rate | won ÷ (won + lost), last four quarters |
| Account health | 0.4 × usage + 0.3 × support + 0.3 × engagement |
| Risk score | sum of points from eleven rules, at most 100 |

### Outcome distribution

`outcomeDistribution` starts with certainty at the closed revenue and adds one deal at a time: with probability *p* the outcome shifts by the deal value, otherwise it stays. The result is exact for €10,000 steps, needs no random sampling, and its mean equals the forecast. A test verifies this.

It assumes that deals close independently. Real deals share budgets, people and market conditions, so real uncertainty is wider.

### Scenario drivers

Overrides are applied in a fixed order: values, dates, probabilities, conversion. Each step is measured against the one before, so the drivers always add up to the total difference. A different order would split the total differently.

## Automation engine

`evaluateRule` is a dry run that returns every match with the values it saw. `executeRule` adds delivery, retry and side effects. Results carry the id `rule:record`, and a record with an open result is skipped, so running a rule twice creates nothing twice.

## Builds

| Command | Result |
| --- | --- |
| `npm run build` | Static site |
| `npm run build:single` | One HTML file with script, styles and fonts inside |
| `npm run build:embed` | `window.SalesPilot.App` for hosts that provide React 18 |

## Known limits

- One user and one browser. There is no server, sign-in or concurrent editing.
- Roles demonstrate behaviour. They do not protect data, because all data is in the page.
- The demo clock is fixed at 9 November 2026.

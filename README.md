# SalesPilot AI

**See the opportunity. Understand the risk. Move with intelligence.**

An interactive front-end prototype of a revenue intelligence platform for complex B2B sales. It shows why opportunities progress, where deals become vulnerable, and what a person could do about it.

> **What this is not.** Companies, people and figures are invented. AI output is simulated with fixed rules and templates. Forecasts are illustrative. No message is sent and no external system is connected. There are no customers, deployments or measured business results behind it.

## Three core experiences

| Experience | What it does |
| --- | --- |
| **Revenue Opportunity Map** | A network from business unit through product and open deal to account. Trace a path, filter by territory, value or risk, then open one account to see its people, products and risk signals. |
| **Revenue Scenario Simulator** | Change probabilities, dates, values, conversion and targets. The page computes the exact probability distribution of the quarter, explains what moved the forecast, and compares saved scenarios. |
| **Deal Intelligence Room** | One workspace per deal: milestones, risk score with evidence, influence map, negotiation, objections, suggested actions, notes and decision history. |

## Modules

Command, Opportunity Map, Pipeline, Accounts, Deal Room, Simulator, Copilot (English and German), Automation, Analytics, Governance.

All modules read one state. Close a deal in the pipeline and the quarter bar, territory table, simulator and analytics follow.

## One colour rule

- **Silver is booked.** Signed contracts and recorded history.
- **Blue is calculated.** Deterministic arithmetic, open to inspection.
- **Violet, hatched, is simulated AI.** Always labelled.

## Run it

Requires Node.js 22.12 or newer. No API keys are needed.

```bash
npm ci
npm run dev            # development server
npm test               # unit tests
npm run typecheck
npm run build          # static site in dist/app
npm run build:single   # one self-contained file: dist/single/index.html
```

## Try this

1. **Pipeline:** drag *EdgeGate retrofit* to Closed won and watch the quarter bar. Then try *LineSight rollout*: at €1.84M it needs approval first.
2. **Simulator:** move *LineSight rollout* to January, turn on the simulated AI overlay, save the scenario and propose it for the pipeline.
3. **Opportunity Map:** select *Ashcombe Mutual* and open the relationship view.
4. **Automation:** run a rule with "Fail every attempt", then retry it from the history.
5. **Governance:** switch to the Viewer role and try to edit a deal.

## Starting figures, Q4 2026

| | |
| --- | --- |
| Target | €14,280,000 |
| Closed | €5,090,000 |
| Weighted pipeline | €8,108,500 |
| Forecast | €13,198,500 |

A unit test pins these values, and another checks that the territories add up to them.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Simulated capabilities](docs/SIMULATED_CAPABILITIES.md)
- [Backend roadmap](docs/BACKEND_ROADMAP.md)
- [Design system](docs/DESIGN_SYSTEM.md)

## Stack

React 18, TypeScript, Vite and Vitest. Charts and graphs are drawn with SVG, without a chart library. The font is Archivo (SIL Open Font License).

## Licence

MIT. Names of third-party products belong to their owners. Their mention describes possible integrations and does not imply a partnership.

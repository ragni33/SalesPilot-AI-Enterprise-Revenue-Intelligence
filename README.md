
# SalesPilot AI
### Enterprise Revenue Intelligence & Sales Automation

**See the opportunity. Understand the risk. Move with intelligence.**

![React](https://img.shields.io/badge/React-18-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-Frontend-blue)
![Vite](https://img.shields.io/badge/Vite-Build-purple)
![License](https://img.shields.io/badge/License-MIT-green)
![Status](https://img.shields.io/badge/Status-Interactive_Prototype-orange)

## Project Overview

SalesPilot AI is an interactive enterprise revenue intelligence prototype designed for complex B2B sales environments.

The platform explores how intelligent automation, data visualization, simulated AI and decision-support systems can help organizations understand revenue opportunities, identify deal risks and improve strategic sales planning.

## Business Challenges

- Fragmented sales and customer information
- Limited visibility into revenue opportunities
- Manual sales pipeline management
- Complex deal evaluation
- Uncertainty in revenue forecasting
- Repetitive customer communication
- Disconnected sales operations

SalesPilot AI brings these workflows together within a unified enterprise interface.

## Application Showcase

### 01 — Revenue Command Center

A centralized workspace for monitoring revenue performance, sales operations and strategic business metrics.

![Revenue Command Center](01-revenue-command-center.png)

### 02 — Revenue Opportunity Map

An interactive network connecting business units, products, deals and customer accounts.

Explore opportunities by territory, value and risk, and examine customer relationships and commercial signals.

![Revenue Opportunity Map](02-revenue-opportunity-map.png)

### 03 — Intelligent Sales Pipeline

Manage opportunities, monitor deal progression and explore approval-based sales workflows.

Changes to the pipeline are reflected across the application's shared state.

![Intelligent Sales Pipeline](03-intelligent-sales-pipeline.png)

### 04 — Deal Intelligence Room

A dedicated workspace for individual deals, including:

- Deal milestones
- Evidence-based risk scores
- Stakeholder influence maps
- Negotiation insights
- Objection management
- Suggested actions
- Decision history

![Deal Intelligence Room](04-deal-intelligence-room.png)

### 05 — Revenue Scenario Simulator

Explore alternative revenue outcomes by adjusting probabilities, dates, deal values, conversion rates and targets.

The simulator calculates probability distributions, explains forecast changes and compares saved scenarios.

![Revenue Scenario Simulator](05-revenue-scenario-simulator.png)

### 06 — AI Sales Communication Copilot

A simulated AI communication assistant supporting English and German sales workflows.

Designed to demonstrate how AI-assisted communication could reduce repetitive work while maintaining human oversight.

![AI Sales Communication Copilot](06-ai-sales-communication-copilot.png)

## Application Modules

| Module | Purpose |
| --- | --- |
| Command Center | Executive revenue intelligence |
| Opportunity Map | Commercial relationship visualization |
| Pipeline | Opportunity lifecycle management |
| Accounts | Customer account intelligence |
| Deal Room | Deal-level decision support |
| Simulator | Revenue scenario analysis |
| Copilot | Bilingual simulated AI communication |
| Automation | Workflow execution simulation |
| Analytics | Sales performance analysis |
| Governance | Role-based interaction and oversight |

All modules share one application state. Closing a deal in the pipeline updates the quarter bar, territory table, simulator and analytics.

## Enterprise Design System

The application uses a consistent visual language to distinguish different types of intelligence:

- **Silver — Booked:** Signed contracts and recorded history.
- **Blue — Calculated:** Transparent, deterministic calculations.
- **Violet, hatched — Simulated AI:** Clearly labelled AI-generated simulations.

This approach supports transparency and helps distinguish recorded information from calculations and simulated recommendations.

## Illustrative Revenue Metrics

### Q4 2026

| Metric | Value |
| --- | ---: |
| Revenue Target | €14,280,000 |
| Closed Revenue | €5,090,000 |
| Weighted Pipeline | €8,108,500 |
| Revenue Forecast | €13,198,500 |

These fictional starting values are covered by unit tests, including territory-level reconciliation.

## Technology Stack

| Technology | Application |
| --- | --- |
| React 18 | Interactive user interface |
| TypeScript | Type-safe application development |
| Vite | Development and build tooling |
| Vitest | Unit testing |
| SVG | Custom charts and network visualizations |
| Archivo | Interface typography |

## Getting Started

Requires Node.js 22.12 or newer.

No API keys are required.

```bash
npm ci
npm run dev
npm test
npm run typecheck
npm run build
npm run build:single
```

The standard build generates a static application in `dist/app`.

The single-file build generates a self-contained application at `dist/single/index.html`.

## Interactive Demonstration

1. **Pipeline:** Drag EdgeGate retrofit to Closed won and observe the quarter bar. Try LineSight rollout, which requires approval at €1.84M.
2. **Simulator:** Move LineSight rollout to January, enable the simulated AI overlay, save the scenario and propose it for the pipeline.
3. **Opportunity Map:** Select Ashcombe Mutual and explore its relationship view.
4. **Automation:** Execute a rule with "Fail every attempt", then retry it from the execution history.
5. **Governance:** Switch to the Viewer role and attempt to edit a deal.

## Potential Business Value

- Improved visibility into commercial operations
- More informed revenue planning
- Better opportunity prioritization
- Reduced repetitive administrative workflows
- Centralized sales intelligence
- Transparent decision-support mechanisms
- Human oversight of AI-assisted workflows

These are intended business benefits, not measured production results.

## Enterprise Use Cases

- B2B sales organizations
- SaaS companies
- Revenue operations teams
- Business development departments
- Enterprise account management
- Sales consulting organizations

## Documentation

- [Application Architecture](ARCHITECTURE.md)
- [Simulated Capabilities](SIMULATED_CAPABILITIES.md)
- [Backend Roadmap](BACKEND_ROADMAP.md)
- [Design System](DESIGN_SYSTEM.md)

## Future Development Opportunities

- Live CRM integrations
- LLM-powered sales assistants
- Backend APIs and persistent storage
- Predictive revenue analytics
- Enterprise authentication and authorization
- Production-grade workflow automation
- Enterprise security and monitoring

## Responsible AI & Project Limitations

SalesPilot AI is an interactive frontend prototype developed for portfolio and demonstration purposes.

- All companies, people and financial figures are fictional.
- AI outputs are simulated using fixed rules and templates.
- Revenue forecasts are illustrative.
- No external enterprise systems are connected.
- No customer messages are actually sent.
- No production deployments or measured business outcomes are claimed.

The project demonstrates how enterprise AI solutions could be designed with transparency, human oversight and responsible automation.

## About the Author

**Ragni Chawala**

M.Sc. Artificial Intelligence  
Brandenburg University of Technology Cottbus–Senftenberg, Germany

Focused on Applied AI, Enterprise AI Solutions, Intelligent Automation and AI-driven Business Transformation.

[LinkedIn](https://www.linkedin.com/in/ragni-chawla-385245198/) | [GitHub](https://github.com/ragni33)

---

**SalesPilot AI — Project 04 | Enterprise AI Portfolio Series**

## License

MIT License.

Third-party product names belong to their respective owners. References to potential integrations do not imply partnerships or affiliations.

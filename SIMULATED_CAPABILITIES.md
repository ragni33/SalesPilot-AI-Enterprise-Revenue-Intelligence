# What is real and what is simulated

## Genuinely implemented

| Capability | Where |
| --- | --- |
| Revenue, coverage and range calculations | `src/domain/revenue.ts` |
| Scenarios, exact outcome distribution, sensitivity | `src/domain/scenario.ts` |
| Risk scoring from eleven readable rules | `src/domain/risk.ts` |
| Stage transitions and approval gates | `src/domain/pipeline.ts`, `src/state/reducer.ts` |
| Rule conditions, dry run, duplicate protection | `src/automation/engine.ts` |
| Relationship graph, filters and layout | `src/graph` |
| Masking of email, phone and bank account numbers on screen | `src/services/masking.ts` |
| CSV export, audit trail, local persistence, undo | `src/state`, `src/components` |

## Simulated

| Shown as | What happens | What it would take |
| --- | --- | --- |
| Recommended actions | One template per risk rule | A language model with access to approved records |
| Confidence score | 48 + rule points + 5 per related signal | Calibration against recorded outcomes |
| Suggested probability | Pipeline probability adjusted by fixed amounts | A model trained and validated on closed deals |
| Account summary | Sentences filled from fields | A language model with source references |
| Drafts in English and German | Templates per kind, tone and language | A language model plus review of style and facts |
| Tone of a conversation | Stored with the synthetic record | A classifier, with notice to the people concerned |
| Automation failures | A chosen number of failed attempts | Real endpoints |
| Evaluation examples | Four hand-written cases, one of them failing | A maintained test set |
| Time saved | Items created × an assumed number of minutes | A measured baseline |

## Not implemented

- Sending any message. An approved draft stays in the app.
- Connections to Salesforce, HubSpot, SAP Sales Cloud, Microsoft Dynamics 365, Slack or n8n. "Simulated" means a field mapping can be previewed. "Planned" means described only.
- Sign-in. The profile Ragni Chawala is a demonstration account.
- Enforced privacy. Masking changes the display, not the stored data.

## Data

Halvorn Systems SE, its customers, competitors and contacts are fictional. Email addresses use the reserved `.example` domain. Any resemblance to real organisations is unintended.

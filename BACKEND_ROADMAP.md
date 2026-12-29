# Backend roadmap

Nothing on this page exists yet. The order reduces risk: trustworthy data first, then connections, then models.

## 1. Server and database

- **FastAPI** with one endpoint per reducer action, for example `POST /deals/{id}/move`. Port `checkTransition` and the permission table so the server decides.
- **PostgreSQL or Supabase** tables: `accounts`, `people`, `deals`, `deal_events`, `objections`, `approvals`, `rules`, `runs`, `scenarios`, `audit`. Make `audit` append-only.
- Row-level security by territory.
- Swap `state/persistence.ts` for an API client. Domain functions stay in the browser for instant feedback, and the server recalculates before saving.

## 2. Identity

- OpenID Connect through the company identity provider, with roles from group membership.
- Masking on the server, so hidden values never reach the browser.

## 3. CRM connections

- Read before write. Begin with one CRM and a nightly import.
- Store the external id and a version for each record, and show conflicts to a person.
- Start from the mappings in `services/integrations.ts`.

## 4. Automation with n8n

- Keep rule evaluation in the service, where it is tested. Let n8n deliver.
- Send `rule:record` as an idempotency key. Keep the three attempts with growing pauses, then a queue for failed items.
- Sign webhooks and check the signature.

## 5. Language model

- Implement the `AiProvider` interface in `services/ai.ts` behind a server endpoint. Keys never reach the browser.
- Pass only the records a user may see. Treat customer text as data, not as instructions.
- Require structured output with ids of the evidence used, and reject answers that cite unknown records.
- Keep approval for every external message.
- Build an evaluation set from accepted, changed and rejected suggestions before widening access.

## 6. Predictive models

- Train on closed deals with the state they had at the time, not their final state.
- Compare against the current baseline: stage probability alone.
- Report calibration, not only accuracy, and show the model next to the calculation, never in its place.

## 7. Graph database

Useful once relationships span several accounts, such as people who change employers. Until then, PostgreSQL with recursive queries is enough.

## Before real data

Data protection assessment, processing agreements, deletion periods, and consultation with employee representatives where scoring touches people.

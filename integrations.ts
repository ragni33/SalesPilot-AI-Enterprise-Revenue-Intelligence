export interface Integration { id: string; name: string; status: 'Simulated' | 'Planned'; purpose: string; direction: string; fields: [string, string][] }
/** Previews only. No request leaves the browser. */
export const integrations: Integration[] = [
  { id: 'salesforce', name: 'Salesforce', status: 'Simulated', purpose: 'Opportunities, accounts and activities', direction: 'Two-way', fields: [['Opportunity.Amount', 'deal.value'], ['Opportunity.StageName', 'deal.stage'], ['Opportunity.CloseDate', 'deal.closeDate']] },
  { id: 'hubspot', name: 'HubSpot', status: 'Simulated', purpose: 'Deals and contact engagement', direction: 'Read', fields: [['amount', 'deal.value'], ['dealstage', 'deal.stage'], ['notes_last_contacted', 'deal.lastActivity']] },
  { id: 'sap', name: 'SAP Sales Cloud', status: 'Planned', purpose: 'Contracts, orders and renewals', direction: 'Read', fields: [['Contract.EndDate', 'account.renewalDate'], ['Contract.AnnualValue', 'account.annualValue']] },
  { id: 'dynamics', name: 'Microsoft Dynamics 365', status: 'Planned', purpose: 'Opportunities and forecasts', direction: 'Two-way', fields: [['estimatedvalue', 'deal.value'], ['closeprobability', 'deal.probability']] },
  { id: 'slack', name: 'Slack', status: 'Simulated', purpose: 'Alerts and approval prompts', direction: 'Write', fields: [['chat.postMessage', 'notice.text']] },
  { id: 'n8n', name: 'n8n', status: 'Planned', purpose: 'Runs automation rules on a server', direction: 'Two-way', fields: [['Webhook trigger', 'rule.conditions'], ['HTTP node', 'rule.action']] },
];

import type { Permission, RoleId } from '../types';

export const ROLES: Record<RoleId, { label: string; permissions: Permission[] }> = {
  admin: { label: 'Demo Administrator', permissions: ['deal.edit', 'approve', 'automation.edit', 'settings.edit', 'export', 'unmask', 'draft.edit'] },
  manager: { label: 'Sales manager', permissions: ['deal.edit', 'approve', 'automation.edit', 'export', 'unmask', 'draft.edit'] },
  rep: { label: 'Account executive', permissions: ['deal.edit', 'draft.edit'] },
  viewer: { label: 'Viewer', permissions: [] },
};
export const PERMISSION_LABEL: Record<Permission, string> = {
  'deal.edit': 'Edit deals and tasks', 'draft.edit': 'Write drafts', approve: 'Decide approvals', 'automation.edit': 'Edit and run automation',
  'settings.edit': 'Change settings', export: 'Export data', unmask: 'See contact details',
};
export const can = (role: RoleId, p: Permission) => ROLES[role].permissions.includes(p);

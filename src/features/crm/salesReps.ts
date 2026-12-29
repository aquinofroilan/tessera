import type {
  AssignableOrganizationRole,
  OrganizationMember,
} from '@/src/features/organization/api/members';

// The role API lists only roles the caller can assign, so other built-in roles
// are identified by the CRM write permission granted by the backend seeder.
const builtInCrmWriterRoles = new Set(['OWNER', 'ADMIN', 'MEMBER']);

export const isSalesRepRole = (
  name: string,
  assignableRoles: readonly AssignableOrganizationRole[],
) =>
  assignableRoles.find((role) => role.name === name)?.permissions.includes('crm:write') ??
  builtInCrmWriterRoles.has(name);

export const memberDisplayName = (member: OrganizationMember) =>
  [member.firstName, member.lastName].filter(Boolean).join(' ') || member.username;

import type { Permission, Role } from './types';

const permissionsByRole: Record<Role, readonly Permission[]> = {
	admin: ['billing.read', 'team.write'],
	moderator: ['billing.read'],
	user: [],
};

export const permissionsFor = (role: Role): readonly Permission[] => permissionsByRole[role] ?? [];

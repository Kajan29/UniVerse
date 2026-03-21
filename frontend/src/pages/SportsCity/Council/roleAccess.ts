import { User } from '../../../types';
import { CouncilPermission, CouncilRole } from './types';

const normalizeText = (value: string) => value.toLowerCase().replace(/[^a-z]/g, '');

const fullPermissions: CouncilPermission[] = [
  'dashboard:view',
  'bookings:view',
  'bookings:approve',
  'bookings:reject',
  'tasks:view',
  'tasks:create',
  'tasks:assign',
  'points:view',
  'points:assign',
  'points:override',
  'points:reset',
  'attendance:view',
  'attendance:record',
  'teams:view',
  'teams:manage',
  'teams:feedback',
  'events:view',
  'events:manage',
  'payments:view',
  'payments:manage',
  'notifications:view',
  'notifications:manage',
  'reports:view',
  'activity:view',
];

export const rolePermissions: Record<CouncilRole, CouncilPermission[]> = {
  President: fullPermissions,
  'Vice President': fullPermissions.filter((permission) => !['points:override', 'points:reset'].includes(permission)),
  Secretary: [
    'dashboard:view',
    'bookings:view',
    'tasks:view',
    'tasks:create',
    'tasks:assign',
    'attendance:view',
    'attendance:record',
    'events:view',
    'events:manage',
    'notifications:view',
    'notifications:manage',
    'reports:view',
    'activity:view',
  ],
  Treasurer: [
    'dashboard:view',
    'bookings:view',
    'payments:view',
    'payments:manage',
    'reports:view',
    'points:view',
    'activity:view',
  ],
  'Committee Member': [
    'dashboard:view',
    'bookings:view',
    'tasks:view',
    'points:view',
    'attendance:view',
    'events:view',
    'notifications:view',
  ],
  'Team Captain': [
    'dashboard:view',
    'bookings:view',
    'tasks:view',
    'points:view',
    'attendance:view',
    'teams:view',
    'teams:feedback',
    'events:view',
    'notifications:view',
  ],
};

export const resolveCouncilRole = (user: User | null): CouncilRole => {
  if (!user) return 'Committee Member';
  if (user.userType === 'Admin') return 'President';

  const sportsClubMembership = user.clubMemberships?.find((membership) =>
    normalizeText(membership.clubType).includes('sportsclub') || normalizeText(membership.clubDisplayName).includes('sportsclub')
  );

  const normalizedPosition = normalizeText(sportsClubMembership?.position || user.role || '');

  if (normalizedPosition.includes('president') && !normalizedPosition.includes('vice')) return 'President';
  if (normalizedPosition.includes('vicepresident')) return 'Vice President';
  if (normalizedPosition.includes('secretary')) return 'Secretary';
  if (normalizedPosition.includes('treasurer')) return 'Treasurer';
  if (normalizedPosition.includes('captain')) return 'Team Captain';

  return 'Committee Member';
};

export const hasCouncilPermission = (role: CouncilRole, permission: CouncilPermission): boolean => {
  return rolePermissions[role].includes(permission);
};

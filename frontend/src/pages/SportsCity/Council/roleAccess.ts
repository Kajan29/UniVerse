import { User } from '../../../types';
import { CouncilPermission, CouncilRole } from './types';

const normalizeText = (value: string) => value.toLowerCase().replace(/[^a-z]/g, '');

const fullPermissions: CouncilPermission[] = [
  'bookings:view',
  'bookings:review',
  'members:view',
  'members:manage',
  'tasks:view',
  'tasks:assign',
  'announcements:view',
  'announcements:post',
  'meetings:view',
  'meetings:manage',
  'sports:view',
  'sports:create',
  'reports:view',
  'profile:view',
];

export const rolePermissions: Record<CouncilRole, CouncilPermission[]> = {
  President: fullPermissions,
  Secretary: [
    'members:view',
    'announcements:view',
    'announcements:post',
    'reports:view',
    'profile:view',
  ],
  Treasurer: [
    'members:view',
    'reports:view',
    'profile:view',
  ],
  'Council Member': [
    'members:view',
    'profile:view',
  ],
};

export const resolveCouncilRole = (user: User | null): CouncilRole => {
  if (!user) return 'Council Member';
  if (user.userType === 'Admin') return 'President';

  const sportsClubMembership = user.clubMemberships?.find((membership) =>
    normalizeText(membership.clubType).includes('sportsclub') || normalizeText(membership.clubDisplayName).includes('sportsclub')
  );

  const normalizedPosition = normalizeText(sportsClubMembership?.position || user.role || '');

  if (normalizedPosition.includes('vicepresident')) return 'Council Member';
  if (normalizedPosition.includes('president')) return 'President';
  if (normalizedPosition.includes('secretary')) return 'Secretary';
  if (normalizedPosition.includes('treasurer')) return 'Treasurer';

  return 'Council Member';
};

export const hasCouncilPermission = (role: CouncilRole, permission: CouncilPermission): boolean => {
  return rolePermissions[role].includes(permission);
};

export const getCouncilLandingPath = (role: CouncilRole): string => {
  if (role === 'President') return '/sports-manage/bookings';
  return '/sports-manage/members';
};

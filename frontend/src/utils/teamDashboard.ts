export type TeamDashboardRole = 'President' | 'Secretary' | 'Coach' | 'Captain' | 'Member' | 'NormalStudent';

export const normalizeTeamRole = (role?: string | null): TeamDashboardRole | null => {
  if (!role) return null;

  const normalized = role.trim().toLowerCase();
  if (normalized === 'president') return 'President';
  if (normalized === 'secretary') return 'Secretary';
  if (normalized === 'coach') return 'Coach';
  if (normalized === 'captain') return 'Captain';
  if (normalized === 'member') return 'Member';
  if (normalized === 'normalstudent' || normalized === 'normal student') return 'NormalStudent';

  return null;
};

export const getTeamDashboardPath = (role?: string | null): string | null => {
  const normalized = normalizeTeamRole(role);
  if (normalized === 'President' || normalized === 'Secretary' || normalized === 'Coach') return '/team-management/president';
  if (normalized === 'Captain') return '/team-management/captain';
  if (normalized === 'Member' || normalized === 'NormalStudent') return '/team-management/member';
  return null;
};

export const hasAnyTeamDashboardAccess = (role?: string | null): boolean => {
  return getTeamDashboardPath(role) !== null;
};

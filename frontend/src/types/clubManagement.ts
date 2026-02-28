// Club Management Types

export interface ClubType {
  clubType: string;
  displayName: string;
}

export interface PositionType {
  position: string;
  displayName: string;
  isHighPosition: boolean;
  badgeColor: string;
}

export interface ClubMembershipDto {
  id: number;
  userId: number;
  clubType: string;
  clubDisplayName: string;
  position: string;
  positionDisplayName: string;
  joinedAt: string;
  positionUpdatedAt?: string;
  isActive: boolean;
}

export interface PositionHolder {
  userId: number;
  fullName: string;
  email: string;
  studentId?: string;
  department?: string;
  position: string;
  positionDisplayName: string;
  joinedAt: string;
  positionUpdatedAt?: string;
}

export interface ClubSummary {
  clubType: string;
  clubName: string;
  totalMembers: number;
  activeMembers: number;
  president?: PositionHolder;
  vicePresident?: PositionHolder;
  secretary?: PositionHolder;
  treasurer?: PositionHolder;
  regularMemberCount: number;
  presidentAvailable: boolean;
  vicePresidentAvailable: boolean;
  secretaryAvailable: boolean;
  treasurerAvailable: boolean;
}

export interface UserClubInfo {
  userId: number;
  fullName: string;
  email: string;
  studentId?: string;
  department?: string;
  isActive: boolean;
  currentMemberships: ClubMembershipDto[];
  hasHighPosition: boolean;
  highPositionClub?: string;
  highPositionName?: string;
  availableClubsForMembership: string[];
  canTakeHighPositionInAnyClub: boolean;
}

export interface PositionValidationResult {
  isValid: boolean;
  message: string;
  errors: string[];
  warnings: string[];
  userAlreadyInClub: boolean;
  positionAlreadyTaken: boolean;
  userHasHighPositionElsewhere: boolean;
  existingHighPositionClub?: string;
  existingHighPosition?: string;
  currentHolderName?: string;
  canReplaceCurrentHolder?: boolean;
}

export interface AvailablePositionItem {
  position: string;
  displayName: string;
  isAvailable: boolean;
  isHighPosition: boolean;
  currentHolderName?: string;
  badgeColor: string;
}

export interface AvailablePositions {
  clubType: string;
  clubName: string;
  positions: AvailablePositionItem[];
}

export interface AssignPositionDto {
  userId: number;
  clubType: string;
  position: string;
  replaceExisting?: boolean;
}

export interface HighPositionHolder {
  userId: number;
  fullName: string;
  email: string;
  clubType: string;
  clubName: string;
  position: string;
  positionDisplayName: string;
  canHoldMoreHighPositions: boolean;
}

// Position badge colors
export const POSITION_COLORS: Record<string, string> = {
  President: '#ef4444',      // Red
  VicePresident: '#f97316',  // Orange
  Secretary: '#3b82f6',      // Blue
  Treasurer: '#22c55e',      // Green
  Member: '#6b7280',         // Gray
};

export const getPositionColor = (position: string): string => {
  return POSITION_COLORS[position] || POSITION_COLORS.Member;
};

// Club types
export const CLUB_TYPES = ['MediaClub', 'SportsClub', 'EventManagement'] as const;

export const CLUB_DISPLAY_NAMES: Record<string, string> = {
  MediaClub: 'Media Club',
  SportsClub: 'Sports Club',
  EventManagement: 'Event Management',
};

// Position types
export const POSITIONS = ['President', 'VicePresident', 'Secretary', 'Treasurer', 'Member'] as const;

export const HIGH_POSITIONS = ['President', 'VicePresident', 'Secretary', 'Treasurer'] as const;

export const POSITION_DISPLAY_NAMES: Record<string, string> = {
  President: 'President',
  VicePresident: 'Vice President',
  Secretary: 'Secretary',
  Treasurer: 'Treasurer',
  Member: 'Member',
};

export const isHighPosition = (position: string): boolean => {
  return HIGH_POSITIONS.includes(position as any);
};

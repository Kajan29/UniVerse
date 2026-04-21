export interface EventDashboardStats {
  totalFunctions: number;
  upcomingFunctions: number;
  totalActivities: number;
  openVolunteerRoles: number;
  pendingMemberRequests: number;
  totalRegistrations: number;
  featuredEvents: number;
}

export interface EventVolunteerOpportunity {
  id: number;
  roleName: string;
  notes: string;
  neededCount: number;
  confirmedCount: number;
  status: string;
}

export interface EventActivity {
  id: number;
  eventFunctionId: number;
  name: string;
  category: string;
  description: string;
  startTime: string;
  endTime: string;
  status: string;
  activityType: 'Group' | 'Single';
  maxParticipants: number;
  currentParticipants: number;
  volunteerOpportunities: EventVolunteerOpportunity[];
  participants?: ActivityParticipant[];
}

export interface ActivityParticipant {
  id: number;
  activityId: number;
  userId: number;
  userName: string;
  userEmail: string;
  studentId?: string;
  joinedAt: string;
  status: string;
}

export interface EventFunctionListItem {
  id: number;
  name: string;
  description: string;
  eventDate: string;
  endDate?: string;
  venue: string;
  status: string;
  category: string;
  imageUrl?: string;
  thumbnailUrl?: string;
  maxAttendees: number;
  currentAttendees: number;
  registrationRequired: boolean;
  registrationDeadline?: string;
  isFeatured: boolean;
  isPublic: boolean;
  activitiesCount: number;
}

export interface EventRegistration {
  id: number;
  eventId: number;
  eventName: string;
  userId: number;
  userName: string;
  userEmail: string;
  studentId?: string;
  notes?: string;
  registeredAt: string;
  status: string;
  attendedAt?: string;
}

export interface EventRegistrationRequest {
  registrationId: number;
  eventId: number;
  eventName: string;
  userId: number;
  userName: string;
  userEmail: string;
  studentId?: string;
  notes?: string;
  requestedAt: string;
  status: string;
}

export interface EventFunctionDetail {
  id: number;
  name: string;
  description: string;
  eventDate: string;
  endDate?: string;
  venue: string;
  status: string;
  category: string;
  imageUrl?: string;
  thumbnailUrl?: string;
  cloudinaryPublicId?: string;
  maxAttendees: number;
  currentAttendees: number;
  registrationRequired: boolean;
  registrationDeadline?: string;
  isFeatured: boolean;
  isPublic: boolean;
  createdAt: string;
  updatedAt?: string;
  activities: EventActivity[];
  registrations: EventRegistration[];
}

// Public event for landing page
export interface PublicEvent {
  id: number;
  name: string;
  description: string;
  eventDate: string;
  endDate?: string;
  venue: string;
  status: string;
  category: string;
  imageUrl?: string;
  thumbnailUrl?: string;
  maxAttendees: number;
  currentAttendees: number;
  availableSeats: number; // -1 = unlimited
  registrationRequired: boolean;
  registrationOpen: boolean;
  registrationDeadline?: string;
  isFeatured: boolean;
}

export interface EventClubMember {
  membershipId: number;
  userId: number;
  fullName: string;
  email: string;
  studentId?: string;
  department?: string;
  position: string;
  positionDisplayName: string;
  isLeadership: boolean;
  joinedAt: string;
  positionUpdatedAt?: string;
}

export interface EventMemberRequest {
  id: number;
  userId: number;
  userName: string;
  userEmail: string;
  requestedPosition: string;
  reason: string;
  status: string;
  requestedAt: string;
}

export interface EventUserSearchItem {
  userId: number;
  fullName: string;
  email: string;
  studentId?: string;
  department?: string;
  alreadyMember: boolean;
  hasPendingRequest: boolean;
}

export interface EventMemberSummary {
  totalMembers: number;
  leadershipCount: number;
  regularMemberCount: number;
  pendingRequests: number;
  president?: EventClubMember;
  vicePresident?: EventClubMember;
  secretary?: EventClubMember;
  treasurer?: EventClubMember;
  presidentAvailable: boolean;
  vicePresidentAvailable: boolean;
  secretaryAvailable: boolean;
  treasurerAvailable: boolean;
}

export interface CreateVolunteerOpportunityPayload {
  roleName: string;
  notes: string;
  neededCount: number;
}

export interface CreateEventActivityPayload {
  name: string;
  category: string;
  description: string;
  startTime: string;
  endTime: string;
  activityType: 'Group' | 'Single';
  maxParticipants: number;
  volunteerOpportunities: CreateVolunteerOpportunityPayload[];
}

export interface UpdateEventActivityPayload {
  name?: string;
  category?: string;
  description?: string;
  startTime?: string;
  endTime?: string;
  activityType?: 'Group' | 'Single';
  maxParticipants?: number;
  status?: string;
}

export interface JoinActivityPayload {
  notes?: string;
}

export interface CreateEventFunctionPayload {
  name: string;
  description: string;
  eventDate: string;
  endDate?: string;
  venue: string;
  category?: string;
  maxAttendees?: number;
  registrationRequired?: boolean;
  registrationDeadline?: string;
  isFeatured?: boolean;
  isPublic?: boolean;
  activities: CreateEventActivityPayload[];
}

export interface UpdateEventFunctionPayload {
  name?: string;
  description?: string;
  eventDate?: string;
  endDate?: string;
  venue?: string;
  category?: string;
  status?: string;
  maxAttendees?: number;
  registrationRequired?: boolean;
  registrationDeadline?: string;
  isFeatured?: boolean;
  isPublic?: boolean;
}

export interface CreateEventMemberRequestPayload {
  userId: number;
  requestedPosition: string;
  reason: string;
}

export interface EventRegistrationResponse {
  registrationId: number;
  eventId: number;
  eventName: string;
  status: string;
  registeredAt: string;
}

export interface EventRegistrationStatusResponse {
  isRegistered: boolean;
  hasPendingRequest: boolean;
  status?: string;
}

export interface PublicVolunteerOpportunity {
  id: number;
  activityId: number;
  activityName: string;
  roleName: string;
  notes: string;
  neededCount: number;
  confirmedCount: number;
  availableSlots: number;
  status: string;
}

export const EVENT_CATEGORIES = [
  'Academic',
  'Cultural',
  'Sports',
  'Club',
  'Workshops',
  'Social',
  'Career',
  'Other'
] as const;

export const EVENT_STATUSES = [
  'Planning',
  'Open',
  'Closed',
  'Completed',
  'Cancelled'
] as const;

export const ACTIVITY_TYPES = [
  'Group',
  'Single'
] as const;

export const ACTIVITY_CATEGORIES = [
  'Performance',
  'Competition',
  'Workshop',
  'Setup',
  'Entertainment',
  'Sports',
  'Decoration',
  'Other'
] as const;

export type EventCategory = typeof EVENT_CATEGORIES[number];
export type EventStatus = typeof EVENT_STATUSES[number];
export type ActivityType = typeof ACTIVITY_TYPES[number];

// Self Join Request (Student-facing)
export interface MyJoinRequestStatus {
  hasPendingRequest: boolean;
  isAlreadyMember: boolean;
  requestStatus?: string;
  requestedAt?: string;
  reason?: string;
}

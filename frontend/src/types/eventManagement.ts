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
  notes?: string;
}

export interface ActivityParticipationStatusResponse {
  isParticipant: boolean;
  hasPendingRequest: boolean;
  status?: string;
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
  showOnHomePage: boolean;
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
  showOnHomePage: boolean;
  createdAt: string;
  updatedAt?: string;
  activities: EventActivity[];
  registrations: EventRegistration[];
}

export interface HomePageRequestHighlight {
  id: string;
  requestType: 'Volunteer' | 'Activity';
  eventId: number;
  eventName: string;
  eventDate: string;
  venue: string;
  category: string;
  eventImageUrl?: string;
  title: string;
  description: string;
  startsAt: string;
  endsAt?: string;
  availabilityCount?: number | null;
  availabilityLabel: string;
  ctaLabel: string;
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
  showOnHomePage?: boolean;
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
  showOnHomePage?: boolean;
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

export interface EventReviewPayload {
  approve: boolean;
  reviewMessage?: string;
  meetingTime?: string;
  meetingLocation?: string;
  meetingNotes?: string;
  arrivalInstructions?: string;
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

// Activity Request Types
export interface ActivityRequestDto {
  id: number;
  eventFunctionId: number;
  eventName: string;
  requestedByUserId: number;
  requestedByUserName: string;
  requestedByUserEmail: string;
  activityName: string;
  activityCategory: string;
  description: string;
  startTime: string;
  endTime: string;
  activityType: 'Group' | 'Single';
  maxParticipants: number;
  status: 'Pending' | 'Approved' | 'Rejected';
  reviewNotes?: string;
  reviewedByUserId?: number;
  reviewedAt?: string;
  createdAt: string;
}

export interface CreateActivityRequestPayload {
  activityName: string;
  activityCategory: string;
  description: string;
  startTime: string;
  endTime: string;
  activityType: 'Group' | 'Single';
  maxParticipants: number;
}

export interface ReviewActivityRequestPayload {
  approve: boolean;
  reviewNotes?: string;
}

// Volunteer Opportunity Requirement Types
export interface VolunteerOpportunityRequirement {
  id?: number;
  requirementName: string;
  description: string;
  type: 'Skill' | 'Certification' | 'Age' | 'Equipment' | 'Experience' | 'Other';
  isOptional: boolean;
}

export interface VolunteerOpportunityRequirementDto {
  id: number;
  requirementName: string;
  description: string;
  type: string;
  isOptional: boolean;
}

export interface CreateVolunteerRequirementPayload {
  requirementName: string;
  description: string;
  type: string;
  isOptional: boolean;
}

// Enhanced Volunteer Opportunity Types
export interface EventVolunteerOpportunityDetail extends EventVolunteerOpportunity {
  purpose?: string;
  estimatedHours?: number;
  requirements?: VolunteerOpportunityRequirementDto[];
}

export interface CreateVolunteerOpportunityDetailPayload {
  roleName: string;
  notes: string;
  neededCount: number;
  purpose?: string;
  estimatedHours?: number;
  requirements?: CreateVolunteerRequirementPayload[];
}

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

// Event-Level Volunteer Service Types
export const EVENT_VOLUNTEER_SERVICE_TYPES = [
  'Security',
  'Setup & Logistics',
  'Coordination',
  'Registration Desk',
  'Catering & Food',
  'Technical Support',
  'Photography & Media',
  'Cleanup & Teardown',
  'Medical Support',
  'Transportation',
  'Other'
] as const;

export type EventVolunteerServiceType = typeof EVENT_VOLUNTEER_SERVICE_TYPES[number];

export interface EventVolunteerService {
  id: number;
  eventFunctionId: number;
  serviceType: EventVolunteerServiceType;
  title: string;
  description: string;
  volunteersNeeded: number;
  volunteersConfirmed: number;
  status: 'Open' | 'Closed' | 'Filled';
  startTime?: string;
  endTime?: string;
  estimatedHours?: number;
  specialRequirements?: string;
  createdAt: string;
  createdByUserId: number;
}

export interface EventVolunteerServiceDetail extends EventVolunteerService {
  applications: EventVolunteerServiceApplication[];
}

export interface EventVolunteerServiceApplication {
  id: number;
  eventVolunteerServiceId: number;
  userId: number;
  userName: string;
  userEmail: string;
  studentId?: string;
  notes?: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  appliedAt: string;
  reviewedByUserId?: number;
  reviewedAt?: string;
}

export interface CreateEventVolunteerServicePayload {
  serviceType: EventVolunteerServiceType;
  title: string;
  description: string;
  volunteersNeeded: number;
  startTime?: string;
  endTime?: string;
  estimatedHours?: number;
  specialRequirements?: string;
}

export interface UpdateEventVolunteerServicePayload {
  title?: string;
  description?: string;
  volunteersNeeded?: number;
  startTime?: string;
  endTime?: string;
  estimatedHours?: number;
  specialRequirements?: string;
  status?: 'Open' | 'Closed' | 'Filled';
}

export interface ApplyForEventVolunteerServicePayload {
  notes?: string;
}

export interface ReviewEventVolunteerServiceApplicationPayload {
  approve: boolean;
  reviewMessage?: string;
  meetingTime?: string;
  meetingLocation?: string;
  meetingNotes?: string;
  arrivalInstructions?: string;
}

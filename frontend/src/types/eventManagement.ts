export interface EventDashboardStats {
  totalFunctions: number;
  upcomingFunctions: number;
  totalActivities: number;
  openVolunteerRoles: number;
  pendingMemberRequests: number;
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
  name: string;
  category: string;
  description: string;
  startTime: string;
  endTime: string;
  status: string;
  volunteerOpportunities: EventVolunteerOpportunity[];
}

export interface EventFunctionListItem {
  id: number;
  name: string;
  description: string;
  eventDate: string;
  venue: string;
  status: string;
  activitiesCount: number;
}

export interface EventFunctionDetail {
  id: number;
  name: string;
  description: string;
  eventDate: string;
  venue: string;
  status: string;
  activities: EventActivity[];
}

export interface EventClubMember {
  membershipId: number;
  userId: number;
  fullName: string;
  email: string;
  position: string;
  positionDisplayName: string;
  joinedAt: string;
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
  department?: string;
  alreadyMember: boolean;
  hasPendingRequest: boolean;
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
  volunteerOpportunities: CreateVolunteerOpportunityPayload[];
}

export interface CreateEventFunctionPayload {
  name: string;
  description: string;
  eventDate: string;
  venue: string;
  activities: CreateEventActivityPayload[];
}

export interface CreateEventMemberRequestPayload {
  userId: number;
  requestedPosition: string;
  reason: string;
}

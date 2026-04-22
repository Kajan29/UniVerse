export type SupportTicketCategory =
  | "event-management"
  | "sports-booking"
  | "sports-city"
  | "sports-council"
  | "sports-hub"
  | "team-management"
  | "media-club"
  | "technical-issue"
  | "payment-issue"
  | "course-issue"
  | "account-problem"
  | "technical-support"
  | "account-access"
  | "study-area"
  | "events"
  | "sports"
  | "club-management"
  | "general-inquiry";

export type SupportTicketPriority = "low" | "medium" | "high" | "urgent";
export type SupportTicketStatus = "open" | "in-progress" | "resolved" | "closed";

export interface SupportTicketMessage {
  id: number;
  ticketId: number;
  senderType: "student" | "admin" | "system";
  senderName: string;
  message: string;
  attachmentImageUrl?: string | null;
  isInternalNote: boolean;
  createdAtUtc: string;
}

export interface SupportTicketLinkedTicket {
  id: number;
  ticketCode: string;
  subject: string;
  category: SupportTicketCategory;
  priority: SupportTicketPriority;
  status: SupportTicketStatus;
  description: string;
  resolutionSummary?: string | null;
  createdAtUtc: string;
  resolvedAtUtc?: string | null;
  closedAtUtc?: string | null;
  updatedAtUtc: string;
}

export interface SupportTicket {
  id: number;
  ticketCode: string;
  userId?: number | null;
  parentTicketId?: number | null;
  requesterName: string;
  requesterEmail: string;
  requesterPhoneNumber?: string | null;
  subject: string;
  category: SupportTicketCategory;
  priority: SupportTicketPriority;
  description: string;
  attachmentImageUrl?: string | null;
  status: SupportTicketStatus;
  source: string;
  triageReason: string;
  tags: string[];
  adminResponse?: string | null;
  resolutionSummary?: string | null;
  followUpReason?: string | null;
  assignedAdminId?: number | null;
  assignedAdminName?: string | null;
  updatedByAdminId?: number | null;
  updatedByAdminName?: string | null;
  assignedAtUtc?: string | null;
  firstRespondedAtUtc?: string | null;
  resolvedAtUtc?: string | null;
  closedAtUtc?: string | null;
  reopenedAtUtc?: string | null;
  followUpCount: number;
  parentTicket?: SupportTicketLinkedTicket | null;
  createdAtUtc: string;
  updatedAtUtc: string;
  messages: SupportTicketMessage[];
}

export interface CreateSupportTicketPayload {
  name?: string;
  email?: string;
  phoneNumber?: string;
  subject: string;
  category?: SupportTicketCategory;
  priority?: SupportTicketPriority;
  description: string;
  source?: string;
  attachment?: File | null;
}

export interface SupportTicketAdminSummary {
  totalTickets: number;
  openTickets: number;
  inProgressTickets: number;
  resolvedTickets: number;
  closedTickets: number;
  urgentTickets: number;
  unassignedTickets: number;
  escalatedTickets: number;
  pendingTickets: number;
}

export interface UpdateSupportTicketAdminPayload {
  priority?: SupportTicketPriority;
  adminResponse?: string;
  resolutionSummary?: string;
  tagsCsv?: string;
  assignToMe?: boolean;
}

export interface AddSupportTicketMessagePayload {
  message: string;
  isInternalNote?: boolean;
}

export interface ReopenSupportTicketPayload {
  reason: string;
}

export interface SupportTicketFaqSuggestion {
  question: string;
  answer: string;
}

export interface SupportTicketAnalyticsItem {
  category: string;
  count: number;
}

export interface SupportTicketAnalytics {
  totalToday: number;
  resolvedToday: number;
  pendingNow: number;
  commonIssueTypes: SupportTicketAnalyticsItem[];
}

export interface GenerateSupportTicketAiResponsePayload {
  tone?: string;
  extraContext?: string;
}

export interface SupportTicketAiResponse {
  suggestedResponse: string;
  model: string;
}

export interface SupportTicketAiIntakePayload {
  text: string;
}

export interface SupportTicketAiIntakeSuggestion {
  translatedEnglishText: string;
  translatedTamilText: string;
  translatedSinhalaText: string;
  subject: string;
  description: string;
  category: SupportTicketCategory;
  requesterName?: string | null;
  requesterEmail?: string | null;
  requesterPhoneNumber?: string | null;
  detectedLanguage?: string | null;
  model: string;
}

export const supportTicketCategoryOptions: Array<{ value: SupportTicketCategory; label: string; description: string }> = [
  { value: "event-management", label: "Event Management", description: "Event registrations, volunteer, schedules, or function management issues." },
  { value: "study-area", label: "Study Area", description: "Study room, seat booking, or study-area restrictions/issues." },
  { value: "sports-booking", label: "Sports Booking", description: "Sports facility booking slots, availability, and booking status issues." },
  { value: "sports-city", label: "Sports City", description: "Sports points, leaderboard, results, and sports city dashboard issues." },
  { value: "sports-council", label: "Sports Council", description: "Sports council roles, tasks, attendance, or council workflow issues." },
  { value: "sports-hub", label: "Sports Hub", description: "Teams, players, match stats, or sports hub feature issues." },
  { value: "team-management", label: "Team Management", description: "Team join requests, captain workflows, team announcements, and bookings." },
  { value: "media-club", label: "Media Club", description: "Gallery uploads, media requests, poster generation, and media workflows." },
  { value: "account-access", label: "Account Access", description: "Login, OTP, email verification, or password issues." },
  { value: "technical-issue", label: "Technical Issue", description: "System bugs, errors, or crashes." },
  { value: "payment-issue", label: "Payment Issue", description: "Billing, fees, refunds, or payment failures." },
  { value: "course-issue", label: "Academic Support", description: "Course, assignment, grades, and exam-related support issues." },
  { value: "general-inquiry", label: "General Inquiry", description: "General help and anything that does not fit elsewhere." },

  // Legacy categories retained for compatibility with historical data.
  { value: "account-problem", label: "Account Problem (Legacy)", description: "Legacy account category." },
  { value: "technical-support", label: "Technical Support", description: "Website bugs, broken features, or platform errors." },
  { value: "events", label: "Events (Legacy)", description: "Legacy events category." },
  { value: "sports", label: "Sports (Legacy)", description: "Legacy sports category." },
  { value: "club-management", label: "Club Management (Legacy)", description: "Legacy club-management category." },
];

export const supportTicketPriorityOptions: Array<{ value: SupportTicketPriority; label: string; description: string }> = [
  { value: "low", label: "Low", description: "Nice to have, no urgent disruption." },
  { value: "medium", label: "Medium", description: "Normal issue affecting your work." },
  { value: "high", label: "High", description: "Important issue blocking a key task." },
  { value: "urgent", label: "Urgent", description: "Critical problem needing quick admin attention." },
];

export const supportTicketStatusOptions: Array<{ value: SupportTicketStatus; label: string }> = [
  { value: "open", label: "Open" },
  { value: "in-progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];

export const formatSupportTicketLabel = (value: string): string =>
  value
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

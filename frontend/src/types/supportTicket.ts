export type SupportTicketCategory =
  | "technical-support"
  | "account-access"
  | "study-area"
  | "events"
  | "sports"
  | "club-management"
  | "general-inquiry";

export type SupportTicketPriority = "low" | "medium" | "high" | "urgent";
export type SupportTicketStatus = "open" | "in-progress" | "resolved" | "closed";

export interface SupportTicket {
  id: number;
  ticketCode: string;
  userId?: number | null;
  requesterName: string;
  requesterEmail: string;
  requesterPhoneNumber?: string | null;
  subject: string;
  category: SupportTicketCategory;
  priority: SupportTicketPriority;
  description: string;
  status: SupportTicketStatus;
  source: string;
  adminResponse?: string | null;
  resolutionSummary?: string | null;
  assignedAdminId?: number | null;
  assignedAdminName?: string | null;
  updatedByAdminId?: number | null;
  updatedByAdminName?: string | null;
  assignedAtUtc?: string | null;
  firstRespondedAtUtc?: string | null;
  resolvedAtUtc?: string | null;
  closedAtUtc?: string | null;
  createdAtUtc: string;
  updatedAtUtc: string;
}

export interface CreateSupportTicketPayload {
  name?: string;
  email?: string;
  phoneNumber?: string;
  subject: string;
  category: SupportTicketCategory;
  priority: SupportTicketPriority;
  description: string;
  source?: string;
}

export interface SupportTicketAdminSummary {
  totalTickets: number;
  openTickets: number;
  inProgressTickets: number;
  resolvedTickets: number;
  closedTickets: number;
  urgentTickets: number;
  unassignedTickets: number;
}

export interface UpdateSupportTicketAdminPayload {
  status?: SupportTicketStatus;
  priority?: SupportTicketPriority;
  adminResponse?: string;
  resolutionSummary?: string;
  assignToMe?: boolean;
}

export interface GenerateSupportTicketAiResponsePayload {
  tone?: string;
  extraContext?: string;
}

export interface SupportTicketAiResponse {
  suggestedResponse: string;
  model: string;
}

export const supportTicketCategoryOptions: Array<{ value: SupportTicketCategory; label: string; description: string }> = [
  { value: "technical-support", label: "Technical Support", description: "Website bugs, broken features, or platform errors." },
  { value: "account-access", label: "Account Access", description: "Login problems, password issues, or access requests." },
  { value: "study-area", label: "Study Area", description: "Study room booking, seating, or facility issues." },
  { value: "events", label: "Events", description: "Event registration, schedules, or participation support." },
  { value: "sports", label: "Sports", description: "Sports bookings, match issues, or team coordination." },
  { value: "club-management", label: "Club Management", description: "Club membership, approvals, or leadership support." },
  { value: "general-inquiry", label: "General Inquiry", description: "General help and anything that does not fit elsewhere." },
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

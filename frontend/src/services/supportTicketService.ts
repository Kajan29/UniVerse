import { isAxiosError } from "axios";
import api from "./api";
import type {
  AddSupportTicketMessagePayload,
  SupportTicketAiIntakePayload,
  SupportTicketAiIntakeSuggestion,
  CreateSupportTicketPayload,
  GenerateSupportTicketAiResponsePayload,
  ReopenSupportTicketPayload,
  SupportTicketAnalytics,
  SupportTicket,
  SupportTicketAiResponse,
  SupportTicketAdminSummary,
  SupportTicketCategory,
  SupportTicketFaqSuggestion,
  SupportTicketMessage,
  SupportTicketPriority,
  SupportTicketStatus,
  UpdateSupportTicketAdminPayload,
} from "@/types/supportTicket";

type ApiErrorBody = {
  message?: string;
  title?: string;
  errors?: string[] | Record<string, string[]>;
};

const getValidationErrorMessage = (data: ApiErrorBody | undefined): string | null => {
  if (!data?.errors) {
    return null;
  }

  if (Array.isArray(data.errors)) {
    return data.errors.find((item) => typeof item === "string" && item.trim().length > 0)?.trim() ?? null;
  }

  const values = Object.values(data.errors)
    .flat()
    .filter((item) => typeof item === "string" && item.trim().length > 0);

  return values.length > 0 ? values[0].trim() : null;
};

const getErrorMessage = (error: unknown, fallback: string): string => {
  if (isAxiosError<ApiErrorBody>(error)) {
    const data = error.response?.data;

    return data?.message
      || getValidationErrorMessage(data)
      || data?.title
      || error.message
      || fallback;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
};

const clampString = (value: string | undefined, maxLength: number): string | undefined => {
  if (!value) {
    return undefined;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return undefined;
  }

  return trimmed.length > maxLength ? trimmed.slice(0, maxLength) : trimmed;
};

export const supportTicketService = {
  async createTicket(payload: CreateSupportTicketPayload): Promise<SupportTicket> {
    try {
      // If there is an attachment, send as multipart/form-data for Cloudinary upload.
      if (payload.attachment) {
        const formData = new FormData();
        if (payload.name) formData.append("name", payload.name);
        if (payload.email) formData.append("email", payload.email);
        if (payload.phoneNumber) formData.append("phoneNumber", payload.phoneNumber);
        formData.append("subject", payload.subject);
        if (payload.category) formData.append("category", payload.category);
        if (payload.priority) formData.append("priority", payload.priority);
        formData.append("description", payload.description);
        if (payload.source) formData.append("source", payload.source);
        formData.append("attachment", payload.attachment);

        const response = await api.post<SupportTicket>("/support-tickets/with-attachment", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        return response.data;
      }

      // No attachment — send compact JSON.
      const response = await api.post<SupportTicket>("/support-tickets", {
        name: payload.name,
        email: payload.email,
        phoneNumber: payload.phoneNumber,
        subject: payload.subject,
        category: payload.category,
        priority: payload.priority,
        description: payload.description,
        source: payload.source,
      });
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to create support ticket."));
    }
  },

  async getMyTickets(): Promise<SupportTicket[]> {
    try {
      const response = await api.get<SupportTicket[]>("/support-tickets/my");
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to load your support tickets."));
    }
  },

  async getAdminSummary(): Promise<SupportTicketAdminSummary> {
    try {
      const response = await api.get<SupportTicketAdminSummary>("/admin/support-tickets/summary");
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to load ticket summary."));
    }
  },

  async getAdminAnalytics(): Promise<SupportTicketAnalytics> {
    try {
      const response = await api.get<SupportTicketAnalytics>("/admin/support-tickets/analytics");
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to load support ticket analytics."));
    }
  },

  async getAdminTickets(filters?: {
    status?: SupportTicketStatus;
    priority?: SupportTicketPriority;
    category?: SupportTicketCategory;
    search?: string;
    tag?: string;
  }): Promise<SupportTicket[]> {
    try {
      const response = await api.get<SupportTicket[]>("/admin/support-tickets", {
        params: filters,
      });
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to load support tickets."));
    }
  },

  async getAdminTicket(ticketId: number): Promise<SupportTicket> {
    try {
      const response = await api.get<SupportTicket>(`/admin/support-tickets/${ticketId}`);
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to load support ticket."));
    }
  },

  async getFaqSuggestions(text: string, category?: string): Promise<SupportTicketFaqSuggestion[]> {
    try {
      const response = await api.post<SupportTicketFaqSuggestion[]>("/support-tickets/faq-suggestions", {
        text,
        category,
      });
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to load FAQ suggestions."));
    }
  },

  async getAiIntakeSuggestion(payload: SupportTicketAiIntakePayload): Promise<SupportTicketAiIntakeSuggestion> {
    try {
      const response = await api.post<SupportTicketAiIntakeSuggestion>("/support-tickets/ai-intake", payload);
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to prepare AI form suggestion."));
    }
  },

  async getMyTicketMessages(ticketId: number): Promise<SupportTicketMessage[]> {
    try {
      const response = await api.get<SupportTicketMessage[]>(`/support-tickets/${ticketId}/messages`);
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to load ticket messages."));
    }
  },

  async addMyTicketMessage(ticketId: number, payload: AddSupportTicketMessagePayload): Promise<SupportTicketMessage> {
    try {
      const response = await api.post<SupportTicketMessage>(`/support-tickets/${ticketId}/messages`, payload);
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to send ticket message."));
    }
  },

  async reopenMyTicket(ticketId: number, payload: ReopenSupportTicketPayload): Promise<SupportTicket> {
    try {
      const response = await api.post<SupportTicket>(`/support-tickets/${ticketId}/follow-up`, payload);
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to create linked follow-up ticket."));
    }
  },

  async acknowledgeResolvedTicket(ticketId: number): Promise<SupportTicket> {
    try {
      const response = await api.post<SupportTicket>(`/support-tickets/${ticketId}/acknowledge-resolution`);
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to close the resolved ticket."));
    }
  },

  async getAdminTicketMessages(ticketId: number): Promise<SupportTicketMessage[]> {
    try {
      const response = await api.get<SupportTicketMessage[]>(`/admin/support-tickets/${ticketId}/messages`);
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to load admin ticket messages."));
    }
  },

  async addAdminTicketMessage(ticketId: number, payload: AddSupportTicketMessagePayload): Promise<SupportTicketMessage> {
    try {
      const response = await api.post<SupportTicketMessage>(`/admin/support-tickets/${ticketId}/messages`, payload);
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to send admin ticket message."));
    }
  },

  async updateAdminTicket(ticketId: number, payload: UpdateSupportTicketAdminPayload): Promise<SupportTicket> {
    try {
      const response = await api.patch<SupportTicket>(`/admin/support-tickets/${ticketId}`, payload);
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to update support ticket."));
    }
  },

  async openAdminTicket(ticketId: number): Promise<SupportTicket> {
    try {
      const response = await api.post<SupportTicket>(`/admin/support-tickets/${ticketId}/open`);
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to open support ticket."));
    }
  },

  async generateAdminTicketResponse(
    ticketId: number,
    payload?: GenerateSupportTicketAiResponsePayload,
  ): Promise<SupportTicketAiResponse> {
    try {
      const normalizedPayload = payload
        ? {
            tone: clampString(payload.tone, 60),
            extraContext: clampString(payload.extraContext, 1200),
          }
        : undefined;

      const response = await api.post<SupportTicketAiResponse>(
        `/admin/support-tickets/${ticketId}/generate-response`,
        normalizedPayload ?? {},
      );
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to generate AI response."));
    }
  },
};

export default supportTicketService;

import { isAxiosError } from "axios";
import api from "./api";
import type {
  CreateSupportTicketPayload,
  GenerateSupportTicketAiResponsePayload,
  SupportTicket,
  SupportTicketAiResponse,
  SupportTicketAdminSummary,
  SupportTicketCategory,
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
      const response = await api.post<SupportTicket>("/support-tickets", payload);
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

  async getAdminTickets(filters?: {
    status?: SupportTicketStatus;
    priority?: SupportTicketPriority;
    category?: SupportTicketCategory;
    search?: string;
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

  async updateAdminTicket(ticketId: number, payload: UpdateSupportTicketAdminPayload): Promise<SupportTicket> {
    try {
      const response = await api.patch<SupportTicket>(`/admin/support-tickets/${ticketId}`, payload);
      return response.data;
    } catch (error) {
      throw new Error(getErrorMessage(error, "Failed to update support ticket."));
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

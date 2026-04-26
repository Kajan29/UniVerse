import { formatDistanceToNowStrict, parseISO } from "date-fns";

const UTC_TIMEZONE_SUFFIX = /(?:[zZ]|[+\-]\d{2}:\d{2})$/;

const normalizeSupportTicketDate = (value: string): string => {
  const trimmed = value.trim();
  if (!trimmed) {
    return trimmed;
  }

  return UTC_TIMEZONE_SUFFIX.test(trimmed) ? trimmed : `${trimmed}Z`;
};

export const parseSupportTicketDate = (value: string): Date | null => {
  if (!value?.trim()) {
    return null;
  }

  const normalized = normalizeSupportTicketDate(value);
  const parsed = parseISO(normalized);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed;
  }

  const fallback = new Date(normalized);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
};

export const formatSupportTicketDateTime = (value: string): string => {
  const date = parseSupportTicketDate(value);
  if (!date) {
    return "Unknown time";
  }

  return date.toLocaleString([], {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

export const formatSupportTicketRelativeTime = (value: string): string => {
  const date = parseSupportTicketDate(value);
  if (!date) {
    return "Unknown time";
  }

  return formatDistanceToNowStrict(date, { addSuffix: true });
};

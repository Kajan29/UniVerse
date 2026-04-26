import { formatSupportTicketLabel, type SupportTicket } from "@/types/supportTicket";

export type SupportTicketNotificationType = "ticket-in-progress" | "ticket-resolved";

export interface SupportTicketNotificationItem {
  id: string;
  userId: number;
  ticketId: number;
  ticketCode: string;
  type: SupportTicketNotificationType;
  targetUrl: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  status: string;
}

type TicketSnapshotMap = Record<string, Record<string, string>>;

const STORAGE_KEY = "supportTicketNotifications";
const SNAPSHOT_KEY = "supportTicketNotificationSnapshots";
const CHANGE_EVENT = "support-ticket-notifications-updated";

const isBrowser = (): boolean => typeof window !== "undefined";

const parseNotificationItems = (raw: string | null): SupportTicketNotificationItem[] => {
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter((item): item is SupportTicketNotificationItem => {
      return Boolean(item)
        && typeof item.id === "string"
        && typeof item.userId === "number"
        && typeof item.ticketId === "number"
        && typeof item.ticketCode === "string"
        && (item.type === "ticket-in-progress" || item.type === "ticket-resolved")
        && typeof item.targetUrl === "string"
        && typeof item.title === "string"
        && typeof item.message === "string"
        && typeof item.createdAt === "string"
        && typeof item.read === "boolean"
        && typeof item.status === "string";
    });
  } catch {
    return [];
  }
};

const parseSnapshots = (raw: string | null): TicketSnapshotMap => {
  if (!raw) {
    return {};
  }

  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed as TicketSnapshotMap : {};
  } catch {
    return {};
  }
};

const readAllNotifications = (): SupportTicketNotificationItem[] => {
  if (!isBrowser()) {
    return [];
  }

  return parseNotificationItems(window.localStorage.getItem(STORAGE_KEY));
};

const writeAllNotifications = (items: SupportTicketNotificationItem[]): void => {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(CHANGE_EVENT));
};

const readSnapshots = (): TicketSnapshotMap => {
  if (!isBrowser()) {
    return {};
  }

  return parseSnapshots(window.localStorage.getItem(SNAPSHOT_KEY));
};

const writeSnapshots = (snapshots: TicketSnapshotMap): void => {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshots));
};

const buildStatusKey = (ticket: SupportTicket): string => `${ticket.status}|${ticket.updatedAtUtc}`;

const buildNotificationForStatus = (
  userId: number,
  ticket: SupportTicket,
): SupportTicketNotificationItem | null => {
  if (ticket.status === "resolved") {
    return {
      id: `${ticket.id}-resolved-${ticket.updatedAtUtc}`,
      userId,
      ticketId: ticket.id,
      ticketCode: ticket.ticketCode,
      type: "ticket-resolved",
      targetUrl: "/my-tickets",
      title: "Ticket resolved",
      message: `${ticket.ticketCode} was resolved. Review the update from the support team.`,
      createdAt: ticket.updatedAtUtc,
      read: false,
      status: ticket.status,
    };
  }

  if (ticket.status === "in-progress") {
    return {
      id: `${ticket.id}-in-progress-${ticket.updatedAtUtc}`,
      userId,
      ticketId: ticket.id,
      ticketCode: ticket.ticketCode,
      type: "ticket-in-progress",
      targetUrl: "/my-tickets",
      title: "Ticket in progress",
      message: `${ticket.ticketCode} is now ${formatSupportTicketLabel(ticket.status)}.`,
      createdAt: ticket.updatedAtUtc,
      read: false,
      status: ticket.status,
    };
  }

  return null;
};

export const supportTicketNotificationService = {
  changeEventName: CHANGE_EVENT,

  getForUser(userId: number): SupportTicketNotificationItem[] {
    return readAllNotifications()
      .filter((item) => item.userId === userId)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  },

  syncFromTickets(userId: number, tickets: SupportTicket[]): void {
    if (!isBrowser()) {
      return;
    }

    const existingNotifications = readAllNotifications();
    const snapshots = readSnapshots();
    const userKey = String(userId);
    const previousSnapshots = snapshots[userKey] ?? {};
    const nextSnapshots: Record<string, string> = {};
    const newNotifications: SupportTicketNotificationItem[] = [];

    tickets.forEach((ticket) => {
      const ticketKey = String(ticket.id);
      const nextState = buildStatusKey(ticket);
      const previousState = previousSnapshots[ticketKey];
      nextSnapshots[ticketKey] = nextState;

      if (!previousState || previousState === nextState) {
        return;
      }

      const [previousStatus] = previousState.split("|");
      if (previousStatus === ticket.status) {
        return;
      }

      const notification = buildNotificationForStatus(userId, ticket);
      if (!notification) {
        return;
      }

      const alreadyExists = existingNotifications.some((item) => item.id === notification.id);
      if (!alreadyExists) {
        newNotifications.push(notification);
      }
    });

    snapshots[userKey] = nextSnapshots;
    writeSnapshots(snapshots);

    if (newNotifications.length === 0) {
      return;
    }

    const merged = [...newNotifications, ...existingNotifications].slice(0, 120);
    writeAllNotifications(merged);
  },

  markAsRead(userId: number, notificationId: string): void {
    const updated = readAllNotifications().map((item) => {
      if (item.userId !== userId || item.id !== notificationId) {
        return item;
      }

      return { ...item, read: true };
    });

    writeAllNotifications(updated);
  },

  markAllAsRead(userId: number): void {
    const updated = readAllNotifications().map((item) => (
      item.userId === userId ? { ...item, read: true } : item
    ));

    writeAllNotifications(updated);
  },

  clearForUser(userId: number): void {
    const keptNotifications = readAllNotifications().filter((item) => item.userId !== userId);
    writeAllNotifications(keptNotifications);
  },
};

export default supportTicketNotificationService;

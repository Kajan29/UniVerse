import type { StudySeatBooking } from "@/services/studyAreaBookingService";

export type BookingNotificationType = "booking-confirmed" | "booking-reminder";

export interface BookingNotificationItem {
  id: string;
  userId: number;
  bookingId: number;
  type: BookingNotificationType;
  targetUrl: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}

const STORAGE_KEY = "studyAreaBookingNotifications";
const CHANGE_EVENT = "study-area-notifications-updated";

const isBrowser = (): boolean => typeof window !== "undefined";

const parseNotifications = (raw: string | null): BookingNotificationItem[] => {
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter((item): item is BookingNotificationItem => {
      return Boolean(item)
        && typeof item.id === "string"
        && typeof item.userId === "number"
        && typeof item.bookingId === "number"
        && (item.type === "booking-confirmed" || item.type === "booking-reminder")
        && typeof item.targetUrl === "string"
        && typeof item.title === "string"
        && typeof item.message === "string"
        && typeof item.createdAt === "string"
        && typeof item.read === "boolean";
    });
  } catch {
    return [];
  }
};

const readAllNotifications = (): BookingNotificationItem[] => {
  if (!isBrowser()) {
    return [];
  }

  return parseNotifications(window.localStorage.getItem(STORAGE_KEY));
};

const writeAllNotifications = (items: BookingNotificationItem[]): void => {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(CHANGE_EVENT));
};

const toShortLocalTime = (isoUtc: string): string => {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};

const addNotificationIfMissing = (
  userId: number,
  bookingId: number,
  type: BookingNotificationType,
  targetUrl: string,
  title: string,
  message: string
): void => {
  const existing = readAllNotifications();
  const alreadyExists = existing.some((item) =>
    item.userId === userId
    && item.bookingId === bookingId
    && item.type === type
  );

  if (alreadyExists) {
    return;
  }

  const next: BookingNotificationItem = {
    id: `${type}-${bookingId}-${Date.now()}`,
    userId,
    bookingId,
    type,
    targetUrl,
    title,
    message,
    createdAt: new Date().toISOString(),
    read: false,
  };

  const merged = [next, ...existing].slice(0, 120);
  writeAllNotifications(merged);
};

export const bookingNotificationService = {
  changeEventName: CHANGE_EVENT,

  getForUser(userId: number): BookingNotificationItem[] {
    return readAllNotifications()
      .filter((item) => item.userId === userId)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  },

  addBookingConfirmed(userId: number, booking: StudySeatBooking): void {
    const startsAt = toShortLocalTime(booking.startTimeUtc);
    const title = "Chair booking confirmed";
    const message = `${booking.roomName} • ${booking.chairLabel}${startsAt ? ` • ${startsAt}` : ""}`;

    addNotificationIfMissing(userId, booking.id, "booking-confirmed", "/#study-place-booking", title, message);
  },

  addReminderIfDue(userId: number, booking: StudySeatBooking): void {
    if (booking.status !== "confirmed") {
      return;
    }

    const startMs = Date.parse(booking.startTimeUtc);
    if (Number.isNaN(startMs)) {
      return;
    }

    const nowMs = Date.now();
    const diffMs = startMs - nowMs;

    if (diffMs <= 0 || diffMs > (10 * 60 * 1000)) {
      return;
    }

    const startsAt = toShortLocalTime(booking.startTimeUtc);
    const title = "Booking starts in 10 minutes";
    const message = `${booking.roomName} • ${booking.chairLabel}${startsAt ? ` • ${startsAt}` : ""}`;

    addNotificationIfMissing(userId, booking.id, "booking-reminder", "/#study-place-booking", title, message);
  },

  markAsRead(userId: number, notificationId: string): void {
    const existing = readAllNotifications();
    const updated = existing.map((item) => {
      if (item.userId !== userId || item.id !== notificationId) {
        return item;
      }

      return { ...item, read: true };
    });

    writeAllNotifications(updated);
  },

  markAllAsRead(userId: number): void {
    const existing = readAllNotifications();
    const updated = existing.map((item) => (
      item.userId === userId ? { ...item, read: true } : item
    ));

    writeAllNotifications(updated);
  },

  clearForUser(userId: number): void {
    const existing = readAllNotifications();
    const kept = existing.filter((item) => item.userId !== userId);
    writeAllNotifications(kept);
  },
};

export default bookingNotificationService;

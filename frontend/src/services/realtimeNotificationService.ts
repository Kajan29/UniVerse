import {
  HubConnection,
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
} from "@microsoft/signalr";
import api from "./api";

export interface RealtimeNotification {
  type: string;
  title: string;
  message: string;
  data?: unknown;
  createdAtUtc: string;
}

export interface SupportTicketCreatedNotificationData {
  id: number;
  ticketCode: string;
  subject: string;
  requesterName?: string;
  status: string;
  priority: string;
  category: string;
  createdAtUtc: string;
}

type NotificationListener = (notification: RealtimeNotification) => void;

const HUB_METHOD = "ReceiveNotification";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const parseString = (value: unknown): string | null =>
  typeof value === "string" && value.trim().length > 0 ? value : null;

const parseNumber = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

const resolveNotificationHubUrl = (): string => {
  const rawBaseUrl = String(api.defaults.baseURL || "/api").replace(/\/+$/, "");
  const apiSuffixPattern = /\/api$/i;

  if (/^https?:\/\//i.test(rawBaseUrl)) {
    return `${rawBaseUrl.replace(apiSuffixPattern, "")}/hubs/notifications`;
  }

  return `${rawBaseUrl.replace(apiSuffixPattern, "")}/hubs/notifications`;
};

class RealtimeNotificationService {
  private connection: HubConnection | null = null;
  private startPromise: Promise<void> | null = null;
  private readonly listeners = new Set<NotificationListener>();

  subscribe(listener: NotificationListener) {
    this.listeners.add(listener);
    void this.ensureStarted();

    return () => {
      this.listeners.delete(listener);

      if (this.listeners.size === 0) {
        void this.stop();
      }
    };
  }

  private createConnection() {
    const connection = new HubConnectionBuilder()
      .withUrl(resolveNotificationHubUrl(), {
        accessTokenFactory: () => localStorage.getItem("accessToken") || "",
      })
      .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
      .configureLogging(import.meta.env.DEV ? LogLevel.Warning : LogLevel.Error)
      .build();

    connection.on(HUB_METHOD, (notification: RealtimeNotification) => {
      this.listeners.forEach((listener) => listener(notification));
    });

    connection.onclose(() => {
      if (this.connection === connection) {
        this.startPromise = null;
      }
    });

    this.connection = connection;
    return connection;
  }

  private async ensureStarted() {
    if (this.listeners.size === 0) {
      return;
    }

    const accessToken = localStorage.getItem("accessToken");
    if (!accessToken) {
      return;
    }

    const connection = this.connection ?? this.createConnection();
    if (connection.state === HubConnectionState.Connected || connection.state === HubConnectionState.Connecting) {
      return;
    }

    if (!this.startPromise) {
      this.startPromise = connection.start()
        .catch(() => {
          // Keep the admin UI usable even if the real-time channel is temporarily unavailable.
        })
        .finally(() => {
          this.startPromise = null;
        });
    }

    await this.startPromise;
  }

  private async stop() {
    if (!this.connection) {
      return;
    }

    const connection = this.connection;
    this.connection = null;
    this.startPromise = null;

    try {
      connection.off(HUB_METHOD);
      if (connection.state !== HubConnectionState.Disconnected) {
        await connection.stop();
      }
    } catch {
      // Ignore disconnect failures during teardown.
    }
  }
}

export const realtimeNotificationService = new RealtimeNotificationService();

export const getSupportTicketCreatedNotificationData = (
  notification: RealtimeNotification,
): SupportTicketCreatedNotificationData | null => {
  if (notification.type !== "support-ticket-created" || !isRecord(notification.data)) {
    return null;
  }

  const id = parseNumber(notification.data.id);
  const ticketCode = parseString(notification.data.ticketCode);
  const subject = parseString(notification.data.subject);
  const requesterName = parseString(notification.data.requesterName) ?? undefined;
  const status = parseString(notification.data.status);
  const priority = parseString(notification.data.priority);
  const category = parseString(notification.data.category);
  const createdAtUtc = parseString(notification.data.createdAtUtc) ?? notification.createdAtUtc;

  if (
    id === null
    || ticketCode === null
    || subject === null
    || status === null
    || priority === null
    || category === null
    || !createdAtUtc
  ) {
    return null;
  }

  return {
    id,
    ticketCode,
    subject,
    requesterName,
    status,
    priority,
    category,
    createdAtUtc,
  };
};

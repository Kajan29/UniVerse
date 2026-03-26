import api from "./api";

export interface SearchResult {
  id: string | number;
  type: "user" | "event" | "booking" | "ticket";
  title: string;
  subtitle: string;
  icon: string;
  route: string;
}

export interface SearchResponse {
  users: Array<{
    id: number;
    username: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
    status: string;
  }>;
  events: Array<{
    id: number;
    name: string;
    venue: string;
    startDateTimeUtc: string;
    status: string;
  }>;
  bookings: Array<{
    id: number;
    roomName: string;
    userName: string;
    date: string;
    status: string;
  }>;
  tickets: Array<{
    id: number;
    ticketCode: string;
    subject: string;
    requesterName: string;
    status: string;
  }>;
}

export const adminSearchService = {
  /**
   * Global search across users, events, bookings, and tickets
   */
  async globalSearch(query: string): Promise<SearchResult[]> {
    if (!query || query.trim().length < 2) {
      return [];
    }

    const results: SearchResult[] = [];

    try {
      // Search users
      const usersResponse = await api.get("/admin/users", {
        params: { search: query, pageSize: 5 },
      });
      
      if (usersResponse.data?.users) {
        usersResponse.data.users.forEach((user: SearchResponse["users"][0]) => {
          results.push({
            id: user.id,
            type: "user",
            title: `${user.firstName} ${user.lastName}`,
            subtitle: `${user.email} • ${user.role}`,
            icon: "user",
            route: "users",
          });
        });
      }
    } catch {
      // Continue if users search fails
    }

    try {
      // Search events
      const eventsResponse = await api.get("/admin/events", {
        params: { search: query, pageSize: 5 },
      });
      
      if (eventsResponse.data?.events) {
        eventsResponse.data.events.forEach((event: SearchResponse["events"][0]) => {
          results.push({
            id: event.id,
            type: "event",
            title: event.name,
            subtitle: `${event.venue} • ${event.status}`,
            icon: "calendar",
            route: "events",
          });
        });
      }
    } catch {
      // Continue if events search fails
    }

    try {
      // Search support tickets
      const ticketsResponse = await api.get("/admin/support/tickets", {
        params: { search: query, pageSize: 5 },
      });
      
      if (ticketsResponse.data?.tickets) {
        ticketsResponse.data.tickets.forEach((ticket: SearchResponse["tickets"][0]) => {
          results.push({
            id: ticket.id,
            type: "ticket",
            title: `${ticket.ticketCode}: ${ticket.subject}`,
            subtitle: `${ticket.requesterName} • ${ticket.status}`,
            icon: "ticket",
            route: "tickets",
          });
        });
      }
    } catch {
      // Continue if tickets search fails
    }

    try {
      // Search study area bookings
      const bookingsResponse = await api.get("/admin/study-area/bookings", {
        params: { search: query, pageSize: 5 },
      });
      
      if (bookingsResponse.data?.bookings) {
        bookingsResponse.data.bookings.forEach((booking: SearchResponse["bookings"][0]) => {
          results.push({
            id: booking.id,
            type: "booking",
            title: booking.roomName,
            subtitle: `${booking.userName} • ${booking.date}`,
            icon: "book",
            route: "bookings",
          });
        });
      }
    } catch {
      // Continue if bookings search fails
    }

    return results;
  },
};

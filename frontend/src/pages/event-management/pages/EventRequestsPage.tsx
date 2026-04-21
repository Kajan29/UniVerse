import { useMemo, useState } from "react";
import { CheckCircle2, Filter, Loader2, Search, UserRound, XCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { EventRegistrationRequest } from "../../../types/eventManagement";

interface EventRequestsPageProps {
  requests: EventRegistrationRequest[];
  loading: boolean;
  onReview: (registrationId: number, approve: boolean) => Promise<void>;
}

export const EventRequestsPage = ({ requests, loading, onReview }: EventRequestsPageProps) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEvent, setSelectedEvent] = useState<string>("All");
  const [reviewingId, setReviewingId] = useState<number | null>(null);

  const eventOptions = useMemo(() => {
    const unique = Array.from(new Set(requests.map((item) => item.eventName))).sort();
    return ["All", ...unique];
  }, [requests]);

  const filteredRequests = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return requests.filter((item) => {
      const eventMatch = selectedEvent === "All" || item.eventName === selectedEvent;
      const searchMatch =
        !query ||
        item.userName.toLowerCase().includes(query) ||
        item.userEmail.toLowerCase().includes(query) ||
        (item.studentId ?? "").toLowerCase().includes(query) ||
        item.eventName.toLowerCase().includes(query);

      return eventMatch && searchMatch;
    });
  }, [requests, searchQuery, selectedEvent]);

  const handleReview = async (registrationId: number, approve: boolean) => {
    setReviewingId(registrationId);
    try {
      await onReview(registrationId, approve);
    } finally {
      setReviewingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Event Request Management</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Review student requests for event participation and accept or reject each request.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Pending Requests</p>
            <p className="text-3xl font-bold text-amber-600 mt-2">{requests.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Unique Students</p>
            <p className="text-3xl font-bold text-violet-600 mt-2">
              {new Set(requests.map((item) => item.userId)).size}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Events With Requests</p>
            <p className="text-3xl font-bold text-blue-600 mt-2">
              {new Set(requests.map((item) => item.eventId)).size}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by student, email, ID, or event"
            className="w-full h-10 pl-10 pr-3 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
        </div>

        <div className="relative sm:w-64">
          <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <select
            value={selectedEvent}
            onChange={(e) => setSelectedEvent(e.target.value)}
            className="w-full h-10 pl-10 pr-3 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
          >
            {eventOptions.map((option) => (
              <option key={option} value={option}>
                {option === "All" ? "All Events" : option}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserRound className="h-5 w-5 text-violet-600" />
            Pending Event Requests
            <Badge className="bg-amber-100 text-amber-700 border-amber-200 ml-1">{filteredRequests.length}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-10 flex items-center justify-center">
              <Loader2 className="h-7 w-7 animate-spin text-violet-600" />
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="py-10 text-center text-muted-foreground text-sm">
              No pending event requests found.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredRequests.map((request) => (
                <div
                  key={request.registrationId}
                  className="border border-border rounded-xl p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-foreground">{request.userName}</p>
                      <Badge variant="outline">{request.eventName}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {request.userEmail}
                      {request.studentId ? ` • ${request.studentId}` : ""}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Requested on {new Date(request.requestedAt).toLocaleString()}
                    </p>
                    {request.notes && (
                      <p className="text-xs text-muted-foreground mt-2 bg-muted rounded-md px-2 py-1.5">
                        Note: {request.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      className="border-red-200 text-red-700 hover:bg-red-50"
                      onClick={() => handleReview(request.registrationId, false)}
                      disabled={reviewingId === request.registrationId}
                    >
                      {reviewingId === request.registrationId ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <XCircle className="h-4 w-4 mr-2" /> Reject
                        </>
                      )}
                    </Button>
                    <Button
                      className="bg-green-600 hover:bg-green-700 text-white"
                      onClick={() => handleReview(request.registrationId, true)}
                      disabled={reviewingId === request.registrationId}
                    >
                      {reviewingId === request.registrationId ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <CheckCircle2 className="h-4 w-4 mr-2" /> Accept
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default EventRequestsPage;

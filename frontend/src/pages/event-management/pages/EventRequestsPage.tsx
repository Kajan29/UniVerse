import { useState, useMemo } from "react";
import {
  CheckCircle2, XCircle, Filter, Loader2, Search, UserRound,
  AlertCircle, Clock, TrendingUp, Users, Sparkles, HandHeart,
  Mail, Calendar, Phone, FileText
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "../../../utils/cn";
import type { EventRegistrationRequest, EventReviewPayload } from "../../../types/eventManagement";
import EventApprovalDialog from "../components/EventApprovalDialog";

interface EventRequestsPageProps {
  requests: EventRegistrationRequest[];
  loading: boolean;
  onReview: (registrationId: number, payload: EventReviewPayload) => Promise<void>;
}

interface UnifiedRequest {
  id: number;
  type: "registration" | "activity" | "volunteer" | "member";
  eventName: string;
  userName: string;
  userEmail: string;
  status: "Pending" | "Approved" | "Rejected";
  requestedAt: Date;
  details: any;
}

const requestTypeConfig = {
  registration: {
    icon: UserRound,
    label: "Event Registration",
    color: "bg-blue-100 text-blue-800 border-blue-200",
    bgGradient: "from-blue-50 to-blue-100",
  },
  activity: {
    icon: Sparkles,
    label: "Activity Request",
    color: "bg-purple-100 text-purple-800 border-purple-200",
    bgGradient: "from-purple-50 to-purple-100",
  },
  volunteer: {
    icon: HandHeart,
    label: "Volunteer Application",
    color: "bg-red-100 text-red-800 border-red-200",
    bgGradient: "from-red-50 to-red-100",
  },
  member: {
    icon: Users,
    label: "Member Request",
    color: "bg-green-100 text-green-800 border-green-200",
    bgGradient: "from-green-50 to-green-100",
  },
};

const statusConfig = {
  Pending: {
    icon: Clock,
    label: "Pending Review",
    color: "bg-yellow-100 text-yellow-800 border-yellow-200",
  },
  Approved: {
    icon: CheckCircle2,
    label: "Approved",
    color: "bg-green-100 text-green-800 border-green-200",
  },
  Rejected: {
    icon: XCircle,
    label: "Rejected",
    color: "bg-red-100 text-red-800 border-red-200",
  },
};

export const EventRequestsPage = ({ requests, loading, onReview }: EventRequestsPageProps) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEvent, setSelectedEvent] = useState<string>("All");
  const [selectedType, setSelectedType] = useState<string>("All");
  const [selectedStatus, setSelectedStatus] = useState<string>("All");
  const [reviewingId, setReviewingId] = useState<number | null>(null);
  const [reviewTarget, setReviewTarget] = useState<EventRegistrationRequest | null>(null);
  const [reviewApprove, setReviewApprove] = useState(true);

  const eventOptions = useMemo(() => {
    const unique = Array.from(new Set(requests.map((item) => item.eventName))).sort();
    return ["All", ...unique];
  }, [requests]);

  const filteredRequests = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return requests.filter((item) => {
      const eventMatch = selectedEvent === "All" || item.eventName === selectedEvent;
      const typeMatch = selectedType === "All" || selectedType === "registration";
      const statusMatch = selectedStatus === "All" || item.status === selectedStatus;
      const searchMatch =
        !query ||
        item.userName.toLowerCase().includes(query) ||
        item.userEmail.toLowerCase().includes(query) ||
        (item.studentId ?? "").toLowerCase().includes(query) ||
        item.eventName.toLowerCase().includes(query);

      return eventMatch && typeMatch && statusMatch && searchMatch;
    });
  }, [requests, searchQuery, selectedEvent, selectedType, selectedStatus]);

  const stats = useMemo(() => {
    return {
      total: requests.length,
      pending: requests.filter((r) => r.status === "Pending").length,
      approved: requests.filter((r) => r.status === "Approved").length,
      rejected: requests.filter((r) => r.status === "Rejected").length,
      uniqueStudents: new Set(requests.map((item) => item.userId)).size,
      uniqueEvents: new Set(requests.map((item) => item.eventId)).size,
    };
  }, [requests]);

  const handleReview = async (payload: EventReviewPayload) => {
    if (!reviewTarget) return;

    setReviewingId(reviewTarget.registrationId);
    try {
      await onReview(reviewTarget.registrationId, payload);
      setReviewTarget(null);
    } finally {
      setReviewingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Request Management</h1>
        <p className="text-gray-600 mt-1">Unified dashboard for all event-related requests and applications</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-blue-700 font-semibold uppercase">Total Requests</p>
                <p className="text-2xl font-bold text-blue-900 mt-1">{stats.total}</p>
              </div>
              <TrendingUp size={28} className="text-blue-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100 border-yellow-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-yellow-700 font-semibold uppercase">Pending</p>
                <p className="text-2xl font-bold text-yellow-900 mt-1">{stats.pending}</p>
              </div>
              <Clock size={28} className="text-yellow-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-green-700 font-semibold uppercase">Approved</p>
                <p className="text-2xl font-bold text-green-900 mt-1">{stats.approved}</p>
              </div>
              <CheckCircle2 size={28} className="text-green-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-red-50 to-red-100 border-red-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-red-700 font-semibold uppercase">Rejected</p>
                <p className="text-2xl font-bold text-red-900 mt-1">{stats.rejected}</p>
              </div>
              <XCircle size={28} className="text-red-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-purple-700 font-semibold uppercase">Students</p>
                <p className="text-2xl font-bold text-purple-900 mt-1">{stats.uniqueStudents}</p>
              </div>
              <Users size={28} className="text-purple-400" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-indigo-50 to-indigo-100 border-indigo-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-indigo-700 font-semibold uppercase">Events</p>
                <p className="text-2xl font-bold text-indigo-900 mt-1">{stats.uniqueEvents}</p>
              </div>
              <Calendar size={28} className="text-indigo-400" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, email, ID..."
                className="w-full h-10 pl-10 pr-3 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm"
              />
            </div>

            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <select
                value={selectedEvent}
                onChange={(e) => setSelectedEvent(e.target.value)}
                className="w-full h-10 pl-10 pr-3 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm"
              >
                {eventOptions.map((option) => (
                  <option key={option} value={option}>
                    {option === "All" ? "All Events" : option}
                  </option>
                ))}
              </select>
            </div>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="h-10 px-3 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm"
            >
              <option value="All">All Status</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Requests List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserRound className="h-5 w-5 text-violet-600" />
            Event Requests
            <Badge className="bg-violet-100 text-violet-700 border-violet-200 ml-1">{filteredRequests.length}</Badge>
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
                      onClick={() => {
                        setReviewTarget(request);
                        setReviewApprove(false);
                      }}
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
                      onClick={() => {
                        setReviewTarget(request);
                        setReviewApprove(true);
                      }}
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

      <EventApprovalDialog
        open={reviewTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setReviewTarget(null);
          }
        }}
        targetLabel={
          reviewTarget ? `${reviewTarget.userName} - ${reviewTarget.eventName}` : "Event request"
        }
        approve={reviewApprove}
        submitting={reviewTarget !== null && reviewingId === reviewTarget.registrationId}
        onSubmit={handleReview}
      />
    </div>
  );
};

export default EventRequestsPage;

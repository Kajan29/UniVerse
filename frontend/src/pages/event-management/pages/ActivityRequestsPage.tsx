import { useState, useEffect } from "react";
import {
  Plus, ArrowLeft, Clock, CheckCircle2, XCircle, AlertCircle,
  Calendar, User, Sparkles, Users, UserCheck, Loader2, 
  ChevronDown, ChevronUp, MessageSquare
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "../../../utils/cn";
import type { ActivityRequestDto } from "../../../types/eventManagement";

interface ActivityRequestsPageProps {
  eventId: number;
  onBack: () => void;
}

const statusConfig = {
  Pending: {
    color: "bg-yellow-100 text-yellow-800 border-yellow-300",
    icon: Clock,
    label: "Awaiting Review",
  },
  Approved: {
    color: "bg-green-100 text-green-800 border-green-300",
    icon: CheckCircle2,
    label: "Approved",
  },
  Rejected: {
    color: "bg-red-100 text-red-800 border-red-300",
    icon: XCircle,
    label: "Rejected",
  },
};

const activityTypeConfig = {
  Group: {
    icon: Users,
    label: "Group Activity",
    color: "text-blue-600",
  },
  Single: {
    icon: User,
    label: "Individual Activity",
    color: "text-purple-600",
  },
};

export const ActivityRequestsPage = ({ eventId, onBack }: ActivityRequestsPageProps) => {
  const [requests, setRequests] = useState<ActivityRequestDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [approving, setApproving] = useState<number | null>(null);
  const [rejectingId, setRejectingId] = useState<number | null>(null);
  const [reviewNotes, setReviewNotes] = useState<Record<number, string>>({});

  // Mock data - replace with actual API call
  useEffect(() => {
    const mockRequests: ActivityRequestDto[] = [
      {
        id: 1,
        eventFunctionId: eventId,
        eventName: "Campus Festival 2024",
        requestedByUserId: 101,
        requestedByUserName: "Ahmed Hassan",
        requestedByUserEmail: "ahmed@university.edu",
        activityName: "Dance Performance",
        activityCategory: "Cultural",
        description: "Traditional and contemporary dance performances by students",
        startTime: new Date(new Date().setHours(14, 0, 0)).toISOString(),
        endTime: new Date(new Date().setHours(16, 0, 0)).toISOString(),
        activityType: "Group",
        maxParticipants: 15,
        status: "Pending",
        reviewNotes: undefined,
        reviewedByUserId: undefined,
        reviewedAt: undefined,
        createdAt: new Date(new Date().setDate(new Date().getDate() - 2)).toISOString(),
      },
      {
        id: 2,
        eventFunctionId: eventId,
        eventName: "Campus Festival 2024",
        requestedByUserId: 102,
        requestedByUserName: "Fatima Khan",
        requestedByUserEmail: "fatima@university.edu",
        activityName: "Singing Auditions",
        activityCategory: "Cultural",
        description: "Open singing auditions for the main stage performance",
        startTime: new Date(new Date().setHours(16, 0, 0)).toISOString(),
        endTime: new Date(new Date().setHours(18, 0, 0)).toISOString(),
        activityType: "Single",
        maxParticipants: 10,
        status: "Pending",
        reviewNotes: undefined,
        reviewedByUserId: undefined,
        reviewedAt: undefined,
        createdAt: new Date(new Date().setDate(new Date().getDate() - 1)).toISOString(),
      },
      {
        id: 3,
        eventFunctionId: eventId,
        eventName: "Campus Festival 2024",
        requestedByUserId: 103,
        requestedByUserName: "Ali Ibrahim",
        requestedByUserEmail: "ali@university.edu",
        activityName: "Comedy Night",
        activityCategory: "Entertainment",
        description: "Stand-up comedy and skits performance",
        startTime: new Date(new Date().setHours(19, 0, 0)).toISOString(),
        endTime: new Date(new Date().setHours(21, 0, 0)).toISOString(),
        activityType: "Group",
        maxParticipants: 20,
        status: "Approved",
        reviewNotes: "Great idea! Will attract good crowd.",
        reviewedByUserId: 1,
        reviewedAt: new Date(new Date().setDate(new Date().getDate() - 1)).toISOString(),
        createdAt: new Date(new Date().setDate(new Date().getDate() - 3)).toISOString(),
      },
    ];

    setRequests(mockRequests);
    setLoading(false);
  }, [eventId]);

  const handleApprove = async (requestId: number) => {
    setApproving(requestId);
    // Mock API call - replace with actual API
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    setRequests(requests.map(r => 
      r.id === requestId 
        ? {
            ...r,
            status: "Approved",
            reviewNotes: reviewNotes[requestId] || "Activity approved",
            reviewedAt: new Date().toISOString(),
          }
        : r
    ));
    setApproving(null);
    setReviewNotes({ ...reviewNotes, [requestId]: "" });
  };

  const handleReject = async (requestId: number) => {
    setRejectingId(requestId);
    // Mock API call - replace with actual API
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    setRequests(requests.map(r => 
      r.id === requestId 
        ? {
            ...r,
            status: "Rejected",
            reviewNotes: reviewNotes[requestId] || "Activity rejected",
            reviewedAt: new Date().toISOString(),
          }
        : r
    ));
    setRejectingId(null);
    setReviewNotes({ ...reviewNotes, [requestId]: "" });
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", { 
      month: "short", 
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  const pendingCount = requests.filter(r => r.status === "Pending").length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft size={20} className="text-gray-600" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Activity Requests</h1>
            <p className="text-gray-600 mt-1">Manage activity requests from event participants</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {pendingCount > 0 && (
            <Badge className="bg-orange-100 text-orange-800 text-sm px-3 py-2">
              {pendingCount} Pending
            </Badge>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-12">
          <Loader2 className="animate-spin text-violet-600" size={32} />
        </div>
      ) : requests.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <AlertCircle size={48} className="mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Activity Requests</h3>
            <p className="text-gray-600">There are no activity requests for this event yet.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {requests.map((request) => {
            const statusConfig_ = statusConfig[request.status as keyof typeof statusConfig];
            const StatusIcon = statusConfig_.icon;
            const ActivityTypeIcon = activityTypeConfig[request.activityType as keyof typeof activityTypeConfig]?.icon || Users;
            const isExpanded = expandedId === request.id;
            const isPending = request.status === "Pending";

            return (
              <Card key={request.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                <CardContent className="p-0">
                  {/* Main content */}
                  <div className="p-6 border-b border-gray-200">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-10 h-10 rounded-lg bg-violet-100 flex items-center justify-center">
                            <Sparkles size={20} className="text-violet-600" />
                          </div>
                          <div>
                            <h3 className="text-lg font-bold text-gray-900">{request.activityName}</h3>
                            <p className="text-sm text-gray-600">{request.activityCategory}</p>
                          </div>
                        </div>

                        {/* Status and Type */}
                        <div className="flex items-center gap-3 mb-4">
                          <Badge className={cn("flex items-center gap-1.5", statusConfig_.color)}>
                            <StatusIcon size={14} />
                            {statusConfig_.label}
                          </Badge>
                          <Badge className={cn("bg-blue-100 text-blue-800 border-blue-300 flex items-center gap-1.5")}>
                            <ActivityTypeIcon size={14} />
                            {activityTypeConfig[request.activityType as keyof typeof activityTypeConfig]?.label || "Unknown"}
                          </Badge>
                          <Badge className="bg-gray-100 text-gray-800 border-gray-300">
                            Max {request.maxParticipants || "Unlimited"} participants
                          </Badge>
                        </div>

                        {/* Description */}
                        <p className="text-gray-700 mb-4">{request.description}</p>

                        {/* Timeline */}
                        <div className="flex items-center gap-6 text-sm text-gray-600">
                          <div className="flex items-center gap-2">
                            <Calendar size={16} />
                            {formatDate(request.startTime)} to {new Date(request.endTime).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                          </div>
                          <div className="flex items-center gap-2">
                            <User size={16} />
                            {request.requestedByUserName}
                          </div>
                        </div>
                      </div>

                      {/* Expand button */}
                      <button
                        onClick={() => setExpandedId(isExpanded ? null : request.id)}
                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                      >
                        {isExpanded ? <ChevronUp /> : <ChevronDown />}
                      </button>
                    </div>
                  </div>

                  {/* Expanded content */}
                  {isExpanded && (
                    <>
                      <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
                        <h4 className="font-semibold text-gray-900 mb-3">Requester Details</h4>
                        <div className="space-y-2 text-sm">
                          <p className="text-gray-700"><span className="font-medium">Name:</span> {request.requestedByUserName}</p>
                          <p className="text-gray-700"><span className="font-medium">Email:</span> {request.requestedByUserEmail}</p>
                          <p className="text-gray-700"><span className="font-medium">Requested:</span> {formatDate(request.createdAt)}</p>
                        </div>
                      </div>

                      {/* Review notes if already reviewed */}
                      {request.reviewedAt && (
                        <div className="px-6 py-4 bg-blue-50 border-b border-blue-200">
                          <div className="flex items-start gap-3">
                            <MessageSquare size={18} className="text-blue-600 flex-shrink-0 mt-1" />
                            <div>
                              <h4 className="font-semibold text-gray-900">Review Notes</h4>
                              <p className="text-gray-700 mt-1">{request.reviewNotes}</p>
                              <p className="text-xs text-gray-500 mt-2">
                                Reviewed on {formatDate(request.reviewedAt)}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Action buttons for pending */}
                      {isPending && (
                        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
                          <div className="mb-4">
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                              Review Notes
                            </label>
                            <textarea
                              value={reviewNotes[request.id] || ""}
                              onChange={(e) => setReviewNotes({
                                ...reviewNotes,
                                [request.id]: e.target.value
                              })}
                              placeholder="Add optional review notes..."
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-violet-500 focus:border-transparent"
                              rows={2}
                            />
                          </div>

                          <div className="flex gap-3">
                            <Button
                              onClick={() => handleApprove(request.id)}
                              disabled={approving === request.id}
                              className="flex-1 bg-green-600 hover:bg-green-700 text-white flex items-center justify-center gap-2"
                            >
                              {approving === request.id ? (
                                <>
                                  <Loader2 size={16} className="animate-spin" />
                                  Approving...
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 size={16} />
                                  Approve Activity
                                </>
                              )}
                            </Button>
                            <Button
                              onClick={() => handleReject(request.id)}
                              disabled={rejectingId === request.id}
                              variant="outline"
                              className="flex-1 border-red-300 text-red-600 hover:bg-red-50 flex items-center justify-center gap-2"
                            >
                              {rejectingId === request.id ? (
                                <>
                                  <Loader2 size={16} className="animate-spin" />
                                  Rejecting...
                                </>
                              ) : (
                                <>
                                  <XCircle size={16} />
                                  Reject Activity
                                </>
                              )}
                            </Button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

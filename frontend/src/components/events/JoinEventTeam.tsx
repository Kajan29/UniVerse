import { useState, useEffect } from "react";
import { Users, Send, CheckCircle2, Clock, XCircle, Loader2, PartyPopper, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { eventManagementService } from "@/services/eventManagementService";
import type { MyJoinRequestStatus } from "@/types/eventManagement";

export default function JoinEventTeam() {
  const { isAuthenticated } = useAuth();
  const [status, setStatus] = useState<MyJoinRequestStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (isAuthenticated) {
      loadStatus();
    }
  }, [isAuthenticated]);

  const loadStatus = async () => {
    setLoading(true);
    try {
      const data = await eventManagementService.getMyJoinRequestStatus();
      setStatus(data);
    } catch {
      // silent — user may not have any request
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!reason.trim()) {
      setError("Please provide a reason for joining.");
      return;
    }
    setSubmitting(true);
    setError("");
    setSuccess("");
    try {
      await eventManagementService.selfJoinRequest(reason.trim());
      setSuccess("Your request has been submitted! The Event Management team will review it shortly.");
      setReason("");
      await loadStatus();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to submit request.");
    } finally {
      setSubmitting(false);
    }
  };

  // If not logged in, show a call-to-action
  if (!isAuthenticated) {
    return (
      <section className="py-16 bg-gradient-to-br from-violet-50 via-purple-50 to-indigo-50 dark:from-violet-950/20 dark:via-purple-950/20 dark:to-indigo-950/20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-600 to-purple-700 flex items-center justify-center mx-auto mb-6 shadow-lg">
              <Users className="text-white" size={28} />
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-foreground font-display mb-3">
              Join the Event Management Team
            </h2>
            <p className="text-muted-foreground mb-6 max-w-xl mx-auto">
              Become part of the team that organizes and manages university events. Help plan activities,
              coordinate volunteers, and make campus life exciting!
            </p>
            <Button size="lg" onClick={() => (window.location.href = "/login?redirect=/events")}>
              Sign In to Apply <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        </div>
      </section>
    );
  }

  if (loading) {
    return (
      <section className="py-16 bg-gradient-to-br from-violet-50 via-purple-50 to-indigo-50 dark:from-violet-950/20 dark:via-purple-950/20 dark:to-indigo-950/20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-violet-500 mx-auto" />
            <p className="text-muted-foreground mt-3 text-sm">Loading...</p>
          </div>
        </div>
      </section>
    );
  }

  // Already a member
  if (status?.isAlreadyMember) {
    return (
      <section className="py-16 bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50 dark:from-green-950/20 dark:via-emerald-950/20 dark:to-teal-950/20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto">
            <div className="bg-card rounded-2xl border border-green-200 dark:border-green-800 p-8 text-center shadow-sm">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center mx-auto mb-5 shadow-lg">
                <CheckCircle2 className="text-white" size={28} />
              </div>
              <h3 className="text-xl font-bold text-foreground mb-2">You're a Team Member!</h3>
              <p className="text-muted-foreground text-sm">
                You are already part of the Event Management team. Visit the{" "}
                <a href="/events-manage" className="text-violet-600 hover:underline font-medium">
                  management dashboard
                </a>{" "}
                to manage events.
              </p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Has a pending request
  if (status?.hasPendingRequest) {
    return (
      <section className="py-16 bg-gradient-to-br from-amber-50 via-yellow-50 to-orange-50 dark:from-amber-950/20 dark:via-yellow-950/20 dark:to-orange-950/20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto">
            <div className="bg-card rounded-2xl border border-amber-200 dark:border-amber-800 p-8 text-center shadow-sm">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center mx-auto mb-5 shadow-lg">
                <Clock className="text-white" size={28} />
              </div>
              <h3 className="text-xl font-bold text-foreground mb-2">Request Pending</h3>
              <p className="text-muted-foreground text-sm mb-4">
                Your request to join the Event Management team is being reviewed.
                You'll be notified once the leadership team takes action.
              </p>
              <div className="inline-flex items-center gap-2 bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 px-4 py-2 rounded-full text-sm font-medium">
                <Clock size={14} />
                Submitted {status.requestedAt ? new Date(status.requestedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "recently"}
              </div>
              {status.reason && (
                <p className="mt-4 text-xs text-muted-foreground bg-muted rounded-lg p-3 max-w-md mx-auto">
                  <span className="font-medium">Your reason:</span> {status.reason}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Previously rejected — can re-apply
  const wasRejected = status?.requestStatus === "Rejected";

  // Show the join form
  return (
    <section className="py-16 bg-gradient-to-br from-violet-50 via-purple-50 to-indigo-50 dark:from-violet-950/20 dark:via-purple-950/20 dark:to-indigo-950/20">
      <div className="container mx-auto px-4">
        <div className="max-w-3xl mx-auto">
          <div className="bg-card rounded-2xl border border-violet-200 dark:border-violet-800 overflow-hidden shadow-sm">
            {/* Header */}
            <div className="bg-gradient-to-r from-violet-600 to-purple-700 p-8 text-center">
              <div className="w-14 h-14 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center mx-auto mb-4">
                <PartyPopper className="text-white" size={24} />
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">Join the Event Management Team</h2>
              <p className="text-violet-100 text-sm max-w-lg mx-auto">
                Help organize university events, coordinate activities, manage volunteers,
                and create memorable campus experiences for everyone.
              </p>
            </div>

            {/* Form */}
            <div className="p-8">
              {wasRejected && (
                <div className="mb-6 flex items-center gap-3 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 rounded-xl px-4 py-3 text-sm">
                  <XCircle size={16} />
                  Your previous request was rejected. You can submit a new one.
                </div>
              )}

              {/* What you'll do */}
              <div className="grid sm:grid-cols-3 gap-4 mb-8">
                {[
                  { icon: "🎯", title: "Plan Events", desc: "Help organize and plan exciting campus events" },
                  { icon: "🤝", title: "Coordinate Teams", desc: "Work with volunteers and activity coordinators" },
                  { icon: "🌟", title: "Lead Activities", desc: "Manage event activities and registrations" },
                ].map((item) => (
                  <div key={item.title} className="text-center p-4 rounded-xl bg-muted/50 border border-border">
                    <span className="text-2xl">{item.icon}</span>
                    <h4 className="font-semibold text-sm text-foreground mt-2">{item.title}</h4>
                    <p className="text-xs text-muted-foreground mt-1">{item.desc}</p>
                  </div>
                ))}
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground mb-1.5 block">
                    Why do you want to join? <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={reason}
                    onChange={(e) => {
                      setReason(e.target.value);
                      if (error) setError("");
                    }}
                    placeholder="Tell us about your interest in event management, relevant experience, and what you'd like to contribute..."
                    rows={4}
                    maxLength={400}
                    className="w-full border border-border rounded-xl px-4 py-3 bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none"
                  />
                  <div className="flex justify-between mt-1">
                    <span className="text-xs text-muted-foreground">{reason.length}/400</span>
                  </div>
                </div>

                {error && (
                  <div className="flex items-center gap-2 text-red-600 dark:text-red-400 text-sm bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-xl px-4 py-3">
                    <XCircle size={14} />
                    {error}
                  </div>
                )}

                {success && (
                  <div className="flex items-center gap-2 text-green-600 dark:text-green-400 text-sm bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-xl px-4 py-3">
                    <CheckCircle2 size={14} />
                    {success}
                  </div>
                )}

                <Button
                  onClick={handleSubmit}
                  disabled={submitting || !reason.trim()}
                  className="w-full h-12 text-base bg-gradient-to-r from-violet-600 to-purple-700 hover:from-violet-700 hover:to-purple-800"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      Submit Join Request
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

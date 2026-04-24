import { useEffect, useState } from "react";
import {
  CalendarCheck,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Loader2,
  Send,
  Sparkles,
  Users,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { eventManagementService } from "@/services/eventManagementService";
import type { MyJoinRequestStatus } from "@/types/eventManagement";
import { SectionHeading, SectionLabel } from "@/components/landing/SectionComponents";

const benefitCards = [
  {
    title: "Plan Campus Events",
    description: "Help shape the calendar, themes, and student-facing experience for major campus programs.",
    icon: CalendarCheck,
    iconClass: "bg-amber-100 text-amber-700",
  },
  {
    title: "Coordinate Teams",
    description: "Work with volunteers, performers, and activity owners to keep everything running smoothly.",
    icon: Users,
    iconClass: "bg-sky-100 text-sky-700",
  },
  {
    title: "Deliver On Event Day",
    description: "Support registrations, logistics, and live coordination when the event actually happens.",
    icon: ClipboardCheck,
    iconClass: "bg-emerald-100 text-emerald-700",
  },
];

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
      // User may not have any request yet.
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
      setSuccess("Your request has been submitted. The Event Management team will review it shortly.");
      setReason("");
      await loadStatus();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to submit request.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <section className="bg-gradient-to-br from-amber-50 via-white to-slate-50 py-16">
        <div className="container mx-auto px-4">
          <div className="mx-auto grid max-w-5xl gap-6 overflow-hidden rounded-[32px] border border-border bg-card shadow-xl lg:grid-cols-[1.15fr_0.85fr]">
            <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-amber-950 p-8 text-white md:p-10">
              <SectionLabel label="Event Team" />
              <SectionHeading className="text-white">Join the Event Management Team</SectionHeading>
              <p className="mt-4 max-w-xl text-sm leading-7 text-white/75 md:text-base">
                Be part of the crew that plans major student experiences, coordinates volunteers, and keeps campus events polished from start to finish.
              </p>
              <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold backdrop-blur">
                <Sparkles className="h-4 w-4" />
                Student leadership and hands-on event experience
              </div>
            </div>

            <div className="space-y-4 p-8 md:p-10">
              {benefitCards.map((card) => {
                const Icon = card.icon;

                return (
                  <div key={card.title} className="rounded-2xl border border-border bg-slate-50 p-4">
                    <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${card.iconClass}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-lg font-semibold text-foreground">{card.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{card.description}</p>
                  </div>
                );
              })}

              <Button size="lg" className="mt-2 w-full rounded-xl" onClick={() => (window.location.href = "/login?redirect=/events")}>
                Sign In to Apply
              </Button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (loading) {
    return (
      <section className="bg-gradient-to-br from-amber-50 via-white to-slate-50 py-16">
        <div className="container mx-auto px-4">
          <div className="mx-auto max-w-4xl rounded-[32px] border border-border bg-card px-6 py-16 text-center shadow-sm">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
            <p className="mt-3 text-sm text-muted-foreground">Loading your membership status...</p>
          </div>
        </div>
      </section>
    );
  }

  if (status?.isAlreadyMember) {
    return (
      <section className="bg-gradient-to-br from-emerald-50 via-white to-teal-50 py-16">
        <div className="container mx-auto px-4">
          <div className="mx-auto max-w-3xl rounded-[32px] border border-emerald-200 bg-card p-8 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-500 text-white shadow-lg">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <SectionLabel label="Membership Active" />
            <SectionHeading>You are already on the team</SectionHeading>
            <p className="mt-4 text-sm leading-7 text-muted-foreground md:text-base">
              You already belong to Event Management. Open the dashboard to manage events, activities, volunteers, and requests.
            </p>
            <Button className="mt-6 rounded-xl" onClick={() => (window.location.href = "/events-manage")}>
              Open Event Dashboard
            </Button>
          </div>
        </div>
      </section>
    );
  }

  if (status?.hasPendingRequest) {
    return (
      <section className="bg-gradient-to-br from-amber-50 via-white to-orange-50 py-16">
        <div className="container mx-auto px-4">
          <div className="mx-auto max-w-3xl rounded-[32px] border border-amber-200 bg-card p-8 shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-amber-500 text-white shadow-lg">
              <Clock className="h-8 w-8" />
            </div>
            <div className="mt-6 text-center">
              <SectionLabel label="Pending Review" />
              <SectionHeading>Your request is under review</SectionHeading>
              <p className="mt-4 text-sm leading-7 text-muted-foreground md:text-base">
                Event Management leadership is reviewing your application. You will be notified once the team has made a decision.
              </p>
            </div>

            <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              <div className="flex items-center gap-2 font-medium">
                <Clock className="h-4 w-4" />
                Submitted{" "}
                {status.requestedAt
                  ? new Date(status.requestedAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })
                  : "recently"}
              </div>
            </div>

            {status.reason && (
              <div className="mt-4 rounded-2xl border border-border bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Your reason</p>
                <p className="mt-2 text-sm leading-7 text-foreground">{status.reason}</p>
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  const wasRejected = status?.requestStatus === "Rejected";

  return (
    <section className="bg-gradient-to-br from-amber-50 via-white to-slate-50 py-16">
      <div className="container mx-auto px-4">
        <div className="mx-auto max-w-5xl overflow-hidden rounded-[32px] border border-border bg-card shadow-xl">
          <div className="grid lg:grid-cols-[1fr_1.1fr]">
            <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-amber-950 p-8 text-white md:p-10">
              <SectionLabel label="Join Us" />
              <SectionHeading className="text-white">Build memorable campus events</SectionHeading>
              <p className="mt-4 text-sm leading-7 text-white/75 md:text-base">
                This team helps bring university programs to life, from early planning all the way to registration desks, live coordination, and post-event wrap-up.
              </p>

              <div className="mt-8 space-y-4">
                {benefitCards.map((card) => {
                  const Icon = card.icon;

                  return (
                    <div key={card.title} className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10">
                          <Icon className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-semibold text-white">{card.title}</p>
                          <p className="text-sm text-white/65">{card.description}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-8 md:p-10">
              {wasRejected && (
                <div className="mb-6 flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  <XCircle className="h-4 w-4" />
                  Your previous request was rejected. You can submit a new application now.
                </div>
              )}

              <div>
                <h3 className="text-2xl font-semibold text-foreground">Application Form</h3>
                <p className="mt-2 text-sm leading-7 text-muted-foreground">
                  Tell the team why you want to join, what experience you can bring, and how you want to contribute.
                </p>
              </div>

              <div className="mt-6">
                <label className="mb-2 block text-sm font-medium text-foreground">
                  Why do you want to join? <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="Tell us about your interest in event management, relevant experience, and the kind of work you would like to help with..."
                  rows={6}
                  maxLength={400}
                  className="w-full resize-none rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <div className="mt-2 flex justify-end">
                  <span className="text-xs text-muted-foreground">{reason.length}/400</span>
                </div>
              </div>

              {error && (
                <div className="mt-4 flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  <XCircle className="h-4 w-4" />
                  {error}
                </div>
              )}

              {success && (
                <div className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  {success}
                </div>
              )}

              <Button
                onClick={handleSubmit}
                disabled={submitting || !reason.trim()}
                className="mt-6 h-12 w-full rounded-xl text-base"
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Submit Join Request
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Clock3, ExternalLink, Loader2, MonitorPlay, RefreshCw, Send, ToggleLeft, ToggleRight, Upload, XCircle, PowerOff } from "lucide-react";
import { HeroLayoutApi } from "@/features/hero-builder/services";
import type { HeroLayoutResponse } from "@/features/hero-builder/types";

const HeroImageApprovalsPage = () => {
  const [layouts, setLayouts] = useState<HeroLayoutResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [reviewNotes, setReviewNotes] = useState<Record<number, string>>({});
  const [publishImmediatelyByLayout, setPublishImmediatelyByLayout] = useState<Record<number, boolean>>({});

  const loadLayouts = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await HeroLayoutApi.getAllLayouts(1, 100);
      setLayouts(response.layouts);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load hero approval queue.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadLayouts();
  }, []);

  const pendingLayouts = useMemo(
    () => layouts.filter((layout) => layout.approvalStatus === "PendingApproval"),
    [layouts]
  );

  const recentLayouts = useMemo(
    () => layouts
      .filter((layout) => layout.approvalStatus !== "PendingApproval")
      .slice(0, 6),
    [layouts]
  );

  const liveLayouts = useMemo(
    () => layouts.filter((layout) => layout.isPublished),
    [layouts]
  );

  const currentLiveLayout = liveLayouts[0] ?? null;

  const handleApprove = async (layoutId: number) => {
    try {
      setProcessingId(layoutId);
      setError("");
      await HeroLayoutApi.approveLayout(layoutId, {
        reviewNotes: reviewNotes[layoutId]?.trim() || undefined,
        publishImmediately: publishImmediatelyByLayout[layoutId] ?? true,
      });
      setReviewNotes((current) => ({ ...current, [layoutId]: "" }));
      await loadLayouts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to approve hero image.");
    } finally {
      setProcessingId(null);
    }
  };

  const handlePublish = async (layoutId: number) => {
    try {
      setProcessingId(layoutId);
      setError("");
      await HeroLayoutApi.publishLayout(layoutId);
      await loadLayouts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to publish hero image.");
    } finally {
      setProcessingId(null);
    }
  };

  const handleUnpublish = async (layoutId: number) => {
    try {
      setProcessingId(layoutId);
      setError("");
      await HeroLayoutApi.unpublishLayout(layoutId);
      await loadLayouts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to stop live hero image.");
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (layoutId: number) => {
    try {
      setProcessingId(layoutId);
      setError("");
      await HeroLayoutApi.rejectLayout(layoutId, {
        reviewNotes: reviewNotes[layoutId]?.trim() || undefined,
        publishImmediately: false,
      });
      setReviewNotes((current) => ({ ...current, [layoutId]: "" }));
      await loadLayouts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reject hero image.");
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Hero Image Approvals</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Review Media Club homepage hero submissions and publish the approved design to the main page.
          </p>
        </div>
        <button
          onClick={() => void loadLayouts()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-amber-500/10 p-3 text-amber-600">
              <Clock3 size={18} />
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Pending</p>
              <p className="text-2xl font-bold text-foreground">{pendingLayouts.length}</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-500/10 p-3 text-emerald-600">
              <CheckCircle2 size={18} />
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Approved</p>
              <p className="text-2xl font-bold text-foreground">
                {layouts.filter((layout) => layout.approvalStatus === "Approved").length}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-cyan-500/10 p-3 text-cyan-600">
              <MonitorPlay size={18} />
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Live</p>
              <p className="text-2xl font-bold text-foreground">
                {layouts.filter((layout) => layout.isPublished).length}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card shadow-card">
        <div className="border-b border-border px-5 py-4">
          <h2 className="font-semibold text-foreground">Live Hero Control</h2>
        </div>

        {currentLiveLayout ? (
          <div className="flex flex-col gap-3 px-5 py-5 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Currently live on homepage</p>
              <p className="text-lg font-semibold text-foreground">{currentLiveLayout.name}</p>
              <p className="text-xs text-muted-foreground">
                Updated {new Date(currentLiveLayout.updatedAt).toLocaleString()}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`/?previewHeroId=${currentLiveLayout.id}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted"
              >
                <MonitorPlay size={14} />
                Preview
              </a>
              <button
                onClick={() => void handleUnpublish(currentLiveLayout.id)}
                disabled={processingId === currentLiveLayout.id}
                className="inline-flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-500/15 disabled:opacity-60"
              >
                {processingId === currentLiveLayout.id ? <Loader2 size={14} className="animate-spin" /> : <PowerOff size={14} />}
                Stop Live Hero
              </button>
            </div>
          </div>
        ) : (
          <div className="px-5 py-5 text-sm text-muted-foreground">
            No hero image is currently live. The homepage will show the default hero image.
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-border bg-card shadow-card">
        <div className="border-b border-border px-5 py-4">
          <h2 className="font-semibold text-foreground">Pending Requests</h2>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          </div>
        ) : pendingLayouts.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <Send className="mx-auto h-10 w-10 text-muted-foreground/50" />
            <p className="mt-3 font-medium text-foreground">No hero image approvals waiting</p>
            <p className="mt-1 text-sm text-muted-foreground">New Media Club hero submissions will appear here.</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {pendingLayouts.map((layout) => (
              <div key={layout.id} className="grid gap-4 px-5 py-5 xl:grid-cols-[minmax(0,1fr)_280px]">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-semibold text-foreground">{layout.name}</h3>
                    <span className="rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-700">
                      Pending approval
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                    <span>Submitted by {layout.createdByUserName || layout.createdByAdminName || "Unknown"}</span>
                    <span>Updated {new Date(layout.updatedAt).toLocaleString()}</span>
                    {layout.submittedAt && <span>Submitted {new Date(layout.submittedAt).toLocaleString()}</span>}
                  </div>
                  <textarea
                    value={reviewNotes[layout.id] ?? ""}
                    onChange={(event) => setReviewNotes((current) => ({ ...current, [layout.id]: event.target.value }))}
                    placeholder="Optional admin notes for approval or rejection..."
                    className="min-h-[96px] w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setPublishImmediatelyByLayout((current) => ({
                        ...current,
                        [layout.id]: !(current[layout.id] ?? true),
                      }))
                    }
                    className="inline-flex items-center gap-2 text-left text-sm text-muted-foreground transition hover:text-foreground"
                  >
                    {(publishImmediatelyByLayout[layout.id] ?? true) ? <ToggleRight size={18} className="text-emerald-600" /> : <ToggleLeft size={18} />}
                    <span>
                      {(publishImmediatelyByLayout[layout.id] ?? true)
                        ? "Publish immediately after approval"
                        : "Approve only, publish later from recent decisions"}
                    </span>
                  </button>
                  <div className="rounded-2xl border border-dashed border-primary/20 bg-primary/5 px-4 py-3 text-sm leading-6 text-muted-foreground">
                    Preview opens the full homepage with this hero applied, including the animation and text styling, so you can review the exact result before approving or rejecting it.
                  </div>
                </div>

                <div className="space-y-3 rounded-2xl border border-border bg-muted/20 p-4">
                  <a
                    href={`/?previewHeroId=${layout.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm font-semibold text-primary hover:bg-primary/10"
                  >
                    <MonitorPlay size={16} />
                    Preview Full Homepage
                    <ExternalLink size={14} />
                  </a>
                  <button
                    onClick={() => void handleApprove(layout.id)}
                    disabled={processingId === layout.id}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {processingId === layout.id ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                    {(publishImmediatelyByLayout[layout.id] ?? true) ? "Approve and Publish" : "Approve Layout"}
                  </button>
                  {!(publishImmediatelyByLayout[layout.id] ?? true) && (
                    <button
                      onClick={() => void handlePublish(layout.id)}
                      disabled={processingId === layout.id}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-3 text-sm font-semibold text-cyan-700 hover:bg-cyan-500/15 disabled:opacity-60"
                    >
                      {processingId === layout.id ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                      Publish to Main Page
                    </button>
                  )}
                  <button
                    onClick={() => void handleReject(layout.id)}
                    disabled={processingId === layout.id}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-700 hover:bg-red-500/15 disabled:opacity-60"
                  >
                    <XCircle size={16} />
                    Reject
                  </button>
                  <a
                    href={`/media/hero?id=${layout.id}`}
                    className="inline-flex w-full items-center justify-center rounded-xl border border-border px-4 py-3 text-sm font-medium text-foreground hover:bg-muted"
                  >
                    Open in Builder
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-border bg-card shadow-card">
        <div className="border-b border-border px-5 py-4">
          <h2 className="font-semibold text-foreground">Recent Decisions</h2>
        </div>
        <div className="divide-y divide-border">
          {recentLayouts.length === 0 && (
            <div className="px-5 py-10 text-sm text-muted-foreground">
              Reviewed hero submissions will appear here after the first decision.
            </div>
          )}
          {recentLayouts.map((layout) => (
            <div key={layout.id} className="flex flex-col gap-2 px-5 py-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="font-medium text-foreground">{layout.name}</p>
                <p className="text-sm text-muted-foreground">
                  {layout.reviewedByAdminName || "Admin"} • {new Date(layout.reviewedAt || layout.updatedAt).toLocaleString()}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                  layout.isPublished
                    ? "bg-cyan-500/10 text-cyan-700"
                    : layout.approvalStatus === "Approved"
                      ? "bg-emerald-500/10 text-emerald-700"
                      : "bg-red-500/10 text-red-700"
                }`}>
                  {layout.isPublished ? "Published" : layout.approvalStatus}
                </span>
                {layout.approvalStatus === "Approved" && !layout.isPublished && (
                  <button
                    onClick={() => void handlePublish(layout.id)}
                    disabled={processingId === layout.id}
                    className="inline-flex items-center gap-1 rounded-full border border-cyan-500/30 px-2.5 py-1 text-xs font-medium text-cyan-700 hover:bg-cyan-500/10 disabled:opacity-60"
                  >
                    Publish now
                  </button>
                )}
                {layout.isPublished && (
                  <button
                    onClick={() => void handleUnpublish(layout.id)}
                    disabled={processingId === layout.id}
                    className="inline-flex items-center gap-1 rounded-full border border-red-500/30 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-500/10 disabled:opacity-60"
                  >
                    Stop live
                  </button>
                )}
                <a
                  href={`/?previewHeroId=${layout.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted"
                >
                  Preview
                  <ExternalLink size={12} />
                </a>
                {layout.reviewNotes && (
                  <span className="text-xs text-muted-foreground">{layout.reviewNotes}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default HeroImageApprovalsPage;

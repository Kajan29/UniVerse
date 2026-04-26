import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  Bell,
  CalendarDays,
  Camera,
  Clock3,
  Eye,
  EyeOff,
  ExternalLink,
  FolderOpen,
  HardDrive,
  ImagePlus,
  Loader2,
  MonitorPlay,
  PencilLine,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Trash2,
  Upload,
  User2,
  X,
} from "lucide-react";
import { mediaGalleryService } from "@/services/mediaGalleryService";
import { mediaAnalyticsService, type MediaAnalyticsResponse } from "@/services/mediaAnalyticsService";
import { HeroLayoutApi } from "@/features/hero-builder/services";
import type { GalleryImage } from "@/types/media";
import type { HeroLayoutResponse, HeroNotificationItem } from "@/features/hero-builder/types";

const categories = ["All", "Events", "Sports", "General", "Media Club", "Academic", "AI Generated"];

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

const formatFileSize = (bytes: number) => {
  const units = ["B", "KB", "MB", "GB"];
  let size = bytes;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit += 1;
  }
  return `${size >= 10 || unit === 0 ? size.toFixed(0) : size.toFixed(1)} ${units[unit]}`;
};

export const MediaClubPage = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [analytics, setAnalytics] = useState<MediaAnalyticsResponse | null>(null);
  const [heroLayouts, setHeroLayouts] = useState<HeroLayoutResponse[]>([]);
  const [heroNotifications, setHeroNotifications] = useState<HeroNotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [heroLoading, setHeroLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [heroActionId, setHeroActionId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [heroError, setHeroError] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState<"all" | "visible" | "restricted">("all");
  const [selectedImage, setSelectedImage] = useState<GalleryImage | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadCategory, setUploadCategory] = useState("General");
  const [uploadTags, setUploadTags] = useState("");

  const loadDashboard = async () => {
    setLoading(true);
    setHeroLoading(true);
    setError("");
    setHeroError("");

    const [galleryResult, analyticsResult, heroResult, heroNotificationsResult] = await Promise.allSettled([
      mediaGalleryService.list(true),
      mediaAnalyticsService.getAnalytics(),
      HeroLayoutApi.getAllLayouts(1, 100),
      HeroLayoutApi.getNotifications(),
    ]);

    if (galleryResult.status === "fulfilled") {
      setImages(galleryResult.value);
    } else {
      setError(galleryResult.reason instanceof Error ? galleryResult.reason.message : "Failed to load media dashboard.");
    }

    if (analyticsResult.status === "fulfilled") {
      setAnalytics(analyticsResult.value);
    } else {
      setError(analyticsResult.reason instanceof Error ? analyticsResult.reason.message : "Failed to load media analytics.");
    }

    if (heroResult.status === "fulfilled") {
      setHeroLayouts(heroResult.value.layouts);
    } else {
      setHeroError(heroResult.reason instanceof Error ? heroResult.reason.message : "Failed to load hero layouts.");
    }

    if (heroNotificationsResult.status === "fulfilled") {
      setHeroNotifications(heroNotificationsResult.value.notifications);
    } else {
      setHeroNotifications([]);
    }

    setLoading(false);
    setHeroLoading(false);
  };

  const refreshHeroNotifications = async () => {
    try {
      const response = await HeroLayoutApi.getNotifications();
      setHeroNotifications(response.notifications);
    } catch {
      setHeroNotifications([]);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      void refreshHeroNotifications();
    }, 10000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  const filteredImages = useMemo(() => {
    let result = [...images];
    if (search.trim()) {
      const query = search.trim().toLowerCase();
      result = result.filter((image) =>
        image.title.toLowerCase().includes(query) ||
        image.uploaderName.toLowerCase().includes(query) ||
        image.category.toLowerCase().includes(query) ||
        image.tags.some((tag) => tag.toLowerCase().includes(query))
      );
    }
    if (categoryFilter !== "All") result = result.filter((image) => image.category === categoryFilter);
    if (statusFilter === "visible") result = result.filter((image) => image.isApproved);
    if (statusFilter === "restricted") result = result.filter((image) => !image.isApproved);
    return result;
  }, [categoryFilter, images, search, statusFilter]);

  const visibleCount = useMemo(() => images.filter((image) => image.isApproved).length, [images]);
  const restrictedCount = images.length - visibleCount;
  const latestImage = images[0] ?? null;
  const hasFilters = search.trim() || categoryFilter !== "All" || statusFilter !== "all";
  const sortedHeroLayouts = useMemo(
    () => [...heroLayouts].sort((left, right) => +new Date(right.updatedAt) - +new Date(left.updatedAt)),
    [heroLayouts]
  );
  const heroLayoutsToShow = sortedHeroLayouts.slice(0, 6);
  const liveHeroNotifications = useMemo(
    () => heroNotifications.filter((item) => item.type === "hero-live" || item.type === "hero-layout-live").slice(0, 5),
    [heroNotifications]
  );

  const clearFilters = () => {
    setSearch("");
    setCategoryFilter("All");
    setStatusFilter("all");
  };

  const resetUploadForm = () => {
    setUploadFile(null);
    setUploadTitle("");
    setUploadCategory("General");
    setUploadTags("");
  };

  const handleToggleApproval = async (image: GalleryImage) => {
    try {
      setBusyId(image.id);
      setError("");
      const updated = await mediaGalleryService.toggleApproval(image.id, !image.isApproved);
      setImages((current) => current.map((item) => (item.id === image.id ? updated : item)));
      if (selectedImage?.id === image.id) setSelectedImage(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update gallery visibility.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (image: GalleryImage) => {
    if (!window.confirm(`Delete "${image.title}"? This also removes it from Cloudinary.`)) return;
    try {
      setBusyId(image.id);
      setError("");
      await mediaGalleryService.remove(image.id);
      setImages((current) => current.filter((item) => item.id !== image.id));
      if (selectedImage?.id === image.id) setSelectedImage(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete image.");
    } finally {
      setBusyId(null);
    }
  };

  const handleUpload = async () => {
    if (!uploadFile) return setError("Please choose an image before uploading.");
    if (!uploadTitle.trim()) return setError("Please enter a title for the image.");
    try {
      setUploading(true);
      setError("");
      const uploaded = await mediaGalleryService.upload({
        file: uploadFile,
        title: uploadTitle.trim(),
        category: uploadCategory,
        tags: uploadTags.split(",").map((tag) => tag.trim()).filter(Boolean),
      });
      setImages((current) => [uploaded, ...current]);
      setShowUploadModal(false);
      resetUploadForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload media.");
    } finally {
      setUploading(false);
    }
  };

  const handleEditHeroLayout = (layoutId: number) => {
    navigate(`/media/hero?id=${layoutId}`);
  };

  const handleSubmitHeroLayout = async (layoutId: number) => {
    try {
      setHeroActionId(layoutId);
      setHeroError("");
      await HeroLayoutApi.submitForApproval(layoutId);
      await loadDashboard();
    } catch (err) {
      setHeroError(err instanceof Error ? err.message : "Failed to submit hero image for approval.");
    } finally {
      setHeroActionId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Media Management</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Review uploads, control public gallery visibility, and manage campus media from the admin dashboard.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={loadDashboard} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted disabled:opacity-50">
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
          <button onClick={() => setShowUploadModal(true)} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-md hover:opacity-90">
            <ImagePlus size={16} />
            Upload Media
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700">
          <div className="flex items-center gap-2"><AlertCircle size={16} />{error}</div>
          <button onClick={() => setError("")} className="rounded p-1 hover:bg-red-500/20"><X size={14} /></button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {[
          { label: "Total Media", value: images.length, color: "text-primary", icon: Camera },
          { label: "Visible", value: visibleCount, color: "text-green-600", icon: Eye },
          { label: "Restricted", value: restrictedCount, color: "text-red-500", icon: EyeOff },
          { label: "Pending Review", value: analytics?.stats.pendingApprovals ?? restrictedCount, color: "text-amber-500", icon: ShieldAlert },
          { label: "Storage Used", value: analytics?.stats.storageUsed ?? "0 B", color: "text-blue-500", icon: HardDrive },
          { label: "Active Members", value: analytics?.stats.activeMembers ?? 0, color: "text-purple-500", icon: User2 },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-border bg-card p-4 shadow-card">
            <div className="flex items-start justify-between gap-3">
              <div><p className="text-xs text-muted-foreground">{item.label}</p><p className={`mt-1 text-2xl font-bold ${item.color}`}>{item.value}</p></div>
              <div className="rounded-xl bg-muted p-2 text-muted-foreground"><item.icon size={16} /></div>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 rounded-full bg-cyan-500/15 p-2 text-cyan-700"><FolderOpen size={16} /></div>
          <div>
            <p className="text-sm font-semibold text-cyan-900">Public Gallery Display Control</p>
            <p className="mt-1 text-sm text-cyan-800">
              Use the eye action to decide which media is shown to students. Restricted items stay available to admins but disappear from the public gallery.
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title, uploader, category or tag..." className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" />
        </div>
        <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} className="rounded-xl border border-border bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20">
          {categories.map((category) => <option key={category} value={category}>{category}</option>)}
        </select>
        <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as "all" | "visible" | "restricted")} className="rounded-xl border border-border bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20">
          <option value="all">All Statuses</option>
          <option value="visible">Visible</option>
          <option value="restricted">Restricted</option>
        </select>
        {hasFilters && <button onClick={clearFilters} className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted">Clear</button>}
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="rounded-2xl border border-border bg-card shadow-card">
          <div className="flex items-center justify-between border-b border-border p-5">
            <div>
              <h2 className="font-semibold text-foreground">Media Library <span className="ml-2 text-sm font-normal text-muted-foreground">({filteredImages.length})</span></h2>
              <p className="mt-1 text-xs text-muted-foreground">Preview, restrict, restore, or delete any uploaded image.</p>
            </div>
            {loading && <Loader2 size={16} className="animate-spin text-muted-foreground" />}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead>
                <tr className="bg-muted">
                  {["Media", "Category", "Status", "Uploader", "Date", "Size", "Actions"].map((heading) => <th key={heading} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground first:pl-5">{heading}</th>)}
                </tr>
              </thead>
              <tbody>
                {!loading && filteredImages.length === 0 && (
                  <tr><td colSpan={7} className="px-5 py-14 text-center text-sm text-muted-foreground">No media items match the current filters.</td></tr>
                )}
                {filteredImages.map((image, index) => (
                  <tr key={image.id} className={index < filteredImages.length - 1 ? "border-b border-border" : ""}>
                    <td className="pl-5 pr-4 py-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <img src={image.imageURL} alt={image.title} className="h-14 w-20 rounded-lg object-cover" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">{image.title}</p>
                          <div className="mt-1 flex flex-wrap gap-1.5">
                            {image.tags.slice(0, 3).map((tag) => <span key={tag} className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">#{tag}</span>)}
                            {image.tags.length > 3 && <span className="text-[10px] text-muted-foreground">+{image.tags.length - 3} more</span>}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-sm text-foreground">{image.category}</td>
                    <td className="px-4 py-4">
                      <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${image.isApproved ? "border-green-500/20 bg-green-500/10 text-green-600" : "border-red-500/20 bg-red-500/10 text-red-500"}`}>
                        {image.isApproved ? <Eye size={12} /> : <EyeOff size={12} />}
                        {image.isApproved ? "Visible" : "Restricted"}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-sm text-foreground">{image.uploaderName}</td>
                    <td className="px-4 py-4 text-sm text-muted-foreground">{formatDate(image.date)}</td>
                    <td className="px-4 py-4 text-sm text-muted-foreground">{formatFileSize(image.fileSize)}</td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <button onClick={() => setSelectedImage(image)} className="rounded-lg bg-muted p-2 text-muted-foreground hover:bg-primary/10 hover:text-primary" title="Preview"><Eye size={14} /></button>
                        <button onClick={() => handleToggleApproval(image)} disabled={busyId === image.id} className={`rounded-lg p-2 disabled:opacity-50 ${image.isApproved ? "bg-green-500/10 text-green-600 hover:bg-red-500/10 hover:text-red-500" : "bg-red-500/10 text-red-500 hover:bg-green-500/10 hover:text-green-600"}`} title={image.isApproved ? "Restrict from public gallery" : "Show in public gallery"}>
                          {busyId === image.id ? <Loader2 size={14} className="animate-spin" /> : image.isApproved ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                        <button onClick={() => handleDelete(image)} disabled={busyId === image.id} className="rounded-lg bg-muted p-2 text-muted-foreground hover:bg-red-500/10 hover:text-red-500 disabled:opacity-50" title="Delete"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-5">
          <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-foreground">Hero Notifications</h2>
                <p className="mt-1 text-xs text-muted-foreground">Published hero updates for Media Dashboard members.</p>
              </div>
              <Bell size={18} className="text-primary" />
            </div>

            <div className="mt-4 space-y-3">
              {liveHeroNotifications.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border px-3 py-6 text-sm text-muted-foreground">
                  No hero publish notifications yet.
                </div>
              ) : (
                liveHeroNotifications.map((item) => (
                  <div key={item.id} className="rounded-xl border border-border bg-muted/30 p-3">
                    <p className="text-sm font-semibold text-foreground">{item.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{item.message}</p>
                    <p className="mt-2 text-[11px] text-muted-foreground">{new Date(item.createdAtUtc).toLocaleString()}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
            <h2 className="font-semibold text-foreground">Dashboard Snapshot</h2>
            <div className="mt-4 space-y-4">
              <div className="rounded-xl bg-muted/50 p-4">
                <p className="text-xs text-muted-foreground">Latest Upload</p>
                <p className="mt-1 text-sm font-semibold text-foreground">{latestImage ? latestImage.title : "No uploads yet"}</p>
                <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground"><CalendarDays size={12} />{latestImage ? formatDate(latestImage.date) : "Waiting for content"}</div>
              </div>
              <div className="rounded-xl bg-muted/50 p-4">
                <p className="text-xs text-muted-foreground">This Month</p>
                <p className="mt-1 text-2xl font-bold text-foreground">{analytics?.stats.monthlyUploads ?? 0}</p>
                <p className="mt-1 text-xs text-muted-foreground">uploads recorded in analytics</p>
              </div>
              <div className="rounded-xl bg-muted/50 p-4">
                <p className="text-xs text-muted-foreground">Restricted Queue</p>
                <p className="mt-1 text-2xl font-bold text-red-500">{restrictedCount}</p>
                <p className="mt-1 text-xs text-muted-foreground">items hidden from students</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-foreground">Hero Image Management</h2>
                <p className="mt-1 text-xs text-muted-foreground">Load, edit, and submit hero layouts from one place.</p>
              </div>
              <MonitorPlay size={18} className="text-primary" />
            </div>

            {heroError && (
              <div className="mt-4 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-700">
                {heroError}
              </div>
            )}

            <div className="mt-4 space-y-3">
              {heroLoading ? (
                <div className="flex items-center justify-center rounded-xl border border-dashed border-border px-3 py-6 text-sm text-muted-foreground">
                  <Loader2 size={16} className="mr-2 animate-spin" /> Loading hero layouts...
                </div>
              ) : heroLayoutsToShow.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border px-3 py-6 text-sm text-muted-foreground">
                  No hero layouts found yet. Create one in the hero builder to manage it here.
                </div>
              ) : (
                heroLayoutsToShow.map((layout) => (
                  <div key={layout.id} className="rounded-xl border border-border bg-muted/30 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">{layout.name}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {layout.isPublished ? "Published" : layout.approvalStatus} · Updated {new Date(layout.updatedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${layout.isPublished ? "bg-cyan-500/10 text-cyan-700" : layout.approvalStatus === "Approved" ? "bg-emerald-500/10 text-emerald-700" : "bg-amber-500/10 text-amber-700"}`}>
                        {layout.isPublished ? "Live" : layout.approvalStatus}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleEditHeroLayout(layout.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-xs font-semibold text-primary transition hover:bg-primary/10"
                      >
                        <PencilLine size={12} />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSubmitHeroLayout(layout.id)}
                        disabled={heroActionId === layout.id || layout.approvalStatus === "PendingApproval"}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500/15 disabled:opacity-60"
                      >
                        {heroActionId === layout.id ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}
                        Submit for approval
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate(`/media/hero?id=${layout.id}`)}
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground transition hover:text-foreground"
                    >
                      Open in builder
                      <ExternalLink size={11} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
            <h2 className="font-semibold text-foreground">Top Contributors</h2>
            <div className="mt-4 space-y-3">
              {(analytics?.topContributors ?? []).slice(0, 4).map((member) => (
                <div key={member.id} className="flex items-center justify-between rounded-xl bg-muted/40 p-3">
                  <div className="min-w-0"><p className="truncate text-sm font-medium text-foreground">{member.name}</p><p className="text-xs text-muted-foreground">{member.role}</p></div>
                  <div className="text-right"><p className="text-sm font-semibold text-foreground">{member.uploadCount}</p><p className="text-xs text-muted-foreground">uploads</p></div>
                </div>
              ))}
              {(analytics?.topContributors?.length ?? 0) === 0 && <p className="text-sm text-muted-foreground">Contributor analytics will appear here once images exist.</p>}
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
            <div className="flex items-center gap-2"><Clock3 size={16} className="text-muted-foreground" /><h2 className="font-semibold text-foreground">Recent Activity</h2></div>
            <div className="mt-4 space-y-3">
              {(analytics?.recentActivity ?? []).slice(0, 5).map((activity) => (
                <div key={activity.id} className="rounded-xl bg-muted/40 p-3">
                  <p className="text-sm text-foreground"><span className="font-medium">{activity.user}</span> {activity.message}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{activity.time}</p>
                </div>
              ))}
              {(analytics?.recentActivity?.length ?? 0) === 0 && <p className="text-sm text-muted-foreground">Recent upload activity will appear here.</p>}
            </div>
          </div>
        </div>
      </div>

      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <div><h2 className="text-lg font-semibold text-foreground">Upload Media</h2><p className="mt-1 text-sm text-muted-foreground">Add a new image to the media library.</p></div>
              <button onClick={() => { setShowUploadModal(false); resetUploadForm(); }} className="rounded-lg p-2 text-muted-foreground hover:bg-muted"><X size={18} /></button>
            </div>
            <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setUploadFile(event.target.files?.[0] ?? null)} className="hidden" />
            <div className="mt-5 space-y-4">
              <button onClick={() => fileInputRef.current?.click()} className="flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/40 px-4 py-8 text-center hover:border-primary/40 hover:bg-muted">
                <Upload size={24} className="text-muted-foreground" />
                <p className="mt-3 text-sm font-medium text-foreground">{uploadFile ? uploadFile.name : "Choose an image to upload"}</p>
                <p className="mt-1 text-xs text-muted-foreground">PNG, JPG or WEBP up to 10MB</p>
              </button>
              <input value={uploadTitle} onChange={(event) => setUploadTitle(event.target.value)} placeholder="Media title" className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" />
              <select value={uploadCategory} onChange={(event) => setUploadCategory(event.target.value)} className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20">
                {categories.filter((category) => category !== "All").map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
              <input value={uploadTags} onChange={(event) => setUploadTags(event.target.value)} placeholder="Tags separated by commas" className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" />
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => { setShowUploadModal(false); resetUploadForm(); }} className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted">Cancel</button>
              <button onClick={handleUpload} disabled={uploading} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60">
                {uploading && <Loader2 size={14} className="animate-spin" />}Upload
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-2xl border border-border bg-card shadow-xl">
            <div className="flex items-center justify-between border-b border-border p-5">
              <div><h2 className="text-lg font-semibold text-foreground">{selectedImage.title}</h2><p className="mt-1 text-sm text-muted-foreground">Media preview and publishing details</p></div>
              <button onClick={() => setSelectedImage(null)} className="rounded-lg p-2 text-muted-foreground hover:bg-muted"><X size={18} /></button>
            </div>
            <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_320px]">
              <div className="bg-black"><img src={selectedImage.imageURL} alt={selectedImage.title} className="h-full max-h-[70vh] w-full object-contain" /></div>
              <div className="space-y-5 p-5">
                <div className="flex flex-wrap gap-2">
                  <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${selectedImage.isApproved ? "border-green-500/20 bg-green-500/10 text-green-600" : "border-red-500/20 bg-red-500/10 text-red-500"}`}>
                    {selectedImage.isApproved ? <Eye size={12} /> : <EyeOff size={12} />}{selectedImage.isApproved ? "Visible in Gallery" : "Restricted"}
                  </span>
                  <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">{selectedImage.category}</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-muted/50 p-3"><p className="text-xs text-muted-foreground">Uploader</p><p className="mt-1 text-sm font-medium text-foreground">{selectedImage.uploaderName}</p></div>
                  <div className="rounded-xl bg-muted/50 p-3"><p className="text-xs text-muted-foreground">Uploaded</p><p className="mt-1 text-sm font-medium text-foreground">{formatDate(selectedImage.date)}</p></div>
                  <div className="rounded-xl bg-muted/50 p-3"><p className="text-xs text-muted-foreground">File Size</p><p className="mt-1 text-sm font-medium text-foreground">{formatFileSize(selectedImage.fileSize)}</p></div>
                  <div className="rounded-xl bg-muted/50 p-3"><p className="text-xs text-muted-foreground">Dimensions</p><p className="mt-1 text-sm font-medium text-foreground">{selectedImage.dimensions.width} x {selectedImage.dimensions.height}</p></div>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Tags</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {selectedImage.tags.length > 0 ? selectedImage.tags.map((tag) => <span key={tag} className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">#{tag}</span>) : <span className="text-sm text-muted-foreground">No tags assigned</span>}
                  </div>
                </div>
                <div className="flex gap-3 pt-2">
                  <button onClick={() => handleToggleApproval(selectedImage)} disabled={busyId === selectedImage.id} className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60 ${selectedImage.isApproved ? "bg-red-500 hover:bg-red-600" : "bg-green-600 hover:bg-green-700"}`}>
                    {busyId === selectedImage.id ? <Loader2 size={14} className="animate-spin" /> : selectedImage.isApproved ? <EyeOff size={14} /> : <Eye size={14} />}{selectedImage.isApproved ? "Restrict Display" : "Allow Display"}
                  </button>
                  <button onClick={() => handleDelete(selectedImage)} disabled={busyId === selectedImage.id} className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-2.5 text-sm font-semibold text-red-500 hover:bg-red-500/20 disabled:opacity-60">
                    <Trash2 size={14} />Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

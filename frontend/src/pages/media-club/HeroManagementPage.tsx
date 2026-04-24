import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Loader2,
  Search,
  Plus,
  Pencil,
  Send,
  Trash2,
  Filter,
  Eye,
  CheckCircle2,
  Clock,
  AlertCircle,
  RefreshCw,
  MonitorPlay,
} from 'lucide-react';
import { HeroLayoutApi } from '@/features/hero-builder/services';
import type { HeroLayoutResponse } from '@/features/hero-builder/types';
import { Skeleton } from '@/components/ui/skeleton';

interface LayoutFilters {
  status: 'all' | 'pending' | 'approved' | 'published';
  search: string;
}

const HeroManagementPage: React.FC = () => {
  const navigate = useNavigate();
  const [layouts, setLayouts] = useState<HeroLayoutResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<LayoutFilters>({ status: 'all', search: '' });
  const [actionId, setActionId] = useState<number | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [selectedLayoutId, setSelectedLayoutId] = useState<number | null>(null);

  const openPreview = (layoutId: number) => {
    window.open(`/?previewHeroId=${layoutId}`, '_blank', 'noopener,noreferrer');
  };

  const loadLayouts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await HeroLayoutApi.getAllLayouts(1, 100);
      setLayouts(response.layouts);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load hero layouts');
      console.error('Error loading layouts:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLayouts();
  }, [loadLayouts]);

  const handleEditLayout = (layoutId: number) => {
    navigate(`/media/hero?id=${layoutId}`);
  };

  const handleSubmitForApproval = async (layoutId: number) => {
    setActionId(layoutId);
    setActionLoading(true);
    try {
      await HeroLayoutApi.submitForApproval(layoutId);
      setToastMessage({ text: 'Layout submitted for approval', type: 'success' });
      await loadLayouts();
    } catch (err: any) {
      setToastMessage({ text: 'Failed to submit for approval', type: 'error' });
      console.error('Error submitting layout:', err);
    } finally {
      setActionId(null);
      setActionLoading(false);
    }
  };

  const handleDeleteLayout = async (layoutId: number) => {
    setActionId(layoutId);
    setActionLoading(true);
    try {
      await HeroLayoutApi.deleteLayout(layoutId);
      setToastMessage({ text: 'Layout deleted successfully', type: 'success' });
      setDeleteConfirm(null);
      await loadLayouts();
    } catch (err: any) {
      setToastMessage({ text: 'Failed to delete layout', type: 'error' });
      console.error('Error deleting layout:', err);
    } finally {
      setActionId(null);
      setActionLoading(false);
    }
  };

  // Auto-dismiss toast
  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // Filter layouts
  const filteredLayouts = layouts.filter((layout) => {
    const matchesSearch = layout.name.toLowerCase().includes(filters.search.toLowerCase());
    const matchesStatus =
      filters.status === 'all' ||
      (filters.status === 'pending' && layout.approvalStatus === 'PendingApproval') ||
      (filters.status === 'approved' && layout.approvalStatus === 'Approved') ||
      (filters.status === 'published' && layout.isPublished);
    return matchesSearch && matchesStatus;
  });

  useEffect(() => {
    if (filteredLayouts.length === 0) {
      setSelectedLayoutId(null);
      return;
    }

    const selectedStillVisible = selectedLayoutId !== null && filteredLayouts.some((layout) => layout.id === selectedLayoutId);
    if (!selectedStillVisible) {
      setSelectedLayoutId(filteredLayouts[0].id);
    }
  }, [filteredLayouts, selectedLayoutId]);

  const getStatusColor = (status: string, isPublished: boolean) => {
    if (isPublished) return 'bg-cyan-100 text-cyan-700';
    if (status === 'Approved') return 'bg-emerald-100 text-emerald-700';
    if (status === 'PendingApproval') return 'bg-amber-100 text-amber-700';
    return 'bg-gray-100 text-gray-700';
  };

  const getStatusIcon = (status: string, isPublished: boolean) => {
    if (isPublished) return <CheckCircle2 className="w-4 h-4" />;
    if (status === 'Approved') return <CheckCircle2 className="w-4 h-4" />;
    if (status === 'PendingApproval') return <Clock className="w-4 h-4" />;
    return <AlertCircle className="w-4 h-4" />;
  };

  const getStatusLabel = (status: string, isPublished: boolean) => {
    if (isPublished) return 'Published';
    if (status === 'Approved') return 'Approved';
    if (status === 'PendingApproval') return 'Pending Review';
    return status;
  };

  const selectedLayout = layouts.find((l) => l.id === selectedLayoutId);

  return (
    <div className="flex h-full flex-col gap-6 p-6">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-cyan-600 bg-clip-text text-transparent">Hero Image Management</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Create, edit, and manage hero layouts for your media club
            </p>
          </div>
          <button
            onClick={() => navigate('/media/hero')}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-indigo-700 px-4 py-2 font-semibold text-white transition hover:from-indigo-700 hover:to-indigo-800 shadow-sm"
          >
            <Plus size={18} />
            Create New
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search layouts..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              className="w-full rounded-lg border border-border bg-background pl-9 pr-3 py-2 text-sm placeholder-muted-foreground transition focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter size={16} className="text-muted-foreground" />
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value as LayoutFilters['status'] })}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm transition focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending Review</option>
              <option value="approved">Approved</option>
              <option value="published">Published</option>
            </select>
          </div>

          <button
            onClick={() => {
              setLoading(true);
              loadLayouts();
            }}
            className="rounded-lg border border-border bg-background px-3 py-2 transition hover:bg-muted"
            disabled={loading}
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Content Area with Sidebar */}
      <div className="flex flex-1 gap-6 overflow-hidden">
        {/* Sidebar - Layout List */}
        <div className="w-64 flex-shrink-0 rounded-2xl border border-gray-200 bg-white overflow-y-auto shadow-sm">
          <div className="sticky top-0 border-b border-gray-200 bg-white/95 px-4 py-3 backdrop-blur-sm">
            <h2 className="text-sm font-semibold text-foreground">Layouts ({filteredLayouts.length})</h2>
          </div>

          {loading ? (
            <div className="space-y-2 p-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full rounded-lg" />
              ))}
            </div>
          ) : filteredLayouts.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <AlertCircle className="mx-auto h-8 w-8 text-muted-foreground opacity-50" />
              <p className="mt-2 text-xs text-muted-foreground">No layouts found</p>
            </div>
          ) : (
            <div className="space-y-1 p-3">
              {filteredLayouts.map((layout) => (
                <button
                  key={layout.id}
                  onClick={() => setSelectedLayoutId(layout.id)}
                  className={`w-full rounded-xl border px-3 py-2 text-left transition ${
                    selectedLayoutId === layout.id
                      ? 'border-indigo-500 bg-gradient-to-r from-indigo-50 to-cyan-50 shadow-sm'
                      : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-xs font-semibold text-foreground">{layout.name}</p>
                    <span
                      onClick={(event) => {
                        event.stopPropagation();
                        openPreview(layout.id);
                      }}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-background hover:text-foreground"
                      role="button"
                      aria-label={`Preview ${layout.name}`}
                    >
                      <MonitorPlay size={12} />
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${getStatusColor(layout.approvalStatus, layout.isPublished)}`}>
                      {getStatusIcon(layout.approvalStatus, layout.isPublished)}
                      {getStatusLabel(layout.approvalStatus, layout.isPublished)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto">
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-700"
            >
              <div className="flex items-start gap-2">
                <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
                <div>{error}</div>
              </div>
            </motion.div>
          )}

          {loading ? (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-48 w-full rounded-lg" />
              ))}
            </div>
          ) : filteredLayouts.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 py-12">
              <AlertCircle className="h-12 w-12 text-muted-foreground opacity-50" />
              <h3 className="mt-4 text-lg font-semibold text-foreground">No hero layouts yet</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Create your first hero layout using the builder
              </p>
              <button
                onClick={() => navigate('/media/hero')}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-indigo-700 px-4 py-2 font-semibold text-white transition hover:from-indigo-700 hover:to-indigo-800 shadow-sm"
              >
                <Plus size={16} />
                Create New Layout
              </button>
            </div>
          ) : !selectedLayout ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 py-12 h-full">
              <Eye className="h-12 w-12 text-muted-foreground opacity-50" />
              <h3 className="mt-4 text-lg font-semibold text-foreground">Select a layout to preview</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Choose a hero layout from the list to see full details and preview
              </p>
            </div>
          ) : (
            <motion.div
              key={selectedLayout.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col h-full gap-4"
            >
              {/* Large Hero Preview */}
              <div className="flex-1 min-h-[320px] rounded-2xl border border-gray-200 bg-gradient-to-br from-slate-50 to-slate-100 overflow-hidden shadow-sm">
                {selectedLayout.thumbnailUrl ? (
                  <div className="relative h-full w-full bg-slate-900/80 p-4">
                    <img
                      src={selectedLayout.thumbnailUrl}
                      alt={selectedLayout.name}
                      className="w-full h-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => openPreview(selectedLayout.id)}
                      className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-lg border border-white/30 bg-black/40 px-3 py-2 text-xs font-semibold text-white backdrop-blur hover:bg-black/55"
                    >
                      <MonitorPlay size={14} />
                      Preview Full Homepage
                    </button>
                  </div>
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
                    <div className="text-center">
                      <Eye className="mx-auto h-16 w-16 text-muted-foreground opacity-40" />
                      <p className="mt-4 text-sm text-muted-foreground">No preview image available</p>
                      <p className="mt-1 text-xs text-muted-foreground">Use preview to open the real homepage hero</p>
                      <button
                        type="button"
                        onClick={() => openPreview(selectedLayout.id)}
                        className="mt-4 inline-flex items-center gap-2 rounded-lg border border-white/30 bg-black/40 px-3 py-2 text-xs font-semibold text-white hover:bg-black/55"
                      >
                        <MonitorPlay size={14} />
                        Preview Full Homepage
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Details and Actions Panel */}
              <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4 shadow-sm">
                {/* Title and Status */}
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <h2 className="text-xl font-bold text-foreground">{selectedLayout.name}</h2>
                    <div className="mt-2 flex items-center gap-2">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${getStatusColor(selectedLayout.approvalStatus, selectedLayout.isPublished)}`}>
                        {getStatusIcon(selectedLayout.approvalStatus, selectedLayout.isPublished)}
                        {getStatusLabel(selectedLayout.approvalStatus, selectedLayout.isPublished)}
                      </span>
                      {selectedLayout.isPublished && (
                        <span className="text-xs font-semibold text-cyan-700">Live on homepage</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Metadata */}
                <div className="grid grid-cols-2 gap-3 border-b border-gray-200 pb-3">
                  <div>
                    <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Last Updated</p>
                    <p className="mt-1 text-sm font-medium text-foreground">
                      {new Date(selectedLayout.updatedAt).toLocaleDateString()} at {new Date(selectedLayout.updatedAt).toLocaleTimeString()}
                    </p>
                  </div>
                  {selectedLayout.createdByUserName && (
                    <div>
                      <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Created By</p>
                      <p className="mt-1 text-sm font-medium text-foreground">{selectedLayout.createdByUserName}</p>
                    </div>
                  )}
                </div>

                {/* Version & Review Info */}
                {selectedLayout.reviewNotes && (
                  <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 p-3">
                    <p className="text-xs font-semibold text-amber-700 uppercase">Review Notes</p>
                    <p className="mt-1 text-sm text-amber-700">{selectedLayout.reviewNotes}</p>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="grid grid-cols-3 gap-2 pt-2">
                  <button
                    onClick={() => handleEditLayout(selectedLayout.id)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-indigo-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:from-indigo-700 hover:to-indigo-800 shadow-sm"
                  >
                    <Pencil size={16} />
                    Edit
                  </button>

                  <button
                    onClick={() => openPreview(selectedLayout.id)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-4 py-2.5 text-sm font-semibold text-cyan-700 transition hover:bg-cyan-500/20"
                  >
                    <MonitorPlay size={16} />
                    Preview
                  </button>

                  <button
                    onClick={() => setDeleteConfirm(selectedLayout.id)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-500/20"
                  >
                    <Trash2 size={16} />
                    Delete
                  </button>

                  <button
                    onClick={() => handleSubmitForApproval(selectedLayout.id)}
                    disabled={
                      actionId === selectedLayout.id ||
                      selectedLayout.approvalStatus === 'PendingApproval' ||
                      selectedLayout.isPublished
                    }
                    className="col-span-3 inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-500/20 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {actionId === selectedLayout.id ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        Submitting...
                      </>
                    ) : selectedLayout.isPublished ? (
                      <>
                        <CheckCircle2 size={16} />
                        Published
                      </>
                    ) : (
                      <>
                        <Send size={16} />
                        Submit for Review
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteConfirm !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
            onClick={() => setDeleteConfirm(null)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="rounded-lg bg-card p-6 shadow-lg"
            >
              <h2 className="text-lg font-bold text-foreground">Delete Layout?</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                This action cannot be undone. The layout will be permanently deleted.
              </p>

              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => setDeleteConfirm(null)}
                  className="flex-1 rounded-lg border border-border bg-background px-4 py-2 font-semibold transition hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDeleteLayout(deleteConfirm)}
                  disabled={actionLoading}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
                >
                  {actionLoading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 size={16} />
                      Delete
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`fixed bottom-4 right-4 rounded-lg px-4 py-3 text-sm font-semibold text-white ${
              toastMessage.type === 'success' ? 'bg-emerald-600' : 'bg-red-600'
            }`}
          >
            {toastMessage.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default HeroManagementPage;

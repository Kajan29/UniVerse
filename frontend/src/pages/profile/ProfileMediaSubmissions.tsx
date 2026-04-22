import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { mediaGalleryService } from '@/services/mediaGalleryService';
import type { GalleryImage } from '@/types/media';
import { Upload, Clock, CheckCircle2, AlertCircle, Image as ImageIcon } from 'lucide-react';

const CATEGORIES = ['Events', 'Sports', 'General', 'Media Club', 'Academic', 'AI Generated'];

export default function ProfileMediaSubmissions() {
  const { isClubMember } = useAuth();
  const hasMediaAccess = isClubMember('MediaClub');

  const [items, setItems] = useState<GalleryImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('General');
  const [tags, setTags] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);

  const loadMySubmissions = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await mediaGalleryService.listMySubmissions();
      setItems(data);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load your media submissions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!hasMediaAccess) {
      setLoading(false);
      return;
    }

    void loadMySubmissions();
  }, [hasMediaAccess]);

  const pendingCount = useMemo(() => items.filter((item) => !item.isApproved).length, [items]);

  const resetForm = () => {
    setFile(null);
    setTitle('');
    setCategory('General');
    setTags('');
  };

  const handleSubmit = async () => {
    if (!file) {
      setSubmitMessage('Please choose an image file first.');
      return;
    }

    if (!title.trim()) {
      setSubmitMessage('Please enter an image title.');
      return;
    }

    setUploading(true);
    setSubmitMessage(null);

    try {
      const uploaded = await mediaGalleryService.upload({
        file,
        title: title.trim(),
        category,
        tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
      });

      setItems((prev) => [uploaded, ...prev]);
      setSubmitMessage('Image submitted successfully. It is waiting for media admin review.');
      resetForm();
    } catch (err: any) {
      setSubmitMessage(err?.response?.data?.message || err?.message || 'Failed to submit image request.');
    } finally {
      setUploading(false);
    }
  };

  if (!hasMediaAccess) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
        <p className="font-semibold text-amber-900">Media Upload Requests</p>
        <p className="mt-1 text-sm text-amber-800">
          This feature is available only for active Media Club members.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Media Gallery Requests</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Submit images for Media Club admin approval and track your request status.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">Total Submissions</p>
          <p className="mt-1 text-2xl font-bold">{items.length}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">Pending Review</p>
          <p className="mt-1 text-2xl font-bold text-amber-600">{pendingCount}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">Approved</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">{items.length - pendingCount}</p>
        </div>
      </div>

      <div className="rounded-xl border bg-card p-5 space-y-4">
        <h2 className="text-lg font-semibold">Submit New Image</h2>

        <div className="grid gap-3">
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="block w-full rounded-lg border bg-background px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Image title"
            className="rounded-lg border bg-background px-3 py-2 text-sm"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border bg-background px-3 py-2 text-sm"
          >
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <input
            type="text"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="Tags (comma-separated)"
            className="rounded-lg border bg-background px-3 py-2 text-sm"
          />
        </div>

        {submitMessage && (
          <p className="text-sm text-muted-foreground">{submitMessage}</p>
        )}

        <button
          onClick={handleSubmit}
          disabled={uploading}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-60"
        >
          <Upload className="h-4 w-4" />
          {uploading ? 'Submitting...' : 'Submit For Review'}
        </button>
      </div>

      <div className="rounded-xl border bg-card p-5">
        <h2 className="text-lg font-semibold">My Submissions</h2>

        {loading ? (
          <p className="mt-3 text-sm text-muted-foreground">Loading submissions...</p>
        ) : error ? (
          <p className="mt-3 text-sm text-red-600">{error}</p>
        ) : items.length === 0 ? (
          <div className="mt-5 rounded-lg border border-dashed p-8 text-center text-muted-foreground">
            <ImageIcon className="mx-auto h-8 w-8" />
            <p className="mt-2 text-sm">No media submissions yet.</p>
          </div>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <div key={item.id} className="rounded-lg border overflow-hidden bg-background">
                <div className="aspect-video bg-muted">
                  <img src={item.imageURL} alt={item.title} className="h-full w-full object-cover" />
                </div>
                <div className="p-3">
                  <p className="font-medium text-sm truncate">{item.title}</p>
                  <p className="text-xs text-muted-foreground mt-1">{item.category}</p>

                  <div className="mt-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium border">
                    {item.isApproved ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Approved</span>
                      </>
                    ) : (
                      <>
                        <Clock className="h-3.5 w-3.5 text-amber-600" />
                        <span className="text-amber-700">Pending Review</span>
                      </>
                    )}
                  </div>

                  <p className="mt-2 text-xs text-muted-foreground">
                    {new Date(item.date).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && items.length > 0 && pendingCount > 0 && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <AlertCircle className="mt-0.5 h-4 w-4" />
            <p>
              Pending submissions are visible only to media leadership until approved.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

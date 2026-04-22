import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock3, Image as ImageIcon, XCircle } from 'lucide-react';
import { mediaGalleryService } from '@/services/mediaGalleryService';
import type { GalleryImage } from '@/types/media';

const ReviewApprovals: React.FC = () => {
  const [allImages, setAllImages] = useState<GalleryImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<number | null>(null);

  const pendingImages = useMemo(
    () => allImages.filter((item) => !item.isApproved),
    [allImages]
  );

  const loadPending = async () => {
    setLoading(true);
    setError(null);
    try {
      const images = await mediaGalleryService.list(true);
      setAllImages(images);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load approval queue.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPending();
  }, []);

  const handleApprove = async (imageId: number) => {
    setProcessingId(imageId);
    setError(null);
    try {
      await mediaGalleryService.approve(imageId);
      await loadPending();
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to approve image request.');
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (imageId: number) => {
    if (!window.confirm('Reject this image request? The image will be removed and the user will be notified.')) {
      return;
    }

    setProcessingId(imageId);
    setError(null);
    try {
      await mediaGalleryService.reject(imageId);
      await loadPending();
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to reject image request.');
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-6 overflow-x-hidden">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">Review Approvals</h1>
        <p className="text-gray-600 mt-1">Approve or reject Media Club image requests before publishing.</p>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
            <Clock3 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm text-gray-600">Pending Requests</p>
            <p className="text-xl font-bold text-gray-900">{pendingImages.length}</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}

      {loading ? (
        <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-gray-600">Loading approval queue...</div>
      ) : pendingImages.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
          <ImageIcon className="w-10 h-10 mx-auto text-gray-400" />
          <p className="mt-3 text-gray-900 font-medium">No pending approvals</p>
          <p className="text-sm text-gray-600 mt-1">All image requests are reviewed.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {pendingImages.map((img) => (
            <div key={img.id} className="bg-white rounded-xl overflow-hidden shadow-sm border border-gray-200">
              <div className="aspect-[4/3] bg-gray-100">
                <img src={img.imageURL} alt={img.title} className="w-full h-full object-cover" loading="lazy" />
              </div>

              <div className="p-4 space-y-2">
                <div>
                  <p className="text-sm font-semibold text-gray-900 truncate">{img.title}</p>
                  <p className="text-xs text-gray-600 mt-1">{img.category} • {img.uploaderName}</p>
                </div>

                <div className="flex items-center justify-between text-xs text-gray-600">
                  <span>{new Date(img.date).toLocaleDateString()}</span>
                  <span>{(img.fileSize / 1048576).toFixed(1)} MB</span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    onClick={() => void handleApprove(img.id)}
                    disabled={processingId === img.id}
                    className="inline-flex items-center justify-center gap-1.5 rounded-md bg-emerald-600 px-3 py-2 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {processingId === img.id ? 'Saving...' : 'Approve'}
                  </button>
                  <button
                    onClick={() => void handleReject(img.id)}
                    disabled={processingId === img.id}
                    className="inline-flex items-center justify-center gap-1.5 rounded-md bg-red-600 px-3 py-2 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-60"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Reject
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ReviewApprovals;

import React, { useRef, useState } from 'react';
import { Upload, Search, Trash2, Tag, CheckCircle, X, ImageIcon, Pencil } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGallery } from '@/hooks/useGallery';
import type { GalleryImage } from '@/types/media';
import { mediaGalleryService } from '@/services/mediaGalleryService';

const CATEGORIES = ['All', 'Events', 'Sports', 'General', 'Media Club', 'Academic', 'AI Generated'];

const GalleryManagement: React.FC = () => {
  const [showUpload, setShowUpload] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedImage, setSelectedImage] = useState<GalleryImage | null>(null);

  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCategory, setUploadCategory] = useState('General');
  const [uploadTags, setUploadTags] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Edit modal state
  const [editingImage, setEditingImage] = useState<GalleryImage | null>(null);
  const [editFile, setEditFile] = useState<File | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('General');
  const [editTags, setEditTags] = useState('');
  const [editing, setEditing] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editPreviewUrl, setEditPreviewUrl] = useState<string | null>(null);
  const [reviewingId, setReviewingId] = useState<number | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const editFileInputRef = useRef<HTMLInputElement | null>(null);

  const { images, allImages, pagination, deleteImages, uploadImage, updateImage, loading, error, refresh } = useGallery({
    category: activeCategory,
    search: searchQuery,
  });

  const pendingRequestsCount = allImages.filter((img) => !img.isApproved).length;

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleBulkDelete = async () => {
    if (!selectedIds.length) return;
    if (window.confirm(`Delete ${selectedIds.length} image(s)? This also removes them from Cloudinary.`)) {
      await deleteImages(selectedIds);
      setSelectedIds([]);
    }
  };

  const resetUploadForm = () => {
    setUploadFile(null);
    setUploadTitle('');
    setUploadCategory('General');
    setUploadTags('');
    setUploadError(null);
  };

  const openEditModal = (image: GalleryImage) => {
    setEditingImage(image);
    setEditFile(null);
    setEditTitle(image.title);
    setEditCategory(image.category);
    setEditTags(image.tags.join(', '));
    setEditError(null);
    setEditPreviewUrl(null);
  };

  const resetEditForm = () => {
    setEditingImage(null);
    setEditFile(null);
    setEditTitle('');
    setEditCategory('General');
    setEditTags('');
    setEditError(null);
    setEditPreviewUrl(null);
  };

  const handleEditFileChange = (file: File | null) => {
    setEditFile(file);
    if (file) {
      const url = URL.createObjectURL(file);
      setEditPreviewUrl(url);
    } else {
      setEditPreviewUrl(null);
    }
  };

  const handleUpdate = async () => {
    if (!editingImage) return;

    if (!editTitle.trim()) {
      setEditError('Please enter an image title.');
      return;
    }

    setEditing(true);
    setEditError(null);

    try {
      await updateImage(editingImage.id, {
        file: editFile || undefined,
        title: editTitle.trim(),
        category: editCategory,
        tags: editTags
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean),
      });

      resetEditForm();
    } catch (err: any) {
      setEditError(err?.response?.data?.message || err?.message || 'Failed to update image.');
    } finally {
      setEditing(false);
    }
  };

  const handleUpload = async () => {
    if (!uploadFile) {
      setUploadError('Please select an image file.');
      return;
    }
    if (!uploadTitle.trim()) {
      setUploadError('Please enter an image title.');
      return;
    }

    setUploading(true);
    setUploadError(null);

    try {
      await uploadImage({
        file: uploadFile,
        title: uploadTitle.trim(),
        category: uploadCategory,
        tags: uploadTags
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean),
      });

      setShowUpload(false);
      resetUploadForm();
    } catch (err: any) {
      setUploadError(err?.response?.data?.message || err?.message || 'Failed to upload image.');
    } finally {
      setUploading(false);
    }
  };

  const handleApprove = async (imageId: number) => {
    setReviewingId(imageId);
    setReviewError(null);
    try {
      await mediaGalleryService.approve(imageId);
      await refresh();
    } catch (err: any) {
      setReviewError(err?.response?.data?.message || err?.message || 'Failed to approve image request.');
    } finally {
      setReviewingId(null);
    }
  };

  const handleReject = async (imageId: number) => {
    if (!window.confirm('Reject this image request? The image will be removed and the uploader will be notified.')) {
      return;
    }

    setReviewingId(imageId);
    setReviewError(null);
    try {
      await mediaGalleryService.reject(imageId);
      await refresh();
    } catch (err: any) {
      setReviewError(err?.response?.data?.message || err?.message || 'Failed to reject image request.');
    } finally {
      setReviewingId(null);
    }
  };

  return (
    <div className="space-y-6 overflow-x-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">Gallery Management</h1>
          <p className="text-gray-600 mt-1">Manage your media club's image collection</p>
          {pendingRequestsCount > 0 && (
            <p className="text-sm text-amber-700 mt-2">{pendingRequestsCount} image request(s) pending admin review</p>
          )}
        </div>
        <button
          onClick={() => setShowUpload(true)}
          className="inline-flex w-full sm:w-auto items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-gradient-to-r from-blue-600 to-blue-700 text-white text-sm font-medium hover:opacity-90 transition-all shadow-md"
        >
          <Upload className="w-4 h-4" /> Upload Images
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-600" />
          <input
            type="text"
            placeholder="Search images..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white border border-gray-200 text-sm text-gray-900 placeholder:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-hide">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setActiveCategory(cat);
                pagination.setPage(1);
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap flex-shrink-0 ${
                activeCategory === cat
                  ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md'
                  : 'bg-white border border-gray-200 text-gray-600 hover:text-gray-900 hover:border-blue-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {selectedIds.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="flex flex-wrap items-center gap-2.5 px-4 py-3 rounded-lg bg-blue-50 border border-blue-200"
          >
            <span className="text-sm font-medium text-gray-900">{selectedIds.length} selected</span>
            <button
              onClick={handleBulkDelete}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-md text-xs font-medium bg-red-100 text-red-600 hover:bg-red-200 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
            <button className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-md text-xs font-medium bg-yellow-100 text-yellow-700 hover:bg-yellow-200 transition-colors">
              <Tag className="w-3.5 h-3.5" /> Tag
            </button>
            <button
              onClick={() => setSelectedIds([])}
              className="sm:ml-auto text-xs text-gray-600 hover:text-gray-900"
            >
              Clear
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}

      {reviewError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{reviewError}</div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-14 text-gray-600">Loading images...</div>
      ) : images.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
            <ImageIcon className="w-8 h-8 text-gray-600" />
          </div>
          <h3 className="font-semibold text-gray-900">No images found</h3>
          <p className="text-sm text-gray-600 mt-1">Try adjusting your search or filters</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
          {images.map((img, i) => {
            const isSelected = selectedIds.includes(img.id);
            return (
              <motion.div
                key={img.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3, delay: i * 0.03 }}
                className={`group relative bg-white rounded-xl overflow-hidden shadow border transition-all cursor-pointer hover:shadow-lg ${
                  isSelected ? 'border-blue-600 ring-2 ring-blue-200' : 'border-gray-200'
                }`}
              >
                <div onClick={() => setSelectedImage(img)} className="aspect-[4/3] bg-gray-100">
                  <img src={img.imageURL} alt={img.title} className="w-full h-full object-cover" loading="lazy" />
                  <div className="absolute inset-0 bg-gray-900/0 group-hover:bg-gray-900/10 transition-colors" />
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleSelect(img.id);
                  }}
                  className={`absolute top-2.5 left-2.5 w-7 h-7 rounded-md border-2 flex items-center justify-center transition-all ${
                    isSelected
                      ? 'bg-blue-600 border-blue-600'
                      : 'border-white/70 bg-black/20 opacity-100 sm:opacity-0 sm:group-hover:opacity-100'
                  }`}
                >
                  {isSelected && <CheckCircle className="w-4 h-4 text-white" />}
                </button>

                {!img.isApproved && (
                  <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-yellow-500/90 text-white">
                    Pending
                  </span>
                )}

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    openEditModal(img);
                  }}
                  className={`absolute ${img.isApproved ? 'top-2.5 right-2.5' : 'top-2.5 right-[70px]'} w-7 h-7 rounded-md bg-white/90 shadow-sm flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all hover:bg-blue-50`}
                  title="Edit image"
                >
                  <Pencil className="w-3.5 h-3.5 text-blue-600" />
                </button>

                <div className="p-3">
                  <h3 className="text-sm font-medium text-gray-900 truncate">{img.title}</h3>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="text-xs text-gray-600">{img.category}</span>
                    <span className="text-xs text-gray-600">{new Date(img.date).toLocaleDateString()}</span>
                  </div>

                  {!img.isApproved && (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleApprove(img.id);
                        }}
                        disabled={reviewingId === img.id}
                        className="rounded-md bg-emerald-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
                      >
                        {reviewingId === img.id ? 'Processing...' : 'Approve'}
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleReject(img.id);
                        }}
                        disabled={reviewingId === img.id}
                        className="rounded-md bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-60"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-2 pt-4">
          <button
            onClick={() => pagination.setPage(Math.max(1, pagination.page - 1))}
            disabled={pagination.page <= 1}
            className="px-3 py-1.5 rounded-md text-sm font-medium bg-white border border-gray-200 text-gray-900 disabled:opacity-40 hover:bg-gray-100 transition-colors"
          >
            ←
          </button>
          {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              onClick={() => pagination.setPage(p)}
              className={`w-8 h-8 rounded-md text-sm font-medium transition-all ${
                p === pagination.page
                  ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md'
                  : 'bg-white border border-gray-200 text-gray-600 hover:text-gray-900'
              }`}
            >
              {p}
            </button>
          ))}
          <button
            onClick={() => pagination.setPage(Math.min(pagination.totalPages, pagination.page + 1))}
            disabled={pagination.page >= pagination.totalPages}
            className="px-3 py-1.5 rounded-md text-sm font-medium bg-white border border-gray-200 text-gray-900 disabled:opacity-40 hover:bg-gray-100 transition-colors"
          >
            →
          </button>
        </div>
      )}

      <AnimatePresence>
        {showUpload && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-gray-900/40"
            onClick={() => setShowUpload(false)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-white rounded-t-2xl sm:rounded-2xl shadow-lg border border-gray-200 p-5 sm:p-6 space-y-5 max-h-[92vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-gray-900">Upload Images</h2>
                <button
                  onClick={() => {
                    setShowUpload(false);
                    resetUploadForm();
                  }}
                  className="text-gray-600 hover:text-gray-900 p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
                className="hidden"
              />

              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-gray-200 rounded-xl p-10 text-center hover:border-blue-400 transition-colors cursor-pointer"
              >
                <Upload className="w-10 h-10 mx-auto text-gray-600 mb-3" />
                <p className="text-sm text-gray-600">
                  {uploadFile ? uploadFile.name : 'Click to browse image'}
                </p>
                <p className="text-xs text-gray-500 mt-1">PNG, JPG, WEBP up to 10MB</p>
              </div>

              <input
                type="text"
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
                placeholder="Image title"
                className="w-full px-4 py-2.5 rounded-lg bg-gray-50 border border-gray-200 text-sm text-gray-900 placeholder:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

              <select
                value={uploadCategory}
                onChange={(e) => setUploadCategory(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg bg-gray-50 border border-gray-200 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>

              <input
                type="text"
                value={uploadTags}
                onChange={(e) => setUploadTags(e.target.value)}
                placeholder="Tags (comma-separated)"
                className="w-full px-4 py-2.5 rounded-lg bg-gray-50 border border-gray-200 text-sm text-gray-900 placeholder:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

              {uploadError && <p className="text-sm text-red-600">{uploadError}</p>}

              <div className="flex flex-col-reverse sm:flex-row gap-3 justify-end">
                <button
                  onClick={() => {
                    setShowUpload(false);
                    resetUploadForm();
                  }}
                  className="w-full sm:w-auto px-4 py-2.5 min-h-[44px] rounded-lg text-sm font-medium bg-gray-100 text-gray-600 hover:text-gray-900 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpload}
                  disabled={uploading}
                  className="w-full sm:w-auto px-6 py-2.5 min-h-[44px] rounded-lg text-sm font-medium bg-gradient-to-r from-blue-600 to-blue-700 text-white hover:opacity-90 transition-all shadow-md disabled:opacity-60"
                >
                  {uploading ? 'Uploading...' : 'Upload'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Image Modal */}
      <AnimatePresence>
        {editingImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-gray-900/40"
            onClick={resetEditForm}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-white rounded-t-2xl sm:rounded-2xl shadow-lg border border-gray-200 p-5 sm:p-6 space-y-5 max-h-[92vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-gray-900">Edit Image</h2>
                <button
                  onClick={resetEditForm}
                  className="text-gray-600 hover:text-gray-900 p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <input
                ref={editFileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => handleEditFileChange(e.target.files?.[0] ?? null)}
                className="hidden"
              />

              {/* Current/Preview Image */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">Image</label>
                <div className="relative rounded-xl overflow-hidden border border-gray-200">
                  <div className="aspect-video bg-gray-100">
                    <img
                      src={editPreviewUrl || editingImage.imageURL}
                      alt={editingImage.title}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => editFileInputRef.current?.click()}
                    className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 hover:opacity-100 transition-opacity"
                  >
                    <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/90 text-sm font-medium text-gray-900">
                      <Upload className="w-4 h-4" />
                      Change Image
                    </div>
                  </button>
                </div>
                {editFile && (
                  <p className="text-xs text-green-600">New image selected: {editFile.name}</p>
                )}
                <p className="text-xs text-gray-500">Click the image to replace it. PNG, JPG, WEBP up to 10MB</p>
              </div>

              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">Title</label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="Image title"
                  className="w-full px-4 py-2.5 rounded-lg bg-gray-50 border border-gray-200 text-sm text-gray-900 placeholder:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">Category</label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg bg-gray-50 border border-gray-200 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">Tags</label>
                <input
                  type="text"
                  value={editTags}
                  onChange={(e) => setEditTags(e.target.value)}
                  placeholder="Tags (comma-separated)"
                  className="w-full px-4 py-2.5 rounded-lg bg-gray-50 border border-gray-200 text-sm text-gray-900 placeholder:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {editError && <p className="text-sm text-red-600">{editError}</p>}

              <div className="flex flex-col-reverse sm:flex-row gap-3 justify-end">
                <button
                  onClick={resetEditForm}
                  className="w-full sm:w-auto px-4 py-2.5 min-h-[44px] rounded-lg text-sm font-medium bg-gray-100 text-gray-600 hover:text-gray-900 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdate}
                  disabled={editing}
                  className="w-full sm:w-auto px-6 py-2.5 min-h-[44px] rounded-lg text-sm font-medium bg-gradient-to-r from-blue-600 to-blue-700 text-white hover:opacity-90 transition-all shadow-md disabled:opacity-60"
                >
                  {editing ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-gray-900/50"
            onClick={() => setSelectedImage(null)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-white rounded-t-2xl sm:rounded-2xl shadow-lg border border-gray-200 overflow-hidden max-h-[92vh] overflow-y-auto"
            >
              <div className="aspect-video bg-black">
                <img src={selectedImage.imageURL} alt={selectedImage.title} className="w-full h-full object-contain" />
              </div>
              <div className="p-4 sm:p-6 space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">{selectedImage.title}</h2>
                    <p className="text-sm text-gray-600 mt-1">Uploaded by {selectedImage.uploaderName}</p>
                  </div>
                  <button onClick={() => setSelectedImage(null)} className="text-gray-600 hover:text-gray-900 p-1">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-blue-100 text-blue-600">{selectedImage.category}</span>
                  {selectedImage.tags.map((tag) => (
                    <span key={tag} className="px-2.5 py-1 rounded-md text-xs font-medium bg-gray-100 text-gray-600">{tag}</span>
                  ))}
                  {selectedImage.isApproved ? (
                    <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-green-100 text-green-600">Approved</span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-yellow-100 text-yellow-600">Pending</span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600">Date</p>
                    <p className="font-medium text-gray-900">{new Date(selectedImage.date).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Size</p>
                    <p className="font-medium text-gray-900">{(selectedImage.fileSize / 1048576).toFixed(1)} MB</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Dimensions</p>
                    <p className="font-medium text-gray-900">{selectedImage.dimensions.width}x{selectedImage.dimensions.height}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default GalleryManagement;

import React, { useState } from 'react';
import { Upload, Search, Grid3X3, Trash2, Tag, CheckCircle, X, ImageIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGallery } from '@/hooks/useGallery';
import type { GalleryImage } from '@/types/media';

const CATEGORIES = ['All', 'Events', 'Sports', 'General', 'Media Club'];

const GRADIENTS = [
  'from-blue-400 to-blue-600',
  'from-yellow-400 to-orange-500',
  'from-green-400 to-emerald-600',
  'from-purple-400 to-purple-600',
  'from-sky-400 to-blue-600',
  'from-orange-400 to-red-600',
];

const GalleryManagement: React.FC = () => {
  const [showUpload, setShowUpload] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedImage, setSelectedImage] = useState<GalleryImage | null>(null);

  const { images, pagination, deleteImages } = useGallery({
    category: activeCategory,
    search: searchQuery,
  });

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleBulkDelete = async () => {
    if (window.confirm(`Delete ${selectedIds.length} image(s)?`)) {
      await deleteImages(selectedIds);
      setSelectedIds([]);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">Gallery Management</h1>
          <p className="text-gray-600 mt-1">Manage your media club's image collection</p>
        </div>
        <button
          onClick={() => setShowUpload(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-blue-600 to-blue-700 text-white text-sm font-medium hover:opacity-90 transition-all shadow-md"
        >
          <Upload className="w-4 h-4" /> Upload Images
        </button>
      </div>

      {/* Search & Filter */}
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
        <div className="flex gap-1.5 flex-wrap">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => { setActiveCategory(cat); pagination.setPage(1); }}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-all ${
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

      {/* Bulk Actions */}
      <AnimatePresence>
        {selectedIds.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-center gap-3 px-4 py-3 rounded-lg bg-blue-50 border border-blue-200"
          >
            <span className="text-sm font-medium text-gray-900">{selectedIds.length} selected</span>
            <button
              onClick={handleBulkDelete}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-red-100 text-red-600 hover:bg-red-200 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
            <button className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-yellow-100 text-yellow-700 hover:bg-yellow-200 transition-colors">
              <Tag className="w-3.5 h-3.5" /> Tag
            </button>
            <button
              onClick={() => setSelectedIds([])}
              className="ml-auto text-xs text-gray-600 hover:text-gray-900"
            >
              Clear
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Gallery Grid */}
      {images.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
            <ImageIcon className="w-8 h-8 text-gray-600" />
          </div>
          <h3 className="font-semibold text-gray-900">No images found</h3>
          <p className="text-sm text-gray-600 mt-1">Try adjusting your search or filters</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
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
                {/* Image Placeholder */}
                <div
                  onClick={() => setSelectedImage(img)}
                  className={`aspect-[4/3] bg-gradient-to-br ${GRADIENTS[img.id % GRADIENTS.length]} flex items-center justify-center`}
                >
                  <Grid3X3 className="w-8 h-8 text-white/40" />
                  <div className="absolute inset-0 bg-gray-900/0 group-hover:bg-gray-900/10 transition-colors" />
                </div>

                {/* Checkbox */}
                <button
                  onClick={(e) => { e.stopPropagation(); toggleSelect(img.id); }}
                  className={`absolute top-2.5 left-2.5 w-6 h-6 rounded-md border-2 flex items-center justify-center transition-all ${
                    isSelected
                      ? 'bg-blue-600 border-blue-600'
                      : 'border-white/60 bg-gray-900/10 opacity-0 group-hover:opacity-100'
                  }`}
                >
                  {isSelected && <CheckCircle className="w-4 h-4 text-white" />}
                </button>

                {/* Approval Badge */}
                {!img.isApproved && (
                  <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-yellow-500/90 text-white">
                    Pending
                  </span>
                )}

                {/* Info */}
                <div className="p-3">
                  <h3 className="text-sm font-medium text-gray-900 truncate">{img.title}</h3>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="text-xs text-gray-600">{img.category}</span>
                    <span className="text-xs text-gray-600">{new Date(img.date).toLocaleDateString()}</span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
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

      {/* Upload Modal */}
      <AnimatePresence>
        {showUpload && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/40"
            onClick={() => setShowUpload(false)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-white rounded-2xl shadow-lg border border-gray-200 p-6 space-y-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-gray-900">Upload Images</h2>
                <button onClick={() => setShowUpload(false)} className="text-gray-600 hover:text-gray-900">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="border-2 border-dashed border-gray-200 rounded-xl p-10 text-center hover:border-blue-400 transition-colors cursor-pointer">
                <Upload className="w-10 h-10 mx-auto text-gray-600 mb-3" />
                <p className="text-sm text-gray-600">Drag & drop images here, or click to browse</p>
                <p className="text-xs text-gray-500 mt-1">PNG, JPG, WEBP up to 10MB</p>
              </div>
              <input
                type="text"
                placeholder="Image title"
                className="w-full px-4 py-2.5 rounded-lg bg-gray-50 border border-gray-200 text-sm text-gray-900 placeholder:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <select className="w-full px-4 py-2.5 rounded-lg bg-gray-50 border border-gray-200 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500">
                {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Tags (comma-separated)"
                className="w-full px-4 py-2.5 rounded-lg bg-gray-50 border border-gray-200 text-sm text-gray-900 placeholder:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => setShowUpload(false)}
                  className="px-4 py-2.5 rounded-lg text-sm font-medium bg-gray-100 text-gray-600 hover:text-gray-900 transition-colors"
                >
                  Cancel
                </button>
                <button className="px-6 py-2.5 rounded-lg text-sm font-medium bg-gradient-to-r from-blue-600 to-blue-700 text-white hover:opacity-90 transition-all shadow-md">
                  Upload
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Image Detail Modal */}
      <AnimatePresence>
        {selectedImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50"
            onClick={() => setSelectedImage(null)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden"
            >
              <div className={`aspect-video bg-gradient-to-br ${GRADIENTS[selectedImage.id % GRADIENTS.length]} flex items-center justify-center`}>
                <Grid3X3 className="w-16 h-16 text-white/30" />
              </div>
              <div className="p-6 space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">{selectedImage.title}</h2>
                    <p className="text-sm text-gray-600 mt-1">Uploaded by {selectedImage.uploaderName}</p>
                  </div>
                  <button onClick={() => setSelectedImage(null)} className="text-gray-600 hover:text-gray-900">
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
                <div className="grid grid-cols-3 gap-4 text-sm">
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
                    <p className="font-medium text-gray-900">{selectedImage.dimensions.width}×{selectedImage.dimensions.height}</p>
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

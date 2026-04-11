import React, { useEffect, useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, 
  Trash2, 
  Download, 
  Eye, 
  Calendar, 
  Search, 
  Filter, 
  Plus,
  Loader2,
  ChevronLeft,
  Share2,
  ExternalLink,
  LayoutGrid,
  List,
  SlidersHorizontal,
  Clock,
  Image as ImageIcon,
  Copy,
  X,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  CloudOff,
  Send,
  Pencil,
  Upload,
  ImagePlus,
  ChevronDown,
  FileImage
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

interface PosterHistoryItem {
  id: number;
  prompt: string;
  template: string;
  style: string;
  imageUrl: string | null;
  createdAt: string;
}

const AIPosterManagement: React.FC = () => {
  const navigate = useNavigate();
  const [posters, setPosters] = useState<PosterHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPoster, setSelectedPoster] = useState<PosterHistoryItem | null>(null);
  const [fullPosterHtml, setFullPosterHtml] = useState<string | null>(null);
  const [fetchingFull, setFetchingFull] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filterStyle, setFilterStyle] = useState<string>('all');
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  /* Upload form state */
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadPreview, setUploadPreview] = useState<string | null>(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadTemplate, setUploadTemplate] = useState('External Upload');
  const [dragOver, setDragOver] = useState(false);
  const uploadInputRef = useRef<HTMLInputElement>(null);

  const TEMPLATE_OPTIONS = [
    'External Upload',
    'Match Announcement', 'Tournament Registration', 'Team Tryouts', 'Victory Celebration',
    'Party Invitation', 'Festival Poster', 'Concert Announcement', 'Networking Event',
    'Study Room Reminders', 'Venue Availability', 'Campus Tour Registration',
    'Seminar Invitation', 'Workshop Registration', 'Guest Lecture', 'Research Symposium',
    'Club Recruitment', 'Photography Contest', 'Charity Drive', 'Gaming Tournament',
    'Cultural Night Invite', 'Food Festival Registration', 'Art Exhibition', 'Traditional Dance',
  ];

  useEffect(() => {
    fetchHistory();
  }, []);

  // Auto-dismiss toast
  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch('/api/design/history', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const result = await response.json();
        setPosters(result.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch poster history:', error);
      setToastMessage({ text: 'Failed to load poster history', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    setDeleting(true);
    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch(`/api/design/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        setPosters(prev => prev.filter(p => p.id !== id));
        setDeleteConfirm(null);
        setToastMessage({ text: 'Design deleted successfully', type: 'success' });
        if (selectedPoster?.id === id) {
          setSelectedPoster(null);
          setFullPosterHtml(null);
        }
      } else {
        setToastMessage({ text: 'Failed to delete design', type: 'error' });
      }
    } catch (error) {
      console.error('Error deleting design:', error);
      setToastMessage({ text: 'Error deleting design', type: 'error' });
    } finally {
      setDeleting(false);
    }
  };

  const fetchFullDesign = async (id: number) => {
    setFetchingFull(true);
    setFullPosterHtml(null);
    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch(`/api/design/${id}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const result = await response.json();
        const designData = result.data.design;
        const htmlElement = designData.elements?.find((e: any) =>
          e.type === 'html'
          || e.id === 'root-html'
          || (typeof e?.properties?.content === 'string' && e.properties.content.includes('<'))
        );
        setFullPosterHtml(htmlElement?.properties?.content || null);
      }
    } catch (error) {
      console.error('Failed to fetch full design:', error);
    } finally {
      setFetchingFull(false);
    }
  };

  const handlePreview = (poster: PosterHistoryItem) => {
    setSelectedPoster(poster);
    fetchFullDesign(poster.id);
  };

  const handleCopyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    setToastMessage({ text: 'Image URL copied to clipboard!', type: 'success' });
  };

  /* External upload helpers */
  const handleFileSelect = useCallback((file: File) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setToastMessage({ text: 'Only JPG, PNG, or WEBP images are allowed', type: 'error' });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setToastMessage({ text: 'Image must be under 10 MB', type: 'error' });
      return;
    }
    setUploadFile(file);
    setUploadTitle(file.name.replace(/\.[^.]+$/, ''));
    const reader = new FileReader();
    reader.onload = () => setUploadPreview(reader.result as string);
    reader.readAsDataURL(file);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file);
  }, [handleFileSelect]);

  const clearUpload = () => {
    setUploadFile(null);
    setUploadPreview(null);
    setUploadTitle('');
    setUploadTemplate('External Upload');
    if (uploadInputRef.current) uploadInputRef.current.value = '';
  };

  const handleExternalUpload = async () => {
    if (!uploadFile || !uploadPreview) return;
    if (!uploadTitle.trim()) {
      setToastMessage({ text: 'Please enter a title for the poster', type: 'error' });
      return;
    }
    setUploading(true);
    try {
      const token = localStorage.getItem('accessToken');
      const res = await fetch('/api/design/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          design: { template: 'blank', width: 800, height: 1100, background: { type: 'solid', value: '#ffffff' }, elements: [] },
          prompt: uploadTitle.trim(),
          template: uploadTemplate,
          style: 'Custom',
          imageBase64: uploadPreview,
        }),
      });
      if (res.ok) {
        setToastMessage({ text: 'Poster uploaded successfully!', type: 'success' });
        clearUpload();
        setShowUploadForm(false);
        await fetchHistory();
      } else {
        setToastMessage({ text: 'Upload failed. Please try again.', type: 'error' });
      }
    } catch {
      setToastMessage({ text: 'Upload failed. Please try again.', type: 'error' });
    } finally {
      setUploading(false);
    }
  };

  // Get unique styles for filter
  const uniqueStyles = Array.from(new Set(posters.map(p => p.style))).filter(Boolean);

  const filteredPosters = posters.filter(p => {
    const matchesSearch = p.prompt.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.template.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterStyle === 'all' || p.style === filterStyle;
    return matchesSearch && matchesFilter;
  });

  // Stats
  const totalDesigns = posters.length;
  const withImages = posters.filter(p => p.imageUrl).length;
  const recentCount = posters.filter(p => {
    const created = new Date(p.createdAt);
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    return created > weekAgo;
  }).length;

  return (
    <div className="space-y-6 overflow-x-hidden">
      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: -20, x: '-50%' }}
            className="fixed top-6 left-1/2 z-[300] max-w-md"
          >
            <div className={`flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl border backdrop-blur-md ${
              toastMessage.type === 'success'
                ? 'bg-emerald-50/95 border-emerald-200 text-emerald-800'
                : 'bg-red-50/95 border-red-200 text-red-800'
            }`}>
              {toastMessage.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0" />
              )}
              <p className="text-sm font-bold">{toastMessage.text}</p>
              <button onClick={() => setToastMessage(null)} className="p-1 hover:bg-black/5 rounded-lg transition-colors ml-2">
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header section */}
      <motion.div 
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 via-purple-600 to-indigo-700 flex items-center justify-center shadow-lg shadow-purple-500/25">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-gray-900 tracking-tight">
              Design Vault
            </h1>
            <p className="text-gray-500 text-sm font-medium">Browse and manage all your AI-generated poster designs</p>
          </div>
        </div>
        
        <div className="flex gap-2 flex-wrap w-full sm:w-auto">
          <button
            onClick={fetchHistory}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-white border border-gray-200 text-gray-600 font-bold rounded-xl shadow-sm hover:shadow-md hover:border-gray-300 transition-all text-sm"
          >
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
          <button
            onClick={() => { setShowUploadForm(v => !v); if (!showUploadForm) clearUpload(); }}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] font-bold rounded-xl shadow-sm hover:shadow-md transition-all text-sm ${
              showUploadForm
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-700'
                : 'bg-white border border-gray-200 text-gray-600 hover:border-emerald-300 hover:text-emerald-600'
            }`}
          >
            <Upload className="w-4 h-4" /> Upload
          </button>
          <Link 
            to="/media/ai-poster"
            className="flex items-center justify-center gap-2 px-6 py-2.5 min-h-[44px] bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-bold rounded-xl shadow-lg shadow-indigo-500/20 hover:opacity-90 transition-all active:scale-95"
          >
            <Plus className="w-4 h-4" />
            Create New
          </Link>
        </div>
      </motion.div>

      {/* Stats bar */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-2 md:grid-cols-4 gap-4"
      >
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all group">
          <div className="flex items-center justify-between mb-2">
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Total Designs</p>
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-sm">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
          </div>
          <h3 className="text-3xl font-black text-gray-900">{totalDesigns}</h3>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all group">
          <div className="flex items-center justify-between mb-2">
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">With Images</p>
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-sm">
              <ImageIcon className="w-4 h-4 text-white" />
            </div>
          </div>
          <h3 className="text-3xl font-black text-gray-900">{withImages}</h3>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all group">
          <div className="flex items-center justify-between mb-2">
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">This Week</p>
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-sm">
              <Clock className="w-4 h-4 text-white" />
            </div>
          </div>
          <h3 className="text-3xl font-black text-gray-900">{recentCount}</h3>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all group">
          <div className="flex items-center justify-between mb-2">
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Storage</p>
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center shadow-sm">
              <Download className="w-4 h-4 text-white" />
            </div>
          </div>
          <h3 className="text-lg font-black text-gray-900">Cloudinary</h3>
        </div>
      </motion.div>

      {/* Search and filter bar */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex flex-col sm:flex-row gap-3"
      >
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by prompt, type, or style..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-gray-50 border border-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400 transition-all font-medium"
          />
          {searchTerm && (
            <button 
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg hover:bg-gray-200 transition-colors"
            >
              <X className="w-3 h-3 text-gray-400" />
            </button>
          )}
        </div>
        <div className="flex gap-2 flex-wrap sm:flex-nowrap">
          {/* Style Filter */}
          <div className="relative">
            <select
              value={filterStyle}
              onChange={(e) => setFilterStyle(e.target.value)}
              className="px-4 py-2.5 min-h-[44px] rounded-xl bg-gray-50 border border-gray-100 text-sm font-bold text-gray-600 appearance-none pr-10 focus:outline-none focus:ring-2 focus:ring-purple-400"
            >
              <option value="all">All Styles</option>
              {uniqueStyles.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <SlidersHorizontal className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          </div>
          {/* View Toggle */}
          <div className="flex bg-gray-50 rounded-xl border border-gray-100 p-0.5">
            <button
              onClick={() => setViewMode('grid')}
              className={`px-3 py-2 rounded-lg transition-all ${viewMode === 'grid' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-400 hover:text-gray-600'}`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-2 rounded-lg transition-all ${viewMode === 'list' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-400 hover:text-gray-600'}`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.div>

      {/* External Upload Form */}
      <AnimatePresence>
        {showUploadForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="bg-white rounded-[28px] border-2 border-dashed border-emerald-200 shadow-sm overflow-hidden">
              <div className="px-5 sm:px-8 py-5 bg-gradient-to-r from-emerald-50/50 to-teal-50/50 border-b border-emerald-100/50 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                    <ImagePlus className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-gray-900 tracking-tight">Upload External Poster</h3>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">JPG, PNG, or WEBP &bull; Max 10 MB</p>
                  </div>
                </div>
                <button
                  onClick={() => { setShowUploadForm(false); clearUpload(); }}
                  className="p-2 rounded-xl bg-gray-100 text-gray-400 hover:text-gray-600 hover:bg-gray-200 transition-all"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 sm:p-8">
                <div className="flex flex-col lg:flex-row gap-6">
                  {/* Drop Zone / Preview */}
                  <div className="lg:w-1/3">
                    {uploadPreview ? (
                      <div className="relative group">
                        <div className="aspect-[3/4] rounded-2xl overflow-hidden border border-gray-200 shadow-md bg-gray-50">
                          <img src={uploadPreview} alt="Preview" className="w-full h-full object-cover" />
                        </div>
                        <button
                          onClick={clearUpload}
                          className="absolute top-2 right-2 p-2 rounded-xl bg-red-500 text-white shadow-lg opacity-0 group-hover:opacity-100 transition-all hover:bg-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <div className="mt-3 text-center">
                          <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest flex items-center justify-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Image Ready
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div
                        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                        onDragLeave={() => setDragOver(false)}
                        onDrop={handleDrop}
                        onClick={() => uploadInputRef.current?.click()}
                        className={`aspect-[3/4] rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-4 cursor-pointer transition-all ${
                          dragOver
                            ? 'border-emerald-400 bg-emerald-50 scale-[1.02]'
                            : 'border-gray-200 bg-gray-50 hover:border-emerald-300 hover:bg-emerald-50/50'
                        }`}
                      >
                        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-all ${
                          dragOver ? 'bg-emerald-100 shadow-lg' : 'bg-white shadow-md'
                        }`}>
                          <FileImage className={`w-7 h-7 ${dragOver ? 'text-emerald-500' : 'text-gray-300'}`} />
                        </div>
                        <div className="text-center px-4">
                          <p className="text-sm font-black text-gray-700">
                            {dragOver ? 'Drop it here!' : 'Drop image here'}
                          </p>
                          <p className="text-[10px] font-bold text-gray-400 mt-1 uppercase tracking-wider">
                            or click to browse files
                          </p>
                        </div>
                      </div>
                    )}
                    <input
                      ref={uploadInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileSelect(f); }}
                    />
                  </div>

                  {/* Form Fields */}
                  <div className="flex-1 flex flex-col gap-5">
                    {/* Title */}
                    <div>
                      <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">Poster Title / Description</label>
                      <input
                        type="text"
                        placeholder="e.g., Annual Sports Day Banner 2026"
                        value={uploadTitle}
                        onChange={(e) => setUploadTitle(e.target.value)}
                        maxLength={500}
                        className="w-full px-5 py-3.5 rounded-2xl bg-gray-50 border border-gray-100 text-sm font-bold text-gray-900 placeholder:text-gray-300 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-300 transition-all"
                      />
                      <p className="text-[9px] font-bold text-gray-300 mt-1.5 text-right">{uploadTitle.length}/500</p>
                    </div>

                    {/* Template Category */}
                    <div>
                      <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">Template Category</label>
                      <div className="relative">
                        <select
                          value={uploadTemplate}
                          onChange={(e) => setUploadTemplate(e.target.value)}
                          className="w-full px-5 py-3.5 rounded-2xl bg-gray-50 border border-gray-100 text-sm font-bold text-gray-900 appearance-none pr-12 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-300 transition-all"
                        >
                          {TEMPLATE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                        </select>
                        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                      </div>
                    </div>

                    {/* Upload Button */}
                    <div className="mt-auto pt-2">
                      <button
                        onClick={handleExternalUpload}
                        disabled={!uploadFile || !uploadTitle.trim() || uploading}
                        className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-black text-sm uppercase tracking-wider shadow-lg shadow-emerald-500/20 hover:shadow-xl hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:shadow-lg flex items-center justify-center gap-2.5"
                      >
                        {uploading ? (
                          <><Loader2 className="w-4 h-4 animate-spin" /> Uploading...</>
                        ) : (
                          <><Upload className="w-4 h-4" /> Upload &amp; Save to Vault</>
                        )}
                      </button>
                      {!uploadFile && (
                        <p className="text-[9px] font-bold text-gray-300 text-center mt-2 uppercase tracking-wider">
                          Select an image to enable upload
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Results count */}
      {searchTerm && (
        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest px-1">
          {filteredPosters.length} result{filteredPosters.length !== 1 ? 's' : ''} found
        </p>
      )}

      {/* Posters Grid / List */}
      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div 
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center py-24"
          >
            <div className="relative w-24 h-24 mb-6">
              <div className="absolute inset-0 rounded-full border-4 border-gray-100" />
              <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-purple-500 animate-spin" />
              <div className="absolute inset-3 rounded-full border-4 border-transparent border-t-indigo-400 animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }} />
              <div className="absolute inset-0 flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-purple-500" />
              </div>
            </div>
            <p className="text-sm font-black text-gray-400 uppercase tracking-widest">Loading design vault...</p>
          </motion.div>
        ) : filteredPosters.length === 0 ? (
          <motion.div 
             key="empty"
             initial={{ opacity: 0 }}
             animate={{ opacity: 1 }}
             className="flex flex-col items-center justify-center py-24 bg-gradient-to-b from-gray-50 to-white rounded-[40px] border-2 border-dashed border-gray-200"
          >
            <div className="w-20 h-20 rounded-[28px] bg-white shadow-xl flex items-center justify-center mb-6 ring-8 ring-gray-50">
              {searchTerm ? (
                <Search className="w-8 h-8 text-gray-300" />
              ) : (
                <Sparkles className="w-8 h-8 text-gray-300" />
              )}
            </div>
            <h3 className="text-xl font-black text-gray-900 tracking-tight">
              {searchTerm ? 'No Matches Found' : 'No Designs Yet'}
            </h3>
            <p className="text-gray-500 text-sm mb-8 max-w-sm text-center font-medium mt-2">
              {searchTerm 
                ? `No designs match "${searchTerm}". Try different keywords.`
                : "You haven't saved any AI-generated posters yet. Let's create your first masterpiece!"}
            </p>
            {!searchTerm && (
              <Link 
                to="/media/ai-poster"
                className="px-8 py-3.5 bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-black rounded-2xl shadow-lg shadow-indigo-500/20 hover:opacity-90 transition-all active:scale-95 flex items-center gap-2"
              >
                <Plus className="w-4 h-4" /> Create First Poster
              </Link>
            )}
          </motion.div>
        ) : viewMode === 'grid' ? (
          <motion.div 
            key="grid"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6"
          >
            {filteredPosters.map((poster, idx) => (
              <motion.div
                key={poster.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
                className="group bg-white rounded-[28px] border border-gray-100 shadow-sm hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 overflow-hidden flex flex-col"
              >
                {/* Image Container */}
                <div className="relative aspect-[3/4] overflow-hidden bg-gradient-to-br from-gray-100 to-gray-50">
                  {poster.imageUrl ? (
                    <img src={poster.imageUrl} alt={poster.template} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-3">
                       <div className="w-14 h-14 rounded-2xl bg-white shadow-sm flex items-center justify-center">
                         <CloudOff className="w-6 h-6 text-gray-300" />
                       </div>
                       <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest text-center px-4">No Preview<br/>HTML Only</span>
                    </div>
                  )}
                  
                  {/* Hover Actions Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300 flex flex-col justify-end p-5">
                    <div className="flex gap-2 mb-3">
                      <button 
                        onClick={() => handlePreview(poster)}
                        className="flex-1 py-2.5 bg-white text-gray-900 rounded-xl text-xs font-black uppercase tracking-wider hover:bg-gray-100 transition-all flex items-center justify-center gap-1.5 shadow-lg"
                      >
                        <Eye className="w-3.5 h-3.5" /> Preview
                      </button>
                      {poster.imageUrl && (
                        <a 
                          href={poster.imageUrl} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="p-2.5 bg-white/20 backdrop-blur text-white rounded-xl hover:bg-white/30 transition-all"
                          title="Open original"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                    {poster.imageUrl && (
                      <button
                        onClick={() => handleCopyUrl(poster.imageUrl!)}
                        className="w-full py-2 bg-white/10 backdrop-blur text-white/80 rounded-lg text-[10px] font-bold uppercase tracking-wider hover:bg-white/20 transition-all flex items-center justify-center gap-1.5"
                      >
                        <Copy className="w-3 h-3" /> Copy Image URL
                      </button>
                    )}
                  </div>

                  {/* Status Badge */}
                  <div className="absolute top-3 right-3">
                    {poster.imageUrl ? (
                      <span className="px-2 py-1 rounded-lg bg-emerald-500/90 backdrop-blur text-white text-[8px] font-black uppercase tracking-widest shadow-lg flex items-center gap-1">
                        <CheckCircle2 className="w-2.5 h-2.5" /> Cloud
                      </span>
                    ) : (
                      <span className="px-2 py-1 rounded-lg bg-amber-500/90 backdrop-blur text-white text-[8px] font-black uppercase tracking-widest shadow-lg">
                        HTML
                      </span>
                    )}
                  </div>
                </div>

                {/* Content Info */}
                <div className="p-3 sm:p-5 flex-1 flex flex-col">
                  <div className="flex items-center gap-1.5 sm:gap-2 mb-2 sm:mb-3 flex-wrap">
                    <span className="px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg bg-purple-50 text-purple-600 text-[8px] sm:text-[10px] font-black uppercase tracking-widest border border-purple-100">
                      {poster.template}
                    </span>
                    <span className="px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg bg-gray-50 text-gray-500 text-[8px] sm:text-[10px] font-black uppercase tracking-widest border border-gray-100 hidden sm:inline-block">
                      {poster.style}
                    </span>
                  </div>
                  
                  <h4 className="text-xs sm:text-sm font-bold text-gray-900 line-clamp-2 mb-3 sm:mb-4 flex-1 leading-snug">
                    {poster.prompt}
                  </h4>

                  <div className="flex items-center justify-between pt-2 sm:pt-3 border-t border-gray-50">
                    <div className="flex items-center gap-1.5 text-gray-400">
                      <Calendar className="w-3 h-3" />
                      <span className="text-[9px] sm:text-[10px] font-bold">{new Date(poster.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => navigate(`/media/ai-poster?editId=${poster.id}`)}
                        className="p-2 text-gray-300 hover:text-violet-500 hover:bg-violet-50 rounded-xl transition-all"
                        title="Edit in studio"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => navigate(`/media/ai-poster-publish?publishId=${poster.id}`)}
                        className="p-2 text-gray-300 hover:text-indigo-500 hover:bg-indigo-50 rounded-xl transition-all"
                        title="Publish poster"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                      <button 
                        onClick={() => setDeleteConfirm(poster.id)}
                        className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                        title="Delete design"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        ) : (
          /* List View */
          <motion.div 
            key="list"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden"
          >
            <div className="md:hidden divide-y divide-gray-100">
              {filteredPosters.map((poster, idx) => (
                <motion.div
                  key={poster.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.03 }}
                  className="px-4 py-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-16 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0 border border-gray-200">
                      {poster.imageUrl ? (
                        <img src={poster.imageUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <CloudOff className="w-4 h-4 text-gray-300" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-gray-900 line-clamp-2">{poster.prompt}</p>
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        <span className="text-[10px] font-bold text-purple-600 bg-purple-50 px-2 py-1 rounded-lg border border-purple-100">
                          {poster.template}
                        </span>
                        <span className="text-[10px] font-bold text-gray-600">{poster.style}</span>
                        <span className="text-[10px] font-bold text-gray-400">
                          {new Date(poster.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button onClick={() => handlePreview(poster)} className="p-2 min-h-[36px] min-w-[36px] text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all" title="Preview">
                        <Eye className="w-4 h-4" />
                      </button>
                      <button onClick={() => setDeleteConfirm(poster.id)} className="p-2 min-h-[36px] min-w-[36px] text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all" title="Delete">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            <div className="hidden md:block">
              <div className="grid grid-cols-[1fr_120px_120px_120px_100px] gap-4 px-6 py-3 border-b border-gray-100 bg-gray-50/50">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Design</span>
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Template</span>
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Style</span>
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Date</span>
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Actions</span>
              </div>
              {filteredPosters.map((poster, idx) => (
                <motion.div
                  key={poster.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.03 }}
                  className="grid grid-cols-[1fr_120px_120px_120px_100px] gap-4 px-6 py-4 border-b border-gray-50 hover:bg-gray-50/50 transition-colors items-center group"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-12 h-16 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0 border border-gray-200">
                      {poster.imageUrl ? (
                        <img src={poster.imageUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <CloudOff className="w-4 h-4 text-gray-300" />
                        </div>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-gray-900 truncate">{poster.prompt}</p>
                  </div>
                  <span className="text-xs font-bold text-purple-600 bg-purple-50 px-2 py-1 rounded-lg border border-purple-100 text-center truncate">
                    {poster.template}
                  </span>
                  <span className="text-xs font-bold text-gray-600">
                    {poster.style}
                  </span>
                  <span className="text-xs font-bold text-gray-400">
                    {new Date(poster.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </span>
                  <div className="flex items-center justify-end gap-1">
                    <button onClick={() => handlePreview(poster)} className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all" title="Preview">
                      <Eye className="w-4 h-4" />
                    </button>
                    <button onClick={() => setDeleteConfirm(poster.id)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all" title="Delete">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteConfirm !== null && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !deleting && setDeleteConfirm(null)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-[32px] shadow-2xl overflow-hidden"
            >
              <div className="p-8 text-center">
                <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-5 ring-8 ring-red-50/50">
                  <Trash2 className="w-7 h-7 text-red-500" />
                </div>
                <h3 className="text-xl font-black text-gray-900 tracking-tight mb-2">Delete Design?</h3>
                <p className="text-gray-500 text-sm font-medium max-w-xs mx-auto">
                  This action cannot be undone. The design will be permanently removed from the database.
                </p>
              </div>
              <div className="px-8 pb-8 flex gap-3">
                <button
                  onClick={() => setDeleteConfirm(null)}
                  disabled={deleting}
                  className="flex-1 py-3.5 rounded-2xl bg-gray-100 text-gray-700 font-bold hover:bg-gray-200 transition-all disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDelete(deleteConfirm)}
                  disabled={deleting}
                  className="flex-1 py-3.5 rounded-2xl bg-gradient-to-r from-red-500 to-rose-600 text-white font-black shadow-lg shadow-red-500/20 hover:opacity-90 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                  {deleting ? 'Deleting...' : 'Delete Forever'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Premium Preview Modal */}
      <AnimatePresence>
        {selectedPoster && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => { setSelectedPoster(null); setFullPosterHtml(null); }}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="relative w-full max-w-5xl bg-white rounded-2xl sm:rounded-[40px] shadow-2xl overflow-hidden flex flex-col md:flex-row max-h-[90vh]"
            >
              {/* Close button */}
              <button 
                onClick={() => { setSelectedPoster(null); setFullPosterHtml(null); }}
                className="absolute top-6 right-6 z-10 p-2.5 rounded-full bg-black/10 text-black hover:bg-black/20 backdrop-blur-md transition-all"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Poster Preview Side */}
              <div className="flex-1 bg-gradient-to-br from-gray-50 to-gray-100 p-4 sm:p-6 md:p-12 flex items-center justify-center overflow-auto min-h-[250px] sm:min-h-[400px]">
                {fetchingFull ? (
                  <div className="flex flex-col items-center">
                    <div className="relative w-16 h-16 mb-4">
                      <div className="absolute inset-0 rounded-full border-4 border-gray-200" />
                      <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-purple-500 animate-spin" />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Sparkles className="w-5 h-5 text-purple-500" />
                      </div>
                    </div>
                    <p className="text-gray-400 text-xs font-black uppercase tracking-widest">Hydrating Design...</p>
                  </div>
                ) : fullPosterHtml ? (
                  <div className="bg-white shadow-2xl rounded-2xl overflow-hidden w-full h-full max-w-[500px] aspect-[3/4.5] ring-1 ring-black/5">
                    <iframe 
                      srcDoc={`<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:0;padding:0;background:transparent;}</style></head><body>${fullPosterHtml}</body></html>`}
                      className="w-full h-full border-0"
                      title="Design Mirror"
                    />
                  </div>
                ) : (
                  <div className="flex flex-col items-center text-center">
                    {selectedPoster.imageUrl ? (
                      <img src={selectedPoster.imageUrl} className="max-h-[500px] rounded-2xl shadow-lg" alt="Poster preview" />
                    ) : (
                      <>
                        <div className="w-16 h-16 rounded-2xl bg-white shadow-md flex items-center justify-center mb-4">
                          <CloudOff className="w-7 h-7 text-gray-300" />
                        </div>
                        <p className="text-gray-400 font-bold">Design layout unavailable</p>
                        <p className="text-xs text-gray-300 mt-1">HTML data may not have been saved</p>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Info Side */}
              <div className="w-full md:w-[380px] p-5 sm:p-8 md:p-10 flex flex-col border-t md:border-t-0 md:border-l border-gray-100 bg-white overflow-y-auto">
                <div className="mb-8">
                   <div className="flex items-center gap-3 mb-6">
                     <div className="p-2.5 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 shadow-lg shadow-purple-500/20">
                        <Sparkles className="w-5 h-5 text-white" />
                     </div>
                     <h3 className="text-xl font-black text-gray-900 tracking-tight">Design Details</h3>
                   </div>
                   
                   <div className="space-y-0">
                      <div className="flex justify-between items-center py-4 border-b border-gray-50">
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Template</span>
                        <span className="text-xs font-black text-purple-600 bg-purple-50 px-3 py-1.5 rounded-lg border border-purple-100">{selectedPoster.template}</span>
                      </div>
                      <div className="flex justify-between items-center py-4 border-b border-gray-50">
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Style</span>
                        <span className="text-xs font-black text-gray-700">{selectedPoster.style}</span>
                      </div>
                      <div className="flex justify-between items-center py-4 border-b border-gray-50">
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Created</span>
                        <span className="text-xs font-bold text-gray-700">
                          {new Date(selectedPoster.createdAt).toLocaleDateString('en-US', { 
                            month: 'long', day: 'numeric', year: 'numeric' 
                          })}
                        </span>
                      </div>
                      <div className="flex justify-between items-center py-4 border-b border-gray-50">
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Image</span>
                        {selectedPoster.imageUrl ? (
                          <span className="flex items-center gap-1.5 text-xs font-black text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-100">
                            <CheckCircle2 className="w-3 h-3" /> On Cloud
                          </span>
                        ) : (
                          <span className="text-xs font-bold text-amber-600 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-100">
                            Not Uploaded
                          </span>
                        )}
                      </div>
                   </div>
                </div>

                <div className="mb-8 flex-1">
                   <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Prompt</p>
                   <div className="p-5 rounded-2xl bg-gray-50 border border-gray-100">
                      <p className="text-sm font-medium text-gray-600 italic leading-relaxed">
                        "{selectedPoster.prompt}"
                      </p>
                   </div>
                </div>

                {/* Cloudinary URL Section */}
                {selectedPoster.imageUrl && (
                  <div className="mb-8">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Image URL</p>
                    <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100">
                      <p className="text-[11px] text-gray-500 font-mono truncate mb-3">{selectedPoster.imageUrl}</p>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => handleCopyUrl(selectedPoster.imageUrl!)}
                          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-100 transition-all"
                        >
                          <Copy className="w-3 h-3" /> Copy
                        </button>
                        <a
                          href={selectedPoster.imageUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-100 transition-all"
                        >
                          <ExternalLink className="w-3 h-3" /> Open
                        </a>
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-3 mt-auto">
                  <button
                    onClick={() => navigate(`/media/ai-poster?editId=${selectedPoster.id}`)}
                    className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-violet-50 text-violet-700 border border-violet-200 font-bold hover:bg-violet-100 transition-all"
                  >
                    <Pencil className="w-4 h-4" /> Edit in Studio
                  </button>
                  <button
                    onClick={() => navigate(`/media/ai-poster-publish?publishId=${selectedPoster.id}`)}
                    className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-black hover:opacity-90 transition-all shadow-lg shadow-indigo-500/20 active:scale-95"
                  >
                    <Send className="w-4 h-4" /> Publish to Home
                  </button>
                  {selectedPoster.imageUrl && (
                    <a 
                      href={selectedPoster.imageUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-gray-900 text-white font-bold hover:opacity-90 transition-all shadow-xl"
                    >
                      <ExternalLink className="w-4 h-4" /> Open Original Image
                    </a>
                  )}
                  <button 
                    onClick={() => { setSelectedPoster(null); setFullPosterHtml(null); }}
                    className="w-full py-4 rounded-2xl bg-gray-100 text-gray-900 font-bold hover:bg-gray-200 transition-all"
                  >
                    Close Preview
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AIPosterManagement;

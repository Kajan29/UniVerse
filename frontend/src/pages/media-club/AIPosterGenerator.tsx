import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  Send,
  Download,
  Clock,
  Loader2,
  Image as ImageIcon,
  Calendar,
  MapPin,
  Tag,
  Wand2,
  X,
  ChevronDown,
  Trophy,
  Ticket,
  BookOpen,
  PartyPopper,
  Palette,
  RotateCcw,
  Maximize2,
  Minimize2,
  Bot,
  User,
  Info,
  Plus,
  Minus,
  History,
  CheckCircle2,
  CloudUpload,
  Database,
  ArrowRight,
  ExternalLink,
  Shield,
  Eye,
  Copy,
  Share2,
  AlertCircle
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { geminiPosterService } from '@/services/geminiPosterService';
import type { ChatMessage, PosterRequest } from '@/services/geminiPosterService';
import { useGallery } from '@/hooks/useGallery';
import { aiPosterService } from '@/services/aiPosterService';

/* ─── Constants ─── */
const POSTER_CATEGORIES = [
  { value: 'sports', label: 'Sports', icon: Trophy, color: 'from-red-500 to-orange-500', bg: 'bg-red-50', text: 'text-red-600', border: 'border-red-200' },
  { value: 'events', label: 'Events', icon: PartyPopper, color: 'from-purple-500 to-indigo-600', bg: 'bg-purple-50', text: 'text-purple-600', border: 'border-purple-200' },
  { value: 'booking', label: 'Booking', icon: Ticket, color: 'from-teal-500 to-cyan-500', bg: 'bg-teal-50', text: 'text-teal-600', border: 'border-teal-200' },
  { value: 'academic', label: 'Academic', icon: BookOpen, color: 'from-emerald-500 to-green-600', bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-200' },
  { value: 'non-academic', label: 'Non-Academic', icon: Palette, color: 'from-pink-500 to-rose-500', bg: 'bg-pink-50', text: 'text-pink-600', border: 'border-pink-200' },
  { value: 'cultural', label: 'Cultural', icon: Sparkles, color: 'from-amber-500 to-yellow-500', bg: 'bg-amber-50', text: 'text-amber-600', border: 'border-amber-200' },
];

const POSTER_TYPES_BY_CATEGORY: Record<string, string[]> = {
  'sports': ['Match Announcement', 'Tournament Registration', 'Team Tryouts', 'Victory Celebration'],
  'events': ['Party Invitation', 'Festival Poster', 'Concert Announcement', 'Networking Event'],
  'booking': ['Study Room Reminders', 'Venue Availability', 'Campus Tour Registration'],
  'academic': ['Seminar Invitation', 'Workshop Registration', 'Guest Lecture', 'Research Symposium'],
  'non-academic': ['Club Recruitment', 'Photography Contest', 'Charity Drive', 'Gaming Tournament'],
  'cultural': ['Cultural Night Invite', 'Food Festival Registration', 'Art Exhibition', 'Traditional Dance'],
};

const POSTER_SIZES = [
  { value: 'portrait', label: 'Portrait (800x1100)' },
  { value: 'square', label: 'Square (800x800)' },
  { value: 'landscape', label: 'Landscape (1200x800)' },
];

const COLOR_THEMES = [
  { value: 'default', label: 'UniVerse Default', primary: '#1A362D', secondary: '#C5A880' },
  { value: 'ocean', label: 'Ocean Blue', primary: '#0369a1', secondary: '#38bdf8' },
  { value: 'sunset', label: 'Sunset Vibrant', primary: '#be123c', secondary: '#f59e0b' },
  { value: 'neon', label: 'Cyber Neon', primary: '#4c1d95', secondary: '#2dd4bf' },
  { value: 'monochrome', label: 'Sleek Mono', primary: '#171717', secondary: '#a3a3a3' },
];

const GRAPHIC_STYLES = ['Professional / Clean', 'Graphical Cartoon', '3D Render / Modern', 'Minimalist', 'Neon / Cyberpunk'];

const TARGET_TEAMS = ['General Audience', 'Student Body', 'Sports Team', 'Event Team', 'Admin Team', 'Media Team'];

const QUICK_PROMPTS = [
  '🏆 Create a Sports Day poster with energetic design',
  '🎓 Design an Academic Seminar poster',
  '🎭 Make a Cultural Night event poster',
  '📢 Design a Club Recruitment poster',
  '🏅 Create a Tournament announcement poster',
  '🎉 Design a University Festival poster',
];

/* ─── Save Progress Steps ─── */
interface SaveStep {
  id: string;
  label: string;
  icon: React.ElementType;
  status: 'pending' | 'active' | 'done' | 'error';
}

/* ─── Component ─── */
const AIPosterGenerator: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: "Welcome to UniVerse AI Poster Designer! 🎨\n\nI can create stunning posters for UniVerse events. Tell me about your event and I'll design a professional poster for you.\n\nYou can fill in the event details below, or just describe what you need in the chat!",
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  // Event details state
  const [category, setCategory] = useState('');
  const [posterType, setPosterType] = useState('');
  const [eventName, setEventName] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventTime, setEventTime] = useState('');
  const [venue, setVenue] = useState('');
  const [posterSize, setPosterSize] = useState<'portrait'|'square'|'landscape'>('portrait');
  const [graphicStyle, setGraphicStyle] = useState('Professional / Clean');
  const [purpose, setPurpose] = useState('Announcement');
  const [colorTheme, setColorTheme] = useState('default');
  const [targetAudience, setTargetAudience] = useState('');

  // Validation state
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [showValidation, setShowValidation] = useState(false);

  // Today's date for min attribute (YYYY-MM-DD)
  const todayStr = new Date().toISOString().split('T')[0];

  // UI state
  const [showDetails, setShowDetails] = useState(true);
  const [showGalleryPicker, setShowGalleryPicker] = useState(false);
  const [selectedGalleryImages, setSelectedGalleryImages] = useState<string[]>([]);
  const [activePoster, setActivePoster] = useState<string | null>(null);
  const [activePosterTitle, setActivePosterTitle] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(0.45);
  const [posterHistory, setPosterHistory] = useState<Array<{ id: string; html: string; title: string; timestamp: Date; size?: string }>>([]);

  // Step-by-step flow state
  const [currentStep, setCurrentStep] = useState<'editor' | 'loading' | 'preview'>('editor');
  const [loadingProgress, setLoadingProgress] = useState(0);

  // Save/Publish state
  const [isSaving, setIsSaving] = useState(false);
  const [saveMode, setSaveMode] = useState<'save' | 'publish' | null>(null);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveSteps, setSaveSteps] = useState<SaveStep[]>([]);
  const [saveComplete, setSaveComplete] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedImageUrl, setSavedImageUrl] = useState<string | null>(null);
  const [savedDesignId, setSavedDesignId] = useState<number | null>(null);
  const [editingDesignId, setEditingDesignId] = useState<number | null>(null);

  // Refs
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const posterRef = useRef<HTMLDivElement>(null);

  // Gallery hook
  const { images: galleryImages } = useGallery({ category: 'All' });

  const editId = searchParams.get('editId');

  useEffect(() => {
    const parsedId = Number(editId);
    if (!editId || Number.isNaN(parsedId) || parsedId <= 0) {
      return;
    }

    let cancelled = false;

    const loadDesignForEditing = async () => {
      try {
        const design = await aiPosterService.getById(parsedId);
        const htmlElement = design.design?.elements?.find((element) =>
          element.type === 'html'
          || element.id === 'root-html'
          || (typeof element.properties?.content === 'string' && element.properties.content.includes('<'))
        );
        const htmlContent = htmlElement?.properties?.content?.trim();

        if (!htmlContent || cancelled) {
          return;
        }

        setEditingDesignId(design.id);
        setActivePoster(htmlContent);
        setActivePosterTitle(design.template || 'Saved Poster');
        setPosterType(design.template || '');
        setGraphicStyle(design.style || 'Professional / Clean');
        setCurrentStep('preview');
        setMessages([
          {
            id: `edit-load-${design.id}`,
            role: 'assistant',
            content: `Loaded saved poster #${design.id}. You can refine it and save changes.`,
            timestamp: new Date(),
          },
        ]);
      } catch (error) {
        console.error('Failed to load design for editing:', error);
      }
    };

    loadDesignForEditing();

    return () => {
      cancelled = true;
    };
  }, [editId]);

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Validate form fields
  const validateForm = useCallback((): Record<string, string> => {
    const errors: Record<string, string> = {};

    if (!category) errors.category = 'Please select a category';
    if (!posterType) errors.posterType = 'Please select a poster type';
    if (!eventName.trim()) errors.eventName = 'Event title is required';
    if (!eventDate) {
      errors.eventDate = 'Event date is required';
    } else {
      const selected = new Date(eventDate + 'T00:00:00');
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (selected < today) errors.eventDate = 'Date cannot be in the past';
    }
    if (!eventTime) {
      errors.eventTime = 'Event time is required';
    } else {
      const [h] = eventTime.split(':').map(Number);
      if (h < 6 || h >= 21) errors.eventTime = 'Time must be between 6:00 AM and 9:00 PM';
    }
    if (!venue.trim()) errors.venue = 'Venue is required';

    return errors;
  }, [category, posterType, eventName, eventDate, eventTime, venue]);

  // Generate poster
  const handleSend = useCallback(async (overrideMessage?: string) => {
    const msg = overrideMessage || inputValue.trim();
    if (!msg || isGenerating) return;

    // Run validation
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      setShowValidation(true);
      setShowDetails(true);
      return;
    }
    setValidationErrors({});
    setShowValidation(false);

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: msg,
      timestamp: new Date(),
    };

    const loadingMessage: ChatMessage = {
      id: `loading-${Date.now()}`,
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      isGenerating: true,
    };

    setMessages((prev) => [...prev, userMessage, loadingMessage]);
    setInputValue('');
    setIsGenerating(true);
    setCurrentStep('loading');
    setLoadingProgress(0);

    const progressInterval = setInterval(() => {
      setLoadingProgress(prev => {
        if (prev >= 95) return prev;
        return prev + Math.floor(Math.random() * 5) + 1;
      });
    }, 300);

    try {
      const request: PosterRequest = {
        userMessage: msg,
        category,
        posterType,
        eventName: eventName || undefined,
        date: eventDate || undefined,
        time: eventTime || undefined,
        venue: venue || undefined,
        galleryImageUrls: selectedGalleryImages.length > 0 ? selectedGalleryImages : undefined,
        posterSize,
        graphicStyle,
        purpose,
        colorThemeName: colorTheme,
        colorThemePrimary: COLOR_THEMES.find(t => t.value === colorTheme)?.primary,
        colorThemeSecondary: COLOR_THEMES.find(t => t.value === colorTheme)?.secondary,
        targetAudience: targetAudience || undefined,
      };

      const nonLoadingMessages = messages.filter((m) => !m.isGenerating);
      const response = await geminiPosterService.generatePoster(request, nonLoadingMessages);

      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: response.aiMessage,
        timestamp: new Date(),
        posterHtml: response.posterHtml || undefined,
        posterTitle: response.title || undefined,
      };

      // Update poster display
      if (response.posterHtml) {
        setActivePoster(response.posterHtml);
        setActivePosterTitle(response.title || 'Generated Poster');
        setZoomLevel(0.45);
        setPosterHistory((prev) => [
          { id: `poster-${Date.now()}`, html: response.posterHtml, title: response.title || 'Poster', timestamp: new Date(), size: posterSize },
          ...prev,
        ]);
        
        clearInterval(progressInterval);
        setLoadingProgress(100);
        setTimeout(() => setCurrentStep('preview'), 600);
      } else {
        clearInterval(progressInterval);
        setCurrentStep('editor');
      }

      setMessages((prev) => prev.map((m) => (m.id === loadingMessage.id ? assistantMessage : m)));
    } catch (error: unknown) {
      clearInterval(progressInterval);
      setCurrentStep('editor');
      const raw = error instanceof Error ? error.message : 'Failed to generate poster';
      let friendlyMsg: string;

      if (raw.includes('GEMINI_QUOTA_EXCEEDED') || raw.toLowerCase().includes('quota')) {
        friendlyMsg = '🚫 Gemini API quota exceeded. Your current API key has no remaining quota.\n\nPlease add billing or use another Gemini API key, then try again.';
      } else if (raw.includes('429') || raw.toLowerCase().includes('rate limit')) {
        friendlyMsg = '⏳ The AI is temporarily busy (rate limit reached). The system tried multiple Gemini models automatically.\n\nPlease wait about 30 seconds and try again. If it keeps happening, your API key may be out of free-tier quota — check https://ai.dev/rate-limit';
      } else if (raw.includes('API key')) {
        friendlyMsg = '🔑 Gemini API key issue. Please check your VITE_GEMINI_API_KEY in the .env file.';
      } else {
        friendlyMsg = `❌ Error: ${raw}`;
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === loadingMessage.id
            ? { ...m, content: friendlyMsg, isGenerating: false }
            : m
        )
      );
    } finally {
      setIsGenerating(false);
    }
  }, [inputValue, isGenerating, messages, category, posterType, eventName, eventDate, eventTime, venue, selectedGalleryImages, posterSize, graphicStyle, purpose, colorTheme, targetAudience, validateForm]);

  // Key handler
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Download poster as image
  const handleDownload = useCallback(() => {
    if (!posterRef.current) return;
    const iframe = posterRef.current.querySelector('iframe');
    if (!iframe?.contentDocument) return;

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head><title>${activePosterTitle || 'UniVerse Poster'}</title></head>
        <body style="margin:0;display:flex;justify-content:center;align-items:center;min-height:100vh;background:#f1f5f9;">
          ${activePoster}
        </body>
        </html>
      `);
      printWindow.document.close();
    }
  }, [activePoster, activePosterTitle]);

  // ─── SAVE POSTER WITH ANIMATED PROGRESS ───
  const handleSavePoster = async (mode: 'save' | 'publish') => {
    if (!activePoster || !posterRef.current) return;

    setSaveMode(mode);
    setShowSaveModal(true);
    setSaveComplete(false);
    setSaveError(null);
    setSavedImageUrl(null);
    setSavedDesignId(null);
    setIsSaving(true);

    const steps: SaveStep[] = [
      { id: 'capture', label: 'Capturing poster image...', icon: Eye, status: 'pending' },
      { id: 'upload', label: 'Uploading to Cloudinary...', icon: CloudUpload, status: 'pending' },
      { id: 'database', label: 'Saving to database...', icon: Database, status: 'pending' },
      { id: 'complete', label: mode === 'publish' ? 'Ready to publish!' : 'Saved to vault!', icon: CheckCircle2, status: 'pending' },
    ];
    setSaveSteps(steps);

    const updateStep = (id: string, status: SaveStep['status']) => {
      setSaveSteps(prev => prev.map(s => s.id === id ? { ...s, status } : s));
    };

    try {
      // Step 1: Capture poster
      updateStep('capture', 'active');
      await new Promise(r => setTimeout(r, 400));

      const iframe = posterRef.current.querySelector('iframe');
      if (!iframe?.contentWindow?.document?.body) {
        throw new Error('Iframe content not readable');
      }
      
      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(iframe.contentWindow.document.body, { useCORS: true, allowTaint: true, scale: 1.6 });
      const base64Image = canvas.toDataURL('image/jpeg', 0.82);
      updateStep('capture', 'done');

      // Step 2: Prepare for Cloud Upload
      updateStep('upload', 'active');
      // We will send the base64 directly to the backend to securely use the backend's Cloudinary keys
      await new Promise(r => setTimeout(r, 600)); // Artificial delay for UX
      updateStep('upload', 'done');

      // Step 3: Save to database & Cloudinary
      updateStep('database', 'active');
      const themePrimary = COLOR_THEMES.find((t) => t.value === colorTheme)?.primary || '#000000';
      const themeSecondary = COLOR_THEMES.find((t) => t.value === colorTheme)?.secondary || '#ffffff';

      const dbPayload = {
        designId: editingDesignId ?? undefined,
        design: {
          template: posterType || 'Custom',
          style: graphicStyle || 'Standard',
          colors: [
            themePrimary,
            themeSecondary,
          ],
          elements: [
            {
              id: 'root-html',
              type: 'html' as const,
              x: 0,
              y: 0,
              width: 100,
              height: 100,
              properties: {
                content: activePoster,
              },
            },
          ],
        },
        prompt: messages.filter((m) => m.role === 'user').map((m) => m.content).join(' | ').substring(0, 500),
        template: posterType || 'Custom',
        style: graphicStyle || 'Standard',
        imageBase64: base64Image,
      };

      const result = await aiPosterService.save(dbPayload);
      setSavedDesignId(result.id);
      setEditingDesignId(result.id);

      if (result.imageUrl) {
        setSavedImageUrl(result.imageUrl);
      } else {
        try {
          const savedDesign = await aiPosterService.getById(result.id);
          setSavedImageUrl(savedDesign.imageUrl ?? base64Image);
        } catch {
          setSavedImageUrl(base64Image);
        }
      }

      updateStep('database', 'done');

      // Step 4: Complete
      updateStep('complete', 'done');
      setSaveComplete(true);

    } catch (err) {
      console.error(err);
      const serverMessage =
        typeof err === 'object' && err !== null && 'response' in err
          ? ((err as { response?: { data?: { message?: string } } }).response?.data?.message ?? null)
          : null;
      const errorMsg = serverMessage || (err instanceof Error ? err.message : 'Unknown error occurred');
      setSaveError(errorMsg);
      
      // Mark the currently active step as error
      setSaveSteps(prev => prev.map(s => s.status === 'active' ? { ...s, status: 'error' } : s));
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveOnly = () => handleSavePoster('save');
  const handleSaveAndPublish = () => handleSavePoster('publish');

  const closeSaveModal = () => {
    setShowSaveModal(false);
    setSaveMode(null);
    setSaveComplete(false);
    setSaveError(null);
  };

  const handleNavigateAfterSave = () => {
    if (saveMode === 'publish' && savedDesignId) {
      navigate(`/media/ai-poster-publish?publishId=${savedDesignId}`);
    } else {
      navigate('/media/ai-poster-management');
    }
  };

  // Reset conversation
  const handleReset = () => {
    setMessages([
      {
        id: 'welcome-reset',
        role: 'assistant',
        content: "Let's start fresh! 🎨 Tell me about the event you want to create a poster for.",
        timestamp: new Date(),
      },
    ]);
    setActivePoster(null);
    setActivePosterTitle('');
    setCategory('');
    setPosterType('');
    setEventName('');
    setEventDate('');
    setEventTime('');
    setVenue('');
    setSelectedGalleryImages([]);
    setCurrentStep('editor');
    setEditingDesignId(null);
    setValidationErrors({});
    setShowValidation(false);
  };

  const activeCategoryConfig = POSTER_CATEGORIES.find((c) => c.value === category);

  return (
    <div className="space-y-4 overflow-x-hidden">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-violet-500 via-purple-600 to-indigo-700 flex items-center justify-center shadow-lg shadow-purple-500/30">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
              AI Poster Studio
            </h1>
            <p className="text-gray-500 text-sm">Powered by Gemini AI • Zentaritas University</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full sm:w-auto">
          <button
            onClick={() => navigate('/media/ai-poster-management')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-white shadow-sm border border-gray-200 text-sm font-medium text-gray-600 hover:text-purple-600 hover:shadow-md hover:border-purple-200 transition-all"
          >
            <History className="w-4 h-4" /> Manage Designs
          </button>
          <button
            onClick={handleReset}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-white shadow-sm border border-gray-200 text-sm font-medium text-gray-600 hover:text-gray-900 hover:shadow-md hover:border-gray-300 transition-all"
          >
            <RotateCcw className="w-4 h-4" /> New Session
          </button>
        </div>
      </motion.div>

      {/* Main Container */}
      <div className="w-full" style={{ minHeight: 'calc(100dvh - 220px)' }}>
        
        <AnimatePresence mode="wait">
          
          {/* STEP 1: EDITOR */}
          {currentStep === 'editor' && (
            <motion.div 
              key="editor"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="max-w-4xl mx-auto flex flex-col gap-4"
            >
              {/* Event Details Panel */}
              <motion.div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                <button 
                  onClick={() => setShowDetails(!showDetails)} 
                  className="w-full flex items-center justify-between px-5 py-3.5 text-left hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
                      <Info className="w-3.5 h-3.5 text-white" />
                    </div>
                    <span className="font-semibold text-gray-900 text-sm">Event Details & Configuration</span>
                    {showValidation && Object.keys(validationErrors).length > 0 ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-red-100 text-red-600 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" /> {Object.keys(validationErrors).length} field{Object.keys(validationErrors).length > 1 ? 's' : ''} required
                      </span>
                    ) : (category || posterType || eventName) ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-purple-100 text-purple-600">
                        Configured
                      </span>
                    ) : null}
                  </div>
                  <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${showDetails ? 'rotate-180' : ''}`} />
                </button>

                <AnimatePresence>
                  {showDetails && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 pb-5 space-y-4">
                        {/* Category Selection */}
                        <div>
                          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Category <span className="text-red-400">*</span></label>
                          {showValidation && validationErrors.category && (
                            <p className="text-[11px] text-red-500 font-medium mb-1.5 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{validationErrors.category}</p>
                          )}
                          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                            {POSTER_CATEGORIES.map((cat) => {
                              const Icon = cat.icon;
                              const isActive = category === cat.value;
                              return (
                                <button
                                  key={cat.value}
                                  onClick={() => { setCategory(isActive ? '' : cat.value); setValidationErrors(prev => { const n = {...prev}; delete n.category; return n; }); }}
                                  className={`flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl text-[10px] font-bold transition-all border ${
                                    isActive
                                      ? `${cat.bg} ${cat.text} ${cat.border} ring-2 ring-current/20 shadow-sm`
                                      : showValidation && validationErrors.category
                                        ? 'bg-red-50/30 border-red-200 text-gray-500 hover:border-red-300'
                                        : 'bg-gray-50 border-gray-100 text-gray-500 hover:border-gray-300 hover:bg-white'
                                  }`}
                                >
                                  <Icon className="w-5 h-5" />
                                  <span className="truncate w-full text-center">{cat.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Poster Type & Purpose Row */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Poster Type <span className="text-red-400">*</span></label>
                            {showValidation && validationErrors.posterType && (
                              <p className="text-[11px] text-red-500 font-medium mb-1.5 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{validationErrors.posterType}</p>
                            )}
                            <div className="relative">
                              <select
                                value={posterType}
                                onChange={(e) => { setPosterType(e.target.value); setValidationErrors(prev => { const n = {...prev}; delete n.posterType; return n; }); }}
                                className={`w-full px-4 py-2.5 rounded-xl bg-gray-50 border text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-purple-400 appearance-none font-medium ${showValidation && validationErrors.posterType ? 'border-red-300 bg-red-50/30' : 'border-gray-200'}`}
                              >
                                <option value="">Select type...</option>
                                {(category && POSTER_TYPES_BY_CATEGORY[category] ? POSTER_TYPES_BY_CATEGORY[category] : ['Please select category first']).map((t) => (
                                  <option key={t} value={t} disabled={!category}>{t}</option>
                                ))}
                              </select>
                              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                            </div>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Purpose</label>
                            <div className="relative">
                              <select
                                value={purpose}
                                onChange={(e) => setPurpose(e.target.value)}
                                className="w-full px-4 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-purple-400 appearance-none font-medium"
                              >
                                <option value="Announcement">Announcement</option>
                                <option value="Registration">Registration</option>
                                <option value="Invitation">Invitation</option>
                                <option value="Information">Information</option>
                                <option value="Promotional">Promotional</option>
                              </select>
                              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                            </div>
                          </div>
                        </div>

                        {/* Dimensions & Style Row */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Format Size</label>
                            <div className="relative">
                              <select
                                value={posterSize}
                                onChange={(e) => setPosterSize(e.target.value as any)}
                                className="w-full px-4 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-purple-400 appearance-none font-medium"
                              >
                                {POSTER_SIZES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                              </select>
                              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                            </div>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Graphic Style</label>
                            <div className="relative">
                              <select
                                value={graphicStyle}
                                onChange={(e) => setGraphicStyle(e.target.value)}
                                className="w-full px-4 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-purple-400 appearance-none font-medium"
                              >
                                {GRAPHIC_STYLES.map(s => <option key={s} value={s}>{s}</option>)}
                              </select>
                              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                            </div>
                          </div>
                        </div>

                        {/* Target Team & Color Theme */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                           <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Target Audience / Team</label>
                            <div className="relative">
                              <select
                                value={targetAudience}
                                onChange={(e) => setTargetAudience(e.target.value)}
                                className="w-full px-4 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-purple-400 appearance-none font-medium"
                              >
                                <option value="">Entire University</option>
                                {TARGET_TEAMS.map(s => <option key={s} value={s}>{s}</option>)}
                              </select>
                              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                            </div>
                           </div>
                           <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Color Theme</label>
                            <div className="relative">
                              <select
                                value={colorTheme}
                                onChange={(e) => setColorTheme(e.target.value)}
                                className="w-full px-4 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-purple-400 appearance-none font-medium"
                              >
                                {COLOR_THEMES.map(t => (
                                  <option key={t.value} value={t.value}>{t.label}</option>
                                ))}
                              </select>
                              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                            </div>
                           </div>
                        </div>

                        {/* Event Name */}
                        <div>
                          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Event Title <span className="text-red-400">*</span></label>
                          {showValidation && validationErrors.eventName && (
                            <p className="text-[11px] text-red-500 font-medium mb-1.5 flex items-center gap-1"><AlertCircle className="w-3 h-3" />{validationErrors.eventName}</p>
                          )}
                          <input
                            type="text"
                            value={eventName}
                            onChange={(e) => { setEventName(e.target.value); setValidationErrors(prev => { const n = {...prev}; delete n.eventName; return n; }); }}
                            placeholder="e.g., Annual Sports Day 2026"
                            className={`w-full px-4 py-2.5 rounded-xl bg-gray-50 border text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-400 ${showValidation && validationErrors.eventName ? 'border-red-300 bg-red-50/30' : 'border-gray-200'}`}
                          />
                        </div>

                        {/* Date, Time, Venue — compact row */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-purple-500" />Date <span className="text-red-400">*</span>
                            </label>
                            {showValidation && validationErrors.eventDate && (
                              <p className="text-[10px] text-red-500 font-medium mb-1 flex items-center gap-0.5"><AlertCircle className="w-2.5 h-2.5" />{validationErrors.eventDate}</p>
                            )}
                            <input
                              type="date"
                              value={eventDate}
                              min={todayStr}
                              onChange={(e) => { setEventDate(e.target.value); setValidationErrors(prev => { const n = {...prev}; delete n.eventDate; return n; }); }}
                              className={`w-full px-3 py-2 rounded-lg bg-gray-50 border text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-purple-400 ${showValidation && validationErrors.eventDate ? 'border-red-300 bg-red-50/30' : 'border-gray-200'}`}
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                              <Clock className="w-3 h-3 text-purple-500" />Time <span className="text-red-400">*</span>
                            </label>
                            {validationErrors.eventTime && (
                              <p className="text-[10px] text-red-500 font-medium mb-1 flex items-center gap-0.5"><AlertCircle className="w-2.5 h-2.5" />{validationErrors.eventTime}</p>
                            )}
                            <input
                              type="time"
                              value={eventTime}
                              min="06:00"
                              max="21:00"
                              onChange={(e) => {
                                const val = e.target.value;
                                setEventTime(val);
                                if (val) {
                                  const [hr] = val.split(':').map(Number);
                                  if (hr < 6 || hr >= 21) {
                                    setValidationErrors(prev => ({ ...prev, eventTime: 'Night hours (9 PM – 6 AM) are not allowed' }));
                                  } else {
                                    setValidationErrors(prev => { const n = {...prev}; delete n.eventTime; return n; });
                                  }
                                } else {
                                  setValidationErrors(prev => { const n = {...prev}; delete n.eventTime; return n; });
                                }
                              }}
                              className={`w-full px-3 py-2 rounded-lg bg-gray-50 border text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-purple-400 ${validationErrors.eventTime ? 'border-red-300 bg-red-50/30' : 'border-gray-200'}`}
                            />
                            <p className="text-[9px] text-gray-400 mt-0.5">Allowed: 6:00 AM – 9:00 PM</p>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-purple-500" />Venue <span className="text-red-400">*</span>
                            </label>
                            {showValidation && validationErrors.venue && (
                              <p className="text-[10px] text-red-500 font-medium mb-1 flex items-center gap-0.5"><AlertCircle className="w-2.5 h-2.5" />{validationErrors.venue}</p>
                            )}
                            <input
                              type="text"
                              value={venue}
                              onChange={(e) => { setVenue(e.target.value); setValidationErrors(prev => { const n = {...prev}; delete n.venue; return n; }); }}
                              placeholder="Location"
                              className={`w-full px-3 py-2 rounded-lg bg-gray-50 border text-xs text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-400 ${showValidation && validationErrors.venue ? 'border-red-300 bg-red-50/30' : 'border-gray-200'}`}
                            />
                          </div>
                        </div>

                        {/* Gallery Image Picker */}
                        <div className="pt-2">
                          <div className="flex items-center justify-between mb-2">
                            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1">
                              <ImageIcon className="w-3 h-3 text-purple-500" />Gallery Images
                            </label>
                            {selectedGalleryImages.length > 0 && (
                              <span className="text-[10px] font-bold text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-100">
                                {selectedGalleryImages.length} SELECTED
                              </span>
                            )}
                          </div>
                          
                          {selectedGalleryImages.length > 0 ? (
                            <div className="space-y-3">
                              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                                {selectedGalleryImages.map((img, idx) => (
                                  <div key={idx} className="relative rounded-xl overflow-hidden border border-gray-200 aspect-square group">
                                    <img src={img} alt="Selected" className="w-full h-full object-cover" />
                                    <button
                                      onClick={() => setSelectedGalleryImages(prev => prev.filter(i => i !== img))}
                                      className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                                    >
                                      <X className="w-5 h-5 text-white" />
                                    </button>
                                  </div>
                                ))}
                                <button
                                  onClick={() => setShowGalleryPicker(true)}
                                  className="rounded-xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center text-gray-400 hover:border-purple-300 hover:text-purple-600 hover:bg-purple-50 transition-all bg-gray-50 aspect-square"
                                >
                                  <span className="text-xl font-light">+</span>
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              onClick={() => setShowGalleryPicker(true)}
                              className="w-full flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl border-2 border-dashed border-gray-200 text-sm font-semibold text-gray-500 hover:border-purple-300 hover:text-purple-600 hover:bg-purple-50/50 transition-all bg-gray-50/50"
                            >
                              <ImageIcon className="w-4 h-4" /> Import from Gallery
                            </button>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>

              {/* Chat Panel */}
              <motion.div className="bg-white rounded-2xl shadow-sm border border-gray-200 flex flex-col flex-1 overflow-hidden" style={{ minHeight: '400px' }}>
                <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center">
                      <Bot className="w-4 h-4 text-white" />
                    </div>
                    <h3 className="font-semibold text-gray-900 text-sm">AI Copilot</h3>
                  </div>
                  {isGenerating && (
                    <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-indigo-50 text-indigo-600 text-[10px] font-bold">
                      <Loader2 className="w-3 h-3 animate-spin" /> GENERATING
                    </div>
                  )}
                </div>
                
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {messages.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-10 opacity-60">
                      <div className="w-16 h-16 rounded-3xl bg-gray-100 flex items-center justify-center mb-4">
                        <Bot className="w-8 h-8 text-gray-400" />
                      </div>
                      <p className="text-sm font-medium text-gray-500">How can I help you design today?</p>
                    </div>
                  )}
                  {messages.map((msg) => (
                    <motion.div key={msg.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[85%] ${msg.role === 'user' ? 'order-2 flex flex-col items-end' : 'flex flex-col items-start'}`}>
                        <div className={`p-3.5 rounded-2xl ${msg.role === 'user' ? 'bg-gradient-to-br from-violet-600 to-indigo-600 text-white rounded-tr-sm shadow-md' : 'bg-gray-100 text-gray-800 rounded-tl-sm'}`}>
                          {msg.isGenerating ? (
                            <div className="flex items-center gap-2 text-gray-500 h-6">
                              <Loader2 className="w-4 h-4 animate-spin" /> Thinking...
                            </div>
                          ) : (
                            <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                          )}
                        </div>
                        <p className="text-[10px] text-gray-400 mt-1.5 px-1 font-medium tracking-wide">
                          {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </motion.div>
                  ))}
                  <div ref={chatEndRef} />
                </div>

                {messages.length <= 2 && !isGenerating && (
                  <div className="px-4 pb-2">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2.5 px-1">Quick Prompts</p>
                    <div className="flex flex-wrap gap-2">
                      {QUICK_PROMPTS.map((qp) => (
                        <button key={qp} onClick={() => handleSend(qp)} className="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-gray-50 text-gray-600 border border-gray-200 hover:bg-purple-50 hover:text-purple-600 hover:border-purple-200 transition-all">{qp}</button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="border-t border-gray-100 p-4 bg-gray-50/50">
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
                    <textarea
                      ref={inputRef}
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Describe the poster style, content, or any specific changes..."
                      className="flex-1 px-4 py-3 rounded-xl bg-white border border-gray-200 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-purple-400 resize-none shadow-sm transition-all"
                      style={{ minHeight: '52px', maxHeight: '150px' }}
                    />
                    <button
                      onClick={() => handleSend()}
                      disabled={!inputValue.trim() || isGenerating}
                      className="h-[52px] w-full sm:w-auto px-6 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-bold flex items-center justify-center gap-2 hover:opacity-90 shadow-lg shadow-indigo-500/20 disabled:opacity-50 disabled:shadow-none transition-all active:scale-95"
                    >
                      <Sparkles className="w-4 h-4" />
                      Create
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}

          {/* STEP 2: LOADING */}
          {currentStep === 'loading' && (
            <motion.div 
              key="loading" 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              className="flex flex-col items-center justify-center min-h-[50vh] sm:min-h-[60vh] text-center px-4 sm:p-8"
            >
              {/* Animated ring + percentage */}
              <div className="relative w-32 h-32 sm:w-40 sm:h-40 mb-8 sm:mb-10 flex justify-center items-center">
                <svg className="absolute w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="45" fill="none" stroke="#f1f5f9" strokeWidth="6" />
                  <motion.circle 
                    cx="50" cy="50" r="45" fill="none" stroke="url(#gradient)" strokeWidth="6" 
                    strokeDasharray="283" 
                    initial={{ strokeDashoffset: 283 }}
                    animate={{ strokeDashoffset: 283 - (283 * loadingProgress) / 100 }}
                    transition={{ duration: 0.4, ease: 'easeOut' }}
                    strokeLinecap="round"
                    className="drop-shadow-[0_0_12px_rgba(139,92,246,0.4)]"
                  />
                  <defs>
                    <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#8b5cf6" />
                      <stop offset="100%" stopColor="#6366f1" />
                    </linearGradient>
                  </defs>
                </svg>
                {/* Pulse glow behind */}
                <motion.div 
                  className="absolute w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-violet-500/10"
                  animate={{ scale: [1, 1.15, 1], opacity: [0.3, 0.6, 0.3] }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl sm:text-4xl font-black bg-clip-text text-transparent bg-gradient-to-br from-violet-600 to-indigo-600">{loadingProgress}%</span>
                  <span className="text-[9px] sm:text-[10px] font-bold text-gray-400 tracking-wider uppercase mt-1">Rendering</span>
                </div>
              </div>

              <h2 className="text-xl sm:text-3xl font-black text-gray-900 mb-2 sm:mb-3 tracking-tight italic">Designing Masterpiece...</h2>
              <p className="text-gray-500 max-w-sm font-medium leading-relaxed text-sm">Our AI is crafting your professional poster using UniVerse design tokens and high-fidelity layouts.</p>
              
              {/* Progress phases */}
              <div className="mt-6 sm:mt-8 flex flex-col items-center gap-2 text-xs font-semibold text-gray-400">
                <div className="flex items-center gap-2">
                  {loadingProgress < 30 && <Loader2 className="w-3.5 h-3.5 animate-spin text-violet-500" />}
                  {loadingProgress >= 30 && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
                  <span className={loadingProgress >= 30 ? 'text-emerald-600' : 'text-violet-600'}>Analyzing prompt & context</span>
                </div>
                <div className="flex items-center gap-2">
                  {loadingProgress < 60 && loadingProgress >= 30 && <Loader2 className="w-3.5 h-3.5 animate-spin text-violet-500" />}
                  {loadingProgress >= 60 && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
                  {loadingProgress < 30 && <div className="w-3.5 h-3.5 rounded-full border-2 border-gray-200" />}
                  <span className={loadingProgress >= 60 ? 'text-emerald-600' : loadingProgress >= 30 ? 'text-violet-600' : 'text-gray-300'}>Generating layout & graphics</span>
                </div>
                <div className="flex items-center gap-2">
                  {loadingProgress >= 60 && loadingProgress < 95 && <Loader2 className="w-3.5 h-3.5 animate-spin text-violet-500" />}
                  {loadingProgress >= 95 && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
                  {loadingProgress < 60 && <div className="w-3.5 h-3.5 rounded-full border-2 border-gray-200" />}
                  <span className={loadingProgress >= 95 ? 'text-emerald-600' : loadingProgress >= 60 ? 'text-violet-600' : 'text-gray-300'}>Polishing final design</span>
                </div>
              </div>

              <div className="mt-8 sm:mt-10 flex gap-3">
                <div className="w-2 h-2 rounded-full bg-violet-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: '200ms' }} />
                <div className="w-2 h-2 rounded-full bg-purple-400 animate-bounce" style={{ animationDelay: '400ms' }} />
              </div>
            </motion.div>
          )}

          {/* STEP 3: PREVIEW */}
          {currentStep === 'preview' && (
            <motion.div 
              key="preview" 
              initial={{ opacity: 0, scale: 0.98 }} 
              animate={{ opacity: 1, scale: 1 }} 
              exit={{ opacity: 0, scale: 0.98 }} 
              className="flex flex-col gap-5 max-w-5xl mx-auto min-h-[60vh] sm:min-h-[70vh] h-auto lg:h-[85vh]"
            >
              <div className="bg-white rounded-2xl sm:rounded-3xl shadow-xl border border-gray-200 flex flex-col h-full overflow-hidden">
                {/* Enhanced Header Actions */}
                <div className="px-3 sm:px-6 py-3 sm:py-4 border-b border-gray-100 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between bg-white">
                  <div className="flex items-center gap-3 sm:gap-4">
                    <button 
                      onClick={() => setCurrentStep('editor')} 
                      className="p-2.5 min-h-[44px] min-w-[44px] rounded-xl text-gray-400 hover:bg-gray-100 hover:text-gray-900 transition-all border border-transparent hover:border-gray-200"
                    >
                      <X className="w-5 h-5" />
                    </button>
                    <div>
                      <h3 className="font-bold text-gray-900 flex items-center gap-2">
                        {activePosterTitle || 'Poster Preview'}
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-green-100 text-green-600 uppercase tracking-widest">READY</span>
                      </h3>
                      <p className="text-[11px] font-medium text-gray-500 uppercase tracking-wider">{posterSize} Format • {graphicStyle}</p>
                    </div>
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                    {/* Zoom Controls - hidden on very small screens */}
                    <div className="hidden sm:flex items-center bg-gray-50 rounded-xl p-1 border border-gray-100 shadow-inner">
                      <button onClick={() => setZoomLevel(Math.max(0.2, zoomLevel - 0.1))} className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-indigo-600 transition-colors">
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-12 text-center text-xs font-bold text-gray-700">{Math.round(zoomLevel * 100)}%</span>
                      <button onClick={() => setZoomLevel(Math.min(2.0, zoomLevel + 0.1))} className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-indigo-600 transition-colors">
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                    
                    <div className="hidden sm:block w-px h-8 bg-gray-200"></div>

                    <button 
                      onClick={() => setCurrentStep('editor')} 
                      className="px-3 sm:px-4 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-bold text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm"
                    >
                      Back to Editor
                    </button>
                    <button 
                      onClick={handleSaveOnly} 
                      disabled={isSaving}
                      className="px-3 sm:px-4 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-bold text-indigo-600 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 transition-all shadow-sm flex items-center gap-2 disabled:opacity-50"
                    >
                      <CloudUpload className="w-4 h-4" />
                      Save to Vault
                    </button>
                    <button 
                      onClick={handleSaveAndPublish} 
                      disabled={isSaving}
                      className="px-4 sm:px-5 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-black text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:opacity-90 flex items-center gap-2 shadow-lg shadow-indigo-500/25 disabled:opacity-60 transition-all active:scale-95"
                    >
                      <Send className="w-4 h-4" />
                      Save & Publish
                    </button>
                  </div>
                </div>

                {/* Canvas Area with better contrast */}
                <div className="flex-1 p-2 sm:p-6 lg:p-10 bg-[#f8fafc] flex items-center justify-center overflow-auto custom-scrollbar" ref={posterRef}>
                  <div 
                    style={{ 
                      width: (posterSize === 'square' ? 800 : posterSize === 'landscape' ? 1200 : 800) * zoomLevel, 
                      height: (posterSize === 'square' ? 800 : posterSize === 'landscape' ? 800 : 1100) * zoomLevel,
                      position: 'relative'
                    }}
                    className="shadow-[0_20px_50px_-12px_rgba(0,0,0,0.15)] rounded-2xl overflow-hidden bg-white flex-shrink-0 border border-gray-100 ring-1 ring-black/5"
                  >
                    <iframe
                      srcDoc={`<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:0;padding:0;background:transparent;overflow:hidden;}</style></head><body>${activePoster}</body></html>`}
                      title="Poster Preview"
                      className="border-0 absolute top-0 left-0"
                      style={{ 
                        width: posterSize === 'square' ? '800px' : posterSize === 'landscape' ? '1200px' : '800px', 
                        height: posterSize === 'square' ? '800px' : posterSize === 'landscape' ? '800px' : '1100px', 
                        transform: `scale(${zoomLevel})`, 
                        transformOrigin: '0 0'
                      }}
                      sandbox="allow-same-origin"
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ─── PREMIUM SAVE/PUBLISH MODAL ─── */}
      <AnimatePresence>
        {showSaveModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-md"
              onClick={saveComplete || saveError ? closeSaveModal : undefined}
            />
            
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 30 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="relative w-full max-w-lg bg-white rounded-[32px] shadow-2xl overflow-hidden"
            >
              {/* Modal Header */}
              <div className="relative overflow-hidden">
                <div className={`absolute inset-0 ${saveComplete ? 'bg-gradient-to-br from-emerald-500 to-teal-600' : saveError ? 'bg-gradient-to-br from-red-500 to-rose-600' : 'bg-gradient-to-br from-violet-600 to-indigo-700'}`} />
                <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImEiIHBhdHRlcm5Vbml0cz0idXNlclNwYWNlT25Vc2UiIHdpZHRoPSIyMCIgaGVpZ2h0PSIyMCI+PHBhdGggZD0iTTAgMGgyMHYyMEgweiIgZmlsbD0ibm9uZSIvPjxjaXJjbGUgY3g9IjEwIiBjeT0iMTAiIHI9IjEiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC4xKSIvPjwvcGF0dGVybj48L2RlZnM+PHJlY3QgZmlsbD0idXJsKCNhKSIgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIvPjwvc3ZnPg==')] opacity-50" />
                <div className="relative px-8 py-8 text-center">
                  {saveComplete ? (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', damping: 12, stiffness: 200 }}
                    >
                      <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center mx-auto mb-4 ring-4 ring-white/30">
                        <CheckCircle2 className="w-10 h-10 text-white" />
                      </div>
                    </motion.div>
                  ) : saveError ? (
                    <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center mx-auto mb-4 ring-4 ring-white/30">
                      <X className="w-10 h-10 text-white" />
                    </div>
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center mx-auto mb-4 ring-4 ring-white/30">
                      <Loader2 className="w-10 h-10 text-white animate-spin" />
                    </div>
                  )}
                  <h2 className="text-2xl font-black text-white tracking-tight">
                    {saveComplete 
                      ? (saveMode === 'publish' ? 'Ready to Publish!' : 'Saved Successfully!') 
                      : saveError 
                        ? 'Save Failed' 
                        : 'Saving Your Poster...'}
                  </h2>
                  <p className="text-white/80 text-sm font-medium mt-2">
                    {saveComplete 
                      ? 'Your poster has been saved to the cloud and database'
                      : saveError
                        ? 'Something went wrong during the save process'
                        : 'Please wait while we upload and save your design'}
                  </p>
                </div>
              </div>

              {/* Save Progress Steps */}
              <div className="px-8 py-6">
                <div className="space-y-3">
                  {saveSteps.map((step, idx) => {
                    const StepIcon = step.icon;
                    return (
                      <motion.div
                        key={step.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        className={`flex items-center gap-4 p-4 rounded-2xl border-2 transition-all duration-300 ${
                          step.status === 'done' 
                            ? 'bg-emerald-50 border-emerald-200' 
                            : step.status === 'active' 
                              ? 'bg-indigo-50 border-indigo-200 shadow-md shadow-indigo-100' 
                              : step.status === 'error'
                                ? 'bg-red-50 border-red-200'
                                : 'bg-gray-50 border-gray-100'
                        }`}
                      >
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-all ${
                          step.status === 'done' 
                            ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30' 
                            : step.status === 'active'
                              ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/30'
                              : step.status === 'error'
                                ? 'bg-red-500 text-white shadow-lg shadow-red-500/30'
                                : 'bg-gray-200 text-gray-400'
                        }`}>
                          {step.status === 'done' ? (
                            <CheckCircle2 className="w-5 h-5" />
                          ) : step.status === 'active' ? (
                            <Loader2 className="w-5 h-5 animate-spin" />
                          ) : step.status === 'error' ? (
                            <X className="w-5 h-5" />
                          ) : (
                            <StepIcon className="w-5 h-5" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-bold ${
                            step.status === 'done' ? 'text-emerald-700' :
                            step.status === 'active' ? 'text-indigo-700' :
                            step.status === 'error' ? 'text-red-700' :
                            'text-gray-400'
                          }`}>
                            {step.label}
                          </p>
                        </div>
                        {step.status === 'done' && (
                          <motion.span 
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            className="text-[9px] font-black text-emerald-600 bg-emerald-100 px-2.5 py-1 rounded-lg uppercase tracking-widest"
                          >
                            Done
                          </motion.span>
                        )}
                      </motion.div>
                    );
                  })}
                </div>

                {/* Error Message */}
                {saveError && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-4 p-4 bg-red-50 rounded-2xl border border-red-200"
                  >
                    <p className="text-sm text-red-700 font-medium">{saveError}</p>
                  </motion.div>
                )}

                {/* Success Details */}
                {saveComplete && savedImageUrl && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="mt-5 p-4 bg-gray-50 rounded-2xl border border-gray-100"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-16 h-20 rounded-xl overflow-hidden border border-gray-200 shadow-sm flex-shrink-0">
                        <img src={savedImageUrl} alt="Saved poster" className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Cloudinary URL</p>
                        <p className="text-xs text-gray-600 font-medium truncate">{savedImageUrl}</p>
                        <div className="flex gap-2 mt-3">
                          <button 
                            onClick={() => { navigator.clipboard.writeText(savedImageUrl); }}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-gray-200 text-[10px] font-bold text-gray-600 hover:bg-gray-100 transition-all"
                          >
                            <Copy className="w-3 h-3" /> Copy URL
                          </button>
                          <a
                            href={savedImageUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-gray-200 text-[10px] font-bold text-gray-600 hover:bg-gray-100 transition-all"
                          >
                            <ExternalLink className="w-3 h-3" /> View
                          </a>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Modal Footer Actions */}
              <div className="px-8 pb-8">
                {saveComplete ? (
                  <div className="flex flex-col-reverse sm:flex-row gap-3">
                    <button
                      onClick={closeSaveModal}
                      className="flex-1 min-h-[44px] py-3.5 rounded-2xl bg-gray-100 text-gray-700 font-bold hover:bg-gray-200 transition-all text-sm"
                    >
                      Stay on Preview
                    </button>
                    <button
                      onClick={handleNavigateAfterSave}
                      className={`flex-1 min-h-[44px] py-3.5 rounded-2xl font-black text-white text-sm flex items-center justify-center gap-2 shadow-lg transition-all active:scale-95 ${
                        saveMode === 'publish' 
                          ? 'bg-gradient-to-r from-violet-600 to-indigo-600 shadow-indigo-500/25 hover:opacity-90' 
                          : 'bg-gradient-to-r from-emerald-500 to-teal-600 shadow-emerald-500/25 hover:opacity-90'
                      }`}
                    >
                      {saveMode === 'publish' ? (
                        <>
                          <Send className="w-4 h-4" /> Go to Publish
                        </>
                      ) : (
                        <>
                          <History className="w-4 h-4" /> View in Vault
                        </>
                      )}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                ) : saveError ? (
                  <div className="flex flex-col-reverse sm:flex-row gap-3">
                    <button
                      onClick={closeSaveModal}
                      className="flex-1 min-h-[44px] py-3.5 rounded-2xl bg-gray-100 text-gray-700 font-bold hover:bg-gray-200 transition-all text-sm"
                    >
                      Close
                    </button>
                    <button
                      onClick={() => {
                        closeSaveModal();
                        setTimeout(() => handleSavePoster(saveMode || 'save'), 300);
                      }}
                      className="flex-1 min-h-[44px] py-3.5 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-black text-sm shadow-lg shadow-indigo-500/25 hover:opacity-90 transition-all active:scale-95 flex items-center justify-center gap-2"
                    >
                      <RotateCcw className="w-4 h-4" /> Retry
                    </button>
                  </div>
                ) : (
                  <div className="text-center">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                      Please don't close this window
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Fullscreen overlay */}
      {isFullscreen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
          onClick={() => setIsFullscreen(false)}
        />
      )}

      {/* Gallery Picker Modal */}
      <AnimatePresence>
        {showGalleryPicker && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowGalleryPicker(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden max-h-[80vh] flex flex-col"
            >
              <div className="px-4 sm:px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">Select Gallery Image</h2>
                  <p className="text-sm text-gray-500">Pick an image to include in your poster</p>
                </div>
                <button
                  onClick={() => setShowGalleryPicker(false)}
                  className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4">
                {galleryImages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <ImageIcon className="w-12 h-12 text-gray-300 mb-3" />
                    <p className="text-gray-500">No gallery images available</p>
                    <p className="text-xs text-gray-400 mt-1">Upload images in Gallery Management first</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                      {galleryImages.map((img) => (
                        <button
                          key={img.id}
                          onClick={() => {
                            setSelectedGalleryImages(prev => 
                              prev.includes(img.imageURL) 
                                ? prev.filter(i => i !== img.imageURL)
                                : [...prev, img.imageURL]
                            );
                          }}
                          className={`group aspect-square rounded-xl overflow-hidden border-2 transition-all hover:shadow-lg relative ${
                            selectedGalleryImages.includes(img.imageURL) 
                              ? 'border-purple-500 shadow-md shadow-purple-200' 
                              : 'border-gray-200 hover:border-purple-300'
                          }`}
                        >
                          <img
                            src={img.imageURL}
                            alt={img.title}
                            className={`w-full h-full object-cover transition-transform ${
                              selectedGalleryImages.includes(img.imageURL) ? 'scale-105 opacity-90' : 'group-hover:scale-105'
                            }`}
                            loading="lazy"
                          />
                          {selectedGalleryImages.includes(img.imageURL) && (
                            <div className="absolute inset-0 bg-purple-500/20 flex items-center justify-center">
                              <div className="w-8 h-8 rounded-full bg-purple-500 text-white flex items-center justify-center shadow-lg">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                </svg>
                              </div>
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                    <div className="flex justify-end pt-3 border-t border-gray-100">
                      <button
                        onClick={() => setShowGalleryPicker(false)}
                        className="px-6 py-2.5 bg-gradient-to-r from-violet-500 to-purple-600 text-white font-medium rounded-xl hover:opacity-90 transition-all shadow-sm"
                      >
                        Done ({selectedGalleryImages.length} selected)
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AIPosterGenerator;

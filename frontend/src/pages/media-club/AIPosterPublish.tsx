import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  Trash2,
  Plus,
  Monitor,
  Check,
  X,
  Search,
  Loader2,
  Settings,
  Clock,
  Layers,
  Zap,
  Eye,
  ArrowRight,
  ArrowLeft,
  Save,
  GripVertical,
  ChevronRight,
  Play,
  Pause,
  RotateCcw,
  MoveHorizontal,
  CheckCircle2,
  AlertTriangle,
  Home,
  ExternalLink,
  Upload,
  ImagePlus
} from 'lucide-react';
import { useSearchParams, useNavigate } from 'react-router-dom';

/* ΓöÇΓöÇΓöÇ Types ΓöÇΓöÇΓöÇ */
interface PosterHistoryItem {
  id: number;
  prompt: string;
  template: string;
  style: string;
  imageUrl: string | null;
  createdAt: string;
}

interface SlotData {
  id: number | null;
  imageUrl: string | null;
  prompt: string | null;
  template: string | null;
  connectPage: string | null;
}

interface PublishConfig {
  animation: 'scroll' | 'blink' | 'static';
  speed: number;
  slotCount: number;
}

/* ΓöÇΓöÇΓöÇ Step Definitions ΓöÇΓöÇΓöÇ */
const STEPS = [
  { id: 1, title: 'Configure', subtitle: 'Layout & Count' },
  { id: 2, title: 'Assign', subtitle: 'Pick Posters' },
  { id: 3, title: 'Animate', subtitle: 'Motion Effects' },
  { id: 4, title: 'Preview', subtitle: 'Live Preview' },
];

/* ΓöÇΓöÇΓöÇ Animation Options ΓöÇΓöÇΓöÇ */
const ANIMATION_OPTIONS = [
  {
    id: 'scroll' as const,
    name: 'Chain Scroll',
    desc: 'Posters scroll horizontally in a continuous loop ΓÇö like a film strip.',
    icon: MoveHorizontal,
    gradient: 'from-blue-500 to-cyan-500',
  },
  {
    id: 'blink' as const,
    name: 'Pulse Fade',
    desc: 'Posters gently pulse with a rhythmic fade ΓÇö draws attention.',
    icon: Zap,
    gradient: 'from-purple-500 to-pink-500',
  },
  {
    id: 'static' as const,
    name: 'Static Grid',
    desc: 'No animation ΓÇö posters display in a clean, fixed grid layout.',
    icon: Layers,
    gradient: 'from-slate-500 to-zinc-600',
  },
];

const TEMPLATE_ROUTE_MAP: Record<string, '/events' | '/gallery' | '/sports'> = {
  'Match Announcement': '/sports',
  'Tournament Registration': '/sports',
  'Team Tryouts': '/sports',
  'Victory Celebration': '/sports',
  'Party Invitation': '/events',
  'Festival Poster': '/events',
  'Concert Announcement': '/events',
  'Networking Event': '/events',
  'Study Room Reminders': '/gallery',
  'Venue Availability': '/gallery',
  'Campus Tour Registration': '/gallery',
  'Seminar Invitation': '/events',
  'Workshop Registration': '/events',
  'Guest Lecture': '/events',
  'Research Symposium': '/events',
  'Club Recruitment': '/events',
  'Photography Contest': '/gallery',
  'Charity Drive': '/events',
  'Gaming Tournament': '/events',
  'Cultural Night Invite': '/events',
  'Food Festival Registration': '/events',
  'Art Exhibition': '/gallery',
  'Traditional Dance': '/events',
};

const ROUTE_LABEL_MAP: Record<'/events' | '/gallery' | '/sports', string> = {
  '/events': 'Events',
  '/gallery': 'Gallery',
  '/sports': 'Sports',
};

const getPosterRoute = (template?: string | null): '/events' | '/gallery' | '/sports' => {
  if (!template) return '/events';
  return TEMPLATE_ROUTE_MAP[template] || '/events';
};

const getRouteLabel = (template?: string | null): string => {
  return ROUTE_LABEL_MAP[getPosterRoute(template)];
};

/* ΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉ */

const AIPosterPublish: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  /* ΓöÇΓöÇΓöÇ Wizard State ΓöÇΓöÇΓöÇ */
  const [step, setStep] = useState(1);

  /* ΓöÇΓöÇΓöÇ Config ΓöÇΓöÇΓöÇ */
  const [config, setConfig] = useState<PublishConfig>({
    animation: 'scroll',
    speed: 5,
    slotCount: 3,
  });

  /* ΓöÇΓöÇΓöÇ Slot Data ΓöÇΓöÇΓöÇ */
  const [slots, setSlots] = useState<SlotData[]>([]);

  /* ΓöÇΓöÇΓöÇ History ΓöÇΓöÇΓöÇ */
  const [history, setHistory] = useState<PosterHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);

  /* ΓöÇΓöÇΓöÇ Picker ΓöÇΓöÇΓöÇ */
  const [pickingSlot, setPickingSlot] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  /* ΓöÇΓöÇΓöÇ Preview ΓöÇΓöÇΓöÇ */
  const [previewPlaying, setPreviewPlaying] = useState(true);

  /* ΓöÇΓöÇΓöÇ Toast / Success ΓöÇΓöÇΓöÇ */
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [showPublishSuccess, setShowPublishSuccess] = useState(false);

  /* ΓöÇΓöÇΓöÇ Page Chooser ΓöÇΓöÇΓöÇ */
  const [pendingDesignId, setPendingDesignId] = useState<number | null>(null);

  /* ΓöÇΓöÇΓöÇ External Upload ΓöÇΓöÇΓöÇ */
  const [uploading, setUploading] = useState(false);
  const uploadRef = React.useRef<HTMLInputElement>(null);

  /* ΓöÇΓöÇΓöÇ Auto-dismiss toast ΓöÇΓöÇΓöÇ */
  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  /* ΓöÇΓöÇΓöÇ Direct publish from generator ΓöÇΓöÇΓöÇ */
  const publishId = searchParams.get('publishId');

  /* ΓöÇΓöÇΓöÇ Fetch everything on mount ΓöÇΓöÇΓöÇ */
  useEffect(() => {
    fetchAll();
  }, []);

  /* ΓöÇΓöÇΓöÇ Auto-open picker if publishId present ΓöÇΓöÇΓöÇ */
  useEffect(() => {
    if (publishId && !loading && history.length > 0) {
      // Jump to step 2 and open picker for first empty slot
      setStep(2);
      const emptyIdx = slots.findIndex((s) => !s.id);
      setPickingSlot(emptyIdx >= 0 ? emptyIdx : 0);
    }
  }, [publishId, loading, history.length]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('accessToken');

      // Settings
      const cfgRes = await fetch('/api/public/publish-settings');
      const cfgData = await cfgRes.json();
      const serverCfg: PublishConfig = cfgData.data || { animation: 'scroll', speed: 5, slotCount: 3 };
      setConfig(serverCfg);

      // Featured posters
      const featRes = await fetch('/api/public/featured-posters');
      const featData = await featRes.json();
      const newSlots: SlotData[] = Array.from({ length: serverCfg.slotCount }, () => ({
        id: null,
        imageUrl: null,
        prompt: null,
        template: null,
        connectPage: null,
      }));
      (featData.data || []).forEach((f: any) => {
        if (f.slotIndex >= 0 && f.slotIndex < serverCfg.slotCount) {
          newSlots[f.slotIndex] = { id: f.id, imageUrl: f.imageUrl, prompt: f.prompt, template: f.template, connectPage: f.connectPage || null };
        }
      });
      setSlots(newSlots);

      // History
      const histRes = await fetch('/api/design/history', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const histData = await histRes.json();
      setHistory(histData.data || []);
    } catch (err) {
      console.error('Fetch failed:', err);
    } finally {
      setLoading(false);
    }
  };

  /* ΓöÇΓöÇΓöÇ When slot count changes, resize slots array ΓöÇΓöÇΓöÇ */
  useEffect(() => {
    setSlots((prev) => {
      const next: SlotData[] = Array.from({ length: config.slotCount }, (_, i) =>
        prev[i] || { id: null, imageUrl: null, prompt: null, template: null, connectPage: null }
      );
      return next;
    });
  }, [config.slotCount]);

  /* ΓöÇΓöÇΓöÇ Publish a poster to a slot ΓöÇΓöÇΓöÇ */
  const handlePublish = async (designId: number, slotIndex: number, connectPage: string) => {
    try {
      const token = localStorage.getItem('accessToken');
      const res = await fetch('/api/design/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ designId, slotIndex, connectPage }),
      });
      if (res.ok) {
        setPendingDesignId(null);
        setPickingSlot(null);
        await fetchAll();
      }
    } catch (err) {
      console.error('Publish failed:', err);
    }
  };

  /* ΓöÇΓöÇΓöÇ Unpublish / clear a slot ΓöÇΓöÇΓöÇ */
  const handleUnpublish = async (slotIndex: number) => {
    try {
      const token = localStorage.getItem('accessToken');
      await fetch(`/api/design/unpublish/${slotIndex}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      await fetchAll();
    } catch (err) {
      console.error('Unpublish failed:', err);
    }
  };

  /* ΓöÇΓöÇΓöÇ Save full configuration ΓöÇΓöÇΓöÇ */
  const handleSaveConfig = async () => {
    setSavingConfig(true);
    try {
      const token = localStorage.getItem('accessToken');
      const res = await fetch('/api/design/publish-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(config),
      });
      if (res.ok) {
        setShowPublishSuccess(true);
      } else {
        setToastMessage({ text: 'Failed to save configuration', type: 'error' });
      }
    } catch (err) {
      console.error('Save config failed:', err);
      setToastMessage({ text: 'Failed to save configuration', type: 'error' });
    } finally {
      setSavingConfig(false);
    }
  };

  /* ΓöÇΓöÇΓöÇ External poster upload handler ΓöÇΓöÇΓöÇ */
  const handleExternalUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setToastMessage({ text: 'Only JPG, PNG, or WEBP images are allowed', type: 'error' });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setToastMessage({ text: 'Image must be under 10 MB', type: 'error' });
      return;
    }
    setUploading(true);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const token = localStorage.getItem('accessToken');
      const res = await fetch('/api/design/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          design: { template: 'blank', width: 800, height: 1100, background: { type: 'solid', value: '#ffffff' }, elements: [] },
          prompt: file.name.replace(/\.[^.]+$/, ''),
          template: 'External Upload',
          style: 'Custom',
          imageBase64: base64,
        }),
      });
      if (res.ok) {
        setToastMessage({ text: 'Poster uploaded successfully!', type: 'success' });
        await fetchAll();
      } else {
        setToastMessage({ text: 'Upload failed. Please try again.', type: 'error' });
      }
    } catch {
      setToastMessage({ text: 'Upload failed. Please try again.', type: 'error' });
    } finally {
      setUploading(false);
      if (uploadRef.current) uploadRef.current.value = '';
    }
  };

  /* ΓöÇΓöÇΓöÇ Filtered history for picker ΓöÇΓöÇΓöÇ */
  const filteredHistory = useMemo(
    () =>
      history.filter(
        (p) =>
          p.prompt.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.template.toLowerCase().includes(searchTerm.toLowerCase())
      ),
    [history, searchTerm]
  );

  /* ΓöÇΓöÇΓöÇ Filled slots count ΓöÇΓöÇΓöÇ */
  const filledCount = slots.filter((s) => s.id).length;

  /* ΓöÇΓöÇΓöÇ Already-assigned poster IDs (to prevent duplicates) ΓöÇΓöÇΓöÇ */
  const assignedMap = useMemo(() => {
    const map = new Map<number, number>();
    slots.forEach((s, i) => { if (s.id) map.set(s.id, i); });
    return map;
  }, [slots]);

  /* ΓöÇΓöÇΓöÇ Animation preview speed calculation ΓöÇΓöÇΓöÇ */
  const scrollDuration = 35 - config.speed * 3;
  const blinkDuration = 2.5 - config.speed * 0.2;

  /* ΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉ */
  /* ΓöÇΓöÇΓöÇ STEP PROGRESS BAR ΓöÇΓöÇΓöÇ */
  const renderProgressBar = () => (
    <div className="w-full pb-2 mb-8 sm:mb-12">
      <div className="flex items-center gap-0 w-full max-w-2xl mx-auto px-2 sm:px-0">
        {STEPS.map((s, i) => {
          const isActive = step === s.id;
          const isDone = step > s.id;
          return (
            <React.Fragment key={s.id}>
              <button
                onClick={() => setStep(s.id)}
                className="flex flex-col items-center group relative z-10"
              >
                <div
                  className={`w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center text-xs sm:text-sm font-black transition-all duration-300 shadow-sm ${
                    isDone
                      ? 'bg-emerald-500 text-white shadow-emerald-500/30'
                      : isActive
                      ? 'bg-indigo-600 text-white shadow-indigo-600/30 scale-110'
                      : 'bg-white text-gray-400 border-2 border-gray-200 group-hover:border-indigo-300'
                  }`}
                >
                  {isDone ? <Check className="w-4 h-4 sm:w-5 sm:h-5" /> : s.id}
                </div>
                <span
                  className={`mt-1.5 sm:mt-2 text-[8px] sm:text-[10px] font-black uppercase tracking-wider sm:tracking-widest transition-colors ${
                    isActive ? 'text-indigo-600' : isDone ? 'text-emerald-600' : 'text-gray-400'
                  }`}
                >
                  {s.title}
                </span>
                <span className="text-[7px] sm:text-[8px] font-bold text-gray-300 uppercase tracking-wider hidden sm:block">
                  {s.subtitle}
                </span>
              </button>
              {i < STEPS.length - 1 && (
                <div className="flex-1 h-0.5 mx-0.5 sm:mx-1 relative top-[-8px] sm:top-[-12px]">
                  <div className="h-full bg-gray-200 rounded-full" />
                  <motion.div
                    className="absolute top-0 left-0 h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full"
                    initial={{ width: '0%' }}
                    animate={{ width: isDone ? '100%' : '0%' }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );

  /* ΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉ */
  /* ΓöÇΓöÇΓöÇ STEP 1: Configure Slot Count ΓöÇΓöÇΓöÇ */
  const renderStep1 = () => (
    <motion.div
      key="step1"
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -40 }}
      className="max-w-2xl mx-auto"
    >
      <div className="text-center mb-6 sm:mb-10">
        <div className="inline-flex items-center gap-2 bg-indigo-50 text-indigo-600 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em] border border-indigo-100 mb-4">
          <Layers className="w-3.5 h-3.5" /> Step 1
        </div>
        <h2 className="text-xl sm:text-3xl font-black text-gray-900 tracking-tight">
          How many posters on the <span className="text-indigo-600 italic">Home Page</span>?
        </h2>
        <p className="text-gray-400 font-medium mt-2 text-xs sm:text-sm">
          Select the number of poster holders. Each one will display a poster on the landing page.
        </p>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 sm:gap-4 mb-8 sm:mb-12">
        {[1, 2, 3, 4, 5].map((num) => (
          <button
            key={num}
            onClick={() => setConfig((p) => ({ ...p, slotCount: num }))}
            className={`relative aspect-square rounded-3xl flex flex-col items-center justify-center gap-2 border-3 transition-all duration-300 ${
              config.slotCount === num
                ? 'bg-indigo-600 border-indigo-600 text-white shadow-2xl shadow-indigo-600/30 scale-105'
                : 'bg-white border-gray-200 text-gray-400 hover:border-indigo-300 hover:text-indigo-500 hover:shadow-lg'
            }`}
          >
            <span className="text-4xl font-black">{num}</span>
            <span className="text-[9px] font-bold uppercase tracking-widest opacity-70">
              {num === 1 ? 'Poster' : 'Posters'}
            </span>
            {config.slotCount === num && (
              <motion.div
                layoutId="selector"
                className="absolute -top-2 -right-2 w-7 h-7 bg-emerald-500 rounded-xl flex items-center justify-center shadow-lg"
              >
                <Check className="w-4 h-4 text-white" />
              </motion.div>
            )}
          </button>
        ))}
      </div>

      {/* Quick visual preview of holders */}
      <div className="bg-gray-50 rounded-2xl sm:rounded-3xl p-5 sm:p-8 border border-gray-100">
        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4 text-center">
          Preview ΓÇö {config.slotCount} holder{config.slotCount > 1 ? 's' : ''} on home page
        </p>
        <div className="flex gap-3 justify-center">
          {Array.from({ length: config.slotCount }).map((_, i) => (
            <motion.div
              key={i}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: i * 0.08, type: 'spring', damping: 15 }}
              className="w-16 h-22 rounded-2xl bg-gradient-to-br from-indigo-100 to-purple-100 border-2 border-dashed border-indigo-300 flex items-center justify-center"
              style={{ aspectRatio: '3/4' }}
            >
              <span className="text-[10px] font-black text-indigo-400">{i + 1}</span>
            </motion.div>
          ))}
        </div>
      </div>

      <div className="flex justify-end mt-8">
        <button
          onClick={() => setStep(2)}
          className="w-full sm:w-auto px-8 py-3.5 min-h-[44px] bg-indigo-600 text-white font-black rounded-2xl shadow-lg shadow-indigo-600/20 hover:shadow-xl hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2"
        >
          Next: Assign Posters <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );

  /* ΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉ */
  /* ΓöÇΓöÇΓöÇ STEP 2: Assign Posters ΓöÇΓöÇΓöÇ */
  const renderStep2 = () => (
    <motion.div
      key="step2"
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -40 }}
    >
      <div className="text-center mb-6 sm:mb-10">
        <div className="inline-flex items-center gap-2 bg-violet-50 text-violet-600 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em] border border-violet-100 mb-4">
          <GripVertical className="w-3.5 h-3.5" /> Step 2
        </div>
        <h2 className="text-xl sm:text-3xl font-black text-gray-900 tracking-tight">
          Assign posters to each <span className="text-violet-600 italic">position</span>
        </h2>
        <p className="text-gray-400 font-medium mt-2 text-xs sm:text-sm">
          Position 1 displays first, Position {config.slotCount} displays last. Click a holder to pick a design.
        </p>
        <p className="text-gray-400 font-medium mt-1 text-[10px] sm:text-xs flex items-center justify-center gap-1.5">
          <ImagePlus className="w-3.5 h-3.5 text-emerald-500" />
          You can also <span className="text-emerald-600 font-black">upload external posters</span> from the picker overlay
        </p>
      </div>

      <div className={`grid gap-8 mb-8 ${
        config.slotCount <= 3 ? 'grid-cols-1 md:grid-cols-3 max-w-4xl mx-auto' : 
        config.slotCount === 4 ? 'grid-cols-2 md:grid-cols-4 max-w-5xl mx-auto' :
        'grid-cols-2 md:grid-cols-5 max-w-6xl mx-auto'
      }`}>
        {slots.map((slot, idx) => (
          <div key={idx} className="flex flex-col gap-3">
            {/* Position badge */}
            <div className="flex items-center justify-between px-1">
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                Position {idx + 1}
              </span>
              {slot.id ? (
                <span className="flex items-center gap-1 text-[9px] font-black text-emerald-500 uppercase tracking-widest bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-100">
                  <Check className="w-3 h-3" /> Assigned
                </span>
              ) : (
                <span className="text-[9px] font-bold text-gray-300 uppercase">Empty</span>
              )}
            </div>

            {/* Slot Card */}
            <div
              className={`group relative rounded-2xl sm:rounded-[32px] overflow-hidden border-3 transition-all duration-300 cursor-pointer ${
                slot.id
                  ? 'border-indigo-200 bg-white shadow-xl hover:shadow-2xl hover:border-indigo-400'
                  : 'border-dashed border-gray-200 bg-gray-50 hover:bg-white hover:border-indigo-400 hover:shadow-lg'
              }`}
              style={{ aspectRatio: '3/4.2' }}
              onClick={() => setPickingSlot(idx)}
            >
              {slot.id ? (
                <>
                  <img
                    src={slot.imageUrl || ''}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    alt=""
                  />
                  {/* Order indicator */}
                  <div className="absolute top-3 left-3 z-20 w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black text-xs shadow-lg">
                    {idx + 1}
                  </div>
                  <div className="absolute top-3 right-3 z-20 px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur text-white text-[9px] font-black uppercase tracking-widest border border-white/20 inline-flex items-center gap-1">
                    <ExternalLink className="w-3 h-3" /> {slot.connectPage ? ROUTE_LABEL_MAP[slot.connectPage as '/events' | '/gallery' | '/sports'] || slot.connectPage : getRouteLabel(slot.template)}
                  </div>
                  {/* Hover overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-5">
                    <p className="text-white text-[10px] font-bold italic line-clamp-2 mb-3">
                      "{slot.prompt}"
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={(e) => { e.stopPropagation(); setPickingSlot(idx); }}
                        className="flex-1 py-2.5 bg-white/20 backdrop-blur text-white rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-white/30 transition-all"
                      >
                        Replace
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleUnpublish(idx); }}
                        className="p-2.5 bg-red-500/80 backdrop-blur text-white rounded-xl hover:bg-red-600 transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center h-full gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-white shadow-md border border-gray-100 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Plus className="w-7 h-7 text-indigo-500" />
                  </div>
                  <div className="text-center">
                    <p className="text-[11px] font-black text-gray-800 uppercase tracking-wider">Select Design</p>
                    <p className="text-[9px] font-medium text-gray-400 mt-0.5 max-w-[100px]">
                      Tap to choose a poster
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Nav */}
      <div className="flex flex-col-reverse sm:flex-row justify-between gap-3 mt-8">
        <button
          onClick={() => setStep(1)}
          className="w-full sm:w-auto px-6 py-3 min-h-[44px] bg-gray-100 text-gray-600 font-bold rounded-2xl hover:bg-gray-200 transition-all flex items-center justify-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <button
          onClick={() => setStep(3)}
          className="w-full sm:w-auto px-8 py-3.5 min-h-[44px] bg-indigo-600 text-white font-black rounded-2xl shadow-lg shadow-indigo-600/20 hover:shadow-xl hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2"
        >
          Next: Animation <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );

  /* ΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉ */
  /* ΓöÇΓöÇΓöÇ STEP 3: Animation Settings ΓöÇΓöÇΓöÇ */
  const renderStep3 = () => (
    <motion.div
      key="step3"
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -40 }}
      className="max-w-3xl mx-auto"
    >
      <div className="text-center mb-6 sm:mb-10">
        <div className="inline-flex items-center gap-2 bg-pink-50 text-pink-600 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em] border border-pink-100 mb-4">
          <Zap className="w-3.5 h-3.5" /> Step 3
        </div>
        <h2 className="text-xl sm:text-3xl font-black text-gray-900 tracking-tight">
          Choose the <span className="text-pink-600 italic">animation</span>
        </h2>
        <p className="text-gray-400 font-medium mt-2 text-xs sm:text-sm">
          Select how posters transition on the home page and set the speed.
        </p>
      </div>

      {/* Animation Type Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        {ANIMATION_OPTIONS.map((anim) => {
          const isSelected = config.animation === anim.id;
          return (
            <button
              key={anim.id}
              onClick={() => setConfig((p) => ({ ...p, animation: anim.id }))}
              className={`relative text-left p-6 rounded-[28px] border-3 transition-all duration-300 ${
                isSelected
                  ? 'border-indigo-500 bg-white shadow-2xl shadow-indigo-500/10 scale-[1.02]'
                  : 'border-gray-200 bg-white hover:border-indigo-200 hover:shadow-lg'
              }`}
            >
              {isSelected && (
                <motion.div
                  layoutId="anim-check"
                  className="absolute -top-2 -right-2 w-7 h-7 bg-emerald-500 rounded-xl flex items-center justify-center shadow-lg"
                >
                  <Check className="w-4 h-4 text-white" />
                </motion.div>
              )}
              <div
                className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${anim.gradient} flex items-center justify-center mb-4`}
              >
                <anim.icon className="w-6 h-6 text-white" />
              </div>
              <h4 className="text-sm font-black text-gray-900 uppercase tracking-wider mb-1">
                {anim.name}
              </h4>
              <p className="text-[11px] font-medium text-gray-400 leading-relaxed">
                {anim.desc}
              </p>
            </button>
          );
        })}
      </div>

      {/* Speed Slider */}
      {config.animation !== 'static' && (
        <div className="bg-gray-50 rounded-3xl p-8 border border-gray-100 mb-10">
          <div className="flex items-center gap-3 mb-6">
            <Clock className="w-5 h-5 text-gray-400" />
            <h4 className="text-sm font-black text-gray-900 uppercase tracking-widest">
              {config.animation === 'scroll' ? 'Scroll Speed' : 'Pulse Speed'}
            </h4>
          </div>
          <input
            type="range"
            min="1"
            max="10"
            value={config.speed}
            onChange={(e) => setConfig((p) => ({ ...p, speed: parseInt(e.target.value) }))}
            className="w-full h-2.5 bg-gray-200 rounded-full appearance-none cursor-pointer accent-indigo-600"
          />
          <div className="flex justify-between mt-3">
            <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">
              ≡ƒÉó Slow & Elegant
            </span>
            <span className="text-sm font-black text-indigo-600 bg-indigo-50 px-3 py-0.5 rounded-lg border border-indigo-100">
              Level {config.speed}
            </span>
            <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">
              ΓÜí Hyper Motion
            </span>
          </div>
        </div>
      )}

      {/* Nav */}
      <div className="flex flex-col-reverse sm:flex-row justify-between gap-3 mt-8">
        <button
          onClick={() => setStep(2)}
          className="w-full sm:w-auto px-6 py-3 min-h-[44px] bg-gray-100 text-gray-600 font-bold rounded-2xl hover:bg-gray-200 transition-all flex items-center justify-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <button
          onClick={() => setStep(4)}
          className="w-full sm:w-auto px-8 py-3.5 min-h-[44px] bg-indigo-600 text-white font-black rounded-2xl shadow-lg shadow-indigo-600/20 hover:shadow-xl hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2"
        >
          Next: Preview <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );

  /* ΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉ */
  /* ΓöÇΓöÇΓöÇ STEP 4: Preview & Save ΓöÇΓöÇΓöÇ */
  const filledSlots = slots.filter((s) => s.id);

  const renderStep4 = () => (
    <motion.div
      key="step4"
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -40 }}
    >
      <div className="text-center mb-6 sm:mb-10">
        <div className="inline-flex items-center gap-2 bg-emerald-50 text-emerald-600 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em] border border-emerald-100 mb-4">
          <Eye className="w-3.5 h-3.5" /> Step 4
        </div>
        <h2 className="text-xl sm:text-3xl font-black text-gray-900 tracking-tight">
          Live <span className="text-emerald-600 italic">Preview</span>
        </h2>
        <p className="text-gray-400 font-medium mt-2 text-xs sm:text-sm">
          This is exactly how the posters will appear on the home page.
        </p>
      </div>

      {/* Preview Controls */}
      <div className="flex flex-wrap items-center justify-center gap-3 mb-8">
        <button
          onClick={() => setPreviewPlaying(!previewPlaying)}
          className={`px-5 py-2.5 min-h-[44px] rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 transition-all ${
            previewPlaying
              ? 'bg-red-50 text-red-600 border border-red-200 hover:bg-red-100'
              : 'bg-emerald-50 text-emerald-600 border border-emerald-200 hover:bg-emerald-100'
          }`}
        >
          {previewPlaying ? (
            <>
              <Pause className="w-4 h-4" /> Pause
            </>
          ) : (
            <>
              <Play className="w-4 h-4" /> Play
            </>
          )}
        </button>
        <div className="flex items-center gap-2 px-4 py-2 bg-gray-50 rounded-xl border border-gray-100 text-xs font-bold text-gray-500">
          <Settings className="w-4 h-4" />
          {ANIMATION_OPTIONS.find((a) => a.id === config.animation)?.name} ΓÇó Speed {config.speed}
        </div>
      </div>

      {/* Preview Canvas */}
      <div className="bg-[#fafafa] rounded-2xl sm:rounded-[40px] border border-gray-100 p-3 sm:p-10 overflow-hidden shadow-inner mb-8">
        {filledSlots.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-gray-400 font-bold italic">No posters assigned yet. Go back to Step 2.</p>
          </div>
        ) : config.animation === 'scroll' && previewPlaying ? (
          <div className="w-full overflow-hidden">
            <motion.div
              className="flex gap-8"
              animate={{ x: ['0%', '-50%'] }}
              transition={{ duration: scrollDuration, repeat: Infinity, ease: 'linear' }}
              style={{ width: 'fit-content' }}
            >
              {[...filledSlots, ...filledSlots].map((s, i) => (
                <div
                  key={`preview-${i}`}
                  className="relative flex-shrink-0 w-[160px] sm:w-[220px] md:w-[260px] aspect-[3/4.2] rounded-2xl sm:rounded-[32px] overflow-hidden shadow-lg border border-white/20"
                >
                  <img src={s.imageUrl || ''} className="w-full h-full object-cover" alt="" />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-900 to-transparent p-5 pt-10">
                    <p className="text-white text-[10px] font-bold italic line-clamp-2">
                      "{s.prompt}"
                    </p>
                  </div>
                </div>
              ))}
            </motion.div>
          </div>
        ) : config.animation === 'blink' ? (
          <div className="flex gap-8 justify-center flex-wrap">
            {filledSlots.map((s, i) => (
              <motion.div
                key={`blink-${i}`}
                animate={
                  previewPlaying
                    ? { opacity: [1, 0.3, 1], scale: [1, 0.97, 1] }
                    : {}
                }
                transition={{
                  duration: blinkDuration,
                  repeat: Infinity,
                  delay: i * 0.3,
                  ease: 'easeInOut',
                }}
                className="relative flex-shrink-0 w-[160px] sm:w-[220px] md:w-[260px] aspect-[3/4.2] rounded-2xl sm:rounded-[32px] overflow-hidden shadow-lg border border-white/20"
              >
                <img src={s.imageUrl || ''} className="w-full h-full object-cover" alt="" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-900 to-transparent p-5 pt-10">
                  <p className="text-white text-[10px] font-bold italic line-clamp-2">
                    "{s.prompt}"
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="flex gap-8 justify-center flex-wrap">
            {filledSlots.map((s, i) => (
              <motion.div
                key={`static-${i}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="relative flex-shrink-0 w-[160px] sm:w-[220px] md:w-[260px] aspect-[3/4.2] rounded-2xl sm:rounded-[32px] overflow-hidden shadow-lg border border-white/20"
              >
                <img src={s.imageUrl || ''} className="w-full h-full object-cover" alt="" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-900 to-transparent p-5 pt-10">
                  <p className="text-white text-[10px] font-bold italic line-clamp-2">
                    "{s.prompt}"
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Summary + Save */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-100 shadow-sm p-4 sm:p-8 mb-8">
        <h4 className="text-sm font-black text-gray-900 uppercase tracking-widest mb-4">
          Configuration Summary
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
          <div className="bg-indigo-50 rounded-2xl p-4 border border-indigo-100">
            <span className="text-2xl font-black text-indigo-600">{config.slotCount}</span>
            <p className="text-[9px] font-black text-indigo-400 uppercase tracking-widest mt-1">
              Holder{config.slotCount > 1 ? 's' : ''}
            </p>
          </div>
          <div className="bg-violet-50 rounded-2xl p-4 border border-violet-100">
            <span className="text-lg font-black text-violet-600 capitalize">{config.animation}</span>
            <p className="text-[9px] font-black text-violet-400 uppercase tracking-widest mt-1">
              Animation
            </p>
          </div>
          <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-100">
            <span className="text-2xl font-black text-emerald-600">
              {filledCount}/{config.slotCount}
            </span>
            <p className="text-[9px] font-black text-emerald-400 uppercase tracking-widest mt-1">
              Assigned
            </p>
          </div>
        </div>
      </div>

      {/* Nav + Save */}
      <div className="flex flex-col-reverse sm:flex-row justify-between gap-3">
        <button
          onClick={() => setStep(3)}
          className="w-full sm:w-auto px-6 py-3 min-h-[44px] bg-gray-100 text-gray-600 font-bold rounded-2xl hover:bg-gray-200 transition-all flex items-center justify-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <button
          onClick={handleSaveConfig}
          disabled={savingConfig}
          className="w-full sm:w-auto px-10 py-3.5 min-h-[44px] bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-black rounded-2xl shadow-lg shadow-emerald-500/20 hover:shadow-xl hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {savingConfig ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Save className="w-5 h-5" />
          )}
          Publish to Home Page
        </button>
      </div>
    </motion.div>
  );

  /* ΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉ */
  /* ΓöÇΓöÇΓöÇ PICKER OVERLAY ΓöÇΓöÇΓöÇ */
  const renderPicker = () => (
    <AnimatePresence>
      {pickingSlot !== null && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => { setPickingSlot(null); setPendingDesignId(null); }}
            className="absolute inset-0 bg-black/80 backdrop-blur-md"
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            className="relative w-full max-w-5xl bg-white rounded-t-[32px] sm:rounded-t-[48px] sm:rounded-b-[48px] shadow-2xl h-[92vh] sm:h-[85vh] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 sm:px-10 py-5 sm:py-7 border-b border-gray-100 flex items-center justify-between gap-3 bg-gradient-to-r from-indigo-50/50 to-purple-50/50">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                  <span className="text-white font-black text-lg">{pickingSlot + 1}</span>
                </div>
                <div>
                  <h3 className="text-xl font-black text-gray-900 tracking-tight">
                    Select design for Position {pickingSlot + 1}
                  </h3>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em]">
                    {history.length} designs available
                  </p>
                </div>
              </div>
              <button
                onClick={() => { setPickingSlot(null); setPendingDesignId(null); }}
                className="p-3 rounded-full bg-gray-100 text-gray-400 hover:text-gray-600 hover:rotate-90 transition-all duration-300"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Search + Upload */}
            <div className="px-4 sm:px-10 py-5 bg-gray-50/50 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by prompt or template..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-12 pr-6 py-3.5 rounded-2xl bg-white border border-gray-100 shadow-sm text-sm font-bold focus:ring-4 focus:ring-indigo-600/10 focus:border-indigo-300 transition-all"
                  />
                </div>
                <input
                  ref={uploadRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleExternalUpload}
                />
                <button
                  onClick={() => uploadRef.current?.click()}
                  disabled={uploading}
                  className="flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-emerald-500/20 hover:shadow-xl hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  {uploading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ImagePlus className="w-4 h-4" />
                  )}
                  <span className="hidden sm:inline">{uploading ? 'Uploading...' : 'Upload Poster'}</span>
                  <span className="sm:hidden">{uploading ? '...' : 'Upload'}</span>
                </button>
              </div>
            </div>

            {/* Grid */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-10">
              {filteredHistory.length === 0 ? (
                <div className="py-20 text-center opacity-40">
                  <Search className="w-12 h-12 mx-auto mb-4" />
                  <p className="text-lg font-black italic">No matches found</p>
                  <p className="text-xs font-bold uppercase tracking-widest">
                    Try different search keywords
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-6">
                  {filteredHistory.map((item) => {
                    const assignedSlot = assignedMap.get(item.id);
                    const isAssignedElsewhere = assignedSlot !== undefined && assignedSlot !== pickingSlot;
                    const isPending = pendingDesignId === item.id;
                    return (
                    <button
                      key={item.id}
                      onClick={() => !isAssignedElsewhere && setPendingDesignId(isPending ? null : item.id)}
                      disabled={isAssignedElsewhere}
                      className={`group flex flex-col text-left transition-all ${isAssignedElsewhere ? 'opacity-50 cursor-not-allowed' : 'hover:-translate-y-2'}`}
                    >
                      <div className={`aspect-[3/4.2] rounded-xl sm:rounded-[24px] overflow-hidden border shadow-sm relative mb-3 bg-gray-50 ring-offset-4 transition-all ${isAssignedElsewhere ? 'border-orange-200 ring-2 ring-orange-300/40' : isPending ? 'border-indigo-500 ring-4 ring-indigo-500/40' : 'border-gray-100 group-hover:ring-4 ring-indigo-500/30'}`}>
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            className={`w-full h-full object-cover transition-transform ${isAssignedElsewhere ? 'grayscale-[40%]' : 'group-hover:scale-110'}`}
                            alt=""
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center font-black text-[10px] text-gray-300 uppercase">
                            No Image
                          </div>
                        )}
                        {isAssignedElsewhere ? (
                          <div className="absolute inset-0 bg-orange-900/60 flex flex-col items-center justify-center gap-2">
                            <span className="px-4 py-2 bg-orange-500 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-xl">
                              Position {assignedSlot + 1}
                            </span>
                            <span className="text-white/80 text-[9px] font-bold">Already Assigned</span>
                          </div>
                        ) : isPending ? (
                          <div className="absolute inset-0 bg-indigo-600/90 flex items-center justify-center">
                            <span className="px-5 py-2 bg-white text-indigo-600 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-xl">
                              Selected — Choose Page Below
                            </span>
                          </div>
                        ) : (
                          <div className="absolute inset-0 bg-indigo-600/90 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-200">
                            <span className="px-6 py-2.5 bg-white text-indigo-600 rounded-xl font-black text-xs uppercase tracking-widest shadow-xl">
                              Select
                            </span>
                          </div>
                        )}
                      </div>
                      <p className="text-[11px] font-bold text-gray-600 leading-snug line-clamp-2 px-1 italic">
                        {item.prompt}
                      </p>
                      <div className="flex items-center gap-2 mt-1.5 px-1">
                        <span className="text-[9px] font-black text-indigo-500 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100/50 uppercase">
                          {item.template}
                        </span>
                        <span className="text-[9px] font-bold text-gray-400 italic">
                          {new Date(item.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* ── Page Chooser Bar ── */}
            <AnimatePresence>
              {pendingDesignId !== null && pickingSlot !== null && (
                <motion.div
                  initial={{ y: '100%', opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: '100%', opacity: 0 }}
                  transition={{ type: 'spring', damping: 28, stiffness: 300 }}
                  className="border-t border-gray-100 bg-gradient-to-r from-indigo-50/80 to-purple-50/80 px-4 sm:px-10 py-5"
                >
                  <p className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] mb-3 text-center">
                    Connect this poster to a page
                  </p>
                  <div className="flex items-center justify-center gap-3 flex-wrap">
                    {(['/events', '/gallery', '/sports'] as const).map((route) => (
                      <button
                        key={route}
                        onClick={() => handlePublish(pendingDesignId, pickingSlot, route)}
                        className="px-6 py-3 rounded-2xl font-black text-sm uppercase tracking-wider shadow-lg hover:shadow-xl hover:scale-[1.04] active:scale-95 transition-all border-2 flex items-center gap-2"
                        style={{
                          background: route === '/events' ? 'linear-gradient(135deg, #6366f1, #8b5cf6)' :
                                     route === '/gallery' ? 'linear-gradient(135deg, #10b981, #14b8a6)' :
                                     'linear-gradient(135deg, #f59e0b, #f97316)',
                          color: '#fff',
                          borderColor: route === '/events' ? '#6366f1' : route === '/gallery' ? '#10b981' : '#f59e0b',
                        }}
                      >
                        <ExternalLink className="w-4 h-4" />
                        {ROUTE_LABEL_MAP[route]}
                      </button>
                    ))}
                    <button
                      onClick={() => setPendingDesignId(null)}
                      className="px-5 py-3 rounded-2xl bg-gray-100 text-gray-500 font-bold text-sm hover:bg-gray-200 transition-all"
                    >
                      Cancel
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  /* ΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉ */
  /* ΓöÇΓöÇΓöÇ LOADING STATE ΓöÇΓöÇΓöÇ */
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-32">
        <Loader2 className="w-12 h-12 animate-spin text-indigo-500 mb-6" />
        <span className="text-xs font-black uppercase tracking-[0.3em] text-gray-400">
          Loading Exhibition Engine...
        </span>
      </div>
    );
  }

  /* ΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉΓòÉ */
  /* ΓöÇΓöÇΓöÇ MAIN RENDER ΓöÇΓöÇΓöÇ */
  return (
    <div className="space-y-6 pb-20 overflow-x-hidden">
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

      {/* Publish Success Modal */}
      <AnimatePresence>
        {showPublishSuccess && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-md"
              onClick={() => setShowPublishSuccess(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 30 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="relative w-full max-w-md bg-white rounded-2xl sm:rounded-[32px] shadow-2xl overflow-hidden"
            >
              {/* Success Header */}
              <div className="relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-500 to-teal-600" />
                <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 30% 50%, rgba(255,255,255,0.3) 0%, transparent 60%)' }} />
                <div className="relative px-8 py-10 text-center">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', damping: 12, stiffness: 200, delay: 0.2 }}
                  >
                    <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur flex items-center justify-center mx-auto mb-5 ring-4 ring-white/30">
                      <CheckCircle2 className="w-10 h-10 text-white" />
                    </div>
                  </motion.div>
                  <h2 className="text-2xl font-black text-white tracking-tight">Published Successfully!</h2>
                  <p className="text-white/80 text-sm font-medium mt-2">Your poster configuration is now live on the home page</p>
                </div>
              </div>

              {/* Summary */}
              <div className="px-8 py-6">
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-indigo-50 rounded-2xl p-4 text-center border border-indigo-100">
                    <span className="text-2xl font-black text-indigo-600">{config.slotCount}</span>
                    <p className="text-[9px] font-black text-indigo-400 uppercase tracking-widest mt-1">Slots</p>
                  </div>
                  <div className="bg-violet-50 rounded-2xl p-4 text-center border border-violet-100">
                    <span className="text-sm font-black text-violet-600 capitalize">{config.animation}</span>
                    <p className="text-[9px] font-black text-violet-400 uppercase tracking-widest mt-1">Animation</p>
                  </div>
                  <div className="bg-emerald-50 rounded-2xl p-4 text-center border border-emerald-100">
                    <span className="text-2xl font-black text-emerald-600">{filledCount}</span>
                    <p className="text-[9px] font-black text-emerald-400 uppercase tracking-widest mt-1">Active</p>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="px-8 pb-8 flex flex-col gap-3">
                <button
                  onClick={() => navigate('/')}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-black shadow-lg shadow-emerald-500/20 hover:opacity-90 transition-all active:scale-95 flex items-center justify-center gap-2"
                >
                  <Home className="w-4 h-4" /> View Home Page
                </button>
                <button
                  onClick={() => setShowPublishSuccess(false)}
                  className="w-full py-3.5 rounded-2xl bg-gray-100 text-gray-700 font-bold hover:bg-gray-200 transition-all"
                >
                  Continue Editing
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-violet-50 text-violet-600 rounded-full text-[9px] font-black uppercase tracking-widest border border-violet-100 mb-2">
            <Monitor className="w-3 h-3" /> Exhibition Engine
          </div>
          <h1 className="text-xl sm:text-3xl font-black text-gray-900 tracking-tight">
            Publish Posters
          </h1>
        </div>
        <div className="px-5 py-3 bg-white rounded-2xl border border-gray-100 shadow-sm text-center">
          <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-0.5">
            Live Status
          </span>
          <span className="text-xl font-black text-indigo-600">
            {filledCount}
          </span>
          <span className="text-sm font-bold text-gray-300">/{config.slotCount}</span>
        </div>
      </div>

      {/* Step Progress Bar */}
      {renderProgressBar()}

      {/* Step Content */}
      <AnimatePresence mode="wait">
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
        {step === 4 && renderStep4()}
      </AnimatePresence>

      {/* Picker Drawer */}
      {renderPicker()}
    </div>
  );
};

export default AIPosterPublish;

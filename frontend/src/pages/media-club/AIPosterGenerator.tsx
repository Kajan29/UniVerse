import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Download, Save, RefreshCw, Wand2, Clock, Loader2 } from 'lucide-react';
import { useAIPoster } from '@/hooks/useAIPoster';
import type { PosterStyle } from '@/types/media';

const STYLES: { value: PosterStyle; label: string; emoji: string; gradient: string }[] = [
  { value: 'modern', label: 'Modern', emoji: '🔷', gradient: 'from-blue-500 to-purple-600' },
  { value: 'vintage', label: 'Vintage', emoji: '🎞️', gradient: 'from-amber-600 to-orange-800' },
  { value: 'minimalist', label: 'Minimal', emoji: '⬜', gradient: 'from-slate-400 to-slate-600' },
  { value: 'bold', label: 'Bold', emoji: '🔥', gradient: 'from-red-500 to-orange-500' },
  { value: 'gradient', label: 'Gradient', emoji: '🌈', gradient: 'from-violet-500 via-pink-500 to-orange-400' },
  { value: 'academic', label: 'Academic', emoji: '🎓', gradient: 'from-emerald-700 to-teal-600' },
];

const TEMPLATES = [
  { id: 1, name: 'Event Announcement', desc: 'For club events & fests' },
  { id: 2, name: 'Workshop Invite', desc: 'Workshops & seminars' },
  { id: 3, name: 'Sports Day', desc: 'Athletic events' },
  { id: 4, name: 'Cultural Night', desc: 'Arts & culture events' },
];

const AIPosterGenerator: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState<PosterStyle>('modern');
  const [templateId, setTemplateId] = useState<number | undefined>();
  const { generate, generatedPoster, generating, history, savePoster } = useAIPoster();

  const handleGenerate = () => {
    if (!prompt.trim()) return;
    generate({ prompt, style, templateId });
  };

  const activeStyleGradient = STYLES.find((s) => s.value === style)?.gradient || 'from-blue-500 to-purple-600';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 flex items-center gap-2">
          <Sparkles className="w-7 h-7 text-blue-600" /> AI Poster Generator
        </h1>
        <p className="text-gray-600 mt-1">Create stunning posters with AI assistance</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left — Controls */}
        <div className="space-y-5">
          {/* Templates */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl shadow border border-gray-200 p-5"
          >
            <h3 className="font-semibold text-gray-900 text-sm mb-3">1. Choose Template (optional)</h3>
            <div className="grid grid-cols-2 gap-2">
              {TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTemplateId(templateId === t.id ? undefined : t.id)}
                  className={`p-3 rounded-lg text-left transition-all border ${
                    templateId === t.id
                      ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-200'
                      : 'border-gray-200 hover:border-blue-300 bg-white'
                  }`}
                >
                  <p className="text-sm font-medium text-gray-900">{t.name}</p>
                  <p className="text-xs text-gray-600 mt-0.5">{t.desc}</p>
                </button>
              ))}
            </div>
          </motion.div>

          {/* Prompt */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-xl shadow border border-gray-200 p-5"
          >
            <h3 className="font-semibold text-gray-900 text-sm mb-3">2. Describe Your Poster</h3>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="A vibrant poster for Annual Sports Day featuring athletes in action with dynamic typography..."
              rows={4}
              className="w-full px-4 py-3 rounded-lg bg-gray-50 border border-gray-200 text-sm text-gray-900 placeholder:text-gray-500 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <div className="flex justify-between mt-2">
              <span className="text-xs text-gray-500">{prompt.length}/500</span>
            </div>
          </motion.div>

          {/* Style */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-xl shadow border border-gray-200 p-5"
          >
            <h3 className="font-semibold text-gray-900 text-sm mb-3">3. Choose Style</h3>
            <div className="grid grid-cols-3 gap-2">
              {STYLES.map((s) => (
                <button
                  key={s.value}
                  onClick={() => setStyle(s.value)}
                  className={`p-3 rounded-lg text-center transition-all border ${
                    style === s.value
                      ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-200'
                      : 'border-gray-200 hover:border-blue-300 bg-white'
                  }`}
                >
                  <span className="text-xl">{s.emoji}</span>
                  <p className="text-xs font-medium text-gray-900 mt-1">{s.label}</p>
                </button>
              ))}
            </div>
          </motion.div>

          {/* Generate Button */}
          <button
            onClick={handleGenerate}
            disabled={!prompt.trim() || generating}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 text-white text-sm font-semibold hover:opacity-90 transition-all shadow-lg disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Generating...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" /> Generate Poster
              </>
            )}
          </button>
        </div>

        {/* Right — Preview & History */}
        <div className="space-y-5">
          {/* Preview */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="bg-white rounded-xl shadow border border-gray-200 overflow-hidden"
          >
            <div className="px-5 py-3 border-b border-gray-200">
              <h3 className="font-semibold text-gray-900 text-sm">Generated Poster</h3>
            </div>

            <div className="p-5">
              <AnimatePresence mode="wait">
                {generating ? (
                  <motion.div
                    key="loading"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="aspect-[3/4] rounded-lg bg-gray-100 flex flex-col items-center justify-center gap-4"
                  >
                    <div className="relative">
                      <div className="w-16 h-16 rounded-full border-4 border-gray-300 border-t-blue-600 animate-spin" />
                      <Wand2 className="absolute inset-0 m-auto w-6 h-6 text-blue-600" />
                    </div>
                    <p className="text-sm text-gray-600">Creating your poster...</p>
                  </motion.div>
                ) : generatedPoster ? (
                  <motion.div
                    key="result"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <div className={`aspect-[3/4] rounded-lg bg-gradient-to-br ${activeStyleGradient} flex flex-col items-center justify-center p-8 text-center`}>
                      <Sparkles className="w-12 h-12 text-white/60 mb-4" />
                      <h3 className="text-lg font-bold text-white">{generatedPoster.prompt.slice(0, 40)}...</h3>
                      <p className="text-sm text-white/70 mt-2">Style: {generatedPoster.style}</p>
                      <span className="mt-4 px-3 py-1 rounded-full text-xs bg-white/20 text-white">AI Generated</span>
                    </div>
                    <div className="flex gap-2 mt-4">
                      <button className="flex-1 py-2.5 rounded-lg text-sm font-medium bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors flex items-center justify-center gap-1.5">
                        <Download className="w-4 h-4" /> Download
                      </button>
                      <button
                        onClick={() => savePoster(generatedPoster.id)}
                        className="flex-1 py-2.5 rounded-lg text-sm font-medium bg-gradient-to-r from-blue-600 to-blue-700 text-white hover:opacity-90 transition-all flex items-center justify-center gap-1.5"
                      >
                        <Save className="w-4 h-4" /> Save
                      </button>
                      <button
                        onClick={handleGenerate}
                        className="py-2.5 px-3 rounded-lg text-sm font-medium bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="aspect-[3/4] rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center text-center p-8"
                  >
                    <div className="w-14 h-14 rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
                      <Wand2 className="w-7 h-7 text-gray-400" />
                    </div>
                    <h3 className="font-semibold text-gray-900">No poster yet</h3>
                    <p className="text-sm text-gray-600 mt-1">Enter a prompt and click generate</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>

          {/* History */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="bg-white rounded-xl shadow border border-gray-200"
          >
            <div className="px-5 py-3 border-b border-gray-200 flex items-center gap-2">
              <Clock className="w-4 h-4 text-gray-500" />
              <h3 className="font-semibold text-gray-900 text-sm">Poster History</h3>
            </div>
            <div className="p-4 grid grid-cols-3 gap-2">
              {history.slice(0, 6).map((poster) => {
                const g = STYLES.find((s) => s.value === poster.style)?.gradient || 'from-blue-500 to-purple-600';
                return (
                  <div
                    key={poster.id}
                    className={`aspect-[3/4] rounded-lg bg-gradient-to-br ${g} flex items-center justify-center cursor-pointer hover:opacity-80 transition-opacity`}
                    title={poster.prompt}
                  >
                    <Sparkles className="w-5 h-5 text-white/50" />
                  </div>
                );
              })}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default AIPosterGenerator;

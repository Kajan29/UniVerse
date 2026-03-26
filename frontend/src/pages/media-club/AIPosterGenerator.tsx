import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Save, RefreshCw, Wand2, Clock, Loader2, Eye, Pencil } from 'lucide-react';
import { useAIPoster } from '@/hooks/useAIPoster';
import { useToast } from '@/hooks/use-toast';
import type { PosterStyle, PosterDesignJson, PosterTemplate } from '@/types/media';
import { useCanvasState } from '@/features/hero-builder/hooks';
import { EditorCanvas } from '@/features/hero-builder/components/Canvas';
import { LayerPanel } from '@/features/hero-builder/components/LayerPanel';
import { PropertiesPanel } from '@/features/hero-builder/components/PropertiesPanel';
import type { CanvasElement, ElementProperties, HeroLayoutState } from '@/features/hero-builder/types';

const STYLES: { value: PosterStyle; label: string; emoji: string; gradient: string }[] = [
  { value: 'modern', label: 'Modern', emoji: '🔷', gradient: 'from-blue-500 to-purple-600' },
  { value: 'vintage', label: 'Vintage', emoji: '🎞️', gradient: 'from-amber-600 to-orange-800' },
  { value: 'minimalist', label: 'Minimal', emoji: '⬜', gradient: 'from-slate-400 to-slate-600' },
  { value: 'bold', label: 'Bold', emoji: '🔥', gradient: 'from-red-500 to-orange-500' },
  { value: 'gradient', label: 'Gradient', emoji: '🌈', gradient: 'from-violet-500 via-pink-500 to-orange-400' },
  { value: 'academic', label: 'Academic', emoji: '🎓', gradient: 'from-emerald-700 to-teal-600' },
];

const TEMPLATES: PosterTemplate[] = [
  {
    id: 1,
    name: 'Event Announcement',
    desc: 'For club events & fests',
    layoutType: 'headline-top-with-details-bottom',
    defaultTextFields: ['Title', 'Date', 'Venue', 'Call to Action'],
    colorPalette: ['#0F172A', '#2563EB', '#F8FAFC', '#38BDF8'],
  },
  {
    id: 2,
    name: 'Workshop Invite',
    desc: 'Workshops & seminars',
    layoutType: 'center-focus-with-speaker-details',
    defaultTextFields: ['Workshop Name', 'Speaker', 'Time', 'Registration'],
    colorPalette: ['#111827', '#059669', '#ECFDF5', '#34D399'],
  },
  {
    id: 3,
    name: 'Sports Day',
    desc: 'Athletic events',
    layoutType: 'dynamic-diagonal-with-score-strip',
    defaultTextFields: ['Event', 'Date', 'Location', 'Team Spirit Line'],
    colorPalette: ['#7F1D1D', '#DC2626', '#FEF2F2', '#F59E0B'],
  },
  {
    id: 4,
    name: 'Cultural Night',
    desc: 'Arts & culture events',
    layoutType: 'hero-center-with-program-list',
    defaultTextFields: ['Event Name', 'Performances', 'Date & Time', 'Tickets'],
    colorPalette: ['#312E81', '#C026D3', '#FDF4FF', '#F59E0B'],
  },
];

const toHeroLayout = (design: PosterDesignJson): HeroLayoutState => {
  const elements: CanvasElement[] = design.elements.map((element, index) => {
    const normalizedType = element.type === 'shape' ? 'button' : element.type;

    if (normalizedType === 'image') {
      return {
        id: element.id,
        type: 'image',
        name: `Image ${index + 1}`,
        x: element.x,
        y: element.y,
        width: element.width,
        height: element.height,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        opacity: 1,
        visible: true,
        locked: false,
        animation: 'none',
        animationDuration: 500,
        zIndex: index + 1,
        properties: {
          src: element.properties.imageUrl ?? '',
          opacity: 1,
          cornerRadius: 0,
          objectFit: 'cover',
        },
      };
    }

    if (normalizedType === 'button') {
      return {
        id: element.id,
        type: 'button',
        name: `Shape ${index + 1}`,
        x: element.x,
        y: element.y,
        width: element.width,
        height: element.height,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        opacity: 1,
        visible: true,
        locked: false,
        animation: 'none',
        animationDuration: 500,
        zIndex: index + 1,
        properties: {
          label: element.properties.content ?? 'Button',
          fontSize: element.properties.fontSize ?? 26,
          fontWeight: 'bold',
          textColor: '#FFFFFF',
          backgroundColor: element.properties.color ?? '#2563EB',
          borderRadius: 12,
          borderWidth: 0,
          borderColor: '#000000',
          paddingX: 24,
          paddingY: 12,
        },
      };
    }

    return {
      id: element.id,
      type: 'text',
      name: `Text ${index + 1}`,
      x: element.x,
      y: element.y,
      width: element.width,
      height: element.height,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      opacity: 1,
      visible: true,
      locked: false,
      animation: 'none',
      animationDuration: 500,
      zIndex: index + 1,
      properties: {
        content: element.properties.content ?? 'Untitled',
        fontSize: element.properties.fontSize ?? 36,
        fontFamily: 'Arial',
        fontWeight: 'bold',
        color: element.properties.color ?? '#111827',
        align: 'left',
        lineHeight: 1.2,
      },
    };
  });

  return {
    name: `${design.template} Poster`,
    elements,
    canvasWidth: 1200,
    canvasHeight: 1600,
    backgroundColor: design.colors.length > 0 ? design.colors[design.colors.length - 1] : '#FFFFFF',
    gridSize: 10,
  };
};

const fromHeroLayout = (layout: HeroLayoutState, fallbackTemplate: string, fallbackStyle: string): PosterDesignJson => {
  const elements = layout.elements
    .sort((a, b) => a.zIndex - b.zIndex)
    .map((element) => {
      const properties = element.properties as unknown as Record<string, unknown>;
      const isButton = element.type === 'button';
      const isImage = element.type === 'image';

      return {
        id: element.id,
        type: (isButton ? 'shape' : element.type) as 'text' | 'image' | 'shape',
        x: Math.round(element.x),
        y: Math.round(element.y),
        width: Math.round(element.width),
        height: Math.round(element.height),
        properties: {
          content: isButton
            ? String(properties.label ?? '')
            : String(properties.content ?? ''),
          fontSize: Number(properties.fontSize ?? 30),
          color: isButton
            ? String(properties.backgroundColor ?? '#2563EB')
            : String(properties.color ?? '#111827'),
          imageUrl: isImage ? String(properties.src ?? '') : undefined,
          shape: isButton ? 'rounded-rectangle' : undefined,
        },
      };
    });

  return {
    template: fallbackTemplate,
    style: fallbackStyle,
    colors: [layout.backgroundColor, '#111827', '#2563EB'],
    elements,
  };
};

const AIPosterGenerator: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState<PosterStyle>('modern');
  const [templateId, setTemplateId] = useState<number | undefined>();
  const [mode, setMode] = useState<'preview' | 'edit'>('preview');
  const { toast } = useToast();
  const { generate, generatedPoster, generating, history, savePoster } = useAIPoster();

  const {
    editorState,
    layoutState,
    selectedElement,
    sortedElements,
    updateElement,
    deleteElement,
    duplicateElement,
    selectElement,
    moveLayerUp,
    moveLayerDown,
    moveLayerToTop,
    moveLayerToBottom,
    setCanvasBackground,
    setCanvasBackgroundImage,
    setGridSize,
    setPreviewMode,
    setZoom,
    toggleGrid,
    toggleSnapToGrid,
    importLayout,
  } = useCanvasState();

  const handleGenerate = async () => {
    if (!prompt.trim()) return;

    try {
      await generate({ prompt, style, templateId });
    } catch {
      toast({
        title: 'Generation failed',
        description: 'Unable to generate poster. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const selectedTemplateName = useMemo(() => {
    return TEMPLATES.find((t) => t.id === templateId)?.name ?? 'Custom';
  }, [templateId]);

  useEffect(() => {
    if (!generatedPoster?.design) {
      return;
    }

    importLayout(toHeroLayout(generatedPoster.design));
    setMode('edit');
    setPreviewMode('desktop');
    setZoom(0.38);
  }, [generatedPoster, importLayout, setPreviewMode, setZoom]);

  const handleSave = useCallback(async () => {
    if (!generatedPoster) {
      return;
    }

    const posterWithCurrentDesign = {
      ...generatedPoster,
      design: fromHeroLayout(
        layoutState,
        generatedPoster.template ?? selectedTemplateName,
        generatedPoster.style,
      ),
    };

    const saved = await savePoster(generatedPoster.id, posterWithCurrentDesign);
    if (saved) {
      toast({
        title: 'Saved',
        description: 'Poster design saved to history.',
      });
    }
  }, [generatedPoster, layoutState, savePoster, selectedTemplateName, toast]);

  const handleUpdateElementProperties = useCallback(
    (updates: Partial<ElementProperties>) => {
      if (!selectedElement) return;
      updateElement(selectedElement.id, {
        properties: { ...selectedElement.properties, ...updates },
      });
    },
    [selectedElement, updateElement]
  );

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
                    <div className="flex items-center justify-between mb-3">
                      <div className="text-xs text-gray-600">
                        Template: <span className="font-medium text-gray-800">{generatedPoster.template ?? selectedTemplateName}</span>
                      </div>
                      <div className="inline-flex rounded-lg border border-gray-200 overflow-hidden">
                        <button
                          onClick={() => setMode('preview')}
                          className={`px-3 py-1.5 text-xs font-medium flex items-center gap-1.5 ${mode === 'preview' ? 'bg-gray-100 text-gray-900' : 'bg-white text-gray-500'}`}
                        >
                          <Eye className="w-3.5 h-3.5" /> Preview
                        </button>
                        <button
                          onClick={() => setMode('edit')}
                          className={`px-3 py-1.5 text-xs font-medium flex items-center gap-1.5 ${mode === 'edit' ? 'bg-blue-50 text-blue-700' : 'bg-white text-gray-500'}`}
                        >
                          <Pencil className="w-3.5 h-3.5" /> Edit
                        </button>
                      </div>
                    </div>

                    {mode === 'preview' ? (
                      <div className="h-[620px] rounded-lg border border-gray-200 bg-gray-50 overflow-hidden">
                        <EditorCanvas
                          width={layoutState.canvasWidth}
                          height={layoutState.canvasHeight}
                          backgroundColor={layoutState.backgroundColor}
                          backgroundImage={layoutState.backgroundImage}
                          elements={sortedElements}
                          selectedElementId={null}
                          previewMode="desktop"
                          isPreviewActive={true}
                          zoom={0.33}
                          showGrid={false}
                          snapToGrid={false}
                          gridSize={layoutState.gridSize}
                          onSelectElement={() => {}}
                          onUpdateElement={() => {}}
                        />
                      </div>
                    ) : (
                      <div className="h-[620px] rounded-lg border border-gray-200 overflow-hidden grid grid-cols-12">
                        <div className="col-span-3 border-r">
                          <LayerPanel
                            elements={sortedElements}
                            selectedElementId={editorState.selectedElementId}
                            onSelectElement={selectElement}
                            onUpdateElement={updateElement}
                            onDeleteElement={deleteElement}
                            onDuplicateElement={(id) => {
                              duplicateElement(id);
                            }}
                            onMoveLayerUp={moveLayerUp}
                            onMoveLayerDown={moveLayerDown}
                            onMoveLayerToTop={moveLayerToTop}
                            onMoveLayerToBottom={moveLayerToBottom}
                          />
                        </div>

                        <div className="col-span-6 bg-gray-100">
                          <EditorCanvas
                            width={layoutState.canvasWidth}
                            height={layoutState.canvasHeight}
                            backgroundColor={layoutState.backgroundColor}
                            backgroundImage={layoutState.backgroundImage}
                            elements={sortedElements}
                            selectedElementId={editorState.selectedElementId}
                            previewMode={editorState.previewMode}
                            isPreviewActive={false}
                            zoom={editorState.zoom}
                            showGrid={editorState.showGrid}
                            snapToGrid={editorState.snapToGrid}
                            gridSize={layoutState.gridSize}
                            onSelectElement={selectElement}
                            onUpdateElement={updateElement}
                          />
                        </div>

                        <div className="col-span-3">
                          <PropertiesPanel
                            selectedElement={selectedElement}
                            canvasBackgroundColor={layoutState.backgroundColor}
                            canvasBackgroundImage={layoutState.backgroundImage}
                            gridSize={layoutState.gridSize}
                            onUpdateElement={(updates) => {
                              if (selectedElement) {
                                updateElement(selectedElement.id, updates);
                              }
                            }}
                            onUpdateElementProperties={handleUpdateElementProperties}
                            onSetCanvasBackground={setCanvasBackground}
                            onSetCanvasBackgroundImage={setCanvasBackgroundImage}
                            onSetGridSize={setGridSize}
                          />
                        </div>
                      </div>
                    )}

                    <div className="flex gap-2 mt-4">
                      <button
                        onClick={handleSave}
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
                    title={`${poster.prompt} (${poster.template ?? 'Custom'})`}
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

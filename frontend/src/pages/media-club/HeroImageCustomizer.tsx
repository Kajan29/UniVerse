import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Save, Monitor } from 'lucide-react';
import { useHeroImage } from '@/hooks/useHeroImage';

interface HeroSettings {
  imageURL: string;
  headingText: string;
  subText: string;
  overlayColor: string;
  overlayOpacity: number;
  textColor: string;
  positionV: 'top' | 'center' | 'bottom';
  positionH: 'left' | 'center' | 'right';
}

const HeroImageCustomizer: React.FC = () => {
  const { currentHero, saveHero, saving } = useHeroImage();
  const [settings, setSettings] = useState<HeroSettings>({
    imageURL: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f',
    headingText: 'Your Campus Hub',
    subText: 'All your university activities in one place',
    overlayColor: '#1e1b4b',
    overlayOpacity: 50,
    textColor: '#ffffff',
    positionV: 'center',
    positionH: 'center',
  });

  useEffect(() => {
    if (currentHero) setSettings((prev) => ({ ...prev, imageURL: currentHero.imageURL }));
  }, [currentHero]);

  const update = <K extends keyof HeroSettings>(key: K, value: HeroSettings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const overlayRGBA = (() => {
    const hex = settings.overlayColor.replace('#', '');
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${settings.overlayOpacity / 100})`;
  })();

  const vAlign = { top: 'flex-start', center: 'center', bottom: 'flex-end' }[settings.positionV];
  const tAlign = settings.positionH as 'left' | 'center' | 'right';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">Hero Image Customizer</h1>
          <p className="text-gray-600 mt-1">Customize the website banner with live preview</p>
        </div>
        <button
          onClick={() => saveHero(settings)}
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-blue-600 to-blue-700 text-white text-sm font-medium hover:opacity-90 transition-all shadow-md disabled:opacity-50"
        >
          <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Live Preview */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-3 bg-white rounded-xl shadow border border-gray-200 overflow-hidden"
        >
          <div className="px-5 py-3 border-b border-gray-200 flex items-center gap-2">
            <Monitor className="w-4 h-4 text-gray-600" />
            <span className="text-sm font-medium text-gray-900">Live Preview</span>
          </div>
          {/* Browser Chrome */}
          <div className="p-4">
            <div className="rounded-lg overflow-hidden border border-gray-200">
              <div className="bg-gray-100 px-3 py-2 flex items-center gap-2 border-b border-gray-200">
                <div className="flex gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
                  <div className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
                  <div className="w-2.5 h-2.5 rounded-full bg-green-400" />
                </div>
                <div className="flex-1 mx-4 px-3 py-1 rounded bg-gray-50 text-xs text-gray-600 text-center">
                  universe.edu/home
                </div>
              </div>
              {/* Hero Banner */}
              <div
                className="relative aspect-[16/7] bg-cover bg-center"
                style={{ backgroundImage: `url(${settings.imageURL})` }}
              >
                <div
                  className="absolute inset-0 flex flex-col px-8 py-6"
                  style={{
                    backgroundColor: overlayRGBA,
                    justifyContent: vAlign,
                    alignItems: tAlign === 'center' ? 'center' : tAlign === 'right' ? 'flex-end' : 'flex-start',
                    textAlign: tAlign,
                  }}
                >
                  <h2
                    className="text-xl lg:text-2xl font-bold leading-tight"
                    style={{ color: settings.textColor }}
                  >
                    {settings.headingText || 'Heading'}
                  </h2>
                  <p
                    className="text-sm mt-1 opacity-90"
                    style={{ color: settings.textColor }}
                  >
                    {settings.subText || 'Subtext'}
                  </p>
                  <button
                    className="mt-3 px-4 py-1.5 rounded-md text-xs font-medium"
                    style={{
                      backgroundColor: settings.textColor,
                      color: settings.overlayColor,
                    }}
                  >
                    Learn More
                  </button>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Controls */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="lg:col-span-2 space-y-5"
        >
          {/* Text Overlay */}
          <div className="bg-white rounded-xl shadow border border-gray-200 p-5 space-y-4">
            <h3 className="font-semibold text-gray-900 text-sm">📝 Text Overlay</h3>
            <div>
              <label className="text-xs text-gray-600">Heading</label>
              <input
                type="text"
                value={settings.headingText}
                onChange={(e) => update('headingText', e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-lg bg-gray-50 border border-gray-200 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-xs text-gray-600">Sub Text</label>
              <input
                type="text"
                value={settings.subText}
                onChange={(e) => update('subText', e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-lg bg-gray-50 border border-gray-200 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Overlay Style */}
          <div className="bg-white rounded-xl shadow border border-gray-200 p-5 space-y-4">
            <h3 className="font-semibold text-gray-900 text-sm">🎨 Overlay Style</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-600">Overlay Color</label>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="color"
                    value={settings.overlayColor}
                    onChange={(e) => update('overlayColor', e.target.value)}
                    className="w-8 h-8 rounded cursor-pointer border-0"
                  />
                  <span className="text-xs text-gray-600 font-mono">{settings.overlayColor}</span>
                </div>
              </div>
              <div>
                <label className="text-xs text-gray-600">Text Color</label>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="color"
                    value={settings.textColor}
                    onChange={(e) => update('textColor', e.target.value)}
                    className="w-8 h-8 rounded cursor-pointer border-0"
                  />
                  <span className="text-xs text-gray-600 font-mono">{settings.textColor}</span>
                </div>
              </div>
            </div>
            <div>
              <label className="text-xs text-gray-600">Opacity: {settings.overlayOpacity}%</label>
              <input
                type="range"
                min={0}
                max={100}
                value={settings.overlayOpacity}
                onChange={(e) => update('overlayOpacity', +e.target.value)}
                className="mt-1 w-full accent-blue-600"
              />
            </div>
          </div>

          {/* Position */}
          <div className="bg-white rounded-xl shadow border border-gray-200 p-5 space-y-4">
            <h3 className="font-semibold text-gray-900 text-sm">📐 Position</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-600">Vertical</label>
                <select
                  value={settings.positionV}
                  onChange={(e) => update('positionV', e.target.value as 'top' | 'center' | 'bottom')}
                  className="mt-1 w-full px-3 py-2 rounded-lg bg-gray-50 border border-gray-200 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="top">Top</option>
                  <option value="center">Center</option>
                  <option value="bottom">Bottom</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-600">Horizontal</label>
                <select
                  value={settings.positionH}
                  onChange={(e) => update('positionH', e.target.value as 'left' | 'center' | 'right')}
                  className="mt-1 w-full px-3 py-2 rounded-lg bg-gray-50 border border-gray-200 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="left">Left</option>
                  <option value="center">Center</option>
                  <option value="right">Right</option>
                </select>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default HeroImageCustomizer;

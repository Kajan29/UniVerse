import { useState } from 'react';
import type { WebsiteAsset } from '@/types/media';

const MOCK_HERO: WebsiteAsset = {
  id: 1,
  assetType: 'hero',
  imageURL: '',
  section: 'home',
  isActive: true,
  updatedAt: new Date().toISOString(),
  updatedBy: 1,
};

export const useHeroImage = () => {
  const [currentHero] = useState<WebsiteAsset>(MOCK_HERO);
  const [saving, setSaving] = useState(false);

  const saveHero = async (_settings: unknown) => {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 1500));
    setSaving(false);
  };

  return { currentHero, saveHero, saving };
};

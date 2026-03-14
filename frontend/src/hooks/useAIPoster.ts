import { useState } from 'react';
import type { AIPoster, PosterGenerationPayload } from '@/types/media';

const MOCK_HISTORY: AIPoster[] = [
  { id: 1, prompt: 'Vibrant sports day poster with dynamic athletes', style: 'bold', imageURL: '', thumbnailURL: '', createdBy: 1, creatorName: 'Jane Doe', date: '2025-11-28', isApproved: true },
  { id: 2, prompt: 'Minimalist hackathon event invitation', style: 'minimalist', imageURL: '', thumbnailURL: '', createdBy: 2, creatorName: 'Mark Silva', date: '2025-11-25', isApproved: true },
  { id: 3, prompt: 'Vintage film club screening night', style: 'vintage', imageURL: '', thumbnailURL: '', createdBy: 3, creatorName: 'Priya Raj', date: '2025-11-20', isApproved: false },
  { id: 4, prompt: 'Modern graduation ceremony announcement', style: 'modern', imageURL: '', thumbnailURL: '', createdBy: 1, creatorName: 'Jane Doe', date: '2025-11-18', isApproved: true },
  { id: 5, prompt: 'Academic conference with gradient design', style: 'gradient', imageURL: '', thumbnailURL: '', createdBy: 4, creatorName: 'Alex Chen', date: '2025-11-15', isApproved: true },
  { id: 6, prompt: 'University open day recruitment poster', style: 'academic', imageURL: '', thumbnailURL: '', createdBy: 2, creatorName: 'Mark Silva', date: '2025-11-10', isApproved: false },
];

export const useAIPoster = () => {
  const [generating, setGenerating] = useState(false);
  const [generatedPoster, setGenerated] = useState<AIPoster | null>(null);
  const [history] = useState(MOCK_HISTORY);

  const generate = async (payload: PosterGenerationPayload) => {
    setGenerating(true);
    setGenerated(null);
    await new Promise((r) => setTimeout(r, 2500));
    const poster: AIPoster = {
      id: Date.now(),
      prompt: payload.prompt,
      style: payload.style,
      imageURL: '',
      thumbnailURL: '',
      createdBy: 1,
      creatorName: 'You',
      date: new Date().toISOString(),
      isApproved: false,
    };
    setGenerated(poster);
    setGenerating(false);
  };

  const savePoster = async (_posterId: number) => {
    await new Promise((r) => setTimeout(r, 500));
  };

  return { generate, generatedPoster, generating, history, savePoster };
};

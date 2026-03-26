import { useCallback, useEffect, useState } from 'react';
import type { AIPoster, PosterGenerationPayload } from '@/types/media';
import { aiPosterService } from '@/services/aiPosterService';

export const useAIPoster = () => {
  const [generating, setGenerating] = useState(false);
  const [generatedPoster, setGenerated] = useState<AIPoster | null>(null);
  const [history, setHistory] = useState<AIPoster[]>([]);

  const loadHistory = useCallback(async () => {
    try {
      const rows = await aiPosterService.history();
      setHistory(rows);
    } catch {
      setHistory([]);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const generate = async (payload: PosterGenerationPayload) => {
    try {
      setGenerating(true);
      setGenerated(null);

      const result = await aiPosterService.generate(payload);
      const poster: AIPoster = {
        id: Date.now(),
        prompt: payload.prompt,
        style: payload.style,
        template: result.design.template,
        design: result.design,
        imageURL: '',
        thumbnailURL: '',
        createdBy: 0,
        creatorName: 'You',
        date: new Date().toISOString(),
        isApproved: true,
      };

      setGenerated(poster);
      return poster;
    } finally {
      setGenerating(false);
    }
  };

  const savePoster = async (_posterId: number, posterOverride?: AIPoster | null) => {
    const poster = posterOverride ?? generatedPoster;
    if (!poster?.design) {
      return null;
    }

    const saved = await aiPosterService.save({
      design: poster.design,
      prompt: poster.prompt,
      style: poster.style,
      template: poster.template,
      imageUrl: poster.imageURL || undefined,
    });

    await loadHistory();
    return saved;
  };

  return { generate, generatedPoster, generating, history, savePoster, loadHistory };
};

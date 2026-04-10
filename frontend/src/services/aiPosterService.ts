import api from './api';
import type { PosterDesignJson, PosterGenerationPayload, AIPoster } from '@/types/media';

interface GeneratePosterApiResponse {
  prompt: string;
  design: PosterDesignJson;
}

interface SaveDesignPayload {
  designId?: number;
  design: PosterDesignJson;
  prompt: string;
  template?: string;
  style?: string;
  imageUrl?: string;
  imageBase64?: string;
}

interface PosterHistoryItem {
  id: number;
  prompt: string;
  template: string;
  style: string;
  imageUrl?: string;
  createdAt: string;
}

export const aiPosterService = {
  async generate(payload: PosterGenerationPayload): Promise<GeneratePosterApiResponse> {
    const response = await api.post('/ai/generate-poster', {
      description: payload.prompt,
      style: payload.style,
      templateId: payload.templateId,
    });

    return response.data?.data;
  },

  async save(payload: SaveDesignPayload): Promise<{ id: number; createdAt: string; imageUrl?: string }> {
    const response = await api.post('/design/save', payload);
    return response.data?.data;
  },

  async getById(id: number): Promise<GeneratePosterApiResponse & { id: number; createdAt: string; template: string; style: string; imageUrl?: string }> {
    const response = await api.get(`/design/${id}`);
    const data = response.data?.data;
    return {
      id: data.id,
      prompt: data.prompt,
      design: data.design,
      createdAt: data.createdAt,
      template: data.template,
      style: data.style,
      imageUrl: data.imageUrl,
    };
  },

  async history(): Promise<AIPoster[]> {
    const response = await api.get('/design/history');
    const data = (response.data?.data ?? []) as PosterHistoryItem[];

    return data.map((item) => ({
      id: item.id,
      prompt: item.prompt,
      style: item.style as AIPoster['style'],
      template: item.template,
      imageURL: item.imageUrl ?? '',
      thumbnailURL: item.imageUrl ?? '',
      createdBy: 0,
      creatorName: 'You',
      date: item.createdAt,
      isApproved: true,
    }));
  },
};

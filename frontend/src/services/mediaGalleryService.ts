import api from './api';
import type { GalleryImage, UploadPayload, UpdatePayload } from '@/types/media';

export const mediaGalleryService = {
  async list(includeAll = false, category?: string, search?: string): Promise<GalleryImage[]> {
    const response = await api.get('/media/gallery', {
      params: {
        includeAll,
        category,
        search,
      },
    });

    return response.data?.data ?? response.data ?? [];
  },

  async upload(payload: UploadPayload): Promise<GalleryImage> {
    const formData = new FormData();
    formData.append('file', payload.file);
    formData.append('title', payload.title);
    formData.append('category', payload.category);
    formData.append('tags', payload.tags.join(','));

    const response = await api.post('/media/gallery', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data?.data ?? response.data;
  },

  async listMySubmissions(): Promise<GalleryImage[]> {
    const response = await api.get('/media/gallery/my-submissions');
    return response.data?.data ?? response.data ?? [];
  },

  async update(imageId: number, payload: UpdatePayload): Promise<GalleryImage> {
    const formData = new FormData();
    if (payload.file) {
      formData.append('file', payload.file);
    }
    formData.append('title', payload.title);
    formData.append('category', payload.category);
    formData.append('tags', payload.tags.join(','));

    const response = await api.put(`/media/gallery/${imageId}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data?.data ?? response.data;
  },

  async toggleApproval(imageId: number, isApproved: boolean): Promise<GalleryImage> {
    const response = await api.patch(`/media/gallery/${imageId}/approval`, { isApproved });
    return response.data?.data ?? response.data;
  },

  async approve(imageId: number): Promise<GalleryImage> {
    return this.toggleApproval(imageId, true);
  },

  async reject(imageId: number): Promise<void> {
    await api.delete(`/media/gallery/${imageId}`);
  },

  async remove(imageId: number): Promise<void> {
    await api.delete(`/media/gallery/${imageId}`);
  },
};

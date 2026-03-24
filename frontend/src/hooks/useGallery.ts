import { useState, useCallback, useMemo, useEffect } from 'react';
import type { GalleryImage, UploadPayload, UpdatePayload } from '@/types/media';
import { mediaGalleryService } from '@/services/mediaGalleryService';

interface UseGalleryOptions {
  category?: string;
  search?: string;
  pageSize?: number;
}

export const useGallery = ({ category, search, pageSize = 12 }: UseGalleryOptions = {}) => {
  const [page, setPage] = useState(1);
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadImages = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await mediaGalleryService.list(true);
      setImages(data);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load gallery images.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadImages();
  }, [loadImages]);

  useEffect(() => {
    setPage(1);
  }, [category, search]);

  const filtered = useMemo(() => {
    let result = images;
    if (category && category !== 'All') {
      result = result.filter((img) => img.category === category);
    }
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (img) => img.title.toLowerCase().includes(q) || img.tags.some((t) => t.includes(q))
      );
    }
    return result;
  }, [images, category, search]);

  const totalPages = Math.ceil(filtered.length / pageSize);
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const deleteImages = useCallback(async (ids: number[]) => {
    await Promise.all(ids.map((id) => mediaGalleryService.remove(id)));
    setImages((prev) => prev.filter((img) => !ids.includes(img.id)));
  }, []);

  const uploadImage = useCallback(async (payload: UploadPayload) => {
    const uploaded = await mediaGalleryService.upload(payload);
    setImages((prev) => [uploaded, ...prev]);
    return uploaded;
  }, []);

  const updateImage = useCallback(async (imageId: number, payload: UpdatePayload) => {
    const updated = await mediaGalleryService.update(imageId, payload);
    setImages((prev) => prev.map((img) => (img.id === imageId ? updated : img)));
    return updated;
  }, []);

  return {
    images: paged,
    allImages: filtered,
    pagination: { page, setPage, totalPages },
    uploadImage,
    updateImage,
    deleteImages,
    loading,
    error,
    refresh: loadImages,
  };
};

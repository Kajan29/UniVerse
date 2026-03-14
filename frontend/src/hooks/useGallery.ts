import { useState, useCallback, useMemo } from 'react';
import type { GalleryImage, UploadPayload } from '@/types/media';

const MOCK_IMAGES: GalleryImage[] = Array.from({ length: 48 }, (_, i) => ({
  id: i + 1,
  title: [
    'Campus Sunrise', 'Tech Fest 2025', 'Annual Sports Day', 'Cultural Night',
    'Graduation Ceremony', 'Library at Dusk', 'Robotics Club', 'Art Exhibition',
    'Music Concert', 'Science Fair', 'Debate Finals', 'Freshers Welcome',
    'Alumni Meet', 'Workshop Session', 'Hackathon', 'Award Night',
    'Drama Club Play', 'Photography Walk', 'Dance Competition', 'Marathon',
    'Lab Experiment', 'Guest Lecture', 'Open Mic Night', 'Chess Tournament',
    'Basketball Finals', 'Swimming Gala', 'Yoga Day', 'Blood Donation Camp',
    'Startup Pitch', 'Film Screening', 'Poetry Slam', 'Coding Bootcamp',
    'Eco Drive', 'Fashion Show', 'Model UN', 'Astronomy Night',
    'Book Fair', 'Food Festival', 'Talent Show', 'Orientation Day',
    'Faculty Day', 'Republic Day', 'Independence Day', 'Teachers Day',
    'Diwali Celebration', 'Christmas Party', 'New Year Event', 'Spring Fest',
  ][i],
  imageURL: '',
  category: ['Events', 'Sports', 'General', 'Media Club'][i % 4],
  tags: [['campus', 'photo'], ['event', 'fest'], ['sport', 'action'], ['club', 'media']][i % 4],
  uploadedBy: (i % 5) + 1,
  uploaderName: ['Jane Doe', 'Mark Silva', 'Priya Raj', 'Alex Chen', 'Sam Wilson'][i % 5],
  date: new Date(2025, 11 - (i % 6), 28 - (i % 25)).toISOString(),
  isApproved: i % 7 !== 0,
  fileSize: 1200000 + Math.floor(Math.random() * 5000000),
  dimensions: { width: 1920, height: 1080 },
}));

interface UseGalleryOptions {
  category?: string;
  search?: string;
  pageSize?: number;
}

export const useGallery = ({ category, search, pageSize = 12 }: UseGalleryOptions = {}) => {
  const [page, setPage] = useState(1);
  const [images, setImages] = useState(MOCK_IMAGES);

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
    setImages((prev) => prev.filter((img) => !ids.includes(img.id)));
  }, []);

  const uploadImage = useCallback(async (_payload: UploadPayload) => {
    // Mock upload
    await new Promise((r) => setTimeout(r, 1000));
  }, []);

  return {
    images: paged,
    allImages: filtered,
    pagination: { page, setPage, totalPages },
    uploadImage,
    deleteImages,
  };
};

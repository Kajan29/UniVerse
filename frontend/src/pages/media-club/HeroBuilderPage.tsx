import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { HeroBuilder } from '@/features/hero-builder';
import type { HeroLayoutState } from '@/features/hero-builder/types';
import { useToast } from '@/hooks/use-toast';
import { Toaster } from '@/components/ui/toaster';

const MediaHeroBuilderPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const layoutId = searchParams.get('id');
  const initialLayoutId = layoutId ? parseInt(layoutId, 10) : undefined;

  const handleSaved = (layout: HeroLayoutState) => {
    if (layout.id && !layoutId) {
      navigate(`/media/hero?id=${layout.id}`, { replace: true });
    }

    toast({
      title: 'Layout Saved',
      description: `"${layout.name}" has been saved successfully.`,
    });
  };

  return (
    <>
      <HeroBuilder initialLayoutId={initialLayoutId} onSaved={handleSaved} />
      <Toaster />
    </>
  );
};

export default MediaHeroBuilderPage;

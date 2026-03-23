import { useEffect, useMemo, useState } from 'react';
import { AvatarImage } from '@/components/ui/avatar';
import { buildProfileImageCandidates } from '@/lib/profileImage';

interface ProfileAvatarImageProps {
  imageUrl?: string | null;
  userId?: number;
  alt?: string;
  className?: string;
  version?: string | number | null;
}

export default function ProfileAvatarImage({
  imageUrl,
  userId,
  alt,
  className,
  version,
}: ProfileAvatarImageProps) {
  const candidates = useMemo(
    () => buildProfileImageCandidates(imageUrl, userId, version),
    [imageUrl, userId, version]
  );
  const [candidateIndex, setCandidateIndex] = useState(0);

  useEffect(() => {
    setCandidateIndex(0);
  }, [candidates]);

  const src = candidates[candidateIndex];

  return (
    <AvatarImage
      src={src}
      alt={alt}
      className={className}
      onError={() => {
        setCandidateIndex((prev) => {
          const next = prev + 1;
          return next < candidates.length ? next : prev;
        });
      }}
    />
  );
}

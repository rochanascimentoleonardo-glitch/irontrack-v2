import { useEffect, useState } from 'react';
import { Dumbbell } from 'lucide-react';
import { getExerciseMedia } from '../data/exerciseMedia';

interface ExerciseThumbProps {
  exerciseName: string;
  imageUrl?: string;
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
  title?: string;
  animateOnHover?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<ExerciseThumbProps['size']>, string> = {
  sm: 'w-11 h-11 rounded-lg',
  md: 'w-14 h-14 rounded-xl',
  lg: 'w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-xl',
};

export default function ExerciseThumb({
  exerciseName,
  imageUrl,
  size = 'md',
  onClick,
  title,
  animateOnHover = true,
}: ExerciseThumbProps) {
  const media = getExerciseMedia(exerciseName, imageUrl);
  const [failed, setFailed] = useState(false);
  const [frameIndex, setFrameIndex] = useState(0);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    setFailed(false);
    setFrameIndex(0);
  }, [exerciseName, imageUrl]);

  useEffect(() => {
    if (!animateOnHover || !hovered || media.frames.length < 2) {
      setFrameIndex(0);
      return;
    }
    const id = window.setInterval(() => {
      setFrameIndex((i) => (i + 1) % media.frames.length);
    }, 650);
    return () => window.clearInterval(id);
  }, [animateOnHover, hovered, media.frames.length]);

  const currentSrc = media.frames[frameIndex] || media.frames[0];
  const hasImage = Boolean(currentSrc) && !failed;
  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      title={title || `Ver execução de ${exerciseName}`}
      aria-label={onClick ? `Ver execução de ${exerciseName}` : undefined}
      className={`${SIZE_CLASSES[size]} relative shrink-0 overflow-hidden bg-slate-950 border border-slate-700/80 flex items-center justify-center ${
        onClick ? 'cursor-pointer hover:border-amber-400/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400' : ''
      }`}
    >
      {hasImage ? (
        <img
          src={currentSrc}
          alt={exerciseName}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <Dumbbell className="w-5 h-5 text-slate-600" aria-hidden="true" />
      )}
    </Wrapper>
  );
}

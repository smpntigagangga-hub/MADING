import { useState } from 'react';
import { ImageIcon } from 'lucide-react';
import type { PaletteToken } from '@/src/types/content';

interface EditorialImageProps {
  src: string | null;
  alt: string;
  aspectClass?: string;
  className?: string;
  accent?: PaletteToken;
  fallbackTitle?: string;
}

const GRADIENT_MAP: Record<PaletteToken, string> = {
  electric: 'from-[#1D4ED8] to-[#0EA5E9]',
  sky: 'from-[#0EA5E9] to-[#10B981]',
  purple: 'from-[#7C3AED] to-[#1D4ED8]',
  coral: 'from-[#F43F5E] to-[#F97316]',
  orange: 'from-[#F97316] to-[#FACC15]',
  yellow: 'from-[#FACC15] to-[#10B981]',
  mint: 'from-[#10B981] to-[#0EA5E9]',
  navy: 'from-[#0B2545] to-[#1D4ED8]',
};

export function EditorialImage({
  src,
  alt,
  aspectClass = 'aspect-[4/3]',
  className = '',
  accent = 'electric',
  fallbackTitle,
}: EditorialImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`relative flex ${aspectClass} w-full flex-col justify-between overflow-hidden rounded-xl bg-gradient-to-br ${GRADIENT_MAP[accent]} p-6 text-white ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="flex items-center justify-between text-white/80">
          <ImageIcon className="h-5 w-5" aria-hidden="true" />
          <span className="text-xs font-medium tracking-wide">SMPN 3 Gangga</span>
        </div>
        {fallbackTitle && (
          <p className="font-display text-lg font-bold leading-snug text-white">
            {fallbackTitle}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={`relative ${aspectClass} w-full overflow-hidden rounded-xl bg-slate-100 ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
    </div>
  );
}

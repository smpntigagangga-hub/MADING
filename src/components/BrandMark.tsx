import { useState } from 'react';
import { useAppSettings } from '@/src/hooks/useAppSettings';
import { normalizeImageUrl } from '@/src/utils/validation';

interface BrandMarkProps {
  size?: 'sm' | 'md';
  variant?: 'light' | 'dark';
  overrideLogoUrl?: string;
  overrideName?: string;
}

export function BrandMark({
  size = 'md',
  variant = 'dark',
  overrideLogoUrl,
  overrideName,
}: BrandMarkProps) {
  const { settings } = useAppSettings();
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const rawLogoUrl = overrideLogoUrl !== undefined ? overrideLogoUrl : settings.logoUrl;
  const logoUrl = normalizeImageUrl(rawLogoUrl);
  const label = overrideName !== undefined ? overrideName : settings.shortName;

  const iconSize = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
  const titleClass = variant === 'light' ? 'text-white' : 'text-[#0B2545]';

  const showCustomLogo = Boolean(logoUrl) && failedUrl !== logoUrl;

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      {showCustomLogo ? (
        <img
          src={logoUrl}
          alt={`Logo ${label}`}
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(logoUrl)}
          className={`${iconSize} shrink-0 rounded-lg object-contain bg-white p-0.5 ring-1 ring-black/10`}
        />
      ) : (
        <svg
          viewBox="0 0 40 40"
          className={`${iconSize} shrink-0`}
          aria-hidden="true"
          fill="none"
        >
          <rect width="40" height="40" rx="10" fill="#0B2545" />
          <rect x="7" y="8" width="12" height="12" rx="3" fill="#0EA5E9" />
          <rect x="21" y="8" width="12" height="7" rx="2.5" fill="#FACC15" />
          <rect x="21" y="17" width="12" height="15" rx="3" fill="#F43F5E" />
          <rect x="7" y="22" width="12" height="10" rx="3" fill="#10B981" />
          <circle cx="13" cy="14" r="2.2" fill="#FFFFFF" />
        </svg>
      )}
      <span
        className={`font-display font-bold tracking-tight ${
          size === 'sm' ? 'text-base' : 'text-[17px]'
        } ${titleClass}`}
      >
        {label}
      </span>
    </span>
  );
}

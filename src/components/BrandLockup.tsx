import React, { useEffect, useState } from 'react';
import { GraduationCap } from 'lucide-react';
import { useSettings } from '../contexts/SettingsContext';
import { BRAND_LOGO_PATH, BRAND_PARENT_UNIT } from '../data/demoSeedData';

interface BrandLockupProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  tone?: 'auto' | 'light' | 'dark';
  className?: string;
}

export function BrandLockup({
  size = 'md',
  tone = 'auto',
  className = '',
}: BrandLockupProps) {
  const { settings } = useSettings();
  const [imgFailed, setImgFailed] = useState(false);
  const logoSrc = settings.logo?.trim() || BRAND_LOGO_PATH;

  useEffect(() => {
    setImgFailed(false);
  }, [logoSrc]);

  const sizeMap = {
    xs: {
      gap: 'gap-2.5',
      img: 'h-9 w-auto max-w-[110px]',
      fallback: 'h-9 w-9',
      title: 'text-[14.5px] leading-tight',
      unit: 'text-[10px] leading-tight',
    },
    sm: {
      gap: 'gap-3',
      img: 'h-10 w-auto max-w-[125px]',
      fallback: 'h-10 w-10',
      title: 'text-base sm:text-lg leading-tight',
      unit: 'text-[10.5px] leading-tight',
    },
    md: {
      gap: 'gap-3',
      img: 'h-12 w-auto max-w-[150px]',
      fallback: 'h-12 w-12',
      title: 'text-lg sm:text-xl leading-tight',
      unit: 'text-[11px] leading-tight',
    },
    lg: {
      gap: 'gap-3',
      img: 'h-14 w-auto max-w-[180px]',
      fallback: 'h-14 w-14',
      title: 'text-xl sm:text-2xl leading-tight',
      unit: 'text-xs leading-tight',
    },
  }[size];

  const titleTone =
    tone === 'dark'
      ? 'text-white'
      : tone === 'light'
      ? 'text-[#0B1F3A]'
      : 'text-[#0B1F3A] dark:text-white';

  const unitTone =
    tone === 'dark'
      ? 'text-amber-300'
      : tone === 'light'
      ? 'text-amber-700'
      : 'text-amber-700 dark:text-amber-400';

  return (
    <span className={`inline-flex items-center ${sizeMap.gap} min-w-0 max-w-full ${className}`}>
      {!imgFailed && logoSrc ? (
        <span className="shrink-0 rounded-lg bg-white/95 p-0.5 ring-1 ring-amber-500/30 shadow-xs">
          <img
            src={logoSrc}
            alt={`${settings.siteName} — ${BRAND_PARENT_UNIT}`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`${sizeMap.img} object-contain rounded-md`}
          />
        </span>
      ) : (
        <span
          className={`${sizeMap.fallback} rounded-lg bg-[#0B1F3A] text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/40`}
        >
          <GraduationCap className="w-5 h-5" />
        </span>
      )}
      <span className="flex flex-col min-w-0">
        <span className={`font-display font-extrabold tracking-tight truncate ${sizeMap.title} ${titleTone}`}>
          {settings.siteName}
        </span>
        <span className={`font-semibold tracking-wide truncate ${sizeMap.unit} ${unitTone}`}>
          {BRAND_PARENT_UNIT}
        </span>
      </span>
    </span>
  );
}

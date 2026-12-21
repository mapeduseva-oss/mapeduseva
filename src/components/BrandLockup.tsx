import React, { useEffect, useState } from 'react';
import { GraduationCap } from 'lucide-react';
import { useSettings } from '../contexts/SettingsContext';
import { BRAND_LOGO_PATH, BRAND_PARENT_UNIT } from '../data/demoSeedData';
import { resolveHeaderBrandConfig } from '../utils/headerAndHeroDefaults';
import type { HeaderBrandConfig } from '../types/academy';

interface BrandLockupProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  tone?: 'auto' | 'light' | 'dark';
  className?: string;
  /** Apply admin-configured Header & Logo sizing from settings (or customOverride). */
  useHeaderConfig?: boolean;
  /** Optional unsaved preview config (e.g. inside Admin live preview). */
  customConfig?: HeaderBrandConfig | null;
  /** Optional unsaved preview logo URL. */
  logoUrlOverride?: string;
}

export function BrandLockup({
  size = 'md',
  tone = 'auto',
  className = '',
  useHeaderConfig = false,
  customConfig = null,
  logoUrlOverride,
}: BrandLockupProps) {
  const { settings } = useSettings();
  const [imgFailed, setImgFailed] = useState(false);
  const logoSrc = (logoUrlOverride ?? settings.logo)?.trim() || BRAND_LOGO_PATH;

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

  const shouldApplyCustom = Boolean(customConfig || useHeaderConfig);
  const cfg = shouldApplyCustom
    ? resolveHeaderBrandConfig(customConfig || settings.headerBrandConfig)
    : null;

  if (cfg) {
    return (
      <span
        className={`inline-flex items-center min-w-0 max-w-full ${className}`}
        style={{ gap: `${cfg.gapPx}px` }}
      >
        {!imgFailed && logoSrc ? (
          <span
            className={
              cfg.showLogoFrame
                ? 'shrink-0 rounded-lg bg-white/95 ring-1 ring-amber-500/30 shadow-xs flex items-center justify-center'
                : 'shrink-0 flex items-center justify-center'
            }
            style={{ padding: `${cfg.logoPaddingPx}px` }}
          >
            <img
              src={logoSrc}
              alt={`${settings.siteName} — ${BRAND_PARENT_UNIT}`}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="rounded-md"
              style={{
                height: `${cfg.logoHeightPx}px`,
                maxWidth: `${cfg.logoMaxWidthPx}px`,
                width: 'auto',
                objectFit: cfg.logoFit,
              }}
            />
          </span>
        ) : (
          <span
            className="rounded-lg bg-[#0B1F3A] text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/40"
            style={{
              height: `${cfg.logoHeightPx}px`,
              width: `${cfg.logoHeightPx}px`,
            }}
          >
            <GraduationCap className="w-1/2 h-1/2" />
          </span>
        )}
        {cfg.showBrandText && (
          <span className="flex flex-col min-w-0">
            <span
              className={`font-display font-extrabold tracking-tight truncate leading-tight ${titleTone}`}
              style={{ fontSize: `${cfg.titleFontSizePx}px` }}
            >
              {settings.siteName}
            </span>
            <span
              className={`font-semibold tracking-wide truncate leading-tight ${unitTone}`}
              style={{ fontSize: `${cfg.subtitleFontSizePx}px` }}
            >
              {BRAND_PARENT_UNIT}
            </span>
          </span>
        )}
      </span>
    );
  }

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

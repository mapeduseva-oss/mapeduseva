import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, X } from 'lucide-react';
import { useSettings } from '../contexts/SettingsContext';
import { BrandLockup } from './BrandLockup';
import { sanitizeSafeImageSrc, sanitizeSafeNavigationTarget } from '../utils/safeUrl';

interface ImageDimensions {
  width: number;
  height: number;
}

interface ViewportDimensions {
  width: number;
  height: number;
}

function getViewportDimensions(): ViewportDimensions {
  if (typeof window === 'undefined') {
    return { width: 1280, height: 800 };
  }
  const vv = window.visualViewport;
  return {
    width: Math.round(vv?.width || window.innerWidth),
    height: Math.round(vv?.height || window.innerHeight),
  };
}

export function PopupBannerModal() {
  const { settings, loading } = useSettings();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [imageDims, setImageDims] = useState<ImageDimensions | null>(null);
  const [viewport, setViewport] = useState<ViewportDimensions>(getViewportDimensions);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const triggeredOnRefresh = useRef(false);

  useEffect(() => {
    setImageFailed(false);
    setImageDims(null);
  }, [settings.popupBannerImage]);

  useEffect(() => {
    if (loading || triggeredOnRefresh.current) return;
    triggeredOnRefresh.current = true;
    if (
      settings.popupBannerEnabled !== false &&
      (settings.popupBannerTitle || settings.popupBannerImage)
    ) {
      setOpen(true);
    }
  }, [loading, settings.popupBannerEnabled, settings.popupBannerTitle, settings.popupBannerImage]);

  useEffect(() => {
    if (!open) return;
    const updateViewport = () => setViewport(getViewportDimensions());
    updateViewport();

    window.addEventListener('resize', updateViewport);
    window.visualViewport?.addEventListener('resize', updateViewport);
    return () => {
      window.removeEventListener('resize', updateViewport);
      window.visualViewport?.removeEventListener('resize', updateViewport);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const syncImageDims = useCallback((img: HTMLImageElement | null) => {
    if (!img || img.naturalWidth <= 0 || img.naturalHeight <= 0) return;
    setImageDims((prev) =>
      prev && prev.width === img.naturalWidth && prev.height === img.naturalHeight
        ? prev
        : { width: img.naturalWidth, height: img.naturalHeight }
    );
  }, []);

  useEffect(() => {
    if (!open || !settings.popupBannerImage) return;
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      syncImageDims(img);
    }
  }, [open, settings.popupBannerImage, syncImageDims]);

  const safeBannerImage = sanitizeSafeImageSrc(settings.popupBannerImage);
  const hasBannerImage = Boolean(safeBannerImage && !imageFailed);

  const fittedBannerDims = useMemo<ImageDimensions | null>(() => {
    if (!hasBannerImage || !imageDims || imageDims.width <= 0 || imageDims.height <= 0) {
      return null;
    }

    const gutterX = viewport.width < 640 ? 24 : 48;
    const gutterY = viewport.height < 640 ? 24 : 48;
    const maxW = Math.max(180, viewport.width - gutterX);
    const maxH = Math.max(180, viewport.height - gutterY);

    const aspectRatio = imageDims.width / imageDims.height;
    let displayWidth = Math.min(imageDims.width, maxW);
    let displayHeight = displayWidth / aspectRatio;

    if (displayHeight > maxH) {
      displayHeight = maxH;
      displayWidth = displayHeight * aspectRatio;
    }

    return {
      width: Number(displayWidth.toFixed(2)),
      height: Number(displayHeight.toFixed(2)),
    };
  }, [hasBannerImage, imageDims, viewport.width, viewport.height]);

  const { href: ctaLink, isExternal } = sanitizeSafeNavigationTarget(
    settings.popupBannerCtaLink,
    '/courses'
  );

  const handleCtaClick = () => {
    setOpen(false);
    if (isExternal) {
      window.location.assign(ctaLink);
    } else {
      navigate(ctaLink);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby={hasBannerImage ? undefined : 'academy-popup-banner-title'}
          aria-label={
            hasBannerImage
              ? settings.popupBannerTitle || settings.siteName || 'Academy announcement banner'
              : undefined
          }
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#0B1F3A]/65 backdrop-blur-md"
          onClick={() => setOpen(false)}
        >
          {hasBannerImage ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              style={
                fittedBannerDims
                  ? {
                      width: `${fittedBannerDims.width}px`,
                      height: `${fittedBannerDims.height}px`,
                    }
                  : undefined
              }
              className="relative max-w-full max-h-full p-0 m-0 overflow-hidden rounded-2xl shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpen(false);
                }}
                aria-label="Close announcement popup"
                className="absolute top-2.5 right-2.5 z-20 p-2 rounded-lg bg-white/95 dark:bg-slate-900/95 text-slate-700 dark:text-slate-200 border border-slate-200/90 dark:border-slate-700 shadow-sm hover:bg-white dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleCtaClick}
                title={settings.popupBannerCtaText || settings.popupBannerTitle || 'Open link'}
                className="block w-full h-full p-0 m-0 border-0 bg-transparent cursor-pointer focus:outline-none"
              >
                <img
                  ref={imgRef}
                  src={safeBannerImage}
                  alt={settings.popupBannerTitle || settings.siteName}
                  referrerPolicy="no-referrer"
                  onLoad={(e) => syncImageDims(e.currentTarget)}
                  onError={() => setImageFailed(true)}
                  className={
                    fittedBannerDims
                      ? 'w-full h-full object-contain block select-none'
                      : 'block max-w-[calc(100vw-1.5rem)] sm:max-w-[calc(100vw-3rem)] max-h-[calc(100vh-1.5rem)] sm:max-h-[calc(100vh-3rem)] w-auto h-auto object-contain select-none'
                  }
                />
              </button>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl border border-white/60 dark:border-slate-700/70 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close announcement popup"
                className="absolute top-3 right-3 z-20 p-2 rounded-lg bg-white/95 dark:bg-slate-900/95 text-slate-700 dark:text-slate-200 border border-slate-200/90 dark:border-slate-700 shadow-sm hover:bg-white dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="p-6 sm:p-7 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pr-8">
                  <BrandLockup size="sm" />
                  <span className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400">
                    {settings.popupBannerBadge || 'Academy Update'}
                  </span>
                </div>

                {(settings.popupBannerTitle || settings.popupBannerMessage) && (
                  <div className="space-y-2">
                    {settings.popupBannerTitle && (
                      <h2
                        id="academy-popup-banner-title"
                        className="text-lg sm:text-2xl font-bold text-[#0B1F3A] dark:text-white font-display leading-snug text-balance"
                      >
                        {settings.popupBannerTitle}
                      </h2>
                    )}
                    {settings.popupBannerMessage && (
                      <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                        {settings.popupBannerMessage}
                      </p>
                    )}
                  </div>
                )}

                <div className="pt-1 flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold border border-slate-300/80 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 transition-all duration-200 whitespace-nowrap shrink-0"
                  >
                    Dismiss
                  </button>
                  <button
                    type="button"
                    onClick={handleCtaClick}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] hover:-translate-y-0.5 hover:shadow-lg transition-all duration-200 whitespace-nowrap shrink-0"
                  >
                    {settings.popupBannerCtaText || 'Explore Courses'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

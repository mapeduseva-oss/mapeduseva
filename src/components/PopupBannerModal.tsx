import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, X } from 'lucide-react';
import { useSettings } from '../contexts/SettingsContext';
import { BrandLockup } from './BrandLockup';

export function PopupBannerModal() {
  const { settings, loading } = useSettings();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const triggeredOnRefresh = useRef(false);

  useEffect(() => {
    if (loading || triggeredOnRefresh.current) return;
    triggeredOnRefresh.current = true;
    if (settings.popupBannerEnabled !== false && settings.popupBannerTitle) {
      setOpen(true);
    }
  }, [loading, settings.popupBannerEnabled, settings.popupBannerTitle]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const ctaLink = settings.popupBannerCtaLink?.trim() || '/courses';
  const isExternal = ctaLink.startsWith('http://') || ctaLink.startsWith('https://');

  const handleCtaClick = () => {
    setOpen(false);
    if (isExternal) {
      window.location.href = ctaLink;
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
          aria-labelledby="academy-popup-banner-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1F3A]/60 backdrop-blur-md"
          onClick={() => setOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-xl overflow-hidden rounded-2xl bg-white/85 dark:bg-slate-900/85 backdrop-blur-2xl border border-white/60 dark:border-slate-700/70 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close announcement popup"
              className="absolute top-3.5 right-3.5 z-10 p-2 rounded-lg bg-white/85 dark:bg-slate-900/85 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            {settings.popupBannerImage ? (
              <div className="relative h-48 sm:h-56 w-full bg-[#0B1F3A] overflow-hidden">
                <img
                  src={settings.popupBannerImage}
                  alt={settings.popupBannerTitle || settings.siteName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B1F3A]/90 via-[#0B1F3A]/35 to-transparent" />
                <div className="absolute bottom-4 left-6 right-6 flex items-end justify-between gap-4">
                  <BrandLockup size="sm" tone="dark" />
                  <span className="text-xs font-semibold text-amber-300 shrink-0">
                    {settings.popupBannerBadge || 'Academy Update'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="px-6 pt-6 pb-1 flex items-center justify-between gap-4">
                <BrandLockup size="sm" />
                <span className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400">
                  {settings.popupBannerBadge || 'Academy Update'}
                </span>
              </div>
            )}

            <div className="p-6 sm:p-7 space-y-4">
              <div className="space-y-2">
                <h2
                  id="academy-popup-banner-title"
                  className="text-xl sm:text-2xl font-bold text-[#0B1F3A] dark:text-white font-display leading-snug text-balance"
                >
                  {settings.popupBannerTitle}
                </h2>
                {settings.popupBannerMessage && (
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {settings.popupBannerMessage}
                  </p>
                )}
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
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
        </motion.div>
      )}
    </AnimatePresence>
  );
}

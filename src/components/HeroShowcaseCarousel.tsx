import React, { useEffect, useId, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { sanitizeHexColor } from './DesignStyleInjector';
import { SafeStyleTag } from './SafeStyleTag';
import type { HeroShowcaseCardConfig, HeroShowcaseSlide } from '../types/academy';

interface HeroShowcaseCarouselProps {
  heroCard: HeroShowcaseCardConfig;
  cardId?: string;
  compactPreview?: boolean;
  onActiveSlideChange?: (index: number, total: number) => void;
}

const RATIO_CSS_MAP: Record<string, string> = {
  '4/3': '4 / 3',
  '3/2': '3 / 2',
  '16/10': '16 / 10',
  '16/9': '16 / 9',
  '1/1': '1 / 1',
};

const GRAD_DIR_MAP: Record<string, string> = {
  'to-br': '135deg',
  'to-r': '90deg',
  'to-b': '180deg',
  'to-tr': '45deg',
};

export function buildEffectiveHeroSlides(heroCard: HeroShowcaseCardConfig): HeroShowcaseSlide[] {
  const result: HeroShowcaseSlide[] = [];
  const primaryImg = typeof heroCard.imageUrl === 'string' ? heroCard.imageUrl.trim() : '';
  const primaryBadge = (heroCard.captionBadge || '').trim();
  const primaryTitle = (heroCard.captionTitle || '').trim();

  const extraSlides = Array.isArray(heroCard.slides)
    ? heroCard.slides.filter(
        (s) =>
          s &&
          ((typeof s.imageUrl === 'string' && s.imageUrl.trim().length > 0) ||
            (typeof s.captionBadge === 'string' && s.captionBadge.trim().length > 0) ||
            (typeof s.captionTitle === 'string' && s.captionTitle.trim().length > 0))
      )
    : [];

  if (primaryImg || ((primaryBadge || primaryTitle) && extraSlides.length === 0)) {
    result.push({
      id: 'primary-slide',
      imageUrl: primaryImg,
      imageAlt: heroCard.imageAlt || "Learners studying at Professional's Academy",
      captionBadge: heroCard.captionBadge,
      captionTitle: heroCard.captionTitle,
    });
  } else if (primaryImg === '' && (primaryBadge || primaryTitle) && heroCard.showCaption !== false) {
    result.push({
      id: 'primary-slide',
      imageUrl: '',
      imageAlt: heroCard.imageAlt || '',
      captionBadge: heroCard.captionBadge,
      captionTitle: heroCard.captionTitle,
    });
  }

  extraSlides.forEach((s, idx) => {
    result.push({
      id: s.id || `slide-${idx + 2}`,
      imageUrl: (s.imageUrl || '').trim(),
      imageAlt: s.imageAlt || heroCard.imageAlt || `Showcase slide ${idx + 2}`,
      captionBadge: s.captionBadge,
      captionTitle: s.captionTitle,
    });
  });

  if (result.length === 0) {
    result.push({
      id: 'empty-card',
      imageUrl: '',
      imageAlt: '',
      captionBadge: heroCard.captionBadge,
      captionTitle: heroCard.captionTitle,
    });
  }

  return result;
}

export function HeroShowcaseCarousel({
  heroCard,
  cardId,
  compactPreview = false,
  onActiveSlideChange,
}: HeroShowcaseCarouselProps) {
  const reactId = useId();
  const safeId = useMemo(
    () => (cardId || `hero-showcase-${reactId}`).replace(/[^a-zA-Z0-9_-]/g, ''),
    [cardId, reactId]
  );

  const slides = useMemo(() => buildEffectiveHeroSlides(heroCard), [heroCard]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const totalSlides = slides.length;
  const clampedIndex = totalSlides > 0 ? activeIndex % totalSlides : 0;

  useEffect(() => {
    if (activeIndex >= totalSlides && totalSlides > 0) {
      setActiveIndex(0);
    }
  }, [activeIndex, totalSlides]);

  useEffect(() => {
    onActiveSlideChange?.(clampedIndex, totalSlides);
  }, [clampedIndex, totalSlides, onActiveSlideChange]);

  const autoPlay = heroCard.autoPlay !== false;
  const intervalMs = Math.min(12, Math.max(2, Number(heroCard.slideIntervalSec ?? 4))) * 1000;
  const transitionStyle: 'slide' | 'fade' = heroCard.transitionStyle === 'fade' ? 'fade' : 'slide';
  const showControls = heroCard.showControls !== false && totalSlides > 1;
  const cardAspectRatio = heroCard.aspectRatio || '4/3';
  const cardMinHeightPx = Math.min(760, Math.max(260, Number(heroCard.minHeightPx ?? 440)));

  useEffect(() => {
    if (!autoPlay || totalSlides <= 1 || isPaused) return;
    if (typeof window === 'undefined') return;
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setActiveIndex((prev) => (prev + 1) % totalSlides);
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [autoPlay, intervalMs, isPaused, totalSlides]);

  const goPrev = () => {
    if (totalSlides <= 1) return;
    setActiveIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  };

  const goNext = () => {
    if (totalSlides <= 1) return;
    setActiveIndex((prev) => (prev + 1) % totalSlides);
  };

  const hasAnyImage = slides.some((s) => Boolean(s.imageUrl));
  const useAutoRatio = cardAspectRatio === 'auto' && hasAnyImage;
  const fixedRatioCss = useAutoRatio ? null : RATIO_CSS_MAP[cardAspectRatio] || '4 / 3';

  const dynamicCss = useMemo(() => {
    const cardBgColor = sanitizeHexColor(heroCard.backgroundColor) || '#0B1F3A';
    const cardGradFrom = sanitizeHexColor(heroCard.gradientFrom) || '#0B1F3A';
    const cardGradTo = sanitizeHexColor(heroCard.gradientTo) || '#1D4ED8';
    const cardGradDeg = GRAD_DIR_MAP[heroCard.gradientDirection || 'to-br'] || '135deg';
    const cardBorderColor = sanitizeHexColor(heroCard.borderColor);
    const cardOverlayColor = sanitizeHexColor(heroCard.overlayColor) || '#0B1120';
    const badgeColor = sanitizeHexColor(heroCard.captionBadgeColor) || '#FCD34D';
    const captionColor = sanitizeHexColor(heroCard.captionTextColor) || '#FFFFFF';

    return `
      #${safeId} {
        background: ${
          heroCard.backgroundType === 'gradient'
            ? `linear-gradient(${cardGradDeg}, ${cardGradFrom} 0%, ${cardGradTo} 100%)`
            : cardBgColor
        };
        ${cardBorderColor ? `border-color: ${cardBorderColor}48;` : 'border-color: transparent;'}
        ${fixedRatioCss ? `aspect-ratio: ${fixedRatioCss};` : ''}
        ${useAutoRatio && compactPreview ? 'min-height: 180px;' : ''}
      }
      ${
        !compactPreview && fixedRatioCss
          ? `@media (min-width: 1024px) { #${safeId} { min-height: ${cardMinHeightPx}px; } }`
          : ''
      }
      #${safeId}-track {
        transform: translate3d(-${clampedIndex * 100}%, 0, 0);
      }
      #${safeId} .hsc-overlay {
        background: linear-gradient(to top, ${cardOverlayColor}f2 0%, ${cardOverlayColor}85 52%, transparent 100%);
      }
      #${safeId} .hsc-badge {
        color: ${badgeColor};
      }
      #${safeId} .hsc-title {
        color: ${captionColor};
      }
    `;
  }, [
    cardMinHeightPx,
    clampedIndex,
    compactPreview,
    fixedRatioCss,
    heroCard.backgroundColor,
    heroCard.backgroundType,
    heroCard.borderColor,
    heroCard.captionBadgeColor,
    heroCard.captionTextColor,
    heroCard.gradientDirection,
    heroCard.gradientFrom,
    heroCard.gradientTo,
    heroCard.overlayColor,
    safeId,
    useAutoRatio,
  ]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (totalSlides <= 1) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    }
  };

  return (
    <div
      id={safeId}
      className={`relative ${
        compactPreview ? 'rounded-xl shadow-lg' : 'rounded-2xl shadow-2xl'
      } overflow-hidden border w-full group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      onKeyDown={handleKeyDown}
      tabIndex={totalSlides > 1 ? 0 : undefined}
      role={totalSlides > 1 ? 'region' : undefined}
      aria-roledescription={totalSlides > 1 ? 'carousel' : undefined}
      aria-label={totalSlides > 1 ? 'Featured showcase slides' : undefined}
    >
      <SafeStyleTag id={`style-${safeId}`} css={dynamicCss} />

      {transitionStyle === 'slide' ? (
        <div
          id={`${safeId}-track`}
          className={`flex ${
            useAutoRatio ? 'items-center' : 'h-full'
          } w-full transition-transform duration-700 ease-out will-change-transform`}
        >
          {slides.map((slide, idx) => {
            const hasImage = Boolean(slide.imageUrl);
            const hasCaption =
              heroCard.showCaption !== false &&
              Boolean((slide.captionBadge || '').trim() || (slide.captionTitle || '').trim());

            return (
              <div
                key={slide.id}
                aria-hidden={totalSlides > 1 && idx !== clampedIndex ? 'true' : undefined}
                className={`relative w-full shrink-0 overflow-hidden ${
                  useAutoRatio ? 'flex flex-col justify-end min-h-[200px]' : 'h-full flex flex-col justify-end'
                }`}
              >
                {hasImage && (
                  <img
                    src={slide.imageUrl}
                    alt={slide.imageAlt || `Showcase card ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className={
                      useAutoRatio
                        ? `relative w-full h-auto block ${
                            heroCard.imageFit === 'contain'
                              ? compactPreview
                                ? 'object-contain p-2'
                                : 'object-contain p-3'
                              : heroCard.imageFit === 'auto'
                              ? 'object-scale-down'
                              : 'object-cover'
                          }`
                        : `absolute inset-0 w-full h-full ${
                            heroCard.imageFit === 'contain'
                              ? compactPreview
                                ? 'object-contain p-2'
                                : 'object-contain p-3'
                              : heroCard.imageFit === 'auto'
                              ? 'object-scale-down'
                              : 'object-cover'
                          }`
                    }
                  />
                )}
                {heroCard.overlayEnabled !== false && hasImage && (
                  <div
                    aria-hidden="true"
                    className="hsc-overlay absolute inset-0 pointer-events-none"
                  />
                )}
                {hasCaption && (
                  <div
                    className={`${
                      useAutoRatio && hasImage ? 'absolute inset-x-0 bottom-0' : 'relative'
                    } z-10 ${compactPreview ? 'p-4 pb-8' : showControls ? 'p-6 pb-10' : 'p-6'}`}
                  >
                    {(slide.captionBadge || '').trim() && (
                      <p className={`hsc-badge ${compactPreview ? 'text-xs' : 'text-sm'} font-bold`}>
                        {slide.captionBadge}
                      </p>
                    )}
                    {(slide.captionTitle || '').trim() && (
                      <p
                        className={`hsc-title ${
                          compactPreview ? 'text-xs mt-0.5' : 'text-sm sm:text-base mt-1'
                        } font-semibold leading-snug`}
                      >
                        {slide.captionTitle}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className={useAutoRatio ? 'relative w-full' : 'relative w-full h-full'}>
          {slides.map((slide, idx) => {
            const isActive = idx === clampedIndex;
            const hasImage = Boolean(slide.imageUrl);
            const hasCaption =
              heroCard.showCaption !== false &&
              Boolean((slide.captionBadge || '').trim() || (slide.captionTitle || '').trim());

            return (
              <div
                key={slide.id}
                aria-hidden={!isActive ? 'true' : undefined}
                className={`${
                  useAutoRatio && isActive ? 'relative' : 'absolute inset-0'
                } w-full ${
                  useAutoRatio ? 'flex flex-col justify-end min-h-[200px]' : 'h-full flex flex-col justify-end'
                } transition-opacity duration-700 ease-in-out ${
                  isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                }`}
              >
                {hasImage && (
                  <img
                    src={slide.imageUrl}
                    alt={slide.imageAlt || `Showcase card ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className={
                      useAutoRatio
                        ? `relative w-full h-auto block ${
                            heroCard.imageFit === 'contain'
                              ? compactPreview
                                ? 'object-contain p-2'
                                : 'object-contain p-3'
                              : heroCard.imageFit === 'auto'
                              ? 'object-scale-down'
                              : 'object-cover'
                          }`
                        : `absolute inset-0 w-full h-full ${
                            heroCard.imageFit === 'contain'
                              ? compactPreview
                                ? 'object-contain p-2'
                                : 'object-contain p-3'
                              : heroCard.imageFit === 'auto'
                              ? 'object-scale-down'
                              : 'object-cover'
                          }`
                    }
                  />
                )}
                {heroCard.overlayEnabled !== false && hasImage && (
                  <div
                    aria-hidden="true"
                    className="hsc-overlay absolute inset-0 pointer-events-none"
                  />
                )}
                {hasCaption && (
                  <div
                    className={`${
                      useAutoRatio && hasImage ? 'absolute inset-x-0 bottom-0' : 'relative'
                    } z-10 ${compactPreview ? 'p-4 pb-8' : showControls ? 'p-6 pb-10' : 'p-6'}`}
                  >
                    {(slide.captionBadge || '').trim() && (
                      <p className={`hsc-badge ${compactPreview ? 'text-xs' : 'text-sm'} font-bold`}>
                        {slide.captionBadge}
                      </p>
                    )}
                    {(slide.captionTitle || '').trim() && (
                      <p
                        className={`hsc-title ${
                          compactPreview ? 'text-xs mt-0.5' : 'text-sm sm:text-base mt-1'
                        } font-semibold leading-snug`}
                      >
                        {slide.captionTitle}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {showControls && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous showcase card"
            className={`absolute left-2.5 top-1/2 -translate-y-1/2 z-20 ${
              compactPreview ? 'w-7 h-7' : 'w-9 h-9'
            } rounded-full bg-[#0B1120]/65 hover:bg-[#0B1120]/85 text-white border border-white/25 flex items-center justify-center backdrop-blur-xs transition-all duration-200 ${
              compactPreview ? 'opacity-100' : 'opacity-80 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100'
            }`}
          >
            <ChevronLeft className={compactPreview ? 'w-4 h-4' : 'w-5 h-5'} />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next showcase card"
            className={`absolute right-2.5 top-1/2 -translate-y-1/2 z-20 ${
              compactPreview ? 'w-7 h-7' : 'w-9 h-9'
            } rounded-full bg-[#0B1120]/65 hover:bg-[#0B1120]/85 text-white border border-white/25 flex items-center justify-center backdrop-blur-xs transition-all duration-200 ${
              compactPreview ? 'opacity-100' : 'opacity-80 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100'
            }`}
          >
            <ChevronRight className={compactPreview ? 'w-4 h-4' : 'w-5 h-5'} />
          </button>

          <div
            className={`absolute inset-x-0 ${
              compactPreview ? 'bottom-2' : 'bottom-3'
            } z-20 flex items-center justify-center gap-1.5`}
          >
            {slides.map((slide, idx) => {
              const active = idx === clampedIndex;
              return (
                <button
                  key={`dot-${slide.id}`}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Show showcase card ${idx + 1} of ${totalSlides}`}
                  aria-current={active ? 'true' : undefined}
                  className={`h-2 rounded-full transition-all duration-300 border border-white/30 ${
                    active ? 'w-6 bg-amber-400' : 'w-2 bg-white/55 hover:bg-white/85'
                  }`}
                />
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

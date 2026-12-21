import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Image as ImageIcon,
  Palette,
  Play,
  Plus,
  RotateCcw,
  Ruler,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { sanitizeHexColor } from '../DesignStyleInjector';
import { SafeStyleTag } from '../SafeStyleTag';
import { HeroShowcaseCarousel } from '../HeroShowcaseCarousel';
import { DEFAULT_WEBSITE_SETTINGS, GENERATED_ASSETS } from '../../data/demoSeedData';
import { makeId } from '../../services/firestoreService';
import { uploadCmsImageWithFallback } from '../../services/storageService';
import type {
  HeroBackgroundConfig,
  HeroShowcaseCardConfig,
  HeroShowcaseSlide,
} from '../../types/academy';

interface HeroMediaAndBgEditorProps {
  heroCard: HeroShowcaseCardConfig;
  setHeroCard: React.Dispatch<React.SetStateAction<HeroShowcaseCardConfig>>;
  heroBackground: HeroBackgroundConfig;
  setHeroBackground: React.Dispatch<React.SetStateAction<HeroBackgroundConfig>>;
}

const CARD_BG_PRESETS: Array<{
  label: string;
  backgroundType: 'solid' | 'gradient';
  backgroundColor: string;
  gradientFrom: string;
  gradientTo: string;
  borderColor: string;
  captionBadgeColor: string;
  captionTextColor: string;
}> = [
  {
    label: 'Academy Navy',
    backgroundType: 'solid',
    backgroundColor: '#0B1F3A',
    gradientFrom: '#0B1F3A',
    gradientTo: '#1D4ED8',
    borderColor: '#FBBF24',
    captionBadgeColor: '#FCD34D',
    captionTextColor: '#FFFFFF',
  },
  {
    label: 'Royal Gradient',
    backgroundType: 'gradient',
    backgroundColor: '#1D4ED8',
    gradientFrom: '#0B1F3A',
    gradientTo: '#1D4ED8',
    borderColor: '#60A5FA',
    captionBadgeColor: '#FDE68A',
    captionTextColor: '#FFFFFF',
  },
  {
    label: 'Emerald Slate',
    backgroundType: 'gradient',
    backgroundColor: '#064E3B',
    gradientFrom: '#022C22',
    gradientTo: '#065F46',
    borderColor: '#34D399',
    captionBadgeColor: '#6EE7B7',
    captionTextColor: '#FFFFFF',
  },
  {
    label: 'Warm Amber',
    backgroundType: 'gradient',
    backgroundColor: '#78350F',
    gradientFrom: '#1E1B4B',
    gradientTo: '#92400E',
    borderColor: '#F59E0B',
    captionBadgeColor: '#FCD34D',
    captionTextColor: '#FFFFFF',
  },
];

const CARD_SIZE_OPTIONS: Array<{
  value: NonNullable<HeroShowcaseCardConfig['cardSize']>;
  label: string;
  hint: string;
  recWidth: number;
  minWidth: number;
}> = [
  {
    value: 'compact',
    label: 'Compact (33% Hero Width)',
    hint: '8/12 Text · 4/12 Card',
    recWidth: 1000,
    minWidth: 720,
  },
  {
    value: 'standard',
    label: 'Standard (42% Hero Width)',
    hint: '7/12 Text · 5/12 Card',
    recWidth: 1200,
    minWidth: 800,
  },
  {
    value: 'large',
    label: 'Large (50% Wide Hero — Recommended)',
    hint: '6/12 Text · 6/12 Card',
    recWidth: 1600,
    minWidth: 1000,
  },
  {
    value: 'xlarge',
    label: 'Extra Large (58% Wide Showcase)',
    hint: '5/12 Text · 7/12 Card',
    recWidth: 1800,
    minWidth: 1200,
  },
  {
    value: 'full',
    label: 'Full Width Showcase (100% Below Headline)',
    hint: 'Full Container Width',
    recWidth: 2000,
    minWidth: 1280,
  },
];

const ASPECT_RATIO_OPTIONS: Array<{
  value: NonNullable<HeroShowcaseCardConfig['aspectRatio']>;
  label: string;
  cssRatio: string | null;
  heightFactor: number;
}> = [
  {
    value: 'auto',
    label: 'Auto (Fit Natural Image Ratio — Uncropped)',
    cssRatio: null,
    heightFactor: 0.75,
  },
  {
    value: '4/3',
    label: '4:3 Classic Poster (Balanced)',
    cssRatio: '4 / 3',
    heightFactor: 3 / 4,
  },
  {
    value: '3/2',
    label: '3:2 Editorial Banner',
    cssRatio: '3 / 2',
    heightFactor: 2 / 3,
  },
  {
    value: '16/10',
    label: '16:10 Wide Showcase',
    cssRatio: '16 / 10',
    heightFactor: 10 / 16,
  },
  {
    value: '16/9',
    label: '16:9 Widescreen Banner',
    cssRatio: '16 / 9',
    heightFactor: 9 / 16,
  },
  {
    value: '1/1',
    label: '1:1 Square',
    cssRatio: '1 / 1',
    heightFactor: 1,
  },
];

function getHeroCardRecommendedSizeInfo(
  cardSize: NonNullable<HeroShowcaseCardConfig['cardSize']>,
  aspectRatio: NonNullable<HeroShowcaseCardConfig['aspectRatio']>
): string {
  const sizeMeta =
    CARD_SIZE_OPTIONS.find((opt) => opt.value === cardSize) || CARD_SIZE_OPTIONS[2];
  const ratioMeta =
    ASPECT_RATIO_OPTIONS.find((opt) => opt.value === aspectRatio) || ASPECT_RATIO_OPTIONS[1];

  if (aspectRatio === 'auto') {
    return `Recommended: ${sizeMeta.recWidth} px wide (natural image ratio) · Min ${sizeMeta.minWidth} px wide · Max 20 MB`;
  }

  const recHeight = Math.round(sizeMeta.recWidth * ratioMeta.heightFactor);
  const minHeight = Math.round(sizeMeta.minWidth * ratioMeta.heightFactor);
  return `Recommended: ${sizeMeta.recWidth} × ${recHeight} px (${aspectRatio.replace('/', ':')}) · Min ${sizeMeta.minWidth} × ${minHeight} px · Max 20 MB`;
}

type MeasuredImageSize =
  | { width: number; height: number }
  | 'loading'
  | 'error';

const COMMON_RATIOS: Array<{ label: string; value: number }> = [
  { label: '1:1', value: 1 },
  { label: '4:3', value: 4 / 3 },
  { label: '3:2', value: 3 / 2 },
  { label: '16:10', value: 16 / 10 },
  { label: '16:9', value: 16 / 9 },
  { label: '2:1', value: 2 },
  { label: '21:9', value: 21 / 9 },
  { label: '3:4', value: 3 / 4 },
  { label: '2:3', value: 2 / 3 },
  { label: '9:16', value: 9 / 16 },
];

function formatAspectRatioLabel(width: number, height: number): string {
  if (!width || !height) return '—';
  const ratio = width / height;
  for (const item of COMMON_RATIOS) {
    if (Math.abs(ratio - item.value) / item.value <= 0.035) {
      return item.label;
    }
  }
  return `${ratio.toFixed(2)}:1`;
}

function estimateDataUrlBytes(url: string): number | null {
  if (!url.startsWith('data:')) return null;
  const commaIdx = url.indexOf(',');
  if (commaIdx === -1) return null;
  const meta = url.slice(0, commaIdx);
  const payload = url.slice(commaIdx + 1);
  if (meta.includes(';base64')) {
    const cleaned = payload.replace(/\s/g, '');
    const padding = cleaned.endsWith('==') ? 2 : cleaned.endsWith('=') ? 1 : 0;
    return Math.max(0, Math.floor((cleaned.length * 3) / 4) - padding);
  }
  return payload.length;
}

function formatBytesCompact(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getSourceSizeLabel(url: string): string {
  if (!url) return '—';
  const dataBytes = estimateDataUrlBytes(url);
  if (dataBytes !== null) return `${formatBytesCompact(dataBytes)} (embedded)`;
  if (url.startsWith('/')) return 'Local asset';
  if (/^https?:\/\//i.test(url)) return 'External URL';
  return 'Image URL';
}

function getCardFitStatus(
  url: string,
  measured: MeasuredImageSize | undefined,
  sizeMeta: (typeof CARD_SIZE_OPTIONS)[number],
  ratioMeta: (typeof ASPECT_RATIO_OPTIONS)[number],
  aspectRatioValue: NonNullable<HeroShowcaseCardConfig['aspectRatio']>
): { label: string; className: string } {
  if (!url) {
    return { label: 'No image', className: 'text-slate-500 dark:text-slate-400' };
  }
  if (!measured || measured === 'loading') {
    return { label: 'Measuring...', className: 'text-slate-500 dark:text-slate-400' };
  }
  if (measured === 'error') {
    return { label: 'Unable to read', className: 'text-rose-600 dark:text-rose-400' };
  }
  if (measured.width < sizeMeta.minWidth) {
    return {
      label: `Low res (< ${sizeMeta.minWidth}px wide)`,
      className: 'text-amber-700 dark:text-amber-400',
    };
  }
  if (aspectRatioValue !== 'auto') {
    const targetRatio = 1 / ratioMeta.heightFactor;
    const actualRatio = measured.width / measured.height;
    const diff = Math.abs(actualRatio - targetRatio) / targetRatio;
    if (diff > 0.18) {
      return {
        label: 'Ratio mismatch (may crop)',
        className: 'text-amber-700 dark:text-amber-400',
      };
    }
  }
  return {
    label: 'Good match',
    className: 'text-emerald-700 dark:text-emerald-400',
  };
}

export function HeroMediaAndBgEditor({
  heroCard,
  setHeroCard,
  heroBackground,
  setHeroBackground,
}: HeroMediaAndBgEditorProps) {
  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [previewSlideInfo, setPreviewSlideInfo] = useState({ index: 0, total: 1 });
  const [measuredSizes, setMeasuredSizes] = useState<Record<string, MeasuredImageSize>>({});

  const mergedCard: HeroShowcaseCardConfig = {
    ...DEFAULT_WEBSITE_SETTINGS.heroCard!,
    ...heroCard,
  };
  const mergedBg: HeroBackgroundConfig = {
    ...DEFAULT_WEBSITE_SETTINGS.heroBackground!,
    ...heroBackground,
  };

  const activeCardSize: NonNullable<HeroShowcaseCardConfig['cardSize']> =
    mergedCard.cardSize || 'large';
  const activeAspectRatio: NonNullable<HeroShowcaseCardConfig['aspectRatio']> =
    mergedCard.aspectRatio || '4/3';
  const activeMinHeightPx = Math.min(760, Math.max(260, Number(mergedCard.minHeightPx ?? 440)));
  const extraSlides: HeroShowcaseSlide[] = Array.isArray(mergedCard.slides)
    ? mergedCard.slides
    : [];
  const slideIntervalSec = Math.min(12, Math.max(2, Number(mergedCard.slideIntervalSec ?? 4)));
  const transitionStyle: 'slide' | 'fade' =
    mergedCard.transitionStyle === 'fade' ? 'fade' : 'slide';

  const cardImgUrl = typeof mergedCard.imageUrl === 'string' ? mergedCard.imageUrl.trim() : '';
  const bgImgUrl = typeof mergedBg.imageUrl === 'string' ? mergedBg.imageUrl.trim() : '';

  const previewCss = useMemo(() => {
    const heroBgColor = sanitizeHexColor(mergedBg.backgroundColor) || '#0B1120';
    const heroGradFrom = sanitizeHexColor(mergedBg.gradientFrom) || '#0B1120';
    const heroGradTo = sanitizeHexColor(mergedBg.gradientTo) || '#1E293B';
    const heroImgOpacity = Math.min(100, Math.max(0, Number(mergedBg.imageOpacity ?? 20))) / 100;
    const heroOverlayOpacity = Math.min(100, Math.max(0, Number(mergedBg.overlayOpacity ?? 85))) / 100;

    const cardBgColor = sanitizeHexColor(mergedCard.backgroundColor) || '#0B1F3A';
    const cardGradFrom = sanitizeHexColor(mergedCard.gradientFrom) || '#0B1F3A';
    const cardGradTo = sanitizeHexColor(mergedCard.gradientTo) || '#1D4ED8';
    const dirMap: Record<string, string> = {
      'to-br': '135deg',
      'to-r': '90deg',
      'to-b': '180deg',
      'to-tr': '45deg',
    };
    const cardGradDeg = dirMap[mergedCard.gradientDirection || 'to-br'] || '135deg';
    const cardBorder = sanitizeHexColor(mergedCard.borderColor);
    const cardOverlay = sanitizeHexColor(mergedCard.overlayColor) || '#0B1120';
    const badgeCol = sanitizeHexColor(mergedCard.captionBadgeColor) || '#FCD34D';
    const titleCol = sanitizeHexColor(mergedCard.captionTextColor) || '#FFFFFF';

    const ratioMeta =
      ASPECT_RATIO_OPTIONS.find((opt) => opt.value === activeAspectRatio) ||
      ASPECT_RATIO_OPTIONS[1];
    const previewAspectRule = ratioMeta.cssRatio
      ? `aspect-ratio: ${ratioMeta.cssRatio};`
      : cardImgUrl
      ? 'min-height: 180px;'
      : 'aspect-ratio: 4 / 3;';

    return `
      #admin-hero-banner-preview {
        background: ${
          mergedBg.backgroundType === 'gradient'
            ? `linear-gradient(135deg, ${heroGradFrom} 0%, ${heroGradTo} 100%)`
            : heroBgColor
        };
      }
      #admin-hero-banner-preview-img {
        opacity: ${heroImgOpacity};
      }
      #admin-hero-banner-preview-scrim {
        background: linear-gradient(90deg, ${mergedBg.backgroundType === 'gradient' ? heroGradFrom : heroBgColor} 0%, ${mergedBg.backgroundType === 'gradient' ? heroGradFrom : heroBgColor} 55%, transparent 100%);
        opacity: ${heroOverlayOpacity};
      }
      #admin-hero-card-preview {
        background: ${
          mergedCard.backgroundType === 'gradient'
            ? `linear-gradient(${cardGradDeg}, ${cardGradFrom} 0%, ${cardGradTo} 100%)`
            : cardBgColor
        };
        ${cardBorder ? `border-color: ${cardBorder}55;` : 'border-color: transparent;'}
        ${previewAspectRule}
      }
      #admin-hero-card-preview-overlay {
        background: linear-gradient(to top, ${cardOverlay}f2 0%, ${cardOverlay}85 52%, transparent 100%);
      }
      #admin-hero-card-preview-badge {
        color: ${badgeCol};
      }
      #admin-hero-card-preview-title {
        color: ${titleCol};
      }
    `;
  }, [activeAspectRatio, cardImgUrl, mergedBg, mergedCard]);

  const activeSizeMeta =
    CARD_SIZE_OPTIONS.find((opt) => opt.value === activeCardSize) || CARD_SIZE_OPTIONS[2];
  const activeRatioMeta =
    ASPECT_RATIO_OPTIONS.find((opt) => opt.value === activeAspectRatio) ||
    ASPECT_RATIO_OPTIONS[1];
  const recommendedCardSizeLabel = getHeroCardRecommendedSizeInfo(
    activeCardSize,
    activeAspectRatio
  );
  const targetBoxDimLabel =
    activeAspectRatio === 'auto'
      ? `${activeSizeMeta.recWidth} px wide (Auto)`
      : `${activeSizeMeta.recWidth} × ${Math.round(
          activeSizeMeta.recWidth * activeRatioMeta.heightFactor
        )} px (${activeAspectRatio.replace('/', ':')})`;

  const extraSlideUrlsKey = extraSlides.map((s) => (s.imageUrl || '').trim()).join('|');

  useEffect(() => {
    const urlsToCheck = Array.from(
      new Set(
        [cardImgUrl, bgImgUrl, ...extraSlides.map((s) => (s.imageUrl || '').trim())].filter(
          Boolean
        )
      )
    );
    const pending = urlsToCheck.filter((url) => measuredSizes[url] === undefined);
    if (pending.length === 0) return;

    let cancelled = false;
    setMeasuredSizes((prev) => {
      const next = { ...prev };
      pending.forEach((url) => {
        if (next[url] === undefined) next[url] = 'loading';
      });
      return next;
    });

    pending.forEach((url) => {
      const img = new window.Image();
      img.referrerPolicy = 'no-referrer';
      img.onload = () => {
        if (cancelled) return;
        setMeasuredSizes((prev) => ({
          ...prev,
          [url]: { width: img.naturalWidth, height: img.naturalHeight },
        }));
      };
      img.onerror = () => {
        if (cancelled) return;
        setMeasuredSizes((prev) => ({ ...prev, [url]: 'error' }));
      };
      img.src = url;
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardImgUrl, bgImgUrl, extraSlideUrlsKey]);

  const allShowcaseCardSizes = useMemo(() => {
    const primaryMeasured = cardImgUrl ? measuredSizes[cardImgUrl] : undefined;
    const rows = [
      {
        id: 'primary-card',
        label: 'Primary Card (Slide 1)',
        url: cardImgUrl,
        measured: primaryMeasured,
        sourceLabel: getSourceSizeLabel(cardImgUrl),
        fit: getCardFitStatus(
          cardImgUrl,
          primaryMeasured,
          activeSizeMeta,
          activeRatioMeta,
          activeAspectRatio
        ),
      },
      ...extraSlides.map((slide, idx) => {
        const url = (slide.imageUrl || '').trim();
        const measured = url ? measuredSizes[url] : undefined;
        return {
          id: slide.id,
          label: `Additional Card #${idx + 1} (Slide ${idx + 2})`,
          url,
          measured,
          sourceLabel: getSourceSizeLabel(url),
          fit: getCardFitStatus(
            url,
            measured,
            activeSizeMeta,
            activeRatioMeta,
            activeAspectRatio
          ),
        };
      }),
    ];
    return rows;
  }, [activeAspectRatio, activeRatioMeta, activeSizeMeta, cardImgUrl, extraSlides, measuredSizes]);

  const bgMeasured = bgImgUrl ? measuredSizes[bgImgUrl] : undefined;
  const primaryCardRow = allShowcaseCardSizes[0];

  const handleUploadImage = async (target: 'card' | 'bg', file?: File | null) => {
    if (!file) return;
    setMediaError(null);
    setMediaNotice(null);
    setUploadingTarget(target);
    try {
      const folder = target === 'card' ? 'public/branding/hero-card' : 'public/branding/hero-bg';
      const { url } = await uploadCmsImageWithFallback(folder, file);
      if (target === 'card') {
        setHeroCard((prev) => ({ ...DEFAULT_WEBSITE_SETTINGS.heroCard!, ...prev, imageUrl: url }));
        setMediaNotice(
          'Primary hero showcase card image uploaded. Click "Save Homepage & Banners" below to publish live.'
        );
      } else {
        setHeroBackground((prev) => ({
          ...DEFAULT_WEBSITE_SETTINGS.heroBackground!,
          ...prev,
          imageUrl: url,
        }));
        setMediaNotice(
          'Hero background image uploaded. Click "Save Homepage & Banners" below to publish live.'
        );
      }
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Unable to upload image.');
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleUploadSlideImage = async (slideId: string, file?: File | null) => {
    if (!file) return;
    setMediaError(null);
    setMediaNotice(null);
    setUploadingTarget(`slide-${slideId}`);
    try {
      const { url } = await uploadCmsImageWithFallback(
        'public/branding/hero-card-slides',
        file,
        undefined,
        { maxWidth: 1200, maxHeight: 900, maxChars: 85_000 }
      );
      setHeroCard((prev) => {
        const current = { ...DEFAULT_WEBSITE_SETTINGS.heroCard!, ...prev };
        const nextSlides = (Array.isArray(current.slides) ? current.slides : []).map((s) =>
          s.id === slideId ? { ...s, imageUrl: url } : s
        );
        return { ...current, slides: nextSlides };
      });
      setMediaNotice(
        'Showcase slide image uploaded. Click "Save Homepage & Banners" below to publish live.'
      );
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Unable to upload showcase slide image.');
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleAddSlide = () => {
    if (extraSlides.length >= 10) {
      setMediaError('You can add up to 10 additional showcase cards (11 slides total).');
      return;
    }
    setMediaError(null);
    setHeroCard((prev) => {
      const current = { ...DEFAULT_WEBSITE_SETTINGS.heroCard!, ...prev };
      const list = Array.isArray(current.slides) ? current.slides : [];
      return {
        ...current,
        slides: [
          ...list,
          {
            id: makeId('slide'),
            imageUrl: '',
            imageAlt: `Showcase highlight ${list.length + 2}`,
            captionBadge: '',
            captionTitle: '',
          },
        ],
      };
    });
  };

  const handleUpdateSlide = (slideId: string, patch: Partial<HeroShowcaseSlide>) => {
    setHeroCard((prev) => {
      const current = { ...DEFAULT_WEBSITE_SETTINGS.heroCard!, ...prev };
      const list = Array.isArray(current.slides) ? current.slides : [];
      return {
        ...current,
        slides: list.map((s) => (s.id === slideId ? { ...s, ...patch } : s)),
      };
    });
  };

  const handleRemoveSlide = (slideId: string) => {
    setHeroCard((prev) => {
      const current = { ...DEFAULT_WEBSITE_SETTINGS.heroCard!, ...prev };
      const list = Array.isArray(current.slides) ? current.slides : [];
      return {
        ...current,
        slides: list.filter((s) => s.id !== slideId),
      };
    });
  };

  const handleMoveSlide = (index: number, direction: -1 | 1) => {
    setHeroCard((prev) => {
      const current = { ...DEFAULT_WEBSITE_SETTINGS.heroCard!, ...prev };
      const list = [...(Array.isArray(current.slides) ? current.slides : [])];
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= list.length) return current;
      const [moved] = list.splice(index, 1);
      list.splice(nextIndex, 0, moved);
      return { ...current, slides: list };
    });
  };

  return (
    <div className="space-y-5">
      <SafeStyleTag id="admin-hero-media-preview-style" css={previewCss} />

      {mediaNotice && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 font-medium">
          {mediaNotice}
        </div>
      )}
      {mediaError && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300 font-medium">
          {mediaError}
        </div>
      )}

      {/* A. Hero Right Showcase Card Editor */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4 text-[#1D4ED8]" />
              Hero Featured Showcase Card (Image, Background &amp; Caption)
            </h4>
            <p className="text-[11px] text-slate-500">
              Upload, replace, update via URL, or remove the image and customize the card&apos;s background color, gradient, overlay, and caption directly from here.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 font-semibold text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={mergedCard.enabled !== false}
                onChange={(e) =>
                  setHeroCard((prev) => ({ ...mergedCard, ...prev, enabled: e.target.checked }))
                }
              />
              Show Showcase Card
            </label>
            <button
              type="button"
              onClick={() => {
                setHeroCard({ ...DEFAULT_WEBSITE_SETTINGS.heroCard! });
                setMediaNotice('Reset Hero Showcase Card to defaults (click Save to apply).');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-900"
            >
              <RotateCcw className="w-3 h-3" /> Reset Card
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Live Visual Preview */}
          <div className="lg:col-span-5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Live Showcase Box Preview
              </p>
              {previewSlideInfo.total > 1 && (
                <span className="text-[11px] font-semibold text-[#1D4ED8] dark:text-blue-400 tabular-nums">
                  Card {previewSlideInfo.index + 1} of {previewSlideInfo.total}
                </span>
              )}
            </div>
            <div
              id="admin-hero-banner-preview"
              className="relative p-3 rounded-xl overflow-hidden border border-slate-800"
            >
              {bgImgUrl && (
                <>
                  <img
                    id="admin-hero-banner-preview-img"
                    src={bgImgUrl}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                  />
                  <div
                    id="admin-hero-banner-preview-scrim"
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none"
                  />
                </>
              )}
              {mergedCard.enabled !== false ? (
                <div className="relative z-10">
                  <HeroShowcaseCarousel
                    heroCard={mergedCard}
                    cardId="admin-hero-card-preview"
                    compactPreview
                    onActiveSlideChange={(index, total) =>
                      setPreviewSlideInfo((prev) =>
                        prev.index === index && prev.total === total ? prev : { index, total }
                      )
                    }
                  />
                </div>
              ) : (
                <div className="relative z-10 py-10 text-center text-xs text-slate-300 border border-dashed border-slate-600 rounded-xl">
                  Showcase card is hidden on Homepage
                </div>
              )}
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-[11px] text-slate-600 dark:text-slate-300 space-y-0.5">
              <p className="font-semibold text-slate-800 dark:text-slate-100">
                Active Box: {activeSizeMeta.label}
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                Ratio: {activeAspectRatio === 'auto' ? 'Auto (Natural)' : activeAspectRatio.replace('/', ':')} ·{' '}
                {activeAspectRatio === 'auto'
                  ? 'Height matches uploaded image'
                  : `Desktop Min Height: ${activeMinHeightPx} px`}
              </p>
              <p className="text-slate-600 dark:text-slate-300 tabular-nums">
                Primary Image:{' '}
                <strong className="text-slate-900 dark:text-white">
                  {primaryCardRow.measured &&
                  primaryCardRow.measured !== 'loading' &&
                  primaryCardRow.measured !== 'error'
                    ? `${primaryCardRow.measured.width} × ${primaryCardRow.measured.height} px (${formatAspectRatioLabel(
                        primaryCardRow.measured.width,
                        primaryCardRow.measured.height
                      )})`
                    : cardImgUrl
                    ? primaryCardRow.fit.label
                    : 'No image'}
                </strong>
                {cardImgUrl && ` · ${primaryCardRow.sourceLabel}`}
              </p>
              {previewSlideInfo.total > 1 && (
                <p className="text-[#1D4ED8] dark:text-blue-400 font-medium">
                  Moving Carousel: {previewSlideInfo.total} cards ·{' '}
                  {mergedCard.autoPlay !== false ? `Auto every ${slideIntervalSec}s` : 'Manual'} ·{' '}
                  {transitionStyle === 'fade' ? 'Cross-Fade' : 'Horizontal Slide'}
                </p>
              )}
            </div>
          </div>

          {/* Right: Controls */}
          <div className="lg:col-span-7 space-y-4 text-xs">
            {/* Card Box Size & Dimensions Controls */}
            <div className="p-3.5 rounded-xl border border-blue-200/80 dark:border-blue-900/60 bg-white dark:bg-slate-900 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-900 dark:text-white">
                  Showcase Box Size &amp; Dimensions
                </span>
                <span className="text-[11px] font-medium text-blue-700 dark:text-blue-300">
                  {activeSizeMeta.hint}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Box Width / Hero Layout</label>
                  <select
                    value={activeCardSize}
                    onChange={(e) =>
                      setHeroCard((prev) => ({
                        ...mergedCard,
                        ...prev,
                        cardSize: e.target.value as HeroShowcaseCardConfig['cardSize'],
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {CARD_SIZE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Box Aspect Ratio</label>
                  <select
                    value={activeAspectRatio}
                    onChange={(e) =>
                      setHeroCard((prev) => ({
                        ...mergedCard,
                        ...prev,
                        aspectRatio: e.target.value as HeroShowcaseCardConfig['aspectRatio'],
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {ASPECT_RATIO_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="font-semibold">
                    Desktop Minimum Box Height ({activeMinHeightPx} px)
                  </label>
                  {activeAspectRatio === 'auto' && cardImgUrl && (
                    <span className="text-[10px] text-amber-700 dark:text-amber-400 font-medium">
                      Auto ratio adapts height directly to image
                    </span>
                  )}
                </div>
                <input
                  type="range"
                  min={260}
                  max={760}
                  step={20}
                  value={activeMinHeightPx}
                  onChange={(e) =>
                    setHeroCard((prev) => ({
                      ...mergedCard,
                      ...prev,
                      minHeightPx: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-[#1D4ED8]"
                />
                <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
                  <span>260 px (Compact)</span>
                  <span>440 px (Large)</span>
                  <span>600 px (Tall)</span>
                  <span>760 px (Extra Tall)</span>
                </div>
              </div>
            </div>

            {/* Card Image Actions */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <label className="block font-semibold">
                  Card Image URL (Upload, Replace, or Remove)
                </label>
                <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                  {recommendedCardSizeLabel}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  value={mergedCard.imageUrl ?? ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setHeroCard((prev) => ({ ...mergedCard, ...prev, imageUrl: val }));
                  }}
                  placeholder="https://... or upload an image file (leave empty for background only)"
                  className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <label className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer inline-flex items-center gap-1.5 font-semibold hover:border-[#1D4ED8] transition-colors">
                  <Upload className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  {uploadingTarget === 'card'
                    ? 'Uploading...'
                    : cardImgUrl
                    ? 'Replace Image'
                    : 'Upload Image'}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingTarget === 'card'}
                    className="hidden"
                    onChange={(e) => {
                      void handleUploadImage('card', e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>
                {cardImgUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setHeroCard((prev) => ({ ...mergedCard, ...prev, imageUrl: '' }));
                      setMediaNotice(
                        'Card image removed. Card will display its custom background without an image once saved.'
                      );
                    }}
                    className="px-3 py-2 rounded-lg border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 inline-flex items-center gap-1 font-semibold hover:bg-red-50 dark:hover:bg-red-950/30"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove Image
                  </button>
                )}
                {cardImgUrl !== GENERATED_ASSETS.hero && (
                  <button
                    type="button"
                    onClick={() =>
                      setHeroCard((prev) => ({
                        ...mergedCard,
                        ...prev,
                        imageUrl: GENERATED_ASSETS.hero,
                      }))
                    }
                    className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold hover:bg-white dark:hover:bg-slate-900"
                  >
                    Use Default Photo
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block font-semibold mb-1">Image Fit Mode</label>
                  <select
                    value={mergedCard.imageFit || 'cover'}
                    onChange={(e) =>
                      setHeroCard((prev) => ({
                        ...mergedCard,
                        ...prev,
                        imageFit: e.target.value as 'cover' | 'contain',
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="cover">Cover (Fill Card Edge-to-Edge)</option>
                    <option value="contain">Contain (Show Entire Image Uncropped)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Image Alt Text</label>
                  <input
                    value={mergedCard.imageAlt || ''}
                    onChange={(e) =>
                      setHeroCard((prev) => ({ ...mergedCard, ...prev, imageAlt: e.target.value }))
                    }
                    placeholder="Learners studying at Professional's Academy"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>
            </div>

            {/* Card Background & Theme */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  Card Background &amp; Border
                </span>
                <div className="flex flex-wrap gap-1">
                  {CARD_BG_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        setHeroCard((prev) => ({
                          ...mergedCard,
                          ...prev,
                          backgroundType: preset.backgroundType,
                          backgroundColor: preset.backgroundColor,
                          gradientFrom: preset.gradientFrom,
                          gradientTo: preset.gradientTo,
                          borderColor: preset.borderColor,
                          captionBadgeColor: preset.captionBadgeColor,
                          captionTextColor: preset.captionTextColor,
                        }))
                      }
                      className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold hover:border-[#1D4ED8]"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Background Style</label>
                  <select
                    value={mergedCard.backgroundType || 'solid'}
                    onChange={(e) =>
                      setHeroCard((prev) => ({
                        ...mergedCard,
                        ...prev,
                        backgroundType: e.target.value as 'solid' | 'gradient',
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="solid">Solid Color</option>
                    <option value="gradient">Two-Tone Gradient</option>
                  </select>
                </div>

                {mergedCard.backgroundType === 'gradient' ? (
                  <>
                    <div>
                      <label className="block font-semibold mb-1">Gradient Start</label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          aria-label="Card gradient start color"
                          value={sanitizeHexColor(mergedCard.gradientFrom) || '#0B1F3A'}
                          onChange={(e) =>
                            setHeroCard((prev) => ({
                              ...mergedCard,
                              ...prev,
                              gradientFrom: e.target.value,
                            }))
                          }
                          className="h-9 w-10 rounded border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent"
                        />
                        <input
                          type="text"
                          value={mergedCard.gradientFrom || '#0B1F3A'}
                          onChange={(e) =>
                            setHeroCard((prev) => ({
                              ...mergedCard,
                              ...prev,
                              gradientFrom: e.target.value,
                            }))
                          }
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Gradient End</label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          aria-label="Card gradient end color"
                          value={sanitizeHexColor(mergedCard.gradientTo) || '#1D4ED8'}
                          onChange={(e) =>
                            setHeroCard((prev) => ({
                              ...mergedCard,
                              ...prev,
                              gradientTo: e.target.value,
                            }))
                          }
                          className="h-9 w-10 rounded border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent"
                        />
                        <input
                          type="text"
                          value={mergedCard.gradientTo || '#1D4ED8'}
                          onChange={(e) =>
                            setHeroCard((prev) => ({
                              ...mergedCard,
                              ...prev,
                              gradientTo: e.target.value,
                            }))
                          }
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <div>
                    <label className="block font-semibold mb-1">Card Background Color</label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        aria-label="Card background color"
                        value={sanitizeHexColor(mergedCard.backgroundColor) || '#0B1F3A'}
                        onChange={(e) =>
                          setHeroCard((prev) => ({
                            ...mergedCard,
                            ...prev,
                            backgroundColor: e.target.value,
                          }))
                        }
                        className="h-9 w-10 rounded border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent"
                      />
                      <input
                        type="text"
                        value={mergedCard.backgroundColor || '#0B1F3A'}
                        onChange={(e) =>
                          setHeroCard((prev) => ({
                            ...mergedCard,
                            ...prev,
                            backgroundColor: e.target.value,
                          }))
                        }
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block font-semibold mb-1">Card Border Color</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      aria-label="Card border color"
                      value={sanitizeHexColor(mergedCard.borderColor) || '#FBBF24'}
                      onChange={(e) =>
                        setHeroCard((prev) => ({
                          ...mergedCard,
                          ...prev,
                          borderColor: e.target.value,
                        }))
                      }
                      className="h-9 w-10 rounded border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent"
                    />
                    <input
                      type="text"
                      value={mergedCard.borderColor || ''}
                      onChange={(e) =>
                        setHeroCard((prev) => ({
                          ...mergedCard,
                          ...prev,
                          borderColor: e.target.value,
                        }))
                      }
                      placeholder="#FBBF24"
                      className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <label className="flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={mergedCard.overlayEnabled !== false}
                    onChange={(e) =>
                      setHeroCard((prev) => ({
                        ...mergedCard,
                        ...prev,
                        overlayEnabled: e.target.checked,
                      }))
                    }
                  />
                  Bottom Gradient Overlay Over Image
                </label>
                {mergedCard.overlayEnabled !== false && (
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                      Overlay Tint:
                    </span>
                    <input
                      type="color"
                      aria-label="Card overlay tint color"
                      value={sanitizeHexColor(mergedCard.overlayColor) || '#0B1120'}
                      onChange={(e) =>
                        setHeroCard((prev) => ({
                          ...mergedCard,
                          ...prev,
                          overlayColor: e.target.value,
                        }))
                      }
                      className="h-7 w-9 rounded border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Card Caption Controls */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Card Caption Overlay Text
                </span>
                <label className="flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={mergedCard.showCaption !== false}
                    onChange={(e) =>
                      setHeroCard((prev) => ({
                        ...mergedCard,
                        ...prev,
                        showCaption: e.target.checked,
                      }))
                    }
                  />
                  Show Caption
                </label>
              </div>

              {mergedCard.showCaption !== false && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Caption Label / Badge</label>
                    <input
                      value={mergedCard.captionBadge ?? ''}
                      onChange={(e) =>
                        setHeroCard((prev) => ({
                          ...mergedCard,
                          ...prev,
                          captionBadge: e.target.value,
                        }))
                      }
                      placeholder="A Unit of M.A.P. Enterprises"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Caption Label Color</label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        aria-label="Card caption label color"
                        value={sanitizeHexColor(mergedCard.captionBadgeColor) || '#FCD34D'}
                        onChange={(e) =>
                          setHeroCard((prev) => ({
                            ...mergedCard,
                            ...prev,
                            captionBadgeColor: e.target.value,
                          }))
                        }
                        className="h-9 w-10 rounded border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent"
                      />
                      <input
                        type="text"
                        value={mergedCard.captionBadgeColor || '#FCD34D'}
                        onChange={(e) =>
                          setHeroCard((prev) => ({
                            ...mergedCard,
                            ...prev,
                            captionBadgeColor: e.target.value,
                          }))
                        }
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Caption Headline / Description</label>
                    <input
                      value={mergedCard.captionTitle ?? ''}
                      onChange={(e) =>
                        setHeroCard((prev) => ({
                          ...mergedCard,
                          ...prev,
                          captionTitle: e.target.value,
                        }))
                      }
                      placeholder="Mentor-led cohorts, timed mock exams & QR-verified credentials."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Caption Text Color</label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        aria-label="Card caption text color"
                        value={sanitizeHexColor(mergedCard.captionTextColor) || '#FFFFFF'}
                        onChange={(e) =>
                          setHeroCard((prev) => ({
                            ...mergedCard,
                            ...prev,
                            captionTextColor: e.target.value,
                          }))
                        }
                        className="h-9 w-10 rounded border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent"
                      />
                      <input
                        type="text"
                        value={mergedCard.captionTextColor || '#FFFFFF'}
                        onChange={(e) =>
                          setHeroCard((prev) => ({
                            ...mergedCard,
                            ...prev,
                            captionTextColor: e.target.value,
                          }))
                        }
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Additional Moving Showcase Cards (Carousel inside the same Showcase Box) */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h5 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Play className="w-4 h-4 text-[#1D4ED8]" />
                Additional Moving Showcase Cards ({extraSlides.length} Extra ·{' '}
                {previewSlideInfo.total} Total Active)
              </h5>
              <p className="text-[11px] text-slate-500">
                Add more image showcase cards that automatically move inside this same Showcase Box (up to 10 extra cards). {recommendedCardSizeLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddSlide}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white font-semibold hover:bg-[#1E40AF] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add Showcase Card
            </button>
          </div>

          {/* All Showcase Cards Size Overview */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                <Ruler className="w-3.5 h-3.5 text-[#1D4ED8]" />
                All Showcase Cards — Image &amp; Box Sizes ({allShowcaseCardSizes.length}{' '}
                {allShowcaseCardSizes.length === 1 ? 'Card' : 'Cards'})
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                Target Box: <strong>{targetBoxDimLabel}</strong> · Min Height:{' '}
                <strong>
                  {activeAspectRatio === 'auto' ? 'Auto' : `${activeMinHeightPx} px`}
                </strong>
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px]">
                <thead className="bg-slate-50/50 dark:bg-slate-950/30 border-b border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-3.5 py-2 font-semibold">Card</th>
                    <th className="px-3.5 py-2 font-semibold">Actual Image Size</th>
                    <th className="px-3.5 py-2 font-semibold">Ratio</th>
                    <th className="px-3.5 py-2 font-semibold">File / Source</th>
                    <th className="px-3.5 py-2 font-semibold">Recommended Box Size</th>
                    <th className="px-3.5 py-2 font-semibold text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {allShowcaseCardSizes.map((row) => {
                    const hasDims =
                      row.measured &&
                      row.measured !== 'loading' &&
                      row.measured !== 'error';
                    return (
                      <tr key={row.id}>
                        <td className="px-3.5 py-2 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                          {row.label}
                        </td>
                        <td className="px-3.5 py-2 tabular-nums font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">
                          {hasDims
                            ? `${(row.measured as { width: number; height: number }).width} × ${(row.measured as { width: number; height: number }).height} px`
                            : '—'}
                        </td>
                        <td className="px-3.5 py-2 tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {hasDims
                            ? formatAspectRatioLabel(
                                (row.measured as { width: number; height: number }).width,
                                (row.measured as { width: number; height: number }).height
                              )
                            : '—'}
                        </td>
                        <td className="px-3.5 py-2 tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {row.sourceLabel}
                        </td>
                        <td className="px-3.5 py-2 tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {targetBoxDimLabel}
                        </td>
                        <td
                          className={`px-3.5 py-2 font-semibold text-right whitespace-nowrap ${row.fit.className}`}
                        >
                          {row.fit.label}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Playback & Movement Settings */}
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
            <label className="flex items-center gap-2 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={mergedCard.autoPlay !== false}
                onChange={(e) =>
                  setHeroCard((prev) => ({
                    ...mergedCard,
                    ...prev,
                    autoPlay: e.target.checked,
                  }))
                }
              />
              Auto-Move Slides
            </label>

            <label className="flex items-center gap-2 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={mergedCard.showControls !== false}
                onChange={(e) =>
                  setHeroCard((prev) => ({
                    ...mergedCard,
                    ...prev,
                    showControls: e.target.checked,
                  }))
                }
              />
              Show Arrows &amp; Dots
            </label>

            <div>
              <label className="block font-semibold mb-1 text-[11px]">Movement Style</label>
              <select
                value={transitionStyle}
                onChange={(e) =>
                  setHeroCard((prev) => ({
                    ...mergedCard,
                    ...prev,
                    transitionStyle: e.target.value as 'slide' | 'fade',
                  }))
                }
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="slide">Smooth Horizontal Slide</option>
                <option value="fade">Cross-Fade Transition</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold mb-1 text-[11px]">
                Slide Speed ({slideIntervalSec}s)
              </label>
              <input
                type="range"
                min={2}
                max={12}
                step={1}
                value={slideIntervalSec}
                onChange={(e) =>
                  setHeroCard((prev) => ({
                    ...mergedCard,
                    ...prev,
                    slideIntervalSec: Number(e.target.value),
                  }))
                }
                className="w-full accent-[#1D4ED8]"
              />
            </div>
          </div>

          {extraSlides.length === 0 ? (
            <div className="p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-slate-500">
              Currently showing 1 primary showcase card. Click <strong>Add Showcase Card</strong> to add more images that slide smoothly inside the same Showcase Box.
            </div>
          ) : (
            <div className="space-y-3">
              {extraSlides.map((slide, idx) => {
                const slideUrl = (slide.imageUrl || '').trim();
                const slideSizeRow = allShowcaseCardSizes[idx + 1];
                const slideDims =
                  slideSizeRow?.measured &&
                  slideSizeRow.measured !== 'loading' &&
                  slideSizeRow.measured !== 'error'
                    ? slideSizeRow.measured
                    : null;

                return (
                <div
                  key={slide.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-bold text-slate-800 dark:text-slate-100">
                        Additional Card #{idx + 1} (Slide {idx + 2})
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {slideDims
                          ? `${slideDims.width} × ${slideDims.height} px · ${formatAspectRatioLabel(
                              slideDims.width,
                              slideDims.height
                            )} · ${slideSizeRow.sourceLabel}`
                          : slideUrl
                          ? slideSizeRow.fit.label
                          : 'No image yet'}
                        {slideSizeRow && (
                          <>
                            {' · '}
                            <span className={`font-semibold ${slideSizeRow.fit.className}`}>
                              {slideSizeRow.fit.label}
                            </span>
                          </>
                        )}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveSlide(idx, -1)}
                        aria-label={`Move card ${idx + 1} up`}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === extraSlides.length - 1}
                        onClick={() => handleMoveSlide(idx, 1)}
                        aria-label={`Move card ${idx + 1} down`}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveSlide(slide.id)}
                        aria-label={`Remove showcase card ${idx + 1}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 font-semibold hover:bg-red-50 dark:hover:bg-red-950/30"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                    <div className="md:col-span-3 space-y-1.5">
                      <div className="aspect-[4/3] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 overflow-hidden flex items-center justify-center">
                        {slide.imageUrl ? (
                          <img
                            src={slide.imageUrl}
                            alt={slide.imageAlt || `Slide ${idx + 2}`}
                            referrerPolicy="no-referrer"
                            onLoad={(e) => {
                              const imgEl = e.currentTarget;
                              if (slideUrl && imgEl.naturalWidth > 0) {
                                setMeasuredSizes((prev) => ({
                                  ...prev,
                                  [slideUrl]: {
                                    width: imgEl.naturalWidth,
                                    height: imgEl.naturalHeight,
                                  },
                                }));
                              }
                            }}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="w-6 h-6 text-slate-400" />
                        )}
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums leading-snug">
                        {slideDims
                          ? `Image: ${slideDims.width} × ${slideDims.height} px`
                          : 'No image dimensions yet'}{' '}
                        · Target: {targetBoxDimLabel}
                      </p>
                    </div>

                    <div className="md:col-span-9 space-y-2.5">
                      <div className="flex flex-wrap gap-2">
                        <input
                          value={slide.imageUrl || ''}
                          onChange={(e) =>
                            handleUpdateSlide(slide.id, { imageUrl: e.target.value })
                          }
                          placeholder="Paste image URL (https://...) or upload an image file"
                          aria-label={`Slide ${idx + 2} image URL`}
                          className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                        <label className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-[#1D4ED8] cursor-pointer inline-flex items-center gap-1.5 font-semibold">
                          <Upload className="w-3.5 h-3.5 text-[#1D4ED8]" />
                          {uploadingTarget === `slide-${slide.id}`
                            ? 'Uploading...'
                            : slide.imageUrl
                            ? 'Replace Image'
                            : 'Upload Image'}
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingTarget === `slide-${slide.id}`}
                            className="hidden"
                            onChange={(e) => {
                              void handleUploadSlideImage(slide.id, e.target.files?.[0]);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <input
                          value={slide.imageAlt || ''}
                          onChange={(e) =>
                            handleUpdateSlide(slide.id, { imageAlt: e.target.value })
                          }
                          placeholder="Image Alt Text"
                          aria-label={`Slide ${idx + 2} alt text`}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                        <input
                          value={slide.captionBadge || ''}
                          onChange={(e) =>
                            handleUpdateSlide(slide.id, { captionBadge: e.target.value })
                          }
                          placeholder="Caption Label (optional)"
                          aria-label={`Slide ${idx + 2} caption label`}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                        <input
                          value={slide.captionTitle || ''}
                          onChange={(e) =>
                            handleUpdateSlide(slide.id, { captionTitle: e.target.value })
                          }
                          placeholder="Caption Headline (optional)"
                          aria-label={`Slide ${idx + 2} caption headline`}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* B. Hero Section Outer Background Editor */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#1D4ED8]" />
              Hero Section Banner Background (Behind Headline &amp; Card)
            </h4>
            <p className="text-[11px] text-slate-500">
              Change the full Hero section background color, gradient, or backdrop image dynamically.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setHeroBackground({ ...DEFAULT_WEBSITE_SETTINGS.heroBackground! });
              setMediaNotice('Reset Hero Banner Background to defaults (click Save to apply).');
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-900"
          >
            <RotateCcw className="w-3 h-3" /> Reset Background
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2 space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <label className="block font-semibold">Hero Backdrop Image URL</label>
              <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-300 tabular-nums">
                Recommended: 1920 × 1080 px (16:9 wide landscape) · Min 1280 × 720 px · Max 20 MB
                {bgMeasured && bgMeasured !== 'loading' && bgMeasured !== 'error'
                  ? ` · Current: ${bgMeasured.width} × ${bgMeasured.height} px (${formatAspectRatioLabel(
                      bgMeasured.width,
                      bgMeasured.height
                    )})`
                  : ''}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                value={mergedBg.imageUrl ?? ''}
                onChange={(e) =>
                  setHeroBackground((prev) => ({
                    ...mergedBg,
                    ...prev,
                    imageUrl: e.target.value,
                  }))
                }
                placeholder="https://... or upload backdrop image (leave empty for pure color/gradient)"
                className="flex-1 min-w-[220px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <label className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer inline-flex items-center gap-1.5 font-semibold hover:border-[#1D4ED8]">
                <Upload className="w-3.5 h-3.5 text-[#1D4ED8]" />
                {uploadingTarget === 'bg'
                  ? 'Uploading...'
                  : bgImgUrl
                  ? 'Replace Backdrop'
                  : 'Upload Backdrop'}
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingTarget === 'bg'}
                  className="hidden"
                  onChange={(e) => {
                    void handleUploadImage('bg', e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>
              {bgImgUrl && (
                <button
                  type="button"
                  onClick={() =>
                    setHeroBackground((prev) => ({ ...mergedBg, ...prev, imageUrl: '' }))
                  }
                  className="px-3 py-2 rounded-lg border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 inline-flex items-center gap-1 font-semibold hover:bg-red-50 dark:hover:bg-red-950/30"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove Backdrop
                </button>
              )}
              {bgImgUrl !== GENERATED_ASSETS.hero && (
                <button
                  type="button"
                  onClick={() =>
                    setHeroBackground((prev) => ({
                      ...mergedBg,
                      ...prev,
                      imageUrl: GENERATED_ASSETS.hero,
                    }))
                  }
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold hover:bg-white dark:hover:bg-slate-900"
                >
                  Use Default
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1">Hero Background Fill</label>
            <select
              value={mergedBg.backgroundType || 'solid'}
              onChange={(e) =>
                setHeroBackground((prev) => ({
                  ...mergedBg,
                  ...prev,
                  backgroundType: e.target.value as 'solid' | 'gradient',
                }))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="solid">Solid Color</option>
              <option value="gradient">Two-Tone Gradient</option>
            </select>
          </div>

          {mergedBg.backgroundType === 'gradient' ? (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold mb-1">Gradient Start</label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    aria-label="Hero background gradient start"
                    value={sanitizeHexColor(mergedBg.gradientFrom) || '#0B1120'}
                    onChange={(e) =>
                      setHeroBackground((prev) => ({
                        ...mergedBg,
                        ...prev,
                        gradientFrom: e.target.value,
                      }))
                    }
                    className="h-9 w-10 rounded border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent"
                  />
                  <input
                    type="text"
                    value={mergedBg.gradientFrom || '#0B1120'}
                    onChange={(e) =>
                      setHeroBackground((prev) => ({
                        ...mergedBg,
                        ...prev,
                        gradientFrom: e.target.value,
                      }))
                    }
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Gradient End</label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    aria-label="Hero background gradient end"
                    value={sanitizeHexColor(mergedBg.gradientTo) || '#1E293B'}
                    onChange={(e) =>
                      setHeroBackground((prev) => ({
                        ...mergedBg,
                        ...prev,
                        gradientTo: e.target.value,
                      }))
                    }
                    className="h-9 w-10 rounded border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent"
                  />
                  <input
                    type="text"
                    value={mergedBg.gradientTo || '#1E293B'}
                    onChange={(e) =>
                      setHeroBackground((prev) => ({
                        ...mergedBg,
                        ...prev,
                        gradientTo: e.target.value,
                      }))
                    }
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div>
              <label className="block font-semibold mb-1">Hero Background Color</label>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  aria-label="Hero background color"
                  value={sanitizeHexColor(mergedBg.backgroundColor) || '#0B1120'}
                  onChange={(e) =>
                    setHeroBackground((prev) => ({
                      ...mergedBg,
                      ...prev,
                      backgroundColor: e.target.value,
                    }))
                  }
                  className="h-9 w-10 rounded border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent"
                />
                <input
                  type="text"
                  value={mergedBg.backgroundColor || '#0B1120'}
                  onChange={(e) =>
                    setHeroBackground((prev) => ({
                      ...mergedBg,
                      ...prev,
                      backgroundColor: e.target.value,
                    }))
                  }
                  className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                />
              </div>
            </div>
          )}

          {bgImgUrl && (
            <>
              <div>
                <label className="block font-semibold mb-1">
                  Backdrop Image Visibility ({mergedBg.imageOpacity ?? 20}%)
                </label>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={mergedBg.imageOpacity ?? 20}
                  onChange={(e) =>
                    setHeroBackground((prev) => ({
                      ...mergedBg,
                      ...prev,
                      imageOpacity: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-[#1D4ED8]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">
                  Readability Scrim Overlay ({mergedBg.overlayOpacity ?? 85}%)
                </label>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={mergedBg.overlayOpacity ?? 85}
                  onChange={(e) =>
                    setHeroBackground((prev) => ({
                      ...mergedBg,
                      ...prev,
                      overlayOpacity: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-[#1D4ED8]"
                />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

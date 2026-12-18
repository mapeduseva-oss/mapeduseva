import React, { useMemo, useState } from 'react';
import { Image as ImageIcon, Palette, RotateCcw, Sparkles, Trash2, Upload } from 'lucide-react';
import { sanitizeHexColor } from '../DesignStyleInjector';
import { DEFAULT_WEBSITE_SETTINGS, GENERATED_ASSETS } from '../../data/demoSeedData';
import { uploadCmsImageWithFallback } from '../../services/storageService';
import type { HeroBackgroundConfig, HeroShowcaseCardConfig } from '../../types/academy';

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

export function HeroMediaAndBgEditor({
  heroCard,
  setHeroCard,
  heroBackground,
  setHeroBackground,
}: HeroMediaAndBgEditorProps) {
  const [uploadingTarget, setUploadingTarget] = useState<'card' | 'bg' | null>(null);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);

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
  const recommendedCardSizeLabel = getHeroCardRecommendedSizeInfo(
    activeCardSize,
    activeAspectRatio
  );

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
          'Hero showcase card image uploaded. Click "Save Homepage & Banners" below to publish live.'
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

  return (
    <div className="space-y-5">
      <style>{previewCss}</style>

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
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Live Card Preview
            </p>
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
                <div
                  id="admin-hero-card-preview"
                  className="relative z-10 rounded-xl overflow-hidden border shadow-lg flex flex-col justify-end"
                >
                  {cardImgUrl && (
                    <img
                      src={cardImgUrl}
                      alt={mergedCard.imageAlt || 'Hero showcase card'}
                      className={
                        activeAspectRatio === 'auto'
                          ? `relative w-full h-auto block ${
                              mergedCard.imageFit === 'contain' ? 'object-contain p-2' : 'object-cover'
                            }`
                          : `absolute inset-0 w-full h-full ${
                              mergedCard.imageFit === 'contain' ? 'object-contain p-2' : 'object-cover'
                            }`
                      }
                    />
                  )}
                  {mergedCard.overlayEnabled !== false && cardImgUrl && (
                    <div
                      id="admin-hero-card-preview-overlay"
                      aria-hidden="true"
                      className="absolute inset-0 pointer-events-none"
                    />
                  )}
                  {mergedCard.showCaption !== false &&
                    ((mergedCard.captionBadge || '').trim() ||
                      (mergedCard.captionTitle || '').trim()) && (
                      <div
                        className={`${
                          activeAspectRatio === 'auto' && cardImgUrl
                            ? 'absolute inset-x-0 bottom-0'
                            : 'relative'
                        } z-10 p-4`}
                      >
                        {(mergedCard.captionBadge || '').trim() && (
                          <p id="admin-hero-card-preview-badge" className="text-xs font-bold">
                            {mergedCard.captionBadge}
                          </p>
                        )}
                        {(mergedCard.captionTitle || '').trim() && (
                          <p
                            id="admin-hero-card-preview-title"
                            className="text-xs font-semibold mt-0.5 leading-snug"
                          >
                            {mergedCard.captionTitle}
                          </p>
                        )}
                      </div>
                    )}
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
              <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                Recommended: 1920 × 1080 px (16:9 wide landscape) · Min 1280 × 720 px · Max 20 MB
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

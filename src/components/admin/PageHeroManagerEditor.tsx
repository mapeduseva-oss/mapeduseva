import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Image as ImageIcon,
  Layers,
  RotateCcw,
  Save,
  Type,
  Upload,
  X,
} from 'lucide-react';
import { useSettings } from '../../contexts/SettingsContext';
import { saveWebsiteSettings } from '../../services/firestoreService';
import { uploadCmsImageWithFallback } from '../../services/storageService';
import { ALLOWED_DESIGN_FONTS } from '../DesignStyleInjector';
import { buildHeroTextCss, hexToRgba } from '../PageHeroBanner';
import { SafeStyleTag } from '../SafeStyleTag';
import {
  computeEffectivePageHeroStyle,
  DEFAULT_PAGE_HERO_STYLE,
  isSafeHeroImageUrl,
  mergePageHeroTextStyle,
  PAGE_HERO_LIST,
  resolvePageHeroManagerConfig,
} from '../../utils/headerAndHeroDefaults';
import type {
  PageHeroKey,
  PageHeroLineStyle,
  PageHeroManagerConfig,
  PageHeroStyleConfig,
  PageHeroTextStyleConfig,
} from '../../types/academy';

type HeroLineKey = 'eyebrow' | 'heading' | 'subtitle';

const HERO_LINE_META: Array<{
  key: HeroLineKey;
  label: string;
  hint: string;
  defaultSize: number;
  minSize: number;
  maxSize: number;
  defaultColor: string;
}> = [
  {
    key: 'eyebrow',
    label: 'Line 1 · Eyebrow / Brand',
    hint: "e.g. Professional's Academy",
    defaultSize: 14,
    minSize: 9,
    maxSize: 40,
    defaultColor: '#FCD34D',
  },
  {
    key: 'heading',
    label: 'Line 2 · Banner Heading',
    hint: 'e.g. Page Banner Heading',
    defaultSize: 36,
    minSize: 16,
    maxSize: 72,
    defaultColor: '#FFFFFF',
  },
  {
    key: 'subtitle',
    label: 'Line 3 · Subtitle / Description',
    hint: 'e.g. Sample subtitle under heading',
    defaultSize: 15,
    minSize: 10,
    maxSize: 36,
    defaultColor: '#E2E8F0',
  },
];

export function PageHeroManagerEditor() {
  const { settings, refreshSettings } = useSettings();
  const [manager, setManager] = useState<PageHeroManagerConfig>(() =>
    resolvePageHeroManagerConfig(settings.pageHeroConfig)
  );
  const [scope, setScope] = useState<'global' | PageHeroKey>('global');
  const [activeLine, setActiveLine] = useState<HeroLineKey>('heading');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewImgFailed, setPreviewImgFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    setManager(resolvePageHeroManagerConfig(settings.pageHeroConfig));
  }, [settings.pageHeroConfig]);

  const currentStyle: PageHeroStyleConfig =
    scope === 'global' ? manager.global || {} : manager.pages?.[scope] || {};

  const effectivePreview =
    scope === 'global'
      ? {
          ...DEFAULT_PAGE_HERO_STYLE,
          ...(manager.global || {}),
          bgImageUrl: manager.global?.bgImageUrl === 'none' ? '' : manager.global?.bgImageUrl || '',
          bgColor: manager.global?.bgColor || '#0B1F3A',
          textStyle: mergePageHeroTextStyle(manager.global?.textStyle, undefined),
        }
      : computeEffectivePageHeroStyle(manager, scope);

  const effectiveTextStyle = effectivePreview.textStyle || {};
  const effectiveHorizontalAlign = (effectiveTextStyle.horizontalAlign ||
    effectivePreview.textAlign ||
    'left') as 'left' | 'center' | 'right';

  useEffect(() => {
    setPreviewImgFailed(false);
  }, [effectivePreview.bgImageUrl]);

  const patchCurrent = (p: Partial<PageHeroStyleConfig>) => {
    setManager((prev) => {
      if (scope === 'global') {
        return {
          ...prev,
          global: { ...(prev.global || {}), ...p },
        };
      }
      return {
        ...prev,
        pages: {
          ...(prev.pages || {}),
          [scope]: { ...(prev.pages?.[scope] || {}), ...p },
        },
      };
    });
  };

  const patchTextStyle = (p: Partial<PageHeroTextStyleConfig>) => {
    patchCurrent({
      textStyle: {
        ...(currentStyle.textStyle || {}),
        ...p,
      },
    });
  };

  const patchLineStyle = (lineKey: HeroLineKey, p: Partial<PageHeroLineStyle>) => {
    const existing = currentStyle.textStyle || {};
    patchCurrent({
      textStyle: {
        ...existing,
        [lineKey]: {
          ...(existing[lineKey] || {}),
          ...p,
        },
      },
    });
  };

  const resetLineStyle = (lineKey: HeroLineKey) => {
    const existing = { ...(currentStyle.textStyle || {}) };
    delete existing[lineKey];
    patchCurrent({ textStyle: existing });
  };

  const handleResetScope = () => {
    setManager((prev) => {
      if (scope === 'global') {
        return { ...prev, global: {} };
      }
      const nextPages = { ...(prev.pages || {}) };
      delete nextPages[scope];
      return { ...prev, pages: nextPages };
    });
  };

  const handleClearImage = () => {
    if (scope === 'global') {
      patchCurrent({ bgImageUrl: '' });
    } else {
      patchCurrent({ bgImageUrl: 'none' });
    }
  };

  const handleRestoreGlobalImage = () => {
    setManager((prev) => {
      if (scope === 'global') return prev;
      const current = { ...(prev.pages?.[scope] || {}) };
      delete current.bgImageUrl;
      const nextPages = { ...(prev.pages || {}) };
      if (Object.keys(current).length > 0) {
        nextPages[scope] = current;
      } else {
        delete nextPages[scope];
      }
      return { ...prev, pages: nextPages };
    });
  };

  const handleUploadImage = async (file: File) => {
    setUploading(true);
    setUploadError(null);
    try {
      const folder = scope === 'global' ? 'cms/hero-banners' : `cms/hero-banners/${scope}`;
      const { url } = await uploadCmsImageWithFallback(folder, file);
      patchCurrent({ bgImageUrl: url });
      setPreviewImgFailed(false);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to upload banner image.');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      await saveWebsiteSettings({
        pageHeroConfig: resolvePageHeroManagerConfig(manager),
      });
      await refreshSettings();
      setFeedback({
        type: 'success',
        text: 'Page hero banner image, box size & text styling saved live!',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save banner settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  const activePageMeta =
    scope === 'global' ? null : PAGE_HERO_LIST.find((p) => p.key === scope);
  const rawImageUrl = currentStyle.bgImageUrl ?? '';
  const hasPreviewBg = isSafeHeroImageUrl(effectivePreview.bgImageUrl) && !previewImgFailed;
  const overlayAlpha = Math.min(0.95, Math.max(0, effectivePreview.overlayOpacity / 100));
  const isBoxed = effectivePreview.boxMode === 'boxed';

  const objectPosition =
    effectivePreview.imagePosition === 'top'
      ? 'center top'
      : effectivePreview.imagePosition === 'bottom'
      ? 'center bottom'
      : 'center center';

  const previewVAlignClass =
    effectiveTextStyle.verticalAlign === 'top'
      ? 'items-start'
      : effectiveTextStyle.verticalAlign === 'bottom'
      ? 'items-end'
      : 'items-center';

  const previewHAlignClass =
    effectiveHorizontalAlign === 'center'
      ? 'text-center'
      : effectiveHorizontalAlign === 'right'
      ? 'text-right'
      : 'text-left';

  const previewCss = buildHeroTextCss('#hero-banner-live-preview', {
    ...effectiveTextStyle,
    horizontalAlign: effectiveHorizontalAlign,
  });

  const activeLineMeta = HERO_LINE_META.find((m) => m.key === activeLine)!;
  const activeLineRaw = currentStyle.textStyle?.[activeLine] || {};
  const activeLineEff = effectiveTextStyle[activeLine] || {};

  return (
    <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h4 className="text-sm font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#1D4ED8]" />
            Page Hero Banner Image, Box Size &amp; Text Lines Manager
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Control banner image, exact box dimensions, and text line placement, size, font, and colors globally for every page — or override any individual page below.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleResetScope}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-[11px] font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            {scope === 'global' ? 'Reset Global Defaults' : 'Inherit Global'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-[11px] font-semibold hover:bg-[#1D4ED8] disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save All Banner Settings'}
          </button>
        </div>
      </div>

      {/* Scope selector: Global + Every Page */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setScope('global')}
          className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
            scope === 'global'
              ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
              : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-[#1D4ED8]'
          }`}
        >
          All Pages (Global Default)
        </button>
        {PAGE_HERO_LIST.map((pg) => {
          const hasOverride =
            manager.pages?.[pg.key] && Object.keys(manager.pages[pg.key] || {}).length > 0;
          const active = scope === pg.key;
          return (
            <button
              key={pg.key}
              type="button"
              onClick={() => setScope(pg.key)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                active
                  ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                  : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-[#1D4ED8]'
              }`}
            >
              <span>{pg.label}</span>
              {hasOverride && (
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    active ? 'bg-amber-300' : 'bg-[#1D4ED8]'
                  }`}
                  title="Custom override set"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Exact 1:1 Live Preview */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 overflow-hidden">
        <div className="px-3 py-1.5 bg-slate-200/70 dark:bg-slate-800/70 flex flex-wrap items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
          <span>
            Live Preview (Exact 1:1) ·{' '}
            {scope === 'global' ? 'Global Default (All Pages)' : activePageMeta?.label}
          </span>
          <span>
            {isBoxed ? `Boxed · max ${effectivePreview.maxWidthPx}px` : 'Full Width'} · min-h{' '}
            {effectivePreview.minHeightPx || 0}px · pad {effectivePreview.paddingY}px · margin{' '}
            {effectivePreview.marginY}px · radius {effectivePreview.borderRadiusPx}px
          </span>
        </div>

        <div
          className="w-full transition-all"
          style={{
            paddingTop: `${effectivePreview.marginY}px`,
            paddingBottom: `${effectivePreview.marginY}px`,
            backgroundImage:
              effectivePreview.marginY > 0
                ? 'repeating-linear-gradient(45deg, transparent, transparent 8px, rgba(148,163,184,0.14) 8px, rgba(148,163,184,0.14) 16px)'
                : undefined,
          }}
        >
          <div
            className={isBoxed ? 'px-4 mx-auto w-full' : 'w-full'}
            style={{
              maxWidth: isBoxed ? `${effectivePreview.maxWidthPx}px` : undefined,
            }}
          >
            {(() => {
              const isAutoFit = hasPreviewBg && effectivePreview.imageFit === 'auto';
              return (
                <div
                  id="hero-banner-live-preview"
                  className={`relative w-full box-border overflow-hidden text-white ${
                    isAutoFit ? 'grid' : `flex ${previewVAlignClass}`
                  }`}
                  style={{
                    backgroundColor: effectivePreview.bgColor || '#0B1F3A',
                    minHeight:
                      effectivePreview.minHeightPx > 0
                        ? `${effectivePreview.minHeightPx}px`
                        : undefined,
                    borderRadius: `${effectivePreview.borderRadiusPx}px`,
                  }}
                >
                  {previewCss && (
                    <SafeStyleTag id="page-hero-manager-preview-style" css={previewCss} />
                  )}
                  {hasPreviewBg && (
                    <img
                      src={effectivePreview.bgImageUrl}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      onError={() => setPreviewImgFailed(true)}
                      className={
                        isAutoFit
                          ? 'col-start-1 row-start-1 w-full h-auto block pointer-events-none select-none self-center'
                          : 'absolute inset-0 w-full h-full max-w-none max-h-none block pointer-events-none'
                      }
                      style={
                        isAutoFit
                          ? { objectPosition }
                          : {
                              objectFit: effectivePreview.imageFit as React.CSSProperties['objectFit'],
                              objectPosition,
                            }
                      }
                    />
                  )}
                  {hasPreviewBg && overlayAlpha > 0 && (
                    <div
                      className={
                        isAutoFit
                          ? 'col-start-1 row-start-1 w-full h-full pointer-events-none'
                          : 'absolute inset-0 pointer-events-none'
                      }
                      style={{
                        backgroundColor: effectivePreview.overlayColor.startsWith('#')
                          ? hexToRgba(effectivePreview.overlayColor, overlayAlpha)
                          : effectivePreview.overlayColor,
                      }}
                    />
                  )}
                  <div
                    className={
                      isAutoFit
                        ? `col-start-1 row-start-1 relative z-10 w-full h-full flex ${previewVAlignClass}`
                        : 'relative z-10 w-full'
                    }
                  >
                    <div
                      className={`w-full px-6 ${previewHAlignClass}`}
                      style={{
                        paddingTop: `${effectivePreview.paddingY}px`,
                        paddingBottom: `${effectivePreview.paddingY}px`,
                        paddingLeft: effectiveTextStyle.paddingLeftPx
                          ? `${effectiveTextStyle.paddingLeftPx}px`
                          : undefined,
                        paddingRight: effectiveTextStyle.paddingRightPx
                          ? `${effectiveTextStyle.paddingRightPx}px`
                          : undefined,
                      }}
                    >
                      <p data-hero-line="eyebrow" className="text-xs font-bold text-amber-300">
                        {settings.siteName}
                      </p>
                      <h1
                        data-hero-line="heading"
                        className="text-3xl font-extrabold font-display tracking-tight mt-1"
                      >
                        {activePageMeta ? activePageMeta.label : 'Page Banner Heading'}
                      </h1>
                      <p data-hero-line="subtitle" className="text-sm text-slate-200 mt-2">
                        Sample subtitle showing how text and image fit inside this exact banner box.
                      </p>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </div>

      {previewImgFailed && effectivePreview.bgImageUrl && (
        <div className="p-2.5 rounded-lg text-[11px] font-semibold border bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>
            The image URL could not be loaded in preview. Try uploading the image directly or check that the URL is a direct public image link (ending in .jpg, .png, or .webp).
          </span>
        </div>
      )}

      {feedback && (
        <div
          className={`p-2.5 rounded-lg text-[11px] font-semibold border flex items-center gap-1.5 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300'
              : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
          }`}
        >
          {feedback.type === 'success' && <Check className="w-3.5 h-3.5 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Text Lines Placement, Size, Font & Color Controls */}
      <div className="p-4 rounded-xl border border-blue-200/80 dark:border-blue-900/50 bg-blue-50/40 dark:bg-blue-950/20 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <Type className="w-4 h-4 text-[#1D4ED8]" />
            Banner Text Lines — Place, Size, Font &amp; Colors
          </p>
          <span className="text-[10px] text-slate-500">
            Applies to all 3 lines inside {scope === 'global' ? 'every page banner' : activePageMeta?.label}
          </span>
        </div>

        {/* Placement & Spacing Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
              Horizontal Place
            </label>
            <select
              value={effectiveHorizontalAlign}
              onChange={(e) => {
                const v = e.target.value as 'left' | 'center' | 'right';
                patchCurrent({
                  textAlign: v,
                  textStyle: { ...(currentStyle.textStyle || {}), horizontalAlign: v },
                });
              }}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
              Vertical Place
            </label>
            <select
              value={effectiveTextStyle.verticalAlign || 'center'}
              onChange={(e) =>
                patchTextStyle({
                  verticalAlign: e.target.value as 'top' | 'center' | 'bottom',
                })
              }
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="top">Top</option>
              <option value="center">Middle / Center</option>
              <option value="bottom">Bottom</option>
            </select>
          </div>
          <label className="space-y-1">
            <span className="flex justify-between text-[10px] font-semibold text-slate-500">
              <span>Gap Between Lines</span>
              <span className="font-mono text-[#1D4ED8]">
                {effectiveTextStyle.lineGapPx ?? 'Auto'}
                {effectiveTextStyle.lineGapPx !== undefined ? 'px' : ''}
              </span>
            </span>
            <input
              type="range"
              min={0}
              max={64}
              step={2}
              value={effectiveTextStyle.lineGapPx ?? 8}
              onChange={(e) => patchTextStyle({ lineGapPx: Number(e.target.value) })}
              className="w-full accent-[#1D4ED8] mt-1.5"
            />
          </label>
          <label className="space-y-1">
            <span className="flex justify-between text-[10px] font-semibold text-slate-500">
              <span>Left Indent / Space</span>
              <span className="font-mono text-[#1D4ED8]">
                {effectiveTextStyle.paddingLeftPx || 0}px
              </span>
            </span>
            <input
              type="range"
              min={0}
              max={280}
              step={4}
              value={effectiveTextStyle.paddingLeftPx || 0}
              onChange={(e) => patchTextStyle({ paddingLeftPx: Number(e.target.value) })}
              className="w-full accent-[#1D4ED8] mt-1.5"
            />
          </label>
          <label className="space-y-1">
            <span className="flex justify-between text-[10px] font-semibold text-slate-500">
              <span>Right Indent / Space</span>
              <span className="font-mono text-[#1D4ED8]">
                {effectiveTextStyle.paddingRightPx || 0}px
              </span>
            </span>
            <input
              type="range"
              min={0}
              max={280}
              step={4}
              value={effectiveTextStyle.paddingRightPx || 0}
              onChange={(e) => patchTextStyle({ paddingRightPx: Number(e.target.value) })}
              className="w-full accent-[#1D4ED8] mt-1.5"
            />
          </label>
          <label className="space-y-1">
            <span className="flex justify-between text-[10px] font-semibold text-slate-500">
              <span>Text Wrap Width</span>
              <span className="font-mono text-[#1D4ED8]">
                {effectiveTextStyle.contentMaxWidthPx
                  ? `${effectiveTextStyle.contentMaxWidthPx}px`
                  : 'Auto'}
              </span>
            </span>
            <input
              type="range"
              min={0}
              max={1400}
              step={20}
              value={effectiveTextStyle.contentMaxWidthPx || 0}
              onChange={(e) => patchTextStyle({ contentMaxWidthPx: Number(e.target.value) })}
              className="w-full accent-[#1D4ED8] mt-1.5"
            />
          </label>
        </div>

        {/* Individual Line Selector Tabs */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-blue-200/70 dark:border-blue-900/40">
          {HERO_LINE_META.map((meta) => {
            const active = activeLine === meta.key;
            const hidden = effectiveTextStyle[meta.key]?.visible === false;
            return (
              <button
                key={meta.key}
                type="button"
                onClick={() => setActiveLine(meta.key)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-[#1D4ED8]'
                }`}
              >
                {meta.label}
                {hidden ? ' (Hidden)' : ''}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => resetLineStyle(activeLine)}
            className="ml-auto px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[10px] font-semibold hover:bg-slate-100 cursor-pointer"
          >
            Reset Line Style
          </button>
        </div>

        {/* Active Line Typography Editor */}
        <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-bold text-slate-800 dark:text-slate-100">{activeLineMeta.label}</p>
              <p className="text-[10px] text-slate-500">{activeLineMeta.hint}</p>
            </div>
            <label className="inline-flex items-center gap-2 text-[11px] font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={activeLineEff.visible !== false}
                onChange={(e) => patchLineStyle(activeLine, { visible: e.target.checked })}
                className="rounded accent-[#1D4ED8]"
              />
              Show this line
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                Font Family
              </label>
              <select
                value={activeLineEff.fontFamily || ''}
                onChange={(e) => patchLineStyle(activeLine, { fontFamily: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="">Theme Default</option>
                {ALLOWED_DESIGN_FONTS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                Font Weight
              </label>
              <select
                value={activeLineEff.fontWeight || ''}
                onChange={(e) =>
                  patchLineStyle(activeLine, {
                    fontWeight: e.target.value as PageHeroLineStyle['fontWeight'],
                  })
                }
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="">Default</option>
                <option value="400">400 · Regular</option>
                <option value="500">500 · Medium</option>
                <option value="600">600 · Semibold</option>
                <option value="700">700 · Bold</option>
                <option value="800">800 · Extra Bold</option>
              </select>
            </div>

            <label className="space-y-1">
              <span className="flex justify-between text-[10px] font-semibold text-slate-500">
                <span>Font Size</span>
                <span className="font-mono text-[#1D4ED8]">
                  {activeLineEff.fontSizePx ? `${activeLineEff.fontSizePx}px` : 'Auto'}
                </span>
              </span>
              <div className="flex items-center gap-1">
                <input
                  type="range"
                  min={activeLineMeta.minSize}
                  max={activeLineMeta.maxSize}
                  value={activeLineEff.fontSizePx ?? activeLineMeta.defaultSize}
                  onChange={(e) =>
                    patchLineStyle(activeLine, { fontSizePx: Number(e.target.value) })
                  }
                  className="flex-1 accent-[#1D4ED8]"
                />
                <input
                  type="number"
                  min={activeLineMeta.minSize}
                  max={activeLineMeta.maxSize}
                  value={activeLineRaw.fontSizePx ?? activeLineEff.fontSizePx ?? ''}
                  placeholder="Auto"
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!val) {
                      patchLineStyle(activeLine, { fontSizePx: undefined });
                      return;
                    }
                    const n = Number(val);
                    if (Number.isFinite(n)) patchLineStyle(activeLine, { fontSizePx: n });
                  }}
                  className="w-12 px-1 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[10px] text-center"
                />
              </div>
            </label>

            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                Text Color
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={activeLineEff.color || activeLineMeta.defaultColor}
                  onChange={(e) => patchLineStyle(activeLine, { color: e.target.value })}
                  className="w-8 h-8 rounded border border-slate-300 dark:border-slate-700 cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  value={activeLineEff.color || ''}
                  placeholder={activeLineMeta.defaultColor}
                  onChange={(e) => patchLineStyle(activeLine, { color: e.target.value })}
                  className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[10px]"
                />
              </div>
            </div>

            <label className="space-y-1">
              <span className="flex justify-between text-[10px] font-semibold text-slate-500">
                <span>Line Height</span>
                <span className="font-mono text-[#1D4ED8]">
                  {activeLineEff.lineHeight ?? 'Auto'}
                </span>
              </span>
              <input
                type="range"
                min={0.9}
                max={2.2}
                step={0.05}
                value={activeLineEff.lineHeight ?? 1.25}
                onChange={(e) =>
                  patchLineStyle(activeLine, { lineHeight: Number(e.target.value) })
                }
                className="w-full accent-[#1D4ED8] mt-1.5"
              />
            </label>

            <label className="space-y-1">
              <span className="flex justify-between text-[10px] font-semibold text-slate-500">
                <span>Letter Space</span>
                <span className="font-mono text-[#1D4ED8]">
                  {activeLineEff.letterSpacingPx ?? 0}px
                </span>
              </span>
              <input
                type="range"
                min={-2}
                max={8}
                step={0.5}
                value={activeLineEff.letterSpacingPx ?? 0}
                onChange={(e) =>
                  patchLineStyle(activeLine, { letterSpacingPx: Number(e.target.value) })
                }
                className="w-full accent-[#1D4ED8] mt-1.5"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Image & Overlay Controls */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-3">
        <p className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
          <ImageIcon className="w-3.5 h-3.5 text-[#1D4ED8]" />
          Banner Background Image &amp; Colors
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <input
            value={rawImageUrl === 'none' ? '' : rawImageUrl}
            onChange={(e) => {
              setPreviewImgFailed(false);
              patchCurrent({ bgImageUrl: e.target.value });
            }}
            placeholder={
              rawImageUrl === 'none'
                ? 'Global image hidden on this page — paste URL or upload to override'
                : 'Paste image URL or upload (Recommended: 1600 × 400 px, JPG/PNG/WEBP)'
            }
            className="flex-1 min-w-[220px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
          {scope !== 'global' && rawImageUrl === 'none' ? (
            <button
              type="button"
              onClick={handleRestoreGlobalImage}
              className="px-2.5 py-2 rounded-lg border border-[#1D4ED8] text-[#1D4ED8] bg-white dark:bg-slate-900 hover:bg-blue-50 dark:hover:bg-blue-950/40 inline-flex items-center gap-1 font-semibold cursor-pointer"
            >
              Use Global Image
            </button>
          ) : (
            (rawImageUrl || (scope !== 'global' && effectivePreview.bgImageUrl)) && (
              <button
                type="button"
                onClick={handleClearImage}
                className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 inline-flex items-center gap-1 font-semibold cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                {scope === 'global' ? 'Clear' : 'Hide on Page'}
              </button>
            )
          )}
          <label className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 cursor-pointer inline-flex items-center gap-1.5 font-semibold shrink-0">
            <Upload className="w-3.5 h-3.5 text-[#1D4ED8]" />
            {uploading ? 'Uploading...' : 'Upload Banner Image'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              disabled={uploading}
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (f) handleUploadImage(f);
              }}
            />
          </label>
        </div>

        {uploadError && <p className="text-red-600 font-semibold">{uploadError}</p>}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
              Image Fit
            </label>
            <select
              value={effectivePreview.imageFit}
              onChange={(e) => {
                const v = e.target.value;
                patchCurrent({
                  imageFit:
                    v === 'auto' || v === 'contain' || v === 'fill' || v === 'cover'
                      ? v
                      : 'auto',
                });
              }}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="auto">Full Banner (No Crop · Auto Height)</option>
              <option value="contain">Contain (Fit Inside Box)</option>
              <option value="cover">Cover (Fill &amp; Crop)</option>
              <option value="fill">Fill (Stretch Exact Box)</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
              Image Focus
            </label>
            <select
              value={effectivePreview.imagePosition}
              onChange={(e) =>
                patchCurrent({
                  imagePosition: e.target.value as 'center' | 'top' | 'bottom',
                })
              }
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="center">Center</option>
              <option value="top">Top</option>
              <option value="bottom">Bottom</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
              Base BG Color
            </label>
            <input
              type="color"
              value={effectivePreview.bgColor || '#0B1F3A'}
              onChange={(e) => patchCurrent({ bgColor: e.target.value })}
              className="w-full h-8 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
              Overlay Tint Color
            </label>
            <input
              type="color"
              value={effectivePreview.overlayColor || '#0B1F3A'}
              onChange={(e) => patchCurrent({ overlayColor: e.target.value })}
              className="w-full h-8 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
              Overlay Opacity ({effectivePreview.overlayOpacity}%)
            </label>
            <input
              type="range"
              min={0}
              max={95}
              value={effectivePreview.overlayOpacity}
              onChange={(e) => patchCurrent({ overlayOpacity: Number(e.target.value) })}
              className="w-full accent-[#1D4ED8] mt-1.5"
            />
            <span className="block text-[9px] text-slate-400">
              Set 0% to show image without tint
            </span>
          </div>
        </div>
      </div>

      {/* Box Size & Layout Controls */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-3">
        <p className="font-bold text-slate-800 dark:text-slate-200">
          Banner Box Size, Padding &amp; Corner Radius
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
              Box Width Mode
            </label>
            <select
              value={effectivePreview.boxMode}
              onChange={(e) =>
                patchCurrent({ boxMode: e.target.value === 'boxed' ? 'boxed' : 'full' })
              }
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="full">Full Width (Edge-to-Edge)</option>
              <option value="boxed">Centered Box (With Side Space)</option>
            </select>
          </div>
          <label className={`space-y-1 ${!isBoxed ? 'opacity-50' : ''}`}>
            <span className="flex justify-between text-[10px] font-semibold text-slate-500">
              <span>Max Width (Boxed)</span>
              <span className="font-mono text-[#1D4ED8]">{effectivePreview.maxWidthPx}px</span>
            </span>
            <div className="flex items-center gap-1.5">
              <input
                type="range"
                min={640}
                max={1800}
                step={20}
                disabled={!isBoxed}
                value={effectivePreview.maxWidthPx}
                onChange={(e) => patchCurrent({ maxWidthPx: Number(e.target.value) })}
                className="flex-1 accent-[#1D4ED8]"
              />
              <input
                type="number"
                min={640}
                max={1800}
                disabled={!isBoxed}
                value={effectivePreview.maxWidthPx}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (Number.isFinite(n)) patchCurrent({ maxWidthPx: Math.min(1800, Math.max(640, n)) });
                }}
                className="w-14 px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[10px] text-center"
              />
            </div>
            {!isBoxed && (
              <span className="block text-[9px] text-slate-400">Select Centered Box to enable</span>
            )}
          </label>
          <label className="space-y-1">
            <span className="flex justify-between text-[10px] font-semibold text-slate-500">
              <span>Min Height</span>
              <span className="font-mono text-[#1D4ED8]">{effectivePreview.minHeightPx || 0}px</span>
            </span>
            <div className="flex items-center gap-1.5">
              <input
                type="range"
                min={60}
                max={800}
                step={10}
                value={effectivePreview.minHeightPx || 180}
                onChange={(e) => patchCurrent({ minHeightPx: Number(e.target.value) })}
                className="flex-1 accent-[#1D4ED8]"
              />
              <input
                type="number"
                min={60}
                max={800}
                value={effectivePreview.minHeightPx || 180}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (Number.isFinite(n)) patchCurrent({ minHeightPx: Math.min(800, Math.max(60, n)) });
                }}
                className="w-14 px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[10px] text-center"
              />
            </div>
          </label>

          <label className="space-y-1">
            <span className="flex justify-between text-[10px] font-semibold text-slate-500">
              <span>Top / Bottom Padding</span>
              <span className="font-mono text-[#1D4ED8]">{effectivePreview.paddingY}px</span>
            </span>
            <div className="flex items-center gap-1.5">
              <input
                type="range"
                min={0}
                max={240}
                step={4}
                value={effectivePreview.paddingY}
                onChange={(e) => patchCurrent({ paddingY: Number(e.target.value) })}
                className="flex-1 accent-[#1D4ED8]"
              />
              <input
                type="number"
                min={0}
                max={240}
                value={effectivePreview.paddingY}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (Number.isFinite(n)) patchCurrent({ paddingY: Math.min(240, Math.max(0, n)) });
                }}
                className="w-14 px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[10px] text-center"
              />
            </div>
          </label>
          <label className="space-y-1">
            <span className="flex justify-between text-[10px] font-semibold text-slate-500">
              <span>Outer Top / Bottom Margin</span>
              <span className="font-mono text-[#1D4ED8]">{effectivePreview.marginY}px</span>
            </span>
            <div className="flex items-center gap-1.5">
              <input
                type="range"
                min={0}
                max={160}
                step={4}
                value={effectivePreview.marginY}
                onChange={(e) => patchCurrent({ marginY: Number(e.target.value) })}
                className="flex-1 accent-[#1D4ED8]"
              />
              <input
                type="number"
                min={0}
                max={160}
                value={effectivePreview.marginY}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (Number.isFinite(n)) patchCurrent({ marginY: Math.min(160, Math.max(0, n)) });
                }}
                className="w-14 px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[10px] text-center"
              />
            </div>
          </label>
          <label className="space-y-1">
            <span className="flex justify-between text-[10px] font-semibold text-slate-500">
              <span>Corner Radius</span>
              <span className="font-mono text-[#1D4ED8]">{effectivePreview.borderRadiusPx}px</span>
            </span>
            <div className="flex items-center gap-1.5">
              <input
                type="range"
                min={0}
                max={48}
                step={2}
                value={effectivePreview.borderRadiusPx}
                onChange={(e) => patchCurrent({ borderRadiusPx: Number(e.target.value) })}
                className="flex-1 accent-[#1D4ED8]"
              />
              <input
                type="number"
                min={0}
                max={48}
                value={effectivePreview.borderRadiusPx}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (Number.isFinite(n)) patchCurrent({ borderRadiusPx: Math.min(48, Math.max(0, n)) });
                }}
                className="w-14 px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[10px] text-center"
              />
            </div>
          </label>
        </div>
      </div>
    </div>
  );
}

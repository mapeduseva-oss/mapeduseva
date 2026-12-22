import React, { useEffect, useState } from 'react';
import { useSettings } from '../contexts/SettingsContext';
import {
  computeEffectivePageHeroStyle,
  isSafeHeroImageUrl,
} from '../utils/headerAndHeroDefaults';
import {
  sanitizeCssColorToken,
  sanitizeCssFontFamilyToken,
  sanitizeCssWeightToken,
  sanitizeSafeStyleText,
} from '../utils/safeUrl';
import { SafeStyleTag } from './SafeStyleTag';
import type { PageHeroKey, PageHeroLineStyle, PageHeroTextStyleConfig } from '../types/academy';

interface PageHeroBannerProps {
  pageKey: PageHeroKey;
  children: React.ReactNode;
  fallbackBgImageUrl?: string;
  fallbackBgColor?: string;
  fallbackOverlayColor?: string;
  fallbackOverlayOpacity?: number;
  fallbackTextAlign?: 'left' | 'center' | 'right';
  fallbackPaddingY?: number;
  borderClassName?: string;
  innerClassName?: string;
  /** Default container max-width class when boxMode is 'full'. */
  contentMaxWidthClassName?: string;
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  return `rgba(11, 31, 58, ${alpha})`;
}

function lineCssDeclarations(line?: PageHeroLineStyle): string {
  if (!line) return '';
  const rules: string[] = [];
  if (line.visible === false) {
    rules.push('display: none !important;');
    return rules.join(' ');
  }
  if (line.fontFamily) {
    const safeFont = sanitizeCssFontFamilyToken(line.fontFamily);
    if (safeFont) {
      rules.push(`font-family: '${safeFont}', system-ui, sans-serif !important;`);
    }
  }
  if (typeof line.fontSizePx === 'number' && Number.isFinite(line.fontSizePx) && line.fontSizePx > 0) {
    const safeSize = Math.min(96, Math.max(8, Math.round(line.fontSizePx)));
    rules.push(`font-size: ${safeSize}px !important;`);
  }
  if (line.fontWeight) {
    const safeWeight = sanitizeCssWeightToken(line.fontWeight);
    if (safeWeight) {
      rules.push(`font-weight: ${safeWeight} !important;`);
    }
  }
  if (line.color) {
    const safeColor = sanitizeCssColorToken(line.color);
    if (safeColor) {
      rules.push(`color: ${safeColor} !important;`);
    }
  }
  if (typeof line.lineHeight === 'number' && Number.isFinite(line.lineHeight) && line.lineHeight > 0) {
    const safeLineHeight = Math.min(4, Math.max(0.8, Number(line.lineHeight.toFixed(2))));
    rules.push(`line-height: ${safeLineHeight} !important;`);
  }
  if (typeof line.letterSpacingPx === 'number' && Number.isFinite(line.letterSpacingPx)) {
    const safeLetterSpacing = Math.min(20, Math.max(-4, Number(line.letterSpacingPx.toFixed(2))));
    rules.push(`letter-spacing: ${safeLetterSpacing}px !important;`);
  }
  return rules.join(' ');
}

const SAFE_HERO_SCOPE_RE = /^(?:#[a-zA-Z0-9_-]{1,64}|section\[data-page-hero="[a-zA-Z0-9_-]{1,48}"\])$/;

export function buildHeroTextCss(scopeSelector: string, textStyle?: PageHeroTextStyleConfig): string {
  if (!textStyle || typeof scopeSelector !== 'string') return '';
  const safeScope = scopeSelector.trim();
  if (!SAFE_HERO_SCOPE_RE.test(safeScope)) return '';
  const chunks: string[] = [];

  const eyebrowCss = lineCssDeclarations(textStyle.eyebrow);
  if (eyebrowCss) {
    chunks.push(
      `${safeScope} [data-hero-line="eyebrow"], ${safeScope} [data-hero-line="eyebrow"] p, ${safeScope} > div > div:first-child > p, ${safeScope} > div > div > div:first-child > p { ${eyebrowCss} }`
    );
  }

  const headingCss = lineCssDeclarations(textStyle.heading);
  if (headingCss) {
    chunks.push(
      `${safeScope} [data-hero-line="heading"], ${safeScope} h1 { ${headingCss} }`
    );
  }

  const subtitleCss = lineCssDeclarations(textStyle.subtitle);
  if (subtitleCss) {
    chunks.push(
      `${safeScope} [data-hero-line="subtitle"], ${safeScope} h1 + p, ${safeScope} h1 ~ p { ${subtitleCss} }`
    );
  }

  if (typeof textStyle.lineGapPx === 'number' && Number.isFinite(textStyle.lineGapPx)) {
    const gap = Math.min(120, Math.max(0, Math.round(textStyle.lineGapPx)));
    chunks.push(
      `${safeScope} [data-hero-line="heading"], ${safeScope} h1 { margin-top: ${gap}px !important; margin-bottom: 0 !important; }`
    );
    chunks.push(
      `${safeScope} [data-hero-line="subtitle"], ${safeScope} h1 + p { margin-top: ${gap}px !important; }`
    );
  }

  if (typeof textStyle.contentMaxWidthPx === 'number' && Number.isFinite(textStyle.contentMaxWidthPx) && textStyle.contentMaxWidthPx > 0) {
    const safeMaxW = Math.min(1800, Math.max(200, Math.round(textStyle.contentMaxWidthPx)));
    const align = textStyle.horizontalAlign;
    const mx =
      align === 'center'
        ? 'margin-left: auto !important; margin-right: auto !important;'
        : align === 'right'
        ? 'margin-left: auto !important; margin-right: 0 !important;'
        : 'margin-left: 0 !important; margin-right: auto !important;';
    chunks.push(
      `${safeScope} [data-hero-line="subtitle"], ${safeScope} h1 + p, ${safeScope} [data-hero-line="heading"], ${safeScope} h1 { max-width: ${safeMaxW}px !important; ${mx} }`
    );
  } else if (textStyle.horizontalAlign === 'center') {
    chunks.push(
      `${safeScope} [data-hero-line="subtitle"], ${safeScope} h1 + p { margin-left: auto !important; margin-right: auto !important; }`
    );
  } else if (textStyle.horizontalAlign === 'right') {
    chunks.push(
      `${safeScope} [data-hero-line="subtitle"], ${safeScope} h1 + p { margin-left: auto !important; margin-right: 0 !important; }`
    );
  }

  return sanitizeSafeStyleText(chunks.join('\n'));
}

export function PageHeroBanner({
  pageKey,
  children,
  fallbackBgImageUrl,
  fallbackBgColor = '#0B1F3A',
  fallbackOverlayColor = '#0B1F3A',
  fallbackOverlayOpacity = 65,
  fallbackTextAlign = 'left',
  fallbackPaddingY = 48,
  borderClassName = 'border-b border-amber-500/30',
  innerClassName = '',
  contentMaxWidthClassName = 'max-w-7xl',
}: PageHeroBannerProps) {
  const { settings } = useSettings();
  const [imgFailed, setImgFailed] = useState(false);

  const styleCfg = computeEffectivePageHeroStyle(settings.pageHeroConfig, pageKey, {
    bgImageUrl: fallbackBgImageUrl,
    bgColor: fallbackBgColor,
    overlayColor: fallbackOverlayColor,
    overlayOpacity: fallbackOverlayOpacity,
    textAlign: fallbackTextAlign,
    paddingY: fallbackPaddingY,
  });

  useEffect(() => {
    setImgFailed(false);
  }, [styleCfg.bgImageUrl]);

  const hasBgImage = isSafeHeroImageUrl(styleCfg.bgImageUrl) && !imgFailed;
  const overlayAlpha = Math.min(0.95, Math.max(0, styleCfg.overlayOpacity / 100));
  const alignClass =
    styleCfg.textAlign === 'center'
      ? 'text-center'
      : styleCfg.textAlign === 'right'
      ? 'text-right'
      : 'text-left';

  const vAlignClass =
    styleCfg.textStyle?.verticalAlign === 'top'
      ? 'items-start'
      : styleCfg.textStyle?.verticalAlign === 'bottom'
      ? 'items-end'
      : 'items-center';

  const objectPosition =
    styleCfg.imagePosition === 'top'
      ? 'center top'
      : styleCfg.imagePosition === 'bottom'
      ? 'center bottom'
      : 'center center';

  const scopeSelector = `section[data-page-hero="${pageKey}"]`;
  const customTextCss = buildHeroTextCss(scopeSelector, {
    ...styleCfg.textStyle,
    horizontalAlign: styleCfg.textAlign as 'left' | 'center' | 'right',
  });

  const padLeft = styleCfg.textStyle?.paddingLeftPx || 0;
  const padRight = styleCfg.textStyle?.paddingRightPx || 0;

  const isAutoFit = hasBgImage && styleCfg.imageFit === 'auto';

  const bannerElement = (
    <section
      data-page-hero={pageKey}
      className={`relative z-0 w-full box-border overflow-hidden text-white ${
        isAutoFit ? 'grid' : `flex ${vAlignClass}`
      } ${borderClassName}`}
      style={{
        backgroundColor: styleCfg.bgColor || '#0B1F3A',
        minHeight: styleCfg.minHeightPx > 0 ? `${styleCfg.minHeightPx}px` : undefined,
        borderRadius: styleCfg.borderRadiusPx > 0 ? `${styleCfg.borderRadiusPx}px` : undefined,
      }}
    >
      {customTextCss && <SafeStyleTag id={`page-hero-style-${pageKey}`} css={customTextCss} />}
      {hasBgImage && (
        <img
          src={styleCfg.bgImageUrl}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={
            isAutoFit
              ? 'col-start-1 row-start-1 w-full h-auto block pointer-events-none select-none self-center'
              : 'absolute inset-0 w-full h-full max-w-none max-h-none block pointer-events-none'
          }
          style={
            isAutoFit
              ? { objectPosition }
              : {
                  objectFit: styleCfg.imageFit as React.CSSProperties['objectFit'],
                  objectPosition,
                }
          }
        />
      )}
      {hasBgImage && overlayAlpha > 0 && (
        <div
          className={
            isAutoFit
              ? 'col-start-1 row-start-1 w-full h-full pointer-events-none'
              : 'absolute inset-0 pointer-events-none'
          }
          style={{
            backgroundColor: styleCfg.overlayColor.startsWith('#')
              ? hexToRgba(styleCfg.overlayColor, overlayAlpha)
              : styleCfg.overlayColor,
          }}
        />
      )}

      <div
        className={
          isAutoFit
            ? `col-start-1 row-start-1 relative z-10 w-full h-full flex ${vAlignClass}`
            : 'relative z-10 w-full'
        }
      >
        <div
          className={`w-full ${contentMaxWidthClassName} mx-auto px-4 sm:px-6 lg:px-8 ${alignClass} ${innerClassName}`}
          style={{
            paddingTop: `${styleCfg.paddingY}px`,
            paddingBottom: `${styleCfg.paddingY}px`,
            paddingLeft: padLeft > 0 ? `${padLeft}px` : undefined,
            paddingRight: padRight > 0 ? `${padRight}px` : undefined,
          }}
        >
          {children}
        </div>
      </div>
    </section>
  );

  // Use outer wrapper padding (not margin) so spacing never collapses against header or content below.
  if (styleCfg.boxMode === 'boxed') {
    return (
      <div
        className="w-full"
        style={{
          paddingTop: `${styleCfg.marginY}px`,
          paddingBottom: `${styleCfg.marginY}px`,
        }}
      >
        <div
          className="px-4 sm:px-6 lg:px-8 mx-auto w-full"
          style={{
            maxWidth: `${styleCfg.maxWidthPx}px`,
          }}
        >
          {bannerElement}
        </div>
      </div>
    );
  }

  if (styleCfg.marginY > 0) {
    return (
      <div
        className="w-full"
        style={{
          paddingTop: `${styleCfg.marginY}px`,
          paddingBottom: `${styleCfg.marginY}px`,
        }}
      >
        {bannerElement}
      </div>
    );
  }

  return bannerElement;
}

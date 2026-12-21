import React, { useEffect, useState } from 'react';
import { useSettings } from '../contexts/SettingsContext';
import {
  computeEffectivePageHeroStyle,
  isSafeHeroImageUrl,
} from '../utils/headerAndHeroDefaults';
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
    rules.push(`font-family: '${line.fontFamily}', system-ui, sans-serif !important;`);
  }
  if (line.fontSizePx && line.fontSizePx > 0) {
    rules.push(`font-size: ${line.fontSizePx}px !important;`);
  }
  if (line.fontWeight) {
    rules.push(`font-weight: ${line.fontWeight} !important;`);
  }
  if (line.color) {
    rules.push(`color: ${line.color} !important;`);
  }
  if (line.lineHeight && line.lineHeight > 0) {
    rules.push(`line-height: ${line.lineHeight} !important;`);
  }
  if (line.letterSpacingPx !== undefined && line.letterSpacingPx !== null) {
    rules.push(`letter-spacing: ${line.letterSpacingPx}px !important;`);
  }
  return rules.join(' ');
}

export function buildHeroTextCss(scopeSelector: string, textStyle?: PageHeroTextStyleConfig): string {
  if (!textStyle) return '';
  const chunks: string[] = [];

  const eyebrowCss = lineCssDeclarations(textStyle.eyebrow);
  if (eyebrowCss) {
    chunks.push(
      `${scopeSelector} [data-hero-line="eyebrow"], ${scopeSelector} [data-hero-line="eyebrow"] p, ${scopeSelector} > div > div:first-child > p, ${scopeSelector} > div > div > div:first-child > p { ${eyebrowCss} }`
    );
  }

  const headingCss = lineCssDeclarations(textStyle.heading);
  if (headingCss) {
    chunks.push(
      `${scopeSelector} [data-hero-line="heading"], ${scopeSelector} h1 { ${headingCss} }`
    );
  }

  const subtitleCss = lineCssDeclarations(textStyle.subtitle);
  if (subtitleCss) {
    chunks.push(
      `${scopeSelector} [data-hero-line="subtitle"], ${scopeSelector} h1 + p, ${scopeSelector} h1 ~ p { ${subtitleCss} }`
    );
  }

  if (textStyle.lineGapPx !== undefined && textStyle.lineGapPx !== null) {
    const gap = Math.max(0, Math.round(textStyle.lineGapPx));
    chunks.push(
      `${scopeSelector} [data-hero-line="heading"], ${scopeSelector} h1 { margin-top: ${gap}px !important; margin-bottom: 0 !important; }`
    );
    chunks.push(
      `${scopeSelector} [data-hero-line="subtitle"], ${scopeSelector} h1 + p { margin-top: ${gap}px !important; }`
    );
  }

  if (textStyle.contentMaxWidthPx && textStyle.contentMaxWidthPx > 0) {
    const align = textStyle.horizontalAlign;
    const mx =
      align === 'center'
        ? 'margin-left: auto !important; margin-right: auto !important;'
        : align === 'right'
        ? 'margin-left: auto !important; margin-right: 0 !important;'
        : 'margin-left: 0 !important; margin-right: auto !important;';
    chunks.push(
      `${scopeSelector} [data-hero-line="subtitle"], ${scopeSelector} h1 + p, ${scopeSelector} [data-hero-line="heading"], ${scopeSelector} h1 { max-width: ${textStyle.contentMaxWidthPx}px !important; ${mx} }`
    );
  } else if (textStyle.horizontalAlign === 'center') {
    chunks.push(
      `${scopeSelector} [data-hero-line="subtitle"], ${scopeSelector} h1 + p { margin-left: auto !important; margin-right: auto !important; }`
    );
  } else if (textStyle.horizontalAlign === 'right') {
    chunks.push(
      `${scopeSelector} [data-hero-line="subtitle"], ${scopeSelector} h1 + p { margin-left: auto !important; margin-right: 0 !important; }`
    );
  }

  return chunks.join('\n');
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

  const bannerElement = (
    <section
      data-page-hero={pageKey}
      className={`relative w-full box-border overflow-hidden text-white flex ${vAlignClass} ${borderClassName}`}
      style={{
        backgroundColor: styleCfg.bgColor || '#0B1F3A',
        minHeight: styleCfg.minHeightPx > 0 ? `${styleCfg.minHeightPx}px` : undefined,
        borderRadius: styleCfg.borderRadiusPx > 0 ? `${styleCfg.borderRadiusPx}px` : undefined,
      }}
    >
      {customTextCss && <style>{customTextCss}</style>}
      {hasBgImage && (
        <img
          src={styleCfg.bgImageUrl}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full max-w-none max-h-none block pointer-events-none"
          style={{
            objectFit: styleCfg.imageFit,
            objectPosition,
          }}
        />
      )}
      {hasBgImage && overlayAlpha > 0 && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundColor: styleCfg.overlayColor.startsWith('#')
              ? hexToRgba(styleCfg.overlayColor, overlayAlpha)
              : styleCfg.overlayColor,
          }}
        />
      )}

      <div
        className={`relative z-10 w-full ${contentMaxWidthClassName} mx-auto px-4 sm:px-6 lg:px-8 ${alignClass} ${innerClassName}`}
        style={{
          paddingTop: `${styleCfg.paddingY}px`,
          paddingBottom: `${styleCfg.paddingY}px`,
          paddingLeft: padLeft > 0 ? `${padLeft}px` : undefined,
          paddingRight: padRight > 0 ? `${padRight}px` : undefined,
        }}
      >
        {children}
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

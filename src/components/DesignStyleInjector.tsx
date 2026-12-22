import React, { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Check, Eye, RotateCcw, Sparkles } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSettings } from '../contexts/SettingsContext';
import { saveWebsiteSettings, writeAuditLog } from '../services/firestoreService';
import { buildShowcaseCss, syncHeroFieldsFromShowcase } from '../utils/showcaseUtils';
import { buildHeaderNavCss } from '../utils/headerAndHeroDefaults';
import { SafeStyleTag } from './SafeStyleTag';
import type { SectionDesignStyle, WebsiteSegmentKey } from '../types/academy';

export const ALLOWED_DESIGN_FONTS = [
  'Plus Jakarta Sans',
  'DM Sans',
  'Inter',
  'Poppins',
  'Roboto',
  'Lato',
  'Merriweather',
  'Playfair Display',
  'JetBrains Mono',
] as const;

const ALLOWED_FONT_SET = new Set<string>(ALLOWED_DESIGN_FONTS);
const ALLOWED_WEIGHTS = new Set(['400', '500', '600', '700', '800']);
const ALLOWED_FONT_STYLES = new Set(['normal', 'italic']);
const ALLOWED_TEXT_TRANSFORMS = new Set(['none', 'uppercase', 'capitalize', 'lowercase']);
const ALLOWED_ALIGNS = new Set(['left', 'center', 'right', 'justify']);

const SEGMENT_KEYS: WebsiteSegmentKey[] = [
  'global',
  'header',
  'hero',
  'heroEyebrow',
  'stats',
  'courses',
  'bundles',
  'categories',
  'tutorials',
  'whyChoose',
  'learningJourney',
  'partners',
  'testimonials',
  'cta',
  'about',
  'footer',
];

export function sanitizeHexColor(input?: string): string | null {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (/^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/.test(trimmed)) {
    return trimmed;
  }
  return null;
}

export function sanitizeFontFamily(input?: string): string | null {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  return ALLOWED_FONT_SET.has(trimmed) ? trimmed : null;
}

export function sanitizeFontSize(input?: number, min = 10, max = 76): number | null {
  if (typeof input !== 'number' || !Number.isFinite(input) || input <= 0) return null;
  return Math.min(max, Math.max(min, Math.round(input)));
}

export function sanitizeWeight(input?: string): string | null {
  if (typeof input !== 'string') return null;
  return ALLOWED_WEIGHTS.has(input) ? input : null;
}

export function sanitizeFontStyle(input?: string): string | null {
  if (typeof input !== 'string') return null;
  return ALLOWED_FONT_STYLES.has(input) ? input : null;
}

export function sanitizeTextTransform(input?: string): string | null {
  if (typeof input !== 'string') return null;
  return ALLOWED_TEXT_TRANSFORMS.has(input) ? input : null;
}

export function sanitizeAlign(input?: string): string | null {
  if (typeof input !== 'string') return null;
  return ALLOWED_ALIGNS.has(input) ? input : null;
}

export function sanitizeRadius(input?: number): number | null {
  if (typeof input !== 'number' || !Number.isFinite(input) || input < 0) return null;
  return Math.min(32, Math.max(0, Math.round(input)));
}

function buildSectionCss(
  selector: string,
  style: SectionDesignStyle,
  isGlobal: boolean,
  segmentKey?: WebsiteSegmentKey
): string {
  const rules: string[] = [];
  const ff = sanitizeFontFamily(style.fontFamily);
  const hfs = sanitizeFontSize(style.headingFontSizePx, isGlobal ? 16 : 12, isGlobal ? 64 : 76);
  const fs = sanitizeFontSize(style.fontSizePx, isGlobal ? 11 : 10, isGlobal ? 28 : 48);
  const fw = sanitizeWeight(style.fontWeight);
  const fst = sanitizeFontStyle(style.fontStyle);
  const tt = sanitizeTextTransform(style.textTransform);
  const ta = sanitizeAlign(style.textAlign);
  const hc = sanitizeHexColor(style.headingColor);
  const tc = sanitizeHexColor(style.textColor);
  const bg = sanitizeHexColor(style.backgroundColor);

  if (segmentKey === 'heroEyebrow') {
    const eyebrowSize = sanitizeFontSize(style.fontSizePx || style.headingFontSizePx, 10, 64);
    const eyebrowColor = tc || hc;
    if (ff) {
      rules.push(`${selector} { font-family: "${ff}", system-ui, sans-serif !important; }`);
    }
    if (eyebrowSize) {
      rules.push(`${selector} { font-size: ${eyebrowSize}px !important; line-height: 1.25 !important; }`);
    }
    if (fw) {
      rules.push(`${selector} { font-weight: ${fw} !important; }`);
    }
    if (fst) {
      rules.push(`${selector} { font-style: ${fst} !important; }`);
    }
    if (tt) {
      rules.push(`${selector} { text-transform: ${tt} !important; }`);
    }
    if (ta) {
      rules.push(`${selector} { text-align: ${ta} !important; }`);
    }
    if (eyebrowColor) {
      rules.push(`${selector} { color: ${eyebrowColor} !important; }`);
    }
    if (bg) {
      rules.push(
        `${selector} { background-color: ${bg} !important; padding: 0.35rem 0.75rem; border-radius: 0.5rem; display: inline-block; width: fit-content; }`
      );
    }
    return rules.join('\n');
  }

  if (isGlobal) {
    if (ff) {
      rules.push(
        `body, h1, h2, h3, h4, .font-display { font-family: "${ff}", system-ui, sans-serif; }`
      );
    }
    if (hfs) {
      rules.push(
        `h1 { font-size: ${hfs}px !important; line-height: 1.15 !important; }`,
        `h2 { font-size: ${Math.max(14, Math.round(hfs * 0.78))}px !important; line-height: 1.2 !important; }`,
        `h3 { font-size: ${Math.max(12, Math.round(hfs * 0.56))}px !important; line-height: 1.3 !important; }`
      );
    }
    if (fs) {
      rules.push(`html { font-size: ${fs}px; }`);
      rules.push(`body { font-size: ${fs}px; }`);
    }
    if (fw) {
      rules.push(`body { font-weight: ${fw}; }`);
    }
    if (fst) {
      rules.push(`body, h1, h2, h3, h4 { font-style: ${fst}; }`);
    }
    if (tt) {
      rules.push(`h1, h2, h3, h4 { text-transform: ${tt}; }`);
    }
    if (ta) {
      rules.push(`main { text-align: ${ta}; }`);
    }
    if (tc) {
      rules.push(`body, main { color: ${tc}; }`);
    }
    if (hc) {
      rules.push(`h1, h2, h3, h4 { color: ${hc}; }`);
    }
    if (bg) {
      rules.push(`body, main { background-color: ${bg}; }`);
    }
    return rules.join('\n');
  }

  if (ff) {
    rules.push(
      `${selector}, ${selector} :not(.font-mono):not([data-design-eyebrow="true"]) { font-family: "${ff}", system-ui, sans-serif; }`
    );
  }
  if (hfs) {
    rules.push(
      `${selector} :is(h1, h2, [data-design-heading="true"]) { font-size: ${hfs}px !important; line-height: 1.15 !important; }`,
      `${selector} :is(h3, h4) { font-size: ${Math.max(12, Math.round(hfs * 0.58))}px !important; line-height: 1.3 !important; }`
    );
  }
  if (fs) {
    rules.push(`${selector} { font-size: ${fs}px; }`);
    if (segmentKey === 'header' || segmentKey === 'footer') {
      rules.push(
        `${selector} :is(p:not([data-design-heading="true"]):not([data-design-eyebrow="true"]), li, a:not([class*="bg-"]), button:not([class*="bg-"]), span:not([aria-hidden="true"])) { font-size: ${fs}px !important; line-height: 1.45; }`
      );
    } else {
      rules.push(
        `${selector} :is(p:not([data-design-heading="true"]):not([data-design-eyebrow="true"]), li, blockquote, dd, dt) { font-size: ${fs}px !important; line-height: 1.55; }`
      );
    }
  }
  if (fw) {
    rules.push(
      `${selector} :is(h1, h2, h3, h4, [data-design-heading="true"], p:not([data-design-eyebrow="true"]), span, a) { font-weight: ${fw}; }`
    );
  }
  if (fst) {
    rules.push(
      `${selector} :is(h1, h2, h3, h4, [data-design-heading="true"], p:not([data-design-eyebrow="true"]), li, blockquote) { font-style: ${fst} !important; }`
    );
  }
  if (tt) {
    rules.push(
      `${selector} :is(h1, h2, h3, h4, [data-design-heading="true"]) { text-transform: ${tt} !important; }`
    );
  }
  if (ta) {
    rules.push(
      `${selector}, ${selector} :is(h1, h2, h3, p:not([data-design-eyebrow="true"])) { text-align: ${ta}; }`
    );
  }
  if (tc) {
    rules.push(
      `${selector}, ${selector} :is(h1, h2, h3, h4, [data-design-heading="true"], p:not([data-design-eyebrow="true"]), span, a:not([class*="bg-"]), li, blockquote) { color: ${tc} !important; }`
    );
  }
  if (hc) {
    rules.push(
      `${selector} :is(h1, h2, h3, h4, [data-design-heading="true"]) { color: ${hc} !important; }`
    );
  }
  if (bg) {
    rules.push(
      `${selector} { background: ${bg} !important; background-color: ${bg} !important; }`,
      `${selector} > [data-design-backdrop="true"] { display: none !important; }`
    );
  }
  return rules.join('\n');
}

export function DesignStyleInjector() {
  const {
    settings,
    effectiveDesignSettings,
    effectiveShowcaseConfig,
    previewDesign,
    previewNumberFormatting,
    previewShowcase,
    isPreviewMode,
    clearPreview,
    refreshSettings,
  } = useSettings();
  const { firebaseUser, isAdmin, isSuperAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [publishing, setPublishing] = useState(false);

  const cssText = useMemo(() => {
    const chunks: string[] = [];
    const accent = sanitizeHexColor(effectiveDesignSettings.accentColor);
    const radius = sanitizeRadius(effectiveDesignSettings.borderRadiusPx);

    if (accent && accent.toUpperCase() !== '#1D4ED8') {
      chunks.push(`
        .bg-\\[\\#1D4ED8\\] { background-color: ${accent} !important; }
        .text-\\[\\#1D4ED8\\] { color: ${accent} !important; }
        .border-\\[\\#1D4ED8\\] { border-color: ${accent} !important; }
      `);
    }

    if (radius !== null && radius !== 12) {
      chunks.push(`
        [data-design-section] .rounded-xl,
        [data-design-section] .rounded-2xl {
          border-radius: ${radius}px !important;
        }
      `);
    }

    const segments = effectiveDesignSettings.segments || {};
    for (const key of SEGMENT_KEYS) {
      const segStyle = segments[key];
      if (!segStyle) continue;
      const css = buildSectionCss(
        `[data-design-section="${key}"]`,
        segStyle,
        key === 'global',
        key
      );
      if (css) chunks.push(css);
    }

    const showcaseCss = buildShowcaseCss(effectiveShowcaseConfig);
    if (showcaseCss) chunks.push(showcaseCss);

    const headerNavCss = buildHeaderNavCss(settings.headerNavConfig, 'header[data-design-section="header"]');
    if (headerNavCss) chunks.push(headerNavCss);

    return chunks.join('\n');
  }, [effectiveDesignSettings, effectiveShowcaseConfig, settings.headerNavConfig]);

  const handlePublishFromBanner = async () => {
    if (!isAdmin || !firebaseUser) return;
    setPublishing(true);
    try {
      const nowIso = new Date().toISOString();
      const payload: Record<string, any> = {
        designSettings: previewDesign ?? settings.designSettings,
        numberFormatting: previewNumberFormatting ?? settings.numberFormatting,
      };
      if (previewShowcase && isSuperAdmin) {
        const heroSection = previewShowcase.sections.hero_showcase;
        const syncedHero = heroSection
          ? syncHeroFieldsFromShowcase(heroSection, settings.heroCard, settings.heroBackground)
          : null;
        payload.showcaseConfig = {
          sections: previewShowcase.sections,
          lastPublishedAt: nowIso,
        };
        if (syncedHero) {
          payload.heroCard = syncedHero.heroCard;
          payload.heroBackground = syncedHero.heroBackground;
        }
      }
      await saveWebsiteSettings(payload);
      await writeAuditLog({
        adminId: firebaseUser.uid,
        adminEmail: firebaseUser.email || '',
        action: 'PUBLISH_DESIGN_FROM_PREVIEW',
        resourceType: 'websiteSettings',
        resourceId: 'main',
        details: 'Published live preview design, showcase & number formatting settings',
      });
      clearPreview();
      await refreshSettings();
    } finally {
      setPublishing(false);
    }
  };

  const isOnDesignStudio = location.pathname.startsWith('/admin/design');

  return (
    <>
      {cssText && <SafeStyleTag id="academy-design-overrides" css={cssText} />}

      {isPreviewMode && !isOnDesignStudio && (
        <div
          role="region"
          aria-label="Live design preview banner"
          className="fixed bottom-4 inset-x-4 sm:left-auto sm:right-6 sm:max-w-xl z-50 rounded-2xl bg-[#0B1F3A] text-white border border-amber-400/60 shadow-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-xs">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            <div>
              <p className="font-bold">Live Design Preview Active</p>
              <p className="text-[11px] text-slate-300">
                Unpublished draft styles &amp; number formatting are visible only in this session.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate(previewShowcase ? '/admin/design/showcase' : '/admin/design')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20"
            >
              <Eye className="w-3.5 h-3.5" />
              {previewShowcase ? 'Showcase Manager' : 'Design Studio'}
            </button>
            {isAdmin && (
              <button
                type="button"
                disabled={publishing}
                onClick={handlePublishFromBanner}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-400 text-[#0B1F3A] hover:bg-amber-300 disabled:opacity-60"
              >
                <Check className="w-3.5 h-3.5" />
                {publishing ? 'Publishing...' : 'Publish'}
              </button>
            )}
            <button
              type="button"
              onClick={clearPreview}
              aria-label="Exit live preview"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Exit
            </button>
          </div>
        </div>
      )}
    </>
  );
}

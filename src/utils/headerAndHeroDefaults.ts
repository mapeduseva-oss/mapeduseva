import type {
  HeaderBrandConfig,
  HeaderNavBreakpointSizes,
  HeaderNavConfig,
  HeaderNavItemKey,
  PageHeroKey,
  PageHeroLineStyle,
  PageHeroManagerConfig,
  PageHeroStyleConfig,
  PageHeroTextStyleConfig,
} from '../types/academy';
import { ALLOWED_DESIGN_FONTS } from '../components/DesignStyleInjector';
import { sanitizeSafeImageSrc } from './safeUrl';

const ALLOWED_HERO_FONT_SET = new Set<string>(ALLOWED_DESIGN_FONTS);
const ALLOWED_HERO_WEIGHT_SET = new Set(['400', '500', '600', '700', '800']);

const SAFE_COLOR_RE = /^(#[0-9a-fA-F]{3,8}|rgb\([\d\s.,%]+\)|rgba\([\d\s.,%]+\))$/;

function clampNum(raw: unknown, fallback: number, min: number, max: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function sanitizeOptionalColor(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  return SAFE_COLOR_RE.test(trimmed) ? trimmed : '';
}

function sanitizeColor(raw: unknown, fallback: string): string {
  return sanitizeOptionalColor(raw) || fallback;
}

export function isSafeHeroImageUrl(raw?: string | null): boolean {
  return Boolean(sanitizeSafeImageSrc(raw));
}

export const PAGE_HERO_LIST: Array<{
  key: PageHeroKey;
  label: string;
  path: string;
}> = [
  { key: 'tutorials', label: 'Tutorials Page', path: '/tutorials' },
  { key: 'courses', label: 'All Courses Page', path: '/courses' },
  { key: 'categories', label: 'Categories Page', path: '/categories' },
  { key: 'about', label: 'About Us Page', path: '/about' },
  { key: 'contact', label: 'Contact Us Page', path: '/contact' },
  { key: 'studyMaterials', label: 'Study Materials Page', path: '/study-materials' },
  { key: 'schoolFees', label: 'School Fees Page', path: '/school-fees' },
  { key: 'blog', label: 'Blog & Articles Page', path: '/blog' },
  { key: 'careers', label: 'Careers Page', path: '/careers' },
  { key: 'faq', label: 'FAQ Page', path: '/faq' },
  { key: 'policies', label: 'Policies & Agreements', path: '/privacy-policy' },
];

export const DEFAULT_HEADER_BRAND_CONFIG: Required<HeaderBrandConfig> = {
  headerHeightPx: 72,
  logoHeightPx: 40,
  logoMaxWidthPx: 125,
  logoFit: 'contain',
  logoPaddingPx: 2,
  showLogoFrame: true,
  showBrandText: true,
  titleFontSizePx: 18,
  subtitleFontSizePx: 11,
  gapPx: 12,
  applyToFooter: false,
};

export function resolveHeaderBrandConfig(
  raw?: HeaderBrandConfig | null
): Required<HeaderBrandConfig> {
  const s = raw || {};
  const d = DEFAULT_HEADER_BRAND_CONFIG;
  return {
    headerHeightPx: clampNum(s.headerHeightPx, d.headerHeightPx, 52, 140),
    logoHeightPx: clampNum(s.logoHeightPx, d.logoHeightPx, 20, 110),
    logoMaxWidthPx: clampNum(s.logoMaxWidthPx, d.logoMaxWidthPx, 40, 340),
    logoFit: s.logoFit === 'cover' ? 'cover' : 'contain',
    logoPaddingPx: clampNum(s.logoPaddingPx, d.logoPaddingPx, 0, 16),
    showLogoFrame: s.showLogoFrame !== false,
    showBrandText: s.showBrandText !== false,
    titleFontSizePx: clampNum(s.titleFontSizePx, d.titleFontSizePx, 11, 36),
    subtitleFontSizePx: clampNum(s.subtitleFontSizePx, d.subtitleFontSizePx, 8, 20),
    gapPx: clampNum(s.gapPx, d.gapPx, 4, 28),
    applyToFooter: Boolean(s.applyToFooter),
  };
}

export const HEADER_NAV_ITEMS: Array<{ key: HeaderNavItemKey; label: string; to: string }> = [
  { key: 'courses', label: 'All Courses', to: '/courses' },
  { key: 'tutorials', label: 'Tutorials', to: '/tutorials' },
  { key: 'categories', label: 'Categories', to: '/categories' },
  { key: 'about', label: 'About Us', to: '/about' },
  { key: 'contact', label: 'Contact Us', to: '/contact' },
];

export const DEFAULT_HEADER_NAV_CONFIG: Required<
  Pick<
    HeaderNavConfig,
    'fontFamily' | 'fontWeight' | 'color' | 'hoverColor' | 'activeColor' | 'letterSpacingPx' | 'itemGapPx'
  >
> & {
  commonFontSize: Required<HeaderNavBreakpointSizes>;
  itemFontSizes: Partial<Record<HeaderNavItemKey, HeaderNavBreakpointSizes>>;
} = {
  fontFamily: '',
  fontWeight: '500',
  color: '',
  hoverColor: '',
  activeColor: '',
  letterSpacingPx: 0,
  itemGapPx: 20,
  commonFontSize: {
    desktop: 14,
    tablet: 14,
    mobile: 14,
  },
  itemFontSizes: {},
};

function sanitizeOptionalBreakpointSizes(
  raw?: HeaderNavBreakpointSizes | null
): HeaderNavBreakpointSizes {
  if (!raw || typeof raw !== 'object') return {};
  const out: HeaderNavBreakpointSizes = {};
  if (raw.desktop !== undefined && raw.desktop !== null && String(raw.desktop) !== '') {
    out.desktop = clampNum(raw.desktop, 14, 10, 32);
  }
  if (raw.tablet !== undefined && raw.tablet !== null && String(raw.tablet) !== '') {
    out.tablet = clampNum(raw.tablet, 14, 10, 30);
  }
  if (raw.mobile !== undefined && raw.mobile !== null && String(raw.mobile) !== '') {
    out.mobile = clampNum(raw.mobile, 14, 10, 28);
  }
  return out;
}

export function resolveHeaderNavConfig(raw?: HeaderNavConfig | null): typeof DEFAULT_HEADER_NAV_CONFIG {
  const s = raw || {};
  const d = DEFAULT_HEADER_NAV_CONFIG;
  const rawCommon = s.commonFontSize || {};
  const fontFamily =
    typeof s.fontFamily === 'string' && ALLOWED_HERO_FONT_SET.has(s.fontFamily.trim())
      ? s.fontFamily.trim()
      : '';
  const fontWeight =
    typeof s.fontWeight === 'string' && ALLOWED_HERO_WEIGHT_SET.has(s.fontWeight.trim())
      ? (s.fontWeight.trim() as NonNullable<HeaderNavConfig['fontWeight']>)
      : d.fontWeight;
  const letterSpacingRaw = Number(s.letterSpacingPx);
  const letterSpacingPx = Number.isFinite(letterSpacingRaw)
    ? Math.min(8, Math.max(-2, Math.round(letterSpacingRaw * 10) / 10))
    : d.letterSpacingPx;

  const itemFontSizes: Partial<Record<HeaderNavItemKey, HeaderNavBreakpointSizes>> = {};
  if (s.itemFontSizes && typeof s.itemFontSizes === 'object') {
    for (const item of HEADER_NAV_ITEMS) {
      const cleaned = sanitizeOptionalBreakpointSizes(s.itemFontSizes[item.key]);
      if (Object.keys(cleaned).length > 0) {
        itemFontSizes[item.key] = cleaned;
      }
    }
  }

  return {
    fontFamily,
    fontWeight,
    color: sanitizeOptionalColor(s.color),
    hoverColor: sanitizeOptionalColor(s.hoverColor),
    activeColor: sanitizeOptionalColor(s.activeColor),
    letterSpacingPx,
    itemGapPx: clampNum(s.itemGapPx, d.itemGapPx, 4, 64),
    commonFontSize: {
      desktop: clampNum(rawCommon.desktop, d.commonFontSize.desktop, 10, 32),
      tablet: clampNum(rawCommon.tablet, d.commonFontSize.tablet, 10, 30),
      mobile: clampNum(rawCommon.mobile, d.commonFontSize.mobile, 10, 28),
    },
    itemFontSizes,
  };
}

export function buildHeaderNavCss(raw?: HeaderNavConfig | null, scopeSelector = ''): string {
  const cfg = resolveHeaderNavConfig(raw);
  const prefix = scopeSelector ? `${scopeSelector} ` : '';
  const baseSel = `${prefix}[data-header-nav-link]`;
  const navWrapSel = `${prefix}[data-header-nav-list]`;
  const lines: string[] = [];

  lines.push(`${navWrapSel} { gap: ${cfg.itemGapPx}px !important; }`);

  const baseDecls: string[] = [];
  if (cfg.fontFamily) baseDecls.push(`font-family: "${cfg.fontFamily}", system-ui, sans-serif !important;`);
  if (cfg.fontWeight) baseDecls.push(`font-weight: ${cfg.fontWeight} !important;`);
  if (cfg.color) baseDecls.push(`color: ${cfg.color} !important;`);
  baseDecls.push(`letter-spacing: ${cfg.letterSpacingPx}px !important;`);
  baseDecls.push(`font-size: ${cfg.commonFontSize.mobile}px !important;`);
  lines.push(`${baseSel} { ${baseDecls.join(' ')} }`);

  if (cfg.hoverColor) {
    lines.push(`${baseSel}:hover { color: ${cfg.hoverColor} !important; }`);
  }
  if (cfg.activeColor) {
    lines.push(`${prefix}[data-header-nav-link][aria-current="page"] { color: ${cfg.activeColor} !important; border-bottom-color: ${cfg.activeColor} !important; }`);
  }

  for (const item of HEADER_NAV_ITEMS) {
    const ov = cfg.itemFontSizes[item.key];
    if (ov?.mobile) {
      lines.push(`${prefix}[data-nav-item="${item.key}"] { font-size: ${ov.mobile}px !important; }`);
    }
  }

  // Tablet breakpoint (640px - 1023px)
  const tabletRules: string[] = [`${baseSel} { font-size: ${cfg.commonFontSize.tablet}px !important; }`];
  for (const item of HEADER_NAV_ITEMS) {
    const ov = cfg.itemFontSizes[item.key];
    if (ov?.tablet) {
      tabletRules.push(`${prefix}[data-nav-item="${item.key}"] { font-size: ${ov.tablet}px !important; }`);
    }
  }
  lines.push(`@media (min-width: 640px) { ${tabletRules.join(' ')} }`);

  // Desktop breakpoint (>= 1024px)
  const desktopRules: string[] = [`${baseSel} { font-size: ${cfg.commonFontSize.desktop}px !important; }`];
  for (const item of HEADER_NAV_ITEMS) {
    const ov = cfg.itemFontSizes[item.key];
    if (ov?.desktop) {
      desktopRules.push(`${prefix}[data-nav-item="${item.key}"] { font-size: ${ov.desktop}px !important; }`);
    }
  }
  lines.push(`@media (min-width: 1024px) { ${desktopRules.join(' ')} }`);

  return lines.join('\n');
}

export const DEFAULT_PAGE_HERO_STYLE: Required<PageHeroStyleConfig> = {
  bgImageUrl: '',
  bgColor: '',
  overlayColor: '#0B1F3A',
  overlayOpacity: 65,
  imageFit: 'auto',
  imagePosition: 'center',
  boxMode: 'full',
  maxWidthPx: 1280,
  minHeightPx: 180,
  paddingY: 48,
  marginY: 0,
  borderRadiusPx: 0,
  textAlign: '',
  textStyle: {},
};

function sanitizeHeroLineStyle(raw?: PageHeroLineStyle | null): PageHeroLineStyle {
  if (!raw || typeof raw !== 'object') return {};
  const out: PageHeroLineStyle = {};
  if (typeof raw.fontFamily === 'string') {
    const f = raw.fontFamily.trim();
    if (!f || ALLOWED_HERO_FONT_SET.has(f)) out.fontFamily = f;
  }
  if (raw.fontSizePx !== undefined && raw.fontSizePx !== null) {
    const n = Number(raw.fontSizePx);
    if (Number.isFinite(n) && n > 0) out.fontSizePx = Math.min(96, Math.max(8, Math.round(n)));
  }
  if (typeof raw.fontWeight === 'string') {
    const w = raw.fontWeight.trim();
    if (!w || ALLOWED_HERO_WEIGHT_SET.has(w)) {
      out.fontWeight = w as PageHeroLineStyle['fontWeight'];
    }
  }
  if (typeof raw.color === 'string') {
    out.color = sanitizeOptionalColor(raw.color);
  }
  if (raw.lineHeight !== undefined && raw.lineHeight !== null) {
    const lh = Number(raw.lineHeight);
    if (Number.isFinite(lh) && lh > 0) out.lineHeight = Math.min(2.4, Math.max(0.8, Math.round(lh * 100) / 100));
  }
  if (raw.letterSpacingPx !== undefined && raw.letterSpacingPx !== null) {
    const ls = Number(raw.letterSpacingPx);
    if (Number.isFinite(ls)) out.letterSpacingPx = Math.min(12, Math.max(-4, Math.round(ls * 10) / 10));
  }
  if (typeof raw.visible === 'boolean') {
    out.visible = raw.visible;
  }
  return out;
}

export function sanitizePageHeroTextStyle(
  raw?: PageHeroTextStyleConfig | null
): PageHeroTextStyleConfig {
  if (!raw || typeof raw !== 'object') return {};
  const out: PageHeroTextStyleConfig = {};
  if (raw.verticalAlign === 'top' || raw.verticalAlign === 'center' || raw.verticalAlign === 'bottom') {
    out.verticalAlign = raw.verticalAlign;
  }
  if (raw.horizontalAlign === 'left' || raw.horizontalAlign === 'center' || raw.horizontalAlign === 'right') {
    out.horizontalAlign = raw.horizontalAlign;
  }
  if (raw.contentMaxWidthPx !== undefined && raw.contentMaxWidthPx !== null) {
    const n = Number(raw.contentMaxWidthPx);
    if (Number.isFinite(n)) out.contentMaxWidthPx = n <= 0 ? 0 : Math.min(1600, Math.max(240, Math.round(n)));
  }
  if (raw.paddingLeftPx !== undefined && raw.paddingLeftPx !== null) {
    out.paddingLeftPx = clampNum(raw.paddingLeftPx, 0, 0, 280);
  }
  if (raw.paddingRightPx !== undefined && raw.paddingRightPx !== null) {
    out.paddingRightPx = clampNum(raw.paddingRightPx, 0, 0, 280);
  }
  if (raw.lineGapPx !== undefined && raw.lineGapPx !== null) {
    out.lineGapPx = clampNum(raw.lineGapPx, 8, 0, 64);
  }
  if (raw.eyebrow && typeof raw.eyebrow === 'object') {
    const cleaned = sanitizeHeroLineStyle(raw.eyebrow);
    if (Object.keys(cleaned).length > 0) out.eyebrow = cleaned;
  }
  if (raw.heading && typeof raw.heading === 'object') {
    const cleaned = sanitizeHeroLineStyle(raw.heading);
    if (Object.keys(cleaned).length > 0) out.heading = cleaned;
  }
  if (raw.subtitle && typeof raw.subtitle === 'object') {
    const cleaned = sanitizeHeroLineStyle(raw.subtitle);
    if (Object.keys(cleaned).length > 0) out.subtitle = cleaned;
  }
  return out;
}

function mergeLineStyle(
  globalLine?: PageHeroLineStyle,
  pageLine?: PageHeroLineStyle
): PageHeroLineStyle {
  const g = sanitizeHeroLineStyle(globalLine);
  const p = sanitizeHeroLineStyle(pageLine);
  return {
    fontFamily: p.fontFamily || g.fontFamily || '',
    fontSizePx: p.fontSizePx ?? g.fontSizePx,
    fontWeight: p.fontWeight || g.fontWeight || '',
    color: p.color || g.color || '',
    lineHeight: p.lineHeight ?? g.lineHeight,
    letterSpacingPx: p.letterSpacingPx ?? g.letterSpacingPx,
    visible: p.visible ?? g.visible ?? true,
  };
}

export function mergePageHeroTextStyle(
  globalStyle?: PageHeroTextStyleConfig,
  pageStyle?: PageHeroTextStyleConfig
): PageHeroTextStyleConfig {
  const g = sanitizePageHeroTextStyle(globalStyle);
  const p = sanitizePageHeroTextStyle(pageStyle);
  return {
    verticalAlign: p.verticalAlign ?? g.verticalAlign ?? 'center',
    horizontalAlign: p.horizontalAlign ?? g.horizontalAlign,
    contentMaxWidthPx: p.contentMaxWidthPx ?? g.contentMaxWidthPx ?? 0,
    paddingLeftPx: p.paddingLeftPx ?? g.paddingLeftPx ?? 0,
    paddingRightPx: p.paddingRightPx ?? g.paddingRightPx ?? 0,
    lineGapPx: p.lineGapPx ?? g.lineGapPx,
    eyebrow: mergeLineStyle(g.eyebrow, p.eyebrow),
    heading: mergeLineStyle(g.heading, p.heading),
    subtitle: mergeLineStyle(g.subtitle, p.subtitle),
  };
}

export function sanitizePageHeroStyle(raw?: PageHeroStyleConfig | null): PageHeroStyleConfig {
  if (!raw || typeof raw !== 'object') return {};
  const out: PageHeroStyleConfig = {};
  if (typeof raw.bgImageUrl === 'string') {
    out.bgImageUrl = raw.bgImageUrl.trim().slice(0, 400000);
  }
  if (typeof raw.bgColor === 'string') {
    out.bgColor = sanitizeOptionalColor(raw.bgColor);
  }
  if (typeof raw.overlayColor === 'string') {
    out.overlayColor = sanitizeColor(raw.overlayColor, '#0B1F3A');
  }
  if (raw.overlayOpacity !== undefined) {
    out.overlayOpacity = clampNum(raw.overlayOpacity, 65, 0, 95);
  }
  if (
    raw.imageFit === 'auto' ||
    raw.imageFit === 'contain' ||
    raw.imageFit === 'cover' ||
    raw.imageFit === 'fill'
  ) {
    out.imageFit = raw.imageFit;
  }
  if (raw.imagePosition === 'top' || raw.imagePosition === 'center' || raw.imagePosition === 'bottom') {
    out.imagePosition = raw.imagePosition;
  }
  if (raw.boxMode === 'full' || raw.boxMode === 'boxed') {
    out.boxMode = raw.boxMode;
  }
  if (raw.maxWidthPx !== undefined) {
    out.maxWidthPx = clampNum(raw.maxWidthPx, 1280, 640, 1800);
  }
  if (raw.minHeightPx !== undefined) {
    out.minHeightPx = clampNum(raw.minHeightPx, 180, 60, 800);
  }
  if (raw.paddingY !== undefined) {
    out.paddingY = clampNum(raw.paddingY, 48, 0, 240);
  }
  if (raw.marginY !== undefined) {
    out.marginY = clampNum(raw.marginY, 0, 0, 160);
  }
  if (raw.borderRadiusPx !== undefined) {
    out.borderRadiusPx = clampNum(raw.borderRadiusPx, 0, 0, 48);
  }
  if (raw.textAlign === 'left' || raw.textAlign === 'center' || raw.textAlign === 'right' || raw.textAlign === '') {
    out.textAlign = raw.textAlign;
  }
  if (raw.textStyle && typeof raw.textStyle === 'object') {
    const cleaned = sanitizePageHeroTextStyle(raw.textStyle);
    if (Object.keys(cleaned).length > 0) out.textStyle = cleaned;
  }
  return out;
}

export function resolvePageHeroManagerConfig(
  raw?: PageHeroManagerConfig | null
): PageHeroManagerConfig {
  const global = sanitizePageHeroStyle(raw?.global);
  const pages: Partial<Record<PageHeroKey, PageHeroStyleConfig>> = {};
  if (raw?.pages && typeof raw.pages === 'object') {
    for (const meta of PAGE_HERO_LIST) {
      const p = raw.pages[meta.key];
      if (p && typeof p === 'object') {
        const cleaned = sanitizePageHeroStyle(p);
        if (Object.keys(cleaned).length > 0) {
          pages[meta.key] = cleaned;
        }
      }
    }
  }
  return { global, pages };
}

export function computeEffectivePageHeroStyle(
  manager: PageHeroManagerConfig | null | undefined,
  pageKey: PageHeroKey,
  fallbacks?: {
    bgImageUrl?: string;
    bgColor?: string;
    overlayColor?: string;
    overlayOpacity?: number;
    textAlign?: 'left' | 'center' | 'right';
    paddingY?: number;
  }
): Required<PageHeroStyleConfig> {
  const g = sanitizePageHeroStyle(manager?.global);
  const p = sanitizePageHeroStyle(manager?.pages?.[pageKey]);

  const pickStr = (pageVal: string | undefined, globalVal: string | undefined, fb: string) => {
    if (pageVal !== undefined && pageVal !== '') return pageVal;
    if (globalVal !== undefined && globalVal !== '') return globalVal;
    return fb;
  };

  // Sentinel 'none' on a page override hides the global/fallback background image on that page.
  const bgImageUrl =
    p.bgImageUrl === 'none'
      ? ''
      : p.bgImageUrl !== undefined && p.bgImageUrl !== ''
      ? p.bgImageUrl
      : g.bgImageUrl === 'none'
      ? ''
      : g.bgImageUrl !== undefined && g.bgImageUrl !== ''
      ? g.bgImageUrl
      : fallbacks?.bgImageUrl || '';

  return {
    bgImageUrl,
    bgColor: pickStr(p.bgColor, g.bgColor, fallbacks?.bgColor || '#0B1F3A'),
    overlayColor: pickStr(p.overlayColor, g.overlayColor, fallbacks?.overlayColor || '#0B1F3A'),
    overlayOpacity:
      p.overlayOpacity ?? g.overlayOpacity ?? fallbacks?.overlayOpacity ?? 65,
    imageFit: p.imageFit ?? g.imageFit ?? 'auto',
    imagePosition: p.imagePosition ?? g.imagePosition ?? 'center',
    boxMode: p.boxMode ?? g.boxMode ?? 'full',
    maxWidthPx: p.maxWidthPx ?? g.maxWidthPx ?? 1280,
    minHeightPx: p.minHeightPx ?? g.minHeightPx ?? 0,
    paddingY: p.paddingY ?? g.paddingY ?? fallbacks?.paddingY ?? 48,
    marginY: p.marginY ?? g.marginY ?? 0,
    borderRadiusPx: p.borderRadiusPx ?? g.borderRadiusPx ?? 0,
    textAlign:
      p.textStyle?.horizontalAlign ||
      (p.textAlign !== undefined && p.textAlign !== '' ? p.textAlign : undefined) ||
      g.textStyle?.horizontalAlign ||
      (g.textAlign !== undefined && g.textAlign !== '' ? g.textAlign : undefined) ||
      fallbacks?.textAlign ||
      'left',
    textStyle: mergePageHeroTextStyle(g.textStyle, p.textStyle),
  };
}

import type {
  Course,
  CourseBuiltInSectionKey,
  CourseHighlightItem,
  CoursePopupSection,
  CoursePopupSectionIcon,
  CoursePopupSectionStyle,
  CourseQuickViewConfig,
  CourseSectionFontWeight,
  CourseSectionStyle,
  CourseStyleConfig,
} from '../types/academy';
import { ALLOWED_DESIGN_FONTS } from '../components/DesignStyleInjector';

const SAFE_COLOR_RE = /^(#[0-9a-fA-F]{3,8}|rgb\([\d\s.,%]+\)|rgba\([\d\s.,%]+\))$/;
const ALLOWED_FONT_SET = new Set<string>(ALLOWED_DESIGN_FONTS);
const ALLOWED_WEIGHT_SET = new Set<CourseSectionFontWeight>(['400', '500', '600', '700', '800']);

function clampNum(raw: unknown, fallback: number, min: number, max: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function sanitizeOptNum(raw: unknown, min: number, max: number): number | undefined {
  if (raw === undefined || raw === null || raw === '') return undefined;
  const n = Number(raw);
  if (!Number.isFinite(n)) return undefined;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function sanitizeColor(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  return SAFE_COLOR_RE.test(trimmed) ? trimmed : fallback;
}

function sanitizeOptColor(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  return SAFE_COLOR_RE.test(trimmed) ? trimmed : undefined;
}

function sanitizeOptFont(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  return ALLOWED_FONT_SET.has(trimmed) ? trimmed : undefined;
}

function sanitizeOptWeight(raw: unknown): CourseSectionFontWeight | undefined {
  if (typeof raw !== 'string') return undefined;
  return ALLOWED_WEIGHT_SET.has(raw as CourseSectionFontWeight)
    ? (raw as CourseSectionFontWeight)
    : undefined;
}

function sanitizeStr(raw: unknown, fallback: string, maxLen: number): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim().slice(0, maxLen);
  return trimmed || fallback;
}

const VALID_STYLES = new Set<CoursePopupSectionStyle>([
  'paragraph',
  'check_green',
  'chevron_accent',
  'check_amber',
  'bullet',
  'numbered',
  'square',
  'dash',
  'star',
  'diamond',
  'arrow',
]);

const VALID_ICONS = new Set<CoursePopupSectionIcon>([
  'book',
  'graduation',
  'list',
  'gift',
  'award',
  'sparkles',
  'shield',
  'target',
  'check',
  'file',
]);

export const COURSE_WEIGHT_OPTIONS: Array<{ value: '' | CourseSectionFontWeight; label: string }> = [
  { value: '', label: 'Default' },
  { value: '400', label: 'Regular (400)' },
  { value: '500', label: 'Medium (500)' },
  { value: '600', label: 'SemiBold (600)' },
  { value: '700', label: 'Bold (700)' },
  { value: '800', label: 'ExtraBold (800)' },
];

export const POPUP_STYLE_OPTIONS: Array<{ value: CoursePopupSectionStyle; label: string }> = [
  { value: 'paragraph', label: 'Paragraph Text' },
  { value: 'check_green', label: 'Check Circle (Green)' },
  { value: 'chevron_accent', label: 'Accent Chevrons (>)' },
  { value: 'check_amber', label: 'Check Mark (Gold)' },
  { value: 'bullet', label: 'Round Dot (•)' },
  { value: 'square', label: 'Square Bullet (■)' },
  { value: 'diamond', label: 'Diamond Bullet (◆)' },
  { value: 'star', label: 'Star Icon (★)' },
  { value: 'arrow', label: 'Arrow (→)' },
  { value: 'dash', label: 'Dash (–)' },
  { value: 'numbered', label: 'Numbered List (01.)' },
];

export const POPUP_ICON_OPTIONS: Array<{ value: CoursePopupSectionIcon; label: string }> = [
  { value: 'book', label: 'Book / Overview' },
  { value: 'graduation', label: 'Graduation Cap' },
  { value: 'list', label: 'Topics List' },
  { value: 'gift', label: 'Gift / Included' },
  { value: 'award', label: 'Award / Certificate' },
  { value: 'sparkles', label: 'Sparkles / Highlights' },
  { value: 'shield', label: 'Shield / Trust' },
  { value: 'target', label: 'Target / Outcomes' },
  { value: 'check', label: 'Check Circle' },
  { value: 'file', label: 'Document' },
];

export const DEFAULT_COURSE_QUICK_VIEW_CONFIG: Required<CourseQuickViewConfig> = {
  viewDetailsOpensPopup: true,
  viewDetailsLabel: 'View Details',
  addToCartLabel: 'Add to Cart',
  addedLabel: 'Added to Cart',
  modalMaxWidthPx: 680,
  headerHeightPx: 200,
  accentColor: '#B91C1C',
  viewDetailsColor: '#DC2626',
  addToCartBg: '#EAB308',
  addToCartText: '#0B1120',
  addedBg: '#15803D',
  addedText: '#FFFFFF',
  checkGreenColor: '#16A34A',
  checkAmberColor: '#D97706',
  showLevelBadge: true,
  showCertificateBadge: true,
  showRating: true,
  showDuration: true,
  showInstructor: true,
  showFullPageLink: false,
  fullPageLinkLabel: 'Open Full Course Page',
  showSyllabusPdfLink: false,
  defaultAboutHeading: 'About This Course',
  defaultLearnHeading: "What You'll Learn",
  defaultTopicsHeading: 'Topics Covered',
  defaultIncludedHeading: "What's Included",
  showAboutSection: true,
  showLearnSection: true,
  showTopicsSection: true,
  showIncludedSection: true,
};

export function resolveCourseQuickViewConfig(
  raw?: CourseQuickViewConfig | null
): Required<CourseQuickViewConfig> {
  const s = raw || {};
  const d = DEFAULT_COURSE_QUICK_VIEW_CONFIG;
  return {
    viewDetailsOpensPopup: s.viewDetailsOpensPopup !== false,
    viewDetailsLabel: sanitizeStr(s.viewDetailsLabel, d.viewDetailsLabel, 40),
    addToCartLabel: sanitizeStr(s.addToCartLabel, d.addToCartLabel, 40),
    addedLabel: sanitizeStr(s.addedLabel, d.addedLabel, 40),
    modalMaxWidthPx: clampNum(s.modalMaxWidthPx, d.modalMaxWidthPx, 480, 960),
    headerHeightPx: clampNum(s.headerHeightPx, d.headerHeightPx, 120, 340),
    accentColor: sanitizeColor(s.accentColor, d.accentColor),
    viewDetailsColor: sanitizeColor(s.viewDetailsColor, d.viewDetailsColor),
    addToCartBg: sanitizeColor(s.addToCartBg, d.addToCartBg),
    addToCartText: sanitizeColor(s.addToCartText, d.addToCartText),
    addedBg: sanitizeColor(s.addedBg, d.addedBg),
    addedText: sanitizeColor(s.addedText, d.addedText),
    checkGreenColor: sanitizeColor(s.checkGreenColor, d.checkGreenColor),
    checkAmberColor: sanitizeColor(s.checkAmberColor, d.checkAmberColor),
    showLevelBadge: s.showLevelBadge !== false,
    showCertificateBadge: s.showCertificateBadge !== false,
    showRating: s.showRating !== false,
    showDuration: s.showDuration !== false,
    showInstructor: s.showInstructor !== false,
    showFullPageLink: Boolean(s.showFullPageLink),
    fullPageLinkLabel: sanitizeStr(s.fullPageLinkLabel, d.fullPageLinkLabel, 60),
    showSyllabusPdfLink: Boolean(s.showSyllabusPdfLink),
    defaultAboutHeading: sanitizeStr(s.defaultAboutHeading, d.defaultAboutHeading, 80),
    defaultLearnHeading: sanitizeStr(s.defaultLearnHeading, d.defaultLearnHeading, 80),
    defaultTopicsHeading: sanitizeStr(s.defaultTopicsHeading, d.defaultTopicsHeading, 80),
    defaultIncludedHeading: sanitizeStr(s.defaultIncludedHeading, d.defaultIncludedHeading, 80),
    showAboutSection: s.showAboutSection !== false,
    showLearnSection: s.showLearnSection !== false,
    showTopicsSection: s.showTopicsSection !== false,
    showIncludedSection: s.showIncludedSection !== false,
  };
}

export function sanitizePopupSections(raw?: CoursePopupSection[] | null): CoursePopupSection[] {
  if (!Array.isArray(raw)) return [];
  const out: CoursePopupSection[] = [];
  for (let i = 0; i < raw.length && out.length < 20; i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const heading = typeof item.heading === 'string' ? item.heading.trim().slice(0, 120) : '';
    if (!heading) continue;
    const style: CoursePopupSectionStyle = VALID_STYLES.has(item.style)
      ? item.style
      : 'check_green';
    const icon: CoursePopupSectionIcon =
      item.icon && VALID_ICONS.has(item.icon) ? item.icon : 'list';
    const id =
      typeof item.id === 'string' && item.id.trim()
        ? item.id.trim().slice(0, 64)
        : `sec_${Date.now()}_${i}`;
    const body = typeof item.body === 'string' ? item.body.trim().slice(0, 4000) : '';
    const items = Array.isArray(item.items)
      ? item.items
          .filter((x): x is string => typeof x === 'string')
          .map((x) => x.trim().slice(0, 300))
          .filter(Boolean)
          .slice(0, 40)
      : [];
    const placement: CoursePopupSection['placement'] =
      item.placement === 'popup' || item.placement === 'page' ? item.placement : 'both';
    const accentColor = sanitizeOptColor(item.accentColor);
    const fontFamily = sanitizeOptFont(item.fontFamily);
    const fontWeight = sanitizeOptWeight(item.fontWeight);
    const headingSizePx = sanitizeOptNum(item.headingSizePx, 12, 42);
    const bodySizePx = sanitizeOptNum(item.bodySizePx, 11, 24);
    const headingColor = sanitizeOptColor(item.headingColor);
    const textColor = sanitizeOptColor(item.textColor);
    const bgColor = sanitizeOptColor(item.bgColor);
    const borderColor = sanitizeOptColor(item.borderColor);
    const borderRadiusPx = sanitizeOptNum(item.borderRadiusPx, 0, 28);

    out.push({
      id,
      heading,
      icon,
      style,
      body,
      items,
      enabled: item.enabled !== false,
      placement,
      ...(accentColor ? { accentColor } : {}),
      ...(fontFamily ? { fontFamily } : {}),
      ...(fontWeight ? { fontWeight } : {}),
      ...(headingSizePx !== undefined ? { headingSizePx } : {}),
      ...(bodySizePx !== undefined ? { bodySizePx } : {}),
      ...(headingColor ? { headingColor } : {}),
      ...(textColor ? { textColor } : {}),
      ...(bgColor ? { bgColor } : {}),
      ...(borderColor ? { borderColor } : {}),
      ...(borderRadiusPx !== undefined ? { borderRadiusPx } : {}),
    });
  }
  return out;
}

const VALID_SECTION_KEYS: CourseBuiltInSectionKey[] = [
  'description',
  'objectives',
  'requirements',
  'audience',
  'included',
  'topics',
  'faqs',
];

function sanitizeCourseSectionStyle(raw?: CourseSectionStyle | null): CourseSectionStyle | null {
  if (!raw || typeof raw !== 'object') return null;
  const out: CourseSectionStyle = {};
  if (typeof raw.heading === 'string' && raw.heading.trim()) {
    out.heading = raw.heading.trim().slice(0, 120);
  }
  if (typeof raw.visible === 'boolean') out.visible = raw.visible;
  if (raw.bulletStyle && VALID_STYLES.has(raw.bulletStyle)) out.bulletStyle = raw.bulletStyle;
  if (raw.icon && VALID_ICONS.has(raw.icon)) out.icon = raw.icon;
  const ff = sanitizeOptFont(raw.fontFamily);
  if (ff) out.fontFamily = ff;
  const fw = sanitizeOptWeight(raw.fontWeight);
  if (fw) out.fontWeight = fw;
  const hs = sanitizeOptNum(raw.headingSizePx, 12, 44);
  if (hs !== undefined) out.headingSizePx = hs;
  const bs = sanitizeOptNum(raw.bodySizePx, 11, 24);
  if (bs !== undefined) out.bodySizePx = bs;
  const hc = sanitizeOptColor(raw.headingColor);
  if (hc) out.headingColor = hc;
  const tc = sanitizeOptColor(raw.textColor);
  if (tc) out.textColor = tc;
  const bc = sanitizeOptColor(raw.bulletColor);
  if (bc) out.bulletColor = bc;
  const bg = sanitizeOptColor(raw.bgColor);
  if (bg) out.bgColor = bg;
  const brd = sanitizeOptColor(raw.borderColor);
  if (brd) out.borderColor = brd;
  return Object.keys(out).length > 0 ? out : null;
}

export function sanitizeCourseStyleConfig(raw?: CourseStyleConfig | null): CourseStyleConfig | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const out: CourseStyleConfig = {};

  const tf = sanitizeOptFont(raw.titleFontFamily);
  if (tf) out.titleFontFamily = tf;
  const tc = sanitizeOptColor(raw.titleColor);
  if (tc) out.titleColor = tc;
  const ts = sanitizeOptNum(raw.titleSizePx, 14, 52);
  if (ts !== undefined) out.titleSizePx = ts;
  const tw = sanitizeOptWeight(raw.titleWeight);
  if (tw) out.titleWeight = tw;

  const subc = sanitizeOptColor(raw.subtitleColor);
  if (subc) out.subtitleColor = subc;
  const sdc = sanitizeOptColor(raw.shortDescColor);
  if (sdc) out.shortDescColor = sdc;
  const bf = sanitizeOptFont(raw.bodyFontFamily);
  if (bf) out.bodyFontFamily = bf;
  const bc = sanitizeOptColor(raw.bodyColor);
  if (bc) out.bodyColor = bc;

  const pc = sanitizeOptColor(raw.priceColor);
  if (pc) out.priceColor = pc;
  const dbc = sanitizeOptColor(raw.discountBadgeColor);
  if (dbc) out.discountBadgeColor = dbc;
  const pbb = sanitizeOptColor(raw.primaryBtnBg);
  if (pbb) out.primaryBtnBg = pbb;
  const pbt = sanitizeOptColor(raw.primaryBtnText);
  if (pbt) out.primaryBtnText = pbt;
  if (typeof raw.primaryBtnLabel === 'string' && raw.primaryBtnLabel.trim()) {
    out.primaryBtnLabel = raw.primaryBtnLabel.trim().slice(0, 40);
  }

  const cbg = sanitizeOptColor(raw.cardBgColor);
  if (cbg) out.cardBgColor = cbg;
  const cbrd = sanitizeOptColor(raw.cardBorderColor);
  if (cbrd) out.cardBorderColor = cbrd;
  const hbg = sanitizeOptColor(raw.heroBgColor);
  if (hbg) out.heroBgColor = hbg;

  if (raw.sections && typeof raw.sections === 'object') {
    const cleanSections: Partial<Record<CourseBuiltInSectionKey, CourseSectionStyle>> = {};
    for (const key of VALID_SECTION_KEYS) {
      const cleaned = sanitizeCourseSectionStyle(raw.sections[key]);
      if (cleaned) cleanSections[key] = cleaned;
    }
    if (Object.keys(cleanSections).length > 0) {
      out.sections = cleanSections;
    }
  }

  if (Array.isArray(raw.customHighlights)) {
    const cleanHighlights: CourseHighlightItem[] = [];
    for (let i = 0; i < raw.customHighlights.length && cleanHighlights.length < 12; i++) {
      const h = raw.customHighlights[i];
      if (!h || typeof h !== 'object') continue;
      const label = typeof h.label === 'string' ? h.label.trim().slice(0, 60) : '';
      const value = typeof h.value === 'string' ? h.value.trim().slice(0, 120) : '';
      if (!label && !value) continue;
      const color = sanitizeOptColor(h.color);
      cleanHighlights.push({
        id: typeof h.id === 'string' && h.id.trim() ? h.id.trim().slice(0, 48) : `hl_${i}`,
        label: label || 'Highlight',
        value,
        ...(color ? { color } : {}),
      });
    }
    if (cleanHighlights.length > 0) out.customHighlights = cleanHighlights;
  }

  return Object.keys(out).length > 0 ? out : undefined;
}

export function buildDefaultCoursePopupSections(
  course: Partial<Course>,
  cfg: Required<CourseQuickViewConfig> = DEFAULT_COURSE_QUICK_VIEW_CONFIG
): CoursePopupSection[] {
  const sections: CoursePopupSection[] = [];

  if (cfg.showAboutSection) {
    sections.push({
      id: 'about',
      heading: cfg.defaultAboutHeading,
      icon: 'book',
      style: 'paragraph',
      body: (course.description || course.shortDescription || '').trim(),
      items: [],
      enabled: true,
    });
  }

  if (cfg.showLearnSection) {
    const learnItems =
      course.learningObjectives && course.learningObjectives.length > 0
        ? course.learningObjectives.filter((x) => x.trim())
        : [
            'Master core concepts with structured faculty guidance',
            'Solve practice questions with accuracy and speed',
            'Build exam and career readiness through mock tests',
          ];
    sections.push({
      id: 'learn',
      heading: cfg.defaultLearnHeading,
      icon: 'graduation',
      style: 'check_green',
      body: '',
      items: learnItems,
      enabled: true,
    });
  }

  if (cfg.showTopicsSection) {
    const topicsItems =
      course.topicsCovered && course.topicsCovered.length > 0
        ? course.topicsCovered.filter((x) => x.trim())
        : course.tags && course.tags.length > 0
        ? course.tags.filter((x) => x.trim())
        : [];
    sections.push({
      id: 'topics',
      heading: cfg.defaultTopicsHeading,
      icon: 'list',
      style: 'chevron_accent',
      body: '',
      items: topicsItems,
      enabled: true,
    });
  }

  if (cfg.showIncludedSection) {
    const incItems =
      course.whatsIncluded && course.whatsIncluded.length > 0
        ? [...course.whatsIncluded.filter((x) => x.trim())]
        : ['On-demand HD video lectures', 'Downloadable PDF notes & mock tests'];
    if (
      course.certificateEnabled &&
      !incItems.some((i) => i.toLowerCase().includes('certificate'))
    ) {
      incItems.push('Certificate of Completion');
    }
    sections.push({
      id: 'included',
      heading: cfg.defaultIncludedHeading,
      icon: 'gift',
      style: 'check_amber',
      body: '',
      items: incItems,
      enabled: true,
    });
  }

  return sections;
}

export function resolveEffectivePopupSections(
  course: Course,
  cfg: Required<CourseQuickViewConfig>,
  target: 'popup' | 'page' = 'popup'
): CoursePopupSection[] {
  const custom = sanitizePopupSections(course.popupSections);
  if (custom.length > 0) {
    return custom.filter((s) => {
      if (s.enabled === false) return false;
      const p = s.placement || 'both';
      if (target === 'popup' && p === 'page') return false;
      if (target === 'page' && p === 'popup') return false;
      if (s.style === 'paragraph') return Boolean((s.body || '').trim());
      return Boolean(s.items && s.items.length > 0);
    });
  }
  if (target === 'page') return [];
  const cs = course.courseStyle?.sections;
  return buildDefaultCoursePopupSections(course, cfg)
    .map((sec) => {
      const mapKey =
        sec.id === 'about'
          ? 'description'
          : sec.id === 'learn'
          ? 'objectives'
          : sec.id === 'topics'
          ? 'topics'
          : sec.id === 'included'
          ? 'included'
          : undefined;
      const override = mapKey ? cs?.[mapKey] : undefined;
      if (!override) return sec;
      return {
        ...sec,
        heading: override.heading || sec.heading,
        icon: override.icon || sec.icon,
        style: override.bulletStyle || sec.style,
        enabled: override.visible !== false,
        accentColor: override.bulletColor || sec.accentColor,
        fontFamily: override.fontFamily,
        fontWeight: override.fontWeight,
        headingSizePx: override.headingSizePx,
        bodySizePx: override.bodySizePx,
        headingColor: override.headingColor,
        textColor: override.textColor,
        bgColor: override.bgColor,
        borderColor: override.borderColor,
      };
    })
    .filter((s) => {
      if (s.enabled === false) return false;
      if (s.style === 'paragraph') return Boolean((s.body || '').trim());
      return Boolean(s.items && s.items.length > 0);
    });
}

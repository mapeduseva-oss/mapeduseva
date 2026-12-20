import { GENERATED_ASSETS } from '../data/demoSeedData';
import type {
  AboutFeatureIconKey,
  AboutPricingPlan,
  AboutPricingSectionConfig,
  AboutSectionsConfig,
  AboutSpotlightConfig,
  AboutSpotlightFeature,
  AboutTeamSectionConfig,
  WebsiteSettings,
} from '../types/academy';

export const ABOUT_FEATURE_ICON_OPTIONS: Array<{ value: AboutFeatureIconKey; label: string }> = [
  { value: 'book', label: 'Book / Catalog' },
  { value: 'monitor', label: 'Interactive Learning' },
  { value: 'award', label: 'Certification / Award' },
  { value: 'users', label: 'Community / Support' },
  { value: 'graduation', label: 'Graduation Cap' },
  { value: 'shield', label: 'Shield / Trust' },
  { value: 'sparkles', label: 'Sparkles / Highlights' },
  { value: 'clock', label: 'Flexible Schedule' },
  { value: 'target', label: 'Goal / Outcomes' },
  { value: 'check', label: 'Checkmark' },
];

const SAFE_COLOR_RE = /^(#[0-9a-fA-F]{3,8}|rgb\([\d\s.,%]+\)|rgba\([\d\s.,%]+\))$/;

export function sanitizeHexOrColor(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  return SAFE_COLOR_RE.test(trimmed) ? trimmed : fallback;
}

export function isSafeMediaUrl(raw?: string | null): boolean {
  if (!raw || typeof raw !== 'string') return false;
  const v = raw.trim();
  if (!v) return false;
  if (v.startsWith('/')) return !v.startsWith('//');
  if (v.startsWith('data:image/')) return true;
  try {
    const parsed = new URL(v);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeHref(raw?: string | null): boolean {
  if (!raw || typeof raw !== 'string') return false;
  const v = raw.trim();
  if (!v) return false;
  if (v.startsWith('/')) return !v.startsWith('//');
  if (v.startsWith('#') || v.startsWith('mailto:') || v.startsWith('tel:')) return true;
  try {
    const parsed = new URL(v);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function makeAboutRowId(prefix = 'ab'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

const ALLOWED_ICONS = new Set<AboutFeatureIconKey>([
  'book',
  'monitor',
  'award',
  'users',
  'graduation',
  'shield',
  'sparkles',
  'clock',
  'target',
  'check',
]);

export function getDefaultAboutSections(
  settings?: Partial<Pick<WebsiteSettings, 'siteName'>> | null
): Required<{
  platformSpotlight: Required<AboutSpotlightConfig>;
  pricingSection: Required<AboutPricingSectionConfig>;
  teamSection: Required<AboutTeamSectionConfig>;
}> {
  const siteName = settings?.siteName?.trim() || "Professional's Academy";

  return {
    platformSpotlight: {
      enabled: true,
      imageUrl: GENERATED_ASSETS.hero,
      imageAlt: `Learners collaborating with ${siteName}`,
      imagePosition: 'left',
      imageAspectRatio: '1/1',
      imageFit: 'cover',
      imageRadiusPx: 14,
      heading: 'The Best Online Learning Platform for Your Success',
      subheading: `Building Worlds of Knowledge for Students with ${siteName}`,
      body: `At ${siteName}, we believe that education is the most powerful tool for transformation. Founded with a vision to make quality education accessible to everyone, we have grown into a trusted platform that empowers learners.\n\nOur comprehensive course catalog, expert instructors, and interactive learning environment are designed to help you achieve your personal and professional goals. Whether you are advancing your career, exploring a new field, or expanding your knowledge, ${siteName} is your trusted partner.`,
      features: [
        { id: 'feat_catalog', label: 'Course Catalog', icon: 'book' },
        { id: 'feat_interactive', label: 'Interactive Learning', icon: 'monitor' },
        { id: 'feat_cert', label: 'Certification', icon: 'award' },
        { id: 'feat_community', label: 'Community Support', icon: 'users' },
      ],
      ctaText: 'Explore Courses',
      ctaUrl: '/courses',
      accentColor: '#2F4AA0',
    },
    pricingSection: {
      enabled: true,
      heading: 'Select the Ideal Plan for Your Learning Journey',
      subtitle: '',
      showBillingToggle: true,
      monthlyLabel: 'Monthly',
      yearlyLabel: 'Yearly (Save 30%)',
      yearlyDiscountPercent: 30,
      accentColor: '#2F4AA0',
      plans: [
        {
          id: 'plan_basic',
          name: 'Basic Plan',
          monthlyPrice: 15999,
          yearlyPrice: 134392,
          monthlySuffix: '/Per Month',
          yearlySuffix: '/Per Year',
          recommended: false,
          badgeText: '',
          features: [
            'Access to select courses',
            'Limited community support',
            'Monthly progress reports',
            'Certificate of completion',
          ],
          ctaText: 'Choose Plan',
          ctaUrl: '/courses',
        },
        {
          id: 'plan_standard',
          name: 'Standard Plan',
          monthlyPrice: 29999,
          yearlyPrice: 251992,
          monthlySuffix: '/Per Month',
          yearlySuffix: '/Per Year',
          recommended: true,
          badgeText: 'Recommended',
          features: [
            'Access to all courses',
            'Priority support',
            'Weekly progress reports',
            'Certificate of completion',
          ],
          ctaText: 'Choose Plan',
          ctaUrl: '/courses',
        },
        {
          id: 'plan_premium',
          name: 'Premium Plan',
          monthlyPrice: 39999,
          yearlyPrice: 335992,
          monthlySuffix: '/Per Month',
          yearlySuffix: '/Per Year',
          recommended: false,
          badgeText: '',
          features: [
            'All courses and resources',
            'Priority support & response',
            'Weekly reports & feedback',
            'Certificate of completion',
          ],
          ctaText: 'Choose Plan',
          ctaUrl: '/courses',
        },
      ],
    },
    teamSection: {
      enabled: true,
      heading: 'Meet Our Team',
      subtitle: `The passionate people behind ${siteName}`,
      columns: 3,
      imageAspectRatio: '4/3',
      imageFit: 'cover',
      accentColor: '#2F4AA0',
    },
  };
}

function clampStr(raw: unknown, fallback: string, maxLen: number): string {
  if (typeof raw !== 'string') return fallback;
  return raw.slice(0, maxLen);
}

function clampNum(raw: unknown, fallback: number, min: number, max: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function resolveAboutSections(
  raw?: AboutSectionsConfig | null,
  settings?: Partial<Pick<WebsiteSettings, 'siteName'>> | null
) {
  const defaults = getDefaultAboutSections(settings);
  const srcSpot = raw?.platformSpotlight || {};
  const srcPrice = raw?.pricingSection || {};
  const srcTeam = raw?.teamSection || {};

  const features: AboutSpotlightFeature[] = Array.isArray(srcSpot.features)
    ? srcSpot.features
        .filter((f): f is AboutSpotlightFeature => Boolean(f && typeof f === 'object'))
        .slice(0, 8)
        .map((f, i) => ({
          id: clampStr(f.id, `feat_${i}`, 64) || `feat_${i}`,
          label: clampStr(f.label, '', 80).trim(),
          icon: ALLOWED_ICONS.has(f.icon as AboutFeatureIconKey)
            ? (f.icon as AboutFeatureIconKey)
            : 'book',
        }))
        .filter((f) => f.label)
    : defaults.platformSpotlight.features;

  const rawPlans = Array.isArray(srcPrice.plans) ? srcPrice.plans : defaults.pricingSection.plans;
  const discountPct = clampNum(
    srcPrice.yearlyDiscountPercent,
    defaults.pricingSection.yearlyDiscountPercent,
    0,
    90
  );

  const plans: AboutPricingPlan[] = rawPlans
    .filter((p): p is AboutPricingPlan => Boolean(p && typeof p === 'object'))
    .slice(0, 6)
    .map((p, i) => {
      const monthlyPrice = clampNum(p.monthlyPrice, 0, 0, 100000000);
      const computedYearly = Math.round(monthlyPrice * 12 * (1 - discountPct / 100));
      const yearlyPrice =
        p.yearlyPrice !== undefined && p.yearlyPrice !== null && Number.isFinite(Number(p.yearlyPrice))
          ? clampNum(p.yearlyPrice, computedYearly, 0, 1000000000)
          : computedYearly;
      return {
        id: clampStr(p.id, `plan_${i}`, 64) || `plan_${i}`,
        name: clampStr(p.name, `Plan ${i + 1}`, 80).trim() || `Plan ${i + 1}`,
        monthlyPrice,
        yearlyPrice,
        monthlySuffix: clampStr(p.monthlySuffix, '/Per Month', 40),
        yearlySuffix: clampStr(p.yearlySuffix, '/Per Year', 40),
        recommended: Boolean(p.recommended),
        badgeText: clampStr(p.badgeText, p.recommended ? 'Recommended' : '', 40),
        features: Array.isArray(p.features)
          ? p.features
              .map((line) => clampStr(line, '', 180).trim())
              .filter(Boolean)
              .slice(0, 12)
          : [],
        ctaText: clampStr(p.ctaText, 'Choose Plan', 60) || 'Choose Plan',
        ctaUrl: clampStr(p.ctaUrl, '/courses', 300).trim() || '/courses',
      };
    });

  return {
    platformSpotlight: {
      enabled: srcSpot.enabled !== false,
      imageUrl:
        typeof srcSpot.imageUrl === 'string'
          ? srcSpot.imageUrl.trim().slice(0, 400000)
          : defaults.platformSpotlight.imageUrl,
      imageAlt: clampStr(srcSpot.imageAlt, defaults.platformSpotlight.imageAlt, 200),
      imagePosition: (srcSpot.imagePosition === 'right' ? 'right' : 'left') as 'left' | 'right',
      imageAspectRatio: (['1/1', '4/3', '3/4', '16/10'].includes(srcSpot.imageAspectRatio || '')
        ? srcSpot.imageAspectRatio
        : defaults.platformSpotlight.imageAspectRatio) as '1/1' | '4/3' | '3/4' | '16/10',
      imageFit: (srcSpot.imageFit === 'contain' ? 'contain' : 'cover') as 'cover' | 'contain',
      imageRadiusPx: clampNum(srcSpot.imageRadiusPx, defaults.platformSpotlight.imageRadiusPx, 0, 48),
      heading: clampStr(srcSpot.heading, defaults.platformSpotlight.heading, 180),
      subheading: clampStr(srcSpot.subheading, defaults.platformSpotlight.subheading, 220),
      body: clampStr(srcSpot.body, defaults.platformSpotlight.body, 4000),
      features,
      ctaText: clampStr(srcSpot.ctaText, defaults.platformSpotlight.ctaText, 60),
      ctaUrl: clampStr(srcSpot.ctaUrl, defaults.platformSpotlight.ctaUrl, 300).trim() || '/courses',
      accentColor: sanitizeHexOrColor(srcSpot.accentColor, defaults.platformSpotlight.accentColor),
    },
    pricingSection: {
      enabled: srcPrice.enabled !== false,
      heading: clampStr(srcPrice.heading, defaults.pricingSection.heading, 180),
      subtitle: clampStr(srcPrice.subtitle, defaults.pricingSection.subtitle, 260),
      showBillingToggle: srcPrice.showBillingToggle !== false,
      monthlyLabel: clampStr(srcPrice.monthlyLabel, defaults.pricingSection.monthlyLabel, 50),
      yearlyLabel: clampStr(srcPrice.yearlyLabel, defaults.pricingSection.yearlyLabel, 60),
      yearlyDiscountPercent: discountPct,
      accentColor: sanitizeHexOrColor(srcPrice.accentColor, defaults.pricingSection.accentColor),
      plans,
    },
    teamSection: {
      enabled: srcTeam.enabled !== false,
      heading: clampStr(srcTeam.heading, defaults.teamSection.heading, 120),
      subtitle: clampStr(srcTeam.subtitle, defaults.teamSection.subtitle, 220),
      columns: ([2, 3, 4].includes(Number(srcTeam.columns))
        ? Number(srcTeam.columns)
        : 3) as 2 | 3 | 4,
      imageAspectRatio: (['1/1', '4/3', '4/5'].includes(srcTeam.imageAspectRatio || '')
        ? srcTeam.imageAspectRatio
        : defaults.teamSection.imageAspectRatio) as '1/1' | '4/3' | '4/5',
      imageFit: (srcTeam.imageFit === 'contain' ? 'contain' : 'cover') as 'cover' | 'contain',
      accentColor: sanitizeHexOrColor(srcTeam.accentColor, defaults.teamSection.accentColor),
    },
  };
}

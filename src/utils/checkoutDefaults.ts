import type { CheckoutPageConfig } from '../types/academy';

export const DEFAULT_CHECKOUT_TRUST_NOTES: string[] = [
  '7-day transparent refund policy & GST-compliant invoice',
  'QR-verified completion certificates included on eligible courses',
];

export const DEFAULT_CHECKOUT_PAGE_CONFIG: Required<CheckoutPageConfig> = {
  // Copy & Headings
  pageTitle: 'Your Shopping Cart',
  pageSubtitle: '',
  titleAlignment: 'center',
  titleFontSizePx: 36,
  titleColor: '#1F2937',
  summaryTitle: 'Order Summary',
  subtotalLabel: 'Subtotal:',
  discountLabel: 'Discount:',
  totalLabel: 'Total:',
  proceedButtonText: 'Proceed to Checkout',
  clearCartButtonText: 'Clear Cart',
  removeButtonText: 'Remove',
  fixedFeeCaption: 'Fixed fee',
  currencySymbol: '₹',
  billingHeaderTitle: 'Course Checkout — Billing & Gateway Selection',
  billingHeaderSubtitle:
    'Enter your billing information and choose a payment gateway to proceed to payment mode details.',
  payButtonPrefix: 'Proceed for Payment',
  emptyCartTitle: 'Your shopping cart is empty.',
  emptyCartSubtitle:
    'Explore structured courses, discounted multi-course bundles, and mentor tutorials to begin learning.',
  emptyPrimaryCtaText: 'Browse Courses',
  emptySecondaryCtaText: 'Explore Video Tutorials',

  // Layout & Dimensions
  layoutStyle: 'two_column',
  containerMaxWidthPx: 1152,
  pagePaddingY: 56,
  cardGapPx: 28,
  cardBorderRadiusPx: 16,
  cardPaddingPx: 28,
  cardShadow: 'soft',
  thumbnailWidthPx: 116,
  thumbnailHeightPx: 76,
  thumbnailRadiusPx: 12,
  buttonBorderRadiusPx: 8,

  // Colors & Background
  pageBgColor: '#F8FAFC',
  pageBgImageUrl: '',
  cardBgColor: '#FFFFFF',
  cardBorderColor: '#F1F5F9',
  dividerColor: '#F1F5F9',
  summaryBgColor: '#FFFFFF',
  summaryBorderColor: '#F1F5F9',
  textColor: '#1E293B',
  mutedTextColor: '#64748B',
  priceBoxBgColor: '#FFFFFF',
  priceBoxBorderColor: '#E2E8F0',
  priceTextColor: '#1D4ED8',
  removeButtonColor: '#F43F5E',
  primaryButtonBg: '#CFA82E',
  primaryButtonTextColor: '#FFFFFF',
  secondaryButtonBorderColor: '#CFA82E',
  secondaryButtonTextColor: '#B8921F',
  billingHeaderBgColor: '#0B1F3A',
  billingHeaderTextColor: '#FFFFFF',
  billingAccentColor: '#1D4ED8',
  trustBadgeColor: '#1D4ED8',

  // Visibility Toggles
  showThumbnails: true,
  showInstructor: true,
  showMetadata: true,
  showPriceBox: true,
  showPriceCaption: true,
  showRemoveButton: true,
  showClearCartButton: true,
  showDiscountRow: true,
  showCouponInCart: false,
  showTrustBadgesInCart: false,
  showProgressSteps: true,
  showSecurityBadge: true,
  showGstinOption: true,
  showGstBreakdown: true,
  showListSavings: true,

  // Promo / Notice Banner & Notes
  bannerEnabled: false,
  bannerText: '',
  bannerBgColor: '#FEF3C7',
  bannerTextColor: '#92400E',
  trustNotes: DEFAULT_CHECKOUT_TRUST_NOTES,
  customFooterNote: '',
};

export interface CheckoutThemePreset {
  id: string;
  label: string;
  description: string;
  swatch: string;
  patch: Partial<CheckoutPageConfig>;
}

export const CHECKOUT_THEME_PRESETS: CheckoutThemePreset[] = [
  {
    id: 'reference_gold',
    label: 'Classic Gold',
    description: 'Clean white cards with warm gold CTA buttons',
    swatch: '#CFA82E',
    patch: {
      pageBgColor: '#F8FAFC',
      titleColor: '#1F2937',
      cardBgColor: '#FFFFFF',
      cardBorderColor: '#F1F5F9',
      dividerColor: '#F1F5F9',
      summaryBgColor: '#FFFFFF',
      summaryBorderColor: '#F1F5F9',
      textColor: '#1E293B',
      mutedTextColor: '#64748B',
      priceBoxBgColor: '#FFFFFF',
      priceBoxBorderColor: '#E2E8F0',
      priceTextColor: '#1D4ED8',
      removeButtonColor: '#F43F5E',
      primaryButtonBg: '#CFA82E',
      primaryButtonTextColor: '#FFFFFF',
      secondaryButtonBorderColor: '#CFA82E',
      secondaryButtonTextColor: '#B8921F',
      billingHeaderBgColor: '#0B1F3A',
      billingHeaderTextColor: '#FFFFFF',
      billingAccentColor: '#1D4ED8',
      trustBadgeColor: '#1D4ED8',
      cardShadow: 'soft',
    },
  },
  {
    id: 'academy_navy',
    label: 'Academy Navy',
    description: 'Institutional royal blue & crisp slate borders',
    swatch: '#1D4ED8',
    patch: {
      pageBgColor: '#F1F5F9',
      titleColor: '#0B1F3A',
      cardBgColor: '#FFFFFF',
      cardBorderColor: '#E2E8F0',
      dividerColor: '#E2E8F0',
      summaryBgColor: '#FFFFFF',
      summaryBorderColor: '#CBD5E1',
      textColor: '#0B1F3A',
      mutedTextColor: '#475569',
      priceBoxBgColor: '#F8FAFC',
      priceBoxBorderColor: '#CBD5E1',
      priceTextColor: '#0B1F3A',
      removeButtonColor: '#DC2626',
      primaryButtonBg: '#1D4ED8',
      primaryButtonTextColor: '#FFFFFF',
      secondaryButtonBorderColor: '#0B1F3A',
      secondaryButtonTextColor: '#0B1F3A',
      billingHeaderBgColor: '#0B1F3A',
      billingHeaderTextColor: '#FFFFFF',
      billingAccentColor: '#1D4ED8',
      trustBadgeColor: '#1D4ED8',
      cardShadow: 'medium',
    },
  },
  {
    id: 'emerald_clean',
    label: 'Emerald Clean',
    description: 'Fresh minimal layout with emerald accents',
    swatch: '#059669',
    patch: {
      pageBgColor: '#F4FBF8',
      titleColor: '#064E3B',
      cardBgColor: '#FFFFFF',
      cardBorderColor: '#D1FAE5',
      dividerColor: '#E2E8F0',
      summaryBgColor: '#FFFFFF',
      summaryBorderColor: '#A7F3D0',
      textColor: '#0F172A',
      mutedTextColor: '#475569',
      priceBoxBgColor: '#ECFDF5',
      priceBoxBorderColor: '#A7F3D0',
      priceTextColor: '#047857',
      removeButtonColor: '#E11D48',
      primaryButtonBg: '#059669',
      primaryButtonTextColor: '#FFFFFF',
      secondaryButtonBorderColor: '#059669',
      secondaryButtonTextColor: '#047857',
      billingHeaderBgColor: '#064E3B',
      billingHeaderTextColor: '#FFFFFF',
      billingAccentColor: '#059669',
      trustBadgeColor: '#059669',
      cardShadow: 'soft',
    },
  },
  {
    id: 'dark_luxe',
    label: 'Dark Luxe',
    description: 'Deep navy slate surface with bright gold controls',
    swatch: '#0F172A',
    patch: {
      pageBgColor: '#0B1120',
      titleColor: '#F8FAFC',
      cardBgColor: '#111827',
      cardBorderColor: '#334155',
      dividerColor: '#1E293B',
      summaryBgColor: '#111827',
      summaryBorderColor: '#4B390B',
      textColor: '#F1F5F9',
      mutedTextColor: '#94A3B8',
      priceBoxBgColor: '#0F172A',
      priceBoxBorderColor: '#4B390B',
      priceTextColor: '#ECC440',
      removeButtonColor: '#FB7185',
      primaryButtonBg: '#ECC440',
      primaryButtonTextColor: '#0B1120',
      secondaryButtonBorderColor: '#ECC440',
      secondaryButtonTextColor: '#ECC440',
      billingHeaderBgColor: '#020617',
      billingHeaderTextColor: '#FFFFFF',
      billingAccentColor: '#ECC440',
      trustBadgeColor: '#ECC440',
      cardShadow: 'strong',
    },
  },
];

const asStr = (val: unknown, fallback: string, maxLen = 400): string =>
  typeof val === 'string' ? val.slice(0, maxLen) : fallback;

const asNum = (val: unknown, fallback: number, min: number, max: number): number =>
  typeof val === 'number' && Number.isFinite(val) ? Math.min(max, Math.max(min, val)) : fallback;

export function sanitizeHexOrFallback(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(trimmed)) return trimmed;
  if (/^rgba?\([\d\s.,%]+\)$/i.test(trimmed)) return trimmed;
  return fallback;
}

export function resolveCheckoutPageConfig(
  raw?: CheckoutPageConfig | null
): Required<CheckoutPageConfig> {
  const cfg = raw && typeof raw === 'object' ? raw : {};
  const d = DEFAULT_CHECKOUT_PAGE_CONFIG;

  const allowedAlign = new Set(['left', 'center', 'right']);
  const allowedLayout = new Set(['two_column', 'reversed', 'stacked']);
  const allowedShadow = new Set(['none', 'soft', 'medium', 'strong']);

  return {
    pageTitle: asStr(cfg.pageTitle, d.pageTitle, 140),
    pageSubtitle: asStr(cfg.pageSubtitle, d.pageSubtitle, 300),
    titleAlignment: allowedAlign.has(String(cfg.titleAlignment))
      ? (cfg.titleAlignment as Required<CheckoutPageConfig>['titleAlignment'])
      : d.titleAlignment,
    titleFontSizePx: asNum(cfg.titleFontSizePx, d.titleFontSizePx, 22, 56),
    titleColor: sanitizeHexOrFallback(cfg.titleColor, d.titleColor),
    summaryTitle: asStr(cfg.summaryTitle, d.summaryTitle, 120),
    subtotalLabel: asStr(cfg.subtotalLabel, d.subtotalLabel, 60),
    discountLabel: asStr(cfg.discountLabel, d.discountLabel, 60),
    totalLabel: asStr(cfg.totalLabel, d.totalLabel, 60),
    proceedButtonText: asStr(cfg.proceedButtonText, d.proceedButtonText, 80),
    clearCartButtonText: asStr(cfg.clearCartButtonText, d.clearCartButtonText, 80),
    removeButtonText: asStr(cfg.removeButtonText, d.removeButtonText, 40),
    fixedFeeCaption: asStr(cfg.fixedFeeCaption, d.fixedFeeCaption, 60),
    currencySymbol: asStr(cfg.currencySymbol, d.currencySymbol, 8) || '₹',
    billingHeaderTitle: asStr(cfg.billingHeaderTitle, d.billingHeaderTitle, 160),
    billingHeaderSubtitle: asStr(cfg.billingHeaderSubtitle, d.billingHeaderSubtitle, 300),
    payButtonPrefix: asStr(cfg.payButtonPrefix, d.payButtonPrefix, 80),
    emptyCartTitle: asStr(cfg.emptyCartTitle, d.emptyCartTitle, 140),
    emptyCartSubtitle: asStr(cfg.emptyCartSubtitle, d.emptyCartSubtitle, 300),
    emptyPrimaryCtaText: asStr(cfg.emptyPrimaryCtaText, d.emptyPrimaryCtaText, 60),
    emptySecondaryCtaText: asStr(cfg.emptySecondaryCtaText, d.emptySecondaryCtaText, 60),

    layoutStyle: allowedLayout.has(String(cfg.layoutStyle))
      ? (cfg.layoutStyle as Required<CheckoutPageConfig>['layoutStyle'])
      : d.layoutStyle,
    containerMaxWidthPx: asNum(cfg.containerMaxWidthPx, d.containerMaxWidthPx, 780, 1480),
    pagePaddingY: asNum(cfg.pagePaddingY, d.pagePaddingY, 16, 112),
    cardGapPx: asNum(cfg.cardGapPx, d.cardGapPx, 12, 56),
    cardBorderRadiusPx: asNum(cfg.cardBorderRadiusPx, d.cardBorderRadiusPx, 0, 36),
    cardPaddingPx: asNum(cfg.cardPaddingPx, d.cardPaddingPx, 12, 48),
    cardShadow: allowedShadow.has(String(cfg.cardShadow))
      ? (cfg.cardShadow as Required<CheckoutPageConfig>['cardShadow'])
      : d.cardShadow,
    thumbnailWidthPx: asNum(cfg.thumbnailWidthPx, d.thumbnailWidthPx, 64, 220),
    thumbnailHeightPx: asNum(cfg.thumbnailHeightPx, d.thumbnailHeightPx, 48, 160),
    thumbnailRadiusPx: asNum(cfg.thumbnailRadiusPx, d.thumbnailRadiusPx, 0, 28),
    buttonBorderRadiusPx: asNum(cfg.buttonBorderRadiusPx, d.buttonBorderRadiusPx, 0, 32),

    pageBgColor: sanitizeHexOrFallback(cfg.pageBgColor, d.pageBgColor),
    pageBgImageUrl: asStr(cfg.pageBgImageUrl, d.pageBgImageUrl, 400000),
    cardBgColor: sanitizeHexOrFallback(cfg.cardBgColor, d.cardBgColor),
    cardBorderColor: sanitizeHexOrFallback(cfg.cardBorderColor, d.cardBorderColor),
    dividerColor: sanitizeHexOrFallback(cfg.dividerColor, d.dividerColor),
    summaryBgColor: sanitizeHexOrFallback(cfg.summaryBgColor, d.summaryBgColor),
    summaryBorderColor: sanitizeHexOrFallback(cfg.summaryBorderColor, d.summaryBorderColor),
    textColor: sanitizeHexOrFallback(cfg.textColor, d.textColor),
    mutedTextColor: sanitizeHexOrFallback(cfg.mutedTextColor, d.mutedTextColor),
    priceBoxBgColor: sanitizeHexOrFallback(cfg.priceBoxBgColor, d.priceBoxBgColor),
    priceBoxBorderColor: sanitizeHexOrFallback(cfg.priceBoxBorderColor, d.priceBoxBorderColor),
    priceTextColor: sanitizeHexOrFallback(cfg.priceTextColor, d.priceTextColor),
    removeButtonColor: sanitizeHexOrFallback(cfg.removeButtonColor, d.removeButtonColor),
    primaryButtonBg: sanitizeHexOrFallback(cfg.primaryButtonBg, d.primaryButtonBg),
    primaryButtonTextColor: sanitizeHexOrFallback(
      cfg.primaryButtonTextColor,
      d.primaryButtonTextColor
    ),
    secondaryButtonBorderColor: sanitizeHexOrFallback(
      cfg.secondaryButtonBorderColor,
      d.secondaryButtonBorderColor
    ),
    secondaryButtonTextColor: sanitizeHexOrFallback(
      cfg.secondaryButtonTextColor,
      d.secondaryButtonTextColor
    ),
    billingHeaderBgColor: sanitizeHexOrFallback(
      cfg.billingHeaderBgColor,
      d.billingHeaderBgColor
    ),
    billingHeaderTextColor: sanitizeHexOrFallback(
      cfg.billingHeaderTextColor,
      d.billingHeaderTextColor
    ),
    billingAccentColor: sanitizeHexOrFallback(cfg.billingAccentColor, d.billingAccentColor),
    trustBadgeColor: sanitizeHexOrFallback(cfg.trustBadgeColor, d.trustBadgeColor),

    showThumbnails: cfg.showThumbnails !== false,
    showInstructor: cfg.showInstructor !== false,
    showMetadata: cfg.showMetadata !== false,
    showPriceBox: cfg.showPriceBox !== false,
    showPriceCaption: cfg.showPriceCaption !== false,
    showRemoveButton: cfg.showRemoveButton !== false,
    showClearCartButton: cfg.showClearCartButton !== false,
    showDiscountRow: cfg.showDiscountRow !== false,
    showCouponInCart: Boolean(cfg.showCouponInCart),
    showTrustBadgesInCart: Boolean(cfg.showTrustBadgesInCart),
    showProgressSteps: cfg.showProgressSteps !== false,
    showSecurityBadge: cfg.showSecurityBadge !== false,
    showGstinOption: cfg.showGstinOption !== false,
    showGstBreakdown: cfg.showGstBreakdown !== false,
    showListSavings: cfg.showListSavings !== false,

    bannerEnabled: Boolean(cfg.bannerEnabled),
    bannerText: asStr(cfg.bannerText, d.bannerText, 240),
    bannerBgColor: sanitizeHexOrFallback(cfg.bannerBgColor, d.bannerBgColor),
    bannerTextColor: sanitizeHexOrFallback(cfg.bannerTextColor, d.bannerTextColor),
    trustNotes: Array.isArray(cfg.trustNotes)
      ? cfg.trustNotes
          .filter((item): item is string => typeof item === 'string')
          .map((s) => s.slice(0, 180))
          .slice(0, 8)
      : d.trustNotes,
    customFooterNote: asStr(cfg.customFooterNote, d.customFooterNote, 300),
  };
}

export function getCheckoutShadowCss(shadow: Required<CheckoutPageConfig>['cardShadow']): string {
  switch (shadow) {
    case 'none':
      return 'none';
    case 'medium':
      return '0 8px 28px rgba(15, 23, 42, 0.09)';
    case 'strong':
      return '0 14px 40px rgba(15, 23, 42, 0.16)';
    default:
      return '0 4px 20px rgba(15, 23, 42, 0.06)';
  }
}

export function isSafeBgImageUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//') && !trimmed.includes('\\');
  if (/^data:image\/(?:png|jpe?g|webp|gif|avif);base64,[A-Za-z0-9+/=\s]+$/i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

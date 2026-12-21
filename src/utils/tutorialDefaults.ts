import type {
  TutorialHeroConfig,
  TutorialItem,
  TutorialPriceCardConfig,
  TutorialPriceFeature,
  TutorialResource,
  TutorialSectionSettings,
  TutorialShareChannel,
  TutorialShareConfig,
} from '../types/academy';

export const DEFAULT_TUTORIAL_PRICE_FEATURES: TutorialPriceFeature[] = [
  { id: 'feat_lifetime', icon: 'infinity', text: 'Lifetime access' },
  { id: 'feat_certificate', icon: 'award', text: 'Certificate of completion' },
  { id: 'feat_devices', icon: 'smartphone', text: 'Access on mobile & desktop' },
  { id: 'feat_resources', icon: 'download', text: 'Downloadable resources' },
];

export const DEFAULT_TUTORIAL_HERO_CONFIG: Required<TutorialHeroConfig> = {
  backgroundImageUrl: '',
  backgroundColor: '#1E293B',
  overlayColor: '#0B1120',
  overlayOpacity: 68,
  titleFontSizePx: 36,
  titleColor: '#FFFFFF',
  metaColor: '#E2E8F0',
  categoryBadgeBg: '#DC2626',
  categoryBadgeColor: '#FFFFFF',
  tagBg: '#4E3A0D',
  tagColor: '#F5D061',
  tagBorderColor: '#9A781A',
  showBackButton: true,
  backButtonLabel: 'Back',
  showStatsInHero: true,
  showTagsInHero: true,
  bannerHeightPx: 360,
  bannerMaxWidthPx: 0,
  bannerPaddingY: 56,
  bannerBorderRadiusPx: 0,
  bannerAspectRatio: 'auto',
  backgroundImageFit: 'cover',
  backgroundImagePosition: 'center center',
  contentVerticalAlign: 'bottom',
};

export const DEFAULT_TUTORIAL_PRICE_CARD_CONFIG: Required<TutorialPriceCardConfig> = {
  enabled: true,
  subLabel: 'One-time access',
  customPriceText: '',
  backgroundColor: '#1F1704',
  borderColor: '#4B390B',
  priceColor: '#ECC440',
  textColor: '#F1F5F9',
  subLabelColor: '#94A3B8',
  accentColor: '#ECC440',
  buttonText: 'Enroll Now',
  buttonBg: '#ECC440',
  buttonTextColor: '#0B1120',
  buttonAction: 'enroll',
  buttonUrl: '',
  buttonEnabled: true,
  buttonDisabledMessage: '',
  showSecondaryCartButton: false,
  secondaryButtonText: 'Add to Cart',
  features: DEFAULT_TUTORIAL_PRICE_FEATURES,
};

export const DEFAULT_TUTORIAL_SHARE_CONFIG: Required<TutorialShareConfig> = {
  enabled: true,
  title: 'Share This Tutorial',
  channels: ['facebook', 'twitter', 'linkedin', 'whatsapp'],
};

export const DEFAULT_TUTORIAL_SECTION_SETTINGS: Required<TutorialSectionSettings> = {
  aboutEnabled: true,
  aboutTitle: 'About This Tutorial',
  learnEnabled: true,
  learnTitle: "What You'll Learn",
  prerequisitesEnabled: true,
  prerequisitesTitle: 'Prerequisites',
  resourcesEnabled: true,
  resourcesTitle: 'Resources & Tools',
  tagsCardEnabled: true,
  tagsCardTitle: 'Tags',
  mentorCardEnabled: true,
  mentorVerified: true,
  relatedEnabled: true,
  relatedTitlePrefix: 'More from',
  videoFooterLeft: '',
  videoFooterRightLabel: '',
  showOpenExternalLink: true,
};

export const ALL_SHARE_CHANNELS: Array<{
  id: TutorialShareChannel;
  label: string;
  color: string;
}> = [
  { id: 'facebook', label: 'Facebook', color: '#1877F2' },
  { id: 'twitter', label: 'Twitter / X', color: '#1DA1F2' },
  { id: 'linkedin', label: 'LinkedIn', color: '#0A66C2' },
  { id: 'whatsapp', label: 'WhatsApp', color: '#25D366' },
  { id: 'telegram', label: 'Telegram', color: '#229ED9' },
  { id: 'copy', label: 'Copy Link', color: '#475569' },
];

const asStr = (val: unknown, fallback: string): string =>
  typeof val === 'string' ? val : fallback;

const asNum = (val: unknown, fallback: number): number =>
  typeof val === 'number' && Number.isFinite(val) ? val : fallback;

export function resolveHeroConfig(
  tutorial: Pick<TutorialItem, 'heroConfig'>
): Required<TutorialHeroConfig> {
  const cfg = tutorial.heroConfig || {};
  return {
    ...DEFAULT_TUTORIAL_HERO_CONFIG,
    ...cfg,
    backgroundImageUrl: asStr(cfg.backgroundImageUrl, DEFAULT_TUTORIAL_HERO_CONFIG.backgroundImageUrl),
    backgroundColor: asStr(cfg.backgroundColor, DEFAULT_TUTORIAL_HERO_CONFIG.backgroundColor),
    overlayColor: asStr(cfg.overlayColor, DEFAULT_TUTORIAL_HERO_CONFIG.overlayColor),
    overlayOpacity: asNum(cfg.overlayOpacity, DEFAULT_TUTORIAL_HERO_CONFIG.overlayOpacity),
    titleFontSizePx: asNum(cfg.titleFontSizePx, DEFAULT_TUTORIAL_HERO_CONFIG.titleFontSizePx),
    titleColor: asStr(cfg.titleColor, DEFAULT_TUTORIAL_HERO_CONFIG.titleColor),
    metaColor: asStr(cfg.metaColor, DEFAULT_TUTORIAL_HERO_CONFIG.metaColor),
    categoryBadgeBg: asStr(cfg.categoryBadgeBg, DEFAULT_TUTORIAL_HERO_CONFIG.categoryBadgeBg),
    categoryBadgeColor: asStr(cfg.categoryBadgeColor, DEFAULT_TUTORIAL_HERO_CONFIG.categoryBadgeColor),
    tagBg: asStr(cfg.tagBg, DEFAULT_TUTORIAL_HERO_CONFIG.tagBg),
    tagColor: asStr(cfg.tagColor, DEFAULT_TUTORIAL_HERO_CONFIG.tagColor),
    tagBorderColor: asStr(cfg.tagBorderColor, DEFAULT_TUTORIAL_HERO_CONFIG.tagBorderColor),
    showBackButton: cfg.showBackButton !== false,
    backButtonLabel: asStr(cfg.backButtonLabel, DEFAULT_TUTORIAL_HERO_CONFIG.backButtonLabel),
    showStatsInHero: cfg.showStatsInHero !== false,
    showTagsInHero: cfg.showTagsInHero !== false,
    bannerHeightPx: asNum(cfg.bannerHeightPx, DEFAULT_TUTORIAL_HERO_CONFIG.bannerHeightPx),
    bannerMaxWidthPx: asNum(cfg.bannerMaxWidthPx, DEFAULT_TUTORIAL_HERO_CONFIG.bannerMaxWidthPx),
    bannerPaddingY: asNum(cfg.bannerPaddingY, DEFAULT_TUTORIAL_HERO_CONFIG.bannerPaddingY),
    bannerBorderRadiusPx: asNum(cfg.bannerBorderRadiusPx, DEFAULT_TUTORIAL_HERO_CONFIG.bannerBorderRadiusPx),
    backgroundImagePosition: asStr(
      cfg.backgroundImagePosition,
      DEFAULT_TUTORIAL_HERO_CONFIG.backgroundImagePosition
    ),
  };
}

export function resolvePriceCardConfig(
  tutorial: Pick<TutorialItem, 'priceCardConfig'>
): Required<TutorialPriceCardConfig> {
  const cfg = tutorial.priceCardConfig || {};
  return {
    ...DEFAULT_TUTORIAL_PRICE_CARD_CONFIG,
    ...cfg,
    enabled: cfg.enabled !== false,
    subLabel: asStr(cfg.subLabel, DEFAULT_TUTORIAL_PRICE_CARD_CONFIG.subLabel),
    customPriceText: asStr(cfg.customPriceText, DEFAULT_TUTORIAL_PRICE_CARD_CONFIG.customPriceText),
    backgroundColor: asStr(cfg.backgroundColor, DEFAULT_TUTORIAL_PRICE_CARD_CONFIG.backgroundColor),
    borderColor: asStr(cfg.borderColor, DEFAULT_TUTORIAL_PRICE_CARD_CONFIG.borderColor),
    priceColor: asStr(cfg.priceColor, DEFAULT_TUTORIAL_PRICE_CARD_CONFIG.priceColor),
    textColor: asStr(cfg.textColor, DEFAULT_TUTORIAL_PRICE_CARD_CONFIG.textColor),
    subLabelColor: asStr(cfg.subLabelColor, DEFAULT_TUTORIAL_PRICE_CARD_CONFIG.subLabelColor),
    accentColor: asStr(cfg.accentColor, DEFAULT_TUTORIAL_PRICE_CARD_CONFIG.accentColor),
    buttonText: asStr(cfg.buttonText, DEFAULT_TUTORIAL_PRICE_CARD_CONFIG.buttonText),
    buttonBg: asStr(cfg.buttonBg, DEFAULT_TUTORIAL_PRICE_CARD_CONFIG.buttonBg),
    buttonTextColor: asStr(cfg.buttonTextColor, DEFAULT_TUTORIAL_PRICE_CARD_CONFIG.buttonTextColor),
    buttonUrl: asStr(cfg.buttonUrl, DEFAULT_TUTORIAL_PRICE_CARD_CONFIG.buttonUrl),
    buttonEnabled: cfg.buttonEnabled !== false,
    buttonDisabledMessage: asStr(
      cfg.buttonDisabledMessage,
      DEFAULT_TUTORIAL_PRICE_CARD_CONFIG.buttonDisabledMessage
    ),
    showSecondaryCartButton: Boolean(cfg.showSecondaryCartButton),
    secondaryButtonText: asStr(
      cfg.secondaryButtonText,
      DEFAULT_TUTORIAL_PRICE_CARD_CONFIG.secondaryButtonText
    ),
    features: Array.isArray(cfg.features) ? cfg.features : DEFAULT_TUTORIAL_PRICE_FEATURES,
  };
}

export function resolveShareConfig(
  tutorial: Pick<TutorialItem, 'shareConfig'>
): Required<TutorialShareConfig> {
  const cfg = tutorial.shareConfig || {};
  return {
    ...DEFAULT_TUTORIAL_SHARE_CONFIG,
    ...cfg,
    enabled: cfg.enabled !== false,
    title: asStr(cfg.title, DEFAULT_TUTORIAL_SHARE_CONFIG.title),
    channels: Array.isArray(cfg.channels)
      ? cfg.channels
      : DEFAULT_TUTORIAL_SHARE_CONFIG.channels,
  };
}

export function resolveSectionSettings(
  tutorial: Pick<TutorialItem, 'sectionSettings'>
): Required<TutorialSectionSettings> {
  const cfg = tutorial.sectionSettings || {};
  return {
    ...DEFAULT_TUTORIAL_SECTION_SETTINGS,
    ...cfg,
    aboutEnabled: cfg.aboutEnabled !== false,
    aboutTitle: asStr(cfg.aboutTitle, DEFAULT_TUTORIAL_SECTION_SETTINGS.aboutTitle),
    learnEnabled: cfg.learnEnabled !== false,
    learnTitle: asStr(cfg.learnTitle, DEFAULT_TUTORIAL_SECTION_SETTINGS.learnTitle),
    prerequisitesEnabled: cfg.prerequisitesEnabled !== false,
    prerequisitesTitle: asStr(
      cfg.prerequisitesTitle,
      DEFAULT_TUTORIAL_SECTION_SETTINGS.prerequisitesTitle
    ),
    resourcesEnabled: cfg.resourcesEnabled !== false,
    resourcesTitle: asStr(cfg.resourcesTitle, DEFAULT_TUTORIAL_SECTION_SETTINGS.resourcesTitle),
    tagsCardEnabled: cfg.tagsCardEnabled !== false,
    tagsCardTitle: asStr(cfg.tagsCardTitle, DEFAULT_TUTORIAL_SECTION_SETTINGS.tagsCardTitle),
    mentorCardEnabled: cfg.mentorCardEnabled !== false,
    mentorVerified: cfg.mentorVerified !== false,
    relatedEnabled: cfg.relatedEnabled !== false,
    relatedTitlePrefix: asStr(
      cfg.relatedTitlePrefix,
      DEFAULT_TUTORIAL_SECTION_SETTINGS.relatedTitlePrefix
    ),
    videoFooterLeft: asStr(cfg.videoFooterLeft, DEFAULT_TUTORIAL_SECTION_SETTINGS.videoFooterLeft),
    videoFooterRightLabel: asStr(
      cfg.videoFooterRightLabel,
      DEFAULT_TUTORIAL_SECTION_SETTINGS.videoFooterRightLabel
    ),
    showOpenExternalLink: cfg.showOpenExternalLink !== false,
  };
}

export function getResourceDisplaySubtitle(res: TutorialResource): string {
  if (res.subtitle && res.subtitle.trim()) return res.subtitle.trim();
  switch (res.type) {
    case 'documentation':
      return 'Documentation';
    case 'tool':
      return 'Tool';
    case 'github':
      return 'Code Repository';
    case 'pdf':
      return 'PDF Resource';
    case 'article':
      return 'Article';
    case 'template':
      return 'Template';
    case 'video':
      return 'Video';
    case 'link':
      return 'External Link';
    default:
      return 'Resource';
  }
}

export function hexToRgba(hex: string | undefined, opacityPercent: number): string {
  const fallback = 'rgba(11, 17, 32, 0.7)';
  if (!hex) return fallback;
  const clean = hex.trim();
  if (clean.startsWith('rgba(') || clean.startsWith('rgb(')) return clean;
  const stripped = clean.replace('#', '');
  const full =
    stripped.length === 3
      ? stripped
          .split('')
          .map((c) => c + c)
          .join('')
      : stripped;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return fallback;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const alpha = Math.max(0, Math.min(1, opacityPercent / 100));
  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(2)})`;
}

export function getSafeColor(value: string | undefined, fallback: string): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(trimmed)) return trimmed;
  if (/^rgba?\([\d\s.,%]+\)$/i.test(trimmed)) return trimmed;
  return fallback;
}

export function toHexInputColor(value: string | undefined, fallback: string): string {
  const trimmed = (value || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed;
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    return (
      '#' +
      trimmed
        .slice(1)
        .split('')
        .map((c) => c + c)
        .join('')
    );
  }
  return fallback;
}

export function isSafeHttpUrl(url: string | undefined): boolean {
  if (!url) return false;
  const trimmed = url.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//') && !trimmed.includes('\\');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function makeSimpleId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

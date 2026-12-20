import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { DEFAULT_WEBSITE_SETTINGS, resolveAssetPath } from '../data/demoSeedData';
import { getWebsiteSettings } from '../services/firestoreService';
import {
  DEFAULT_NUMBER_FORMATTING,
  setGlobalNumberFormatConfig,
} from '../utils/numberFormat';
import { resolveShowcaseConfig } from '../utils/showcaseUtils';
import { resolveCheckoutPageConfig } from '../utils/checkoutDefaults';
import type {
  CheckoutPageConfig,
  NumberFormattingConfig,
  ShowcaseManagerConfig,
  SocialPlatformItem,
  SocialPlatformType,
  WebsiteDesignSettings,
  WebsiteSettings,
} from '../types/academy';

function normalizeSocialPlatforms(
  remote: Partial<WebsiteSettings>
): SocialPlatformItem[] {
  if (Array.isArray(remote.socialPlatforms)) {
    return remote.socialPlatforms
      .filter((item) => item && typeof item === 'object')
      .map((item, idx) => ({
        id: typeof item.id === 'string' && item.id.trim() ? item.id : `soc-${idx}`,
        platform: (item.platform || 'other') as SocialPlatformType,
        label: typeof item.label === 'string' && item.label.trim() ? item.label.trim() : 'Social Link',
        url: typeof item.url === 'string' ? item.url.trim() : '',
        enabled: item.enabled !== false,
      }));
  }

  if (remote.socialLinks && typeof remote.socialLinks === 'object') {
    const legacyMap: Array<{ key: keyof WebsiteSettings['socialLinks']; platform: SocialPlatformType; label: string }> = [
      { key: 'youtube', platform: 'youtube', label: 'YouTube' },
      { key: 'linkedin', platform: 'linkedin', label: 'LinkedIn' },
      { key: 'instagram', platform: 'instagram', label: 'Instagram' },
      { key: 'twitter', platform: 'twitter', label: 'X (Twitter)' },
      { key: 'facebook', platform: 'facebook', label: 'Facebook' },
      { key: 'telegram', platform: 'telegram', label: 'Telegram' },
      { key: 'whatsapp', platform: 'whatsapp', label: 'WhatsApp Channel' },
      { key: 'github', platform: 'github', label: 'GitHub' },
      { key: 'discord', platform: 'discord', label: 'Discord' },
      { key: 'threads', platform: 'threads', label: 'Threads' },
      { key: 'website', platform: 'website', label: 'Website' },
    ];
    const migrated: SocialPlatformItem[] = [];
    for (const entry of legacyMap) {
      const val = remote.socialLinks[entry.key];
      if (typeof val === 'string' && val.trim()) {
        migrated.push({
          id: `soc-${entry.key}`,
          platform: entry.platform,
          label: entry.label,
          url: val.trim(),
          enabled: true,
        });
      }
    }
    if (migrated.length > 0) return migrated;
  }

  return DEFAULT_WEBSITE_SETTINGS.socialPlatforms || [];
}

interface SettingsContextValue {
  settings: Omit<WebsiteSettings, 'updatedAt'>;
  loading: boolean;
  refreshSettings: () => Promise<void>;
  previewDesign: WebsiteDesignSettings | null;
  setPreviewDesign: React.Dispatch<React.SetStateAction<WebsiteDesignSettings | null>>;
  previewNumberFormatting: NumberFormattingConfig | null;
  setPreviewNumberFormatting: React.Dispatch<React.SetStateAction<NumberFormattingConfig | null>>;
  previewShowcase: ShowcaseManagerConfig | null;
  setPreviewShowcase: React.Dispatch<React.SetStateAction<ShowcaseManagerConfig | null>>;
  previewCheckoutConfig: CheckoutPageConfig | null;
  setPreviewCheckoutConfig: React.Dispatch<React.SetStateAction<CheckoutPageConfig | null>>;
  effectiveDesignSettings: WebsiteDesignSettings;
  effectiveNumberFormatting: NumberFormattingConfig;
  effectiveShowcaseConfig: ShowcaseManagerConfig;
  effectiveCheckoutConfig: Required<CheckoutPageConfig>;
  isPreviewMode: boolean;
  clearPreview: () => void;
}

const SettingsContext = createContext<SettingsContextValue | undefined>(undefined);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Omit<WebsiteSettings, 'updatedAt'>>(
    DEFAULT_WEBSITE_SETTINGS
  );
  const [loading, setLoading] = useState(true);
  const [previewDesign, setPreviewDesign] = useState<WebsiteDesignSettings | null>(null);
  const [previewNumberFormatting, setPreviewNumberFormatting] =
    useState<NumberFormattingConfig | null>(null);
  const [previewShowcase, setPreviewShowcase] = useState<ShowcaseManagerConfig | null>(null);
  const [previewCheckoutConfig, setPreviewCheckoutConfig] =
    useState<CheckoutPageConfig | null>(null);

  const refreshSettings = useCallback(async () => {
    try {
      const remote = await getWebsiteSettings();
      if (remote) {
        setSettings({
          ...DEFAULT_WEBSITE_SETTINGS,
          ...remote,
          siteName: remote.siteName?.trim() || DEFAULT_WEBSITE_SETTINGS.siteName,
          tagline: remote.tagline?.trim() || DEFAULT_WEBSITE_SETTINGS.tagline,
          footerCopyright:
            typeof remote.footerCopyright === 'string'
              ? remote.footerCopyright.trim()
              : DEFAULT_WEBSITE_SETTINGS.footerCopyright,
          logo: remote.logo?.trim()
            ? resolveAssetPath(remote.logo)
            : DEFAULT_WEBSITE_SETTINGS.logo,
          favicon: remote.favicon?.trim()
            ? resolveAssetPath(remote.favicon)
            : DEFAULT_WEBSITE_SETTINGS.favicon,
          popupBannerImage: remote.popupBannerImage?.trim()
            ? resolveAssetPath(remote.popupBannerImage)
            : DEFAULT_WEBSITE_SETTINGS.popupBannerImage,
          heroCard: {
            ...DEFAULT_WEBSITE_SETTINGS.heroCard!,
            ...(remote.heroCard || {}),
            imageUrl:
              typeof remote.heroCard?.imageUrl === 'string'
                ? remote.heroCard.imageUrl.trim()
                  ? resolveAssetPath(remote.heroCard.imageUrl)
                  : ''
                : DEFAULT_WEBSITE_SETTINGS.heroCard?.imageUrl || '',
            slides: Array.isArray(remote.heroCard?.slides)
              ? remote.heroCard.slides.map((s) => ({
                  ...s,
                  imageUrl:
                    typeof s?.imageUrl === 'string' && s.imageUrl.trim()
                      ? resolveAssetPath(s.imageUrl)
                      : '',
                }))
              : [],
          },
          heroBackground: {
            ...DEFAULT_WEBSITE_SETTINGS.heroBackground!,
            ...(remote.heroBackground || {}),
            imageUrl:
              typeof remote.heroBackground?.imageUrl === 'string'
                ? remote.heroBackground.imageUrl.trim()
                  ? resolveAssetPath(remote.heroBackground.imageUrl)
                  : ''
                : DEFAULT_WEBSITE_SETTINGS.heroBackground?.imageUrl || '',
          },
          contactHeadline:
            remote.contactHeadline?.trim() || DEFAULT_WEBSITE_SETTINGS.contactHeadline,
          contactSubtitle:
            remote.contactSubtitle?.trim() || DEFAULT_WEBSITE_SETTINGS.contactSubtitle,
          officeHours: remote.officeHours?.trim() || DEFAULT_WEBSITE_SETTINGS.officeHours,
          contactEmail: remote.contactEmail ?? DEFAULT_WEBSITE_SETTINGS.contactEmail,
          enquiryEmail:
            remote.enquiryEmail?.trim() || DEFAULT_WEBSITE_SETTINGS.enquiryEmail,
          inquiryEmail:
            remote.inquiryEmail?.trim() || DEFAULT_WEBSITE_SETTINGS.inquiryEmail,
          contactPhone: remote.contactPhone ?? DEFAULT_WEBSITE_SETTINGS.contactPhone,
          whatsappNumber:
            typeof remote.whatsappNumber === 'string' && remote.whatsappNumber.trim()
              ? remote.whatsappNumber
              : DEFAULT_WEBSITE_SETTINGS.whatsappNumber,
          address: remote.address ?? DEFAULT_WEBSITE_SETTINGS.address,
          careersHeadline:
            remote.careersHeadline?.trim() || DEFAULT_WEBSITE_SETTINGS.careersHeadline,
          careersSubtitle:
            remote.careersSubtitle?.trim() || DEFAULT_WEBSITE_SETTINGS.careersSubtitle,
          careersIntro: remote.careersIntro?.trim() || DEFAULT_WEBSITE_SETTINGS.careersIntro,
          careersEmail: remote.careersEmail?.trim() || DEFAULT_WEBSITE_SETTINGS.careersEmail,
          careersOpenings: Array.isArray(remote.careersOpenings)
            ? remote.careersOpenings
            : DEFAULT_WEBSITE_SETTINGS.careersOpenings,
          blogHeadline: remote.blogHeadline?.trim() || DEFAULT_WEBSITE_SETTINGS.blogHeadline,
          blogSubtitle: remote.blogSubtitle?.trim() || DEFAULT_WEBSITE_SETTINGS.blogSubtitle,
          blogPosts: Array.isArray(remote.blogPosts)
            ? remote.blogPosts
            : DEFAULT_WEBSITE_SETTINGS.blogPosts,
          whyChooseUs: Array.isArray(remote.whyChooseUs)
            ? remote.whyChooseUs
            : DEFAULT_WEBSITE_SETTINGS.whyChooseUs,
          achievements: Array.isArray(remote.achievements)
            ? remote.achievements
            : DEFAULT_WEBSITE_SETTINGS.achievements,
          teamMembers: Array.isArray(remote.teamMembers)
            ? remote.teamMembers
            : DEFAULT_WEBSITE_SETTINGS.teamMembers,
          testimonials: Array.isArray(remote.testimonials)
            ? remote.testimonials.map((t) => ({
                ...t,
                photoUrl: t.photoUrl || '',
              }))
            : DEFAULT_WEBSITE_SETTINGS.testimonials,
          faqHeadline: remote.faqHeadline?.trim() || DEFAULT_WEBSITE_SETTINGS.faqHeadline,
          faqSubtitle: remote.faqSubtitle?.trim() || DEFAULT_WEBSITE_SETTINGS.faqSubtitle,
          faqs: Array.isArray(remote.faqs) ? remote.faqs : DEFAULT_WEBSITE_SETTINGS.faqs,
          corporateContactCard: {
            ...DEFAULT_WEBSITE_SETTINGS.corporateContactCard!,
            ...(remote.corporateContactCard || {}),
          },
          needAssistanceCard: {
            ...DEFAULT_WEBSITE_SETTINGS.needAssistanceCard!,
            ...(remote.needAssistanceCard || {}),
          },
          subscriptionPlans: [],
          partnerSchools:
            Array.isArray(remote.partnerSchools) && remote.partnerSchools.length > 0
              ? remote.partnerSchools
              : DEFAULT_WEBSITE_SETTINGS.partnerSchools,
          partners: Array.isArray(remote.partners)
            ? remote.partners
            : DEFAULT_WEBSITE_SETTINGS.partners || [],
          partnersSection: {
            ...DEFAULT_WEBSITE_SETTINGS.partnersSection!,
            ...(remote.partnersSection || {}),
          },
          paymentGateways:
            Array.isArray(remote.paymentGateways) && remote.paymentGateways.length > 0
              ? remote.paymentGateways
              : DEFAULT_WEBSITE_SETTINGS.paymentGateways || [],
          learningPathSteps:
            Array.isArray(remote.learningPathSteps) && remote.learningPathSteps.length > 0
              ? remote.learningPathSteps
              : DEFAULT_WEBSITE_SETTINGS.learningPathSteps,
          tutorialsSectionTitle:
            remote.tutorialsSectionTitle?.trim() ||
            DEFAULT_WEBSITE_SETTINGS.tutorialsSectionTitle,
          tutorialsSectionSubtitle:
            remote.tutorialsSectionSubtitle?.trim() ||
            DEFAULT_WEBSITE_SETTINGS.tutorialsSectionSubtitle,
          whyChooseSectionTitle:
            remote.whyChooseSectionTitle?.trim() ||
            DEFAULT_WEBSITE_SETTINGS.whyChooseSectionTitle,
          whyChooseSectionSubtitle:
            remote.whyChooseSectionSubtitle?.trim() ||
            DEFAULT_WEBSITE_SETTINGS.whyChooseSectionSubtitle,
          whyChooseCards:
            Array.isArray(remote.whyChooseCards) && remote.whyChooseCards.length > 0
              ? remote.whyChooseCards
              : DEFAULT_WEBSITE_SETTINGS.whyChooseCards,
          learningJourneyTitle:
            remote.learningJourneyTitle?.trim() ||
            DEFAULT_WEBSITE_SETTINGS.learningJourneyTitle,
          learningJourneySubtitle:
            remote.learningJourneySubtitle?.trim() ||
            DEFAULT_WEBSITE_SETTINGS.learningJourneySubtitle,
          welcomeEmailEnabled: remote.welcomeEmailEnabled !== false,
          welcomeEmailFrom:
            remote.welcomeEmailFrom?.trim() ||
            DEFAULT_WEBSITE_SETTINGS.welcomeEmailFrom,
          welcomeEmailSubject:
            remote.welcomeEmailSubject?.trim() ||
            DEFAULT_WEBSITE_SETTINGS.welcomeEmailSubject,
          welcomeEmailBody:
            remote.welcomeEmailBody?.trim() ||
            DEFAULT_WEBSITE_SETTINGS.welcomeEmailBody,
          socialLinks: {
            ...DEFAULT_WEBSITE_SETTINGS.socialLinks,
            ...(remote.socialLinks || {}),
          },
          socialPlatforms: normalizeSocialPlatforms(remote),
          gstEnabled: remote.gstEnabled !== false,
          gstRate:
            typeof remote.gstRate === 'number' && Number.isFinite(remote.gstRate)
              ? Math.min(28, Math.max(0, remote.gstRate))
              : DEFAULT_WEBSITE_SETTINGS.gstRate,
          gstMode: remote.gstMode === 'exclusive' ? 'exclusive' : 'inclusive',
          gstin: typeof remote.gstin === 'string' ? remote.gstin.trim().toUpperCase() : '',
          gstLegalName:
            remote.gstLegalName?.trim() || DEFAULT_WEBSITE_SETTINGS.gstLegalName,
          gstSacCode: remote.gstSacCode?.trim() || DEFAULT_WEBSITE_SETTINGS.gstSacCode,
          gstState: remote.gstState?.trim() || DEFAULT_WEBSITE_SETTINGS.gstState,
          certificateSettings: {
            ...DEFAULT_WEBSITE_SETTINGS.certificateSettings,
            ...(remote.certificateSettings || {}),
          },
          numberFormatting: {
            ...DEFAULT_NUMBER_FORMATTING,
            ...(remote.numberFormatting || {}),
          },
          designSettings: {
            ...(DEFAULT_WEBSITE_SETTINGS.designSettings || {
              accentColor: '#1D4ED8',
              borderRadiusPx: 12,
              segments: {},
            }),
            ...(remote.designSettings || {}),
            segments: {
              ...((remote.designSettings && remote.designSettings.segments) || {}),
            },
          },
        });
      }
    } catch (err) {
      console.warn('Using default website settings:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  const effectiveNumberFormatting: NumberFormattingConfig =
    previewNumberFormatting ?? settings.numberFormatting ?? DEFAULT_NUMBER_FORMATTING;

  const effectiveDesignSettings: WebsiteDesignSettings = previewDesign ??
    settings.designSettings ?? {
      accentColor: '#1D4ED8',
      borderRadiusPx: 12,
      segments: {},
    };

  const effectiveShowcaseConfig: ShowcaseManagerConfig = resolveShowcaseConfig(
    settings,
    previewShowcase
  );

  const effectiveCheckoutConfig: Required<CheckoutPageConfig> = resolveCheckoutPageConfig(
    previewCheckoutConfig ?? settings.checkoutPageConfig
  );

  // Sync synchronously & on changes so formatINR/formatCompactNumber stay reactive
  setGlobalNumberFormatConfig(effectiveNumberFormatting);

  useEffect(() => {
    setGlobalNumberFormatConfig(effectiveNumberFormatting);
  }, [effectiveNumberFormatting]);

  const clearPreview = useCallback(() => {
    setPreviewDesign(null);
    setPreviewNumberFormatting(null);
    setPreviewShowcase(null);
    setPreviewCheckoutConfig(null);
  }, []);

  const isPreviewMode = Boolean(
    previewDesign ||
      previewNumberFormatting ||
      previewShowcase ||
      previewCheckoutConfig
  );

  return (
    <SettingsContext.Provider
      value={{
        settings,
        loading,
        refreshSettings,
        previewDesign,
        setPreviewDesign,
        previewNumberFormatting,
        setPreviewNumberFormatting,
        previewShowcase,
        setPreviewShowcase,
        previewCheckoutConfig,
        setPreviewCheckoutConfig,
        effectiveDesignSettings,
        effectiveNumberFormatting,
        effectiveShowcaseConfig,
        effectiveCheckoutConfig,
        isPreviewMode,
        clearPreview,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}

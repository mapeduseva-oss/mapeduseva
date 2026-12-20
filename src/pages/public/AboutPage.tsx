import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  GraduationCap,
  Linkedin,
  Mail,
  MapPin,
  MonitorPlay,
  Phone,
  ShieldCheck,
  Sparkles,
  Target,
  Twitter,
  Users,
} from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { SeoHead } from '../../components/SeoHead';
import { BrandLockup } from '../../components/BrandLockup';
import { PartnersMarquee, resolvePartnersSectionConfig } from '../../components/PartnersMarquee';
import { useSettings } from '../../contexts/SettingsContext';
import { BRAND_PARENT_UNIT } from '../../data/demoSeedData';
import { formatINR } from '../../services/paymentService';
import {
  isSafeHref,
  isSafeMediaUrl,
  resolveAboutSections,
} from '../../utils/aboutSectionsDefaults';
import type { AboutFeatureIconKey } from '../../types/academy';

const POLICY_NAV = [
  { to: '/about', label: 'About Us', active: true },
  { to: '/privacy-policy', label: 'Privacy Policy', active: false },
  { to: '/terms', label: 'Terms & Conditions', active: false },
  { to: '/refund-policy', label: 'Refund & Returns Policy', active: false },
];

function renderFeatureIcon(icon: AboutFeatureIconKey | undefined, color: string) {
  const props = { className: 'w-3.5 h-3.5 shrink-0', style: { color } };
  switch (icon) {
    case 'monitor':
      return <MonitorPlay {...props} />;
    case 'award':
      return <Award {...props} />;
    case 'users':
      return <Users {...props} />;
    case 'graduation':
      return <GraduationCap {...props} />;
    case 'shield':
      return <ShieldCheck {...props} />;
    case 'sparkles':
      return <Sparkles {...props} />;
    case 'clock':
      return <Clock {...props} />;
    case 'target':
      return <Target {...props} />;
    case 'check':
      return <CheckCircle2 {...props} />;
    case 'book':
    default:
      return <BookOpen {...props} />;
  }
}

function getAspectClass(ratio: string): string {
  switch (ratio) {
    case '4/3':
      return 'aspect-[4/3]';
    case '3/4':
      return 'aspect-[3/4]';
    case '4/5':
      return 'aspect-[4/5]';
    case '16/10':
      return 'aspect-[16/10]';
    case '1/1':
    default:
      return 'aspect-square';
  }
}

function SmartLink({
  href,
  className,
  style,
  children,
}: {
  href: string;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  const safe = isSafeHref(href) ? href.trim() : '/courses';
  const isExternal = /^https?:\/\//i.test(safe) || safe.startsWith('mailto:') || safe.startsWith('tel:');
  if (isExternal) {
    return (
      <a
        href={safe}
        target={/^https?:\/\//i.test(safe) ? '_blank' : undefined}
        rel={/^https?:\/\//i.test(safe) ? 'noopener noreferrer' : undefined}
        className={className}
        style={style}
      >
        {children}
      </a>
    );
  }
  return (
    <Link to={safe} className={className} style={style}>
      {children}
    </Link>
  );
}

export function AboutPage() {
  const { settings } = useSettings();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');

  const aboutSections = resolveAboutSections(settings.aboutSections, settings);
  const { platformSpotlight, pricingSection, teamSection } = aboutSections;

  const partnersConfig = resolvePartnersSectionConfig(settings.partnersSection);
  const activePartners = (settings.partners || []).filter(
    (p) => p.visible !== false && ((p.name || '').trim() || (p.logoUrl || '').trim())
  );
  const entityName = (settings.gstLegalName || '').trim() || settings.siteName;

  const spotlightParagraphs = (platformSpotlight.body || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const teamGridCols =
    teamSection.columns === 4
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
      : teamSection.columns === 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <PublicLayout>
      <SeoHead
        title={`About ${settings.siteName} — ${BRAND_PARENT_UNIT}`}
        description={
          settings.aboutStory || `Learn more about ${settings.siteName} and our mission.`
        }
        canonicalPath="/about"
      />

      <div className="min-h-[60vh] bg-white dark:bg-slate-950">
        {/* Institutional Navy Hero */}
        <section className="bg-[#0B1F3A] text-white border-b-4 border-amber-500">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-14 space-y-5">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-xs text-slate-300"
            >
              <Link to="/" className="hover:text-white transition-colors">
                Home
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
              <span className="text-amber-300 font-medium">About Us</span>
            </nav>

            <BrandLockup size="lg" tone="dark" />

            <div className="space-y-2.5 max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                Learn Today, Lead Tomorrow · {BRAND_PARENT_UNIT}
              </p>
              <h1 className="text-3xl sm:text-4xl font-extrabold font-display tracking-tight">
                About {settings.siteName}
              </h1>
              {settings.aboutStory && (
                <p className="text-sm sm:text-base text-slate-200 leading-relaxed whitespace-pre-line">
                  {settings.aboutStory}
                </p>
              )}
            </div>

            <nav
              aria-label="Institutional & Policy pages"
              className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/10"
            >
              {POLICY_NAV.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={
                    item.active
                      ? 'px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 text-[#0B1F3A]'
                      : 'px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-white/10 text-slate-200 hover:bg-white/20 transition-colors'
                  }
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </section>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
          {/* Achievements / Impact Stats */}
          {(settings.achievements || []).length > 0 && (
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {settings.achievements.map((stat, idx) => (
                <div
                  key={`${stat.label}_${idx}`}
                  className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm text-center space-y-1"
                >
                  <p className="text-3xl font-bold font-display tabular-nums text-[#2F4AA0] dark:text-blue-400">
                    {stat.value}
                  </p>
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    {stat.label}
                  </p>
                </div>
              ))}
            </section>
          )}

          {/* Reference Section 1: Platform Spotlight Split Showcase */}
          {platformSpotlight.enabled && (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div
                className={
                  platformSpotlight.imagePosition === 'right'
                    ? 'lg:col-span-6 lg:order-2'
                    : 'lg:col-span-6'
                }
              >
                <div
                  className={`w-full ${getAspectClass(platformSpotlight.imageAspectRatio)} overflow-hidden bg-slate-100 dark:bg-slate-900 shadow-md border border-slate-200/70 dark:border-slate-800`}
                  style={{ borderRadius: `${platformSpotlight.imageRadiusPx}px` }}
                >
                  {isSafeMediaUrl(platformSpotlight.imageUrl) ? (
                    <img
                      src={platformSpotlight.imageUrl}
                      alt={platformSpotlight.imageAlt || platformSpotlight.heading}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="w-full h-full"
                      style={{ objectFit: platformSpotlight.imageFit }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">
                      Upload a spotlight image in Admin → About Us
                    </div>
                  )}
                </div>
              </div>

              <div
                className={`space-y-5 ${
                  platformSpotlight.imagePosition === 'right'
                    ? 'lg:col-span-6 lg:order-1'
                    : 'lg:col-span-6'
                }`}
              >
                <div className="space-y-2.5">
                  {platformSpotlight.heading && (
                    <h2 className="text-3xl sm:text-[34px] leading-tight font-extrabold font-display text-slate-900 dark:text-white tracking-tight">
                      {platformSpotlight.heading}
                    </h2>
                  )}
                  {platformSpotlight.subheading && (
                    <p
                      className="text-base sm:text-lg font-semibold leading-snug"
                      style={{ color: platformSpotlight.accentColor }}
                    >
                      {platformSpotlight.subheading}
                    </p>
                  )}
                </div>

                {spotlightParagraphs.length > 0 && (
                  <div className="space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {spotlightParagraphs.map((para, idx) => (
                      <p key={idx} className="whitespace-pre-line">
                        {para}
                      </p>
                    ))}
                  </div>
                )}

                {platformSpotlight.features.length > 0 && (
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    {platformSpotlight.features.map((feat) => (
                      <div
                        key={feat.id}
                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xs text-xs font-semibold text-slate-800 dark:text-slate-200"
                      >
                        <span
                          className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                          style={{ backgroundColor: `${platformSpotlight.accentColor}1A` }}
                        >
                          {renderFeatureIcon(feat.icon, platformSpotlight.accentColor)}
                        </span>
                        <span>{feat.label}</span>
                      </div>
                    ))}
                  </div>
                )}

                {platformSpotlight.ctaText && (
                  <div className="pt-2">
                    <SmartLink
                      href={platformSpotlight.ctaUrl}
                      className="inline-flex items-center justify-center px-6 py-3 rounded-lg text-sm font-semibold text-white shadow-sm hover:opacity-90 transition-opacity"
                      style={{ backgroundColor: platformSpotlight.accentColor }}
                    >
                      {platformSpotlight.ctaText}
                    </SmartLink>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Mission & Vision */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 space-y-3">
              <p className="text-xs font-mono font-semibold text-amber-700 dark:text-amber-400">
                01
              </p>
              <h2 className="text-xl font-bold font-display text-[#0B1F3A] dark:text-white">
                Our Mission
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {settings.aboutMission}
              </p>
            </div>
            <div className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 space-y-3">
              <p className="text-xs font-mono font-semibold text-amber-700 dark:text-amber-400">
                02
              </p>
              <h2 className="text-xl font-bold font-display text-[#0B1F3A] dark:text-white">
                Our Vision
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {settings.aboutVision}
              </p>
            </div>
          </section>

          {/* Methodology & Why Choose Us */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-4">
              <h2 className="text-2xl font-bold font-display text-[#0B1F3A] dark:text-white">
                Teaching Methodology
              </h2>
              {settings.aboutMethodology && (
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {settings.aboutMethodology}
                </p>
              )}
              {settings.aboutApproach && (
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {settings.aboutApproach}
                </p>
              )}
            </div>
            <div className="space-y-4">
              <h2 className="text-2xl font-bold font-display text-[#0B1F3A] dark:text-white">
                Why Choose {settings.siteName}
              </h2>
              <ul className="space-y-3">
                {(settings.whyChooseUs || []).map((pt, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300"
                  >
                    <CheckCircle2 className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Reference Section 2: Pricing Plans Section */}
          {pricingSection.enabled && pricingSection.plans.length > 0 && (
            <section className="space-y-8 py-4">
              <div className="text-center max-w-2xl mx-auto space-y-4">
                {pricingSection.heading && (
                  <h2 className="text-3xl font-extrabold font-display text-slate-900 dark:text-white tracking-tight">
                    {pricingSection.heading}
                  </h2>
                )}
                {pricingSection.subtitle && (
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {pricingSection.subtitle}
                  </p>
                )}

                {pricingSection.showBillingToggle && (
                  <div className="inline-flex items-center p-1 rounded-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-inner">
                    <button
                      type="button"
                      onClick={() => setBillingCycle('monthly')}
                      className={`px-5 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                        billingCycle === 'monthly'
                          ? 'text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                      style={
                        billingCycle === 'monthly'
                          ? { backgroundColor: pricingSection.accentColor }
                          : undefined
                      }
                    >
                      {pricingSection.monthlyLabel}
                    </button>
                    <button
                      type="button"
                      onClick={() => setBillingCycle('yearly')}
                      className={`px-5 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                        billingCycle === 'yearly'
                          ? 'text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                      style={
                        billingCycle === 'yearly'
                          ? { backgroundColor: pricingSection.accentColor }
                          : undefined
                      }
                    >
                      {pricingSection.yearlyLabel}
                    </button>
                  </div>
                )}
              </div>

              <div
                className={`grid grid-cols-1 ${
                  pricingSection.plans.length === 1
                    ? 'max-w-md mx-auto'
                    : pricingSection.plans.length === 2
                    ? 'md:grid-cols-2 max-w-4xl mx-auto'
                    : 'md:grid-cols-3'
                } gap-6 items-stretch pt-2`}
              >
                {pricingSection.plans.map((plan) => {
                  const isRec = Boolean(plan.recommended);
                  const displayPrice =
                    billingCycle === 'yearly' && pricingSection.showBillingToggle
                      ? plan.yearlyPrice ??
                        Math.round(
                          plan.monthlyPrice *
                            12 *
                            (1 - (pricingSection.yearlyDiscountPercent || 0) / 100)
                        )
                      : plan.monthlyPrice;
                  const suffix =
                    billingCycle === 'yearly' && pricingSection.showBillingToggle
                      ? plan.yearlySuffix || '/Per Year'
                      : plan.monthlySuffix || '/Per Month';

                  return (
                    <div
                      key={plan.id}
                      className={`relative flex flex-col rounded-xl bg-white dark:bg-slate-900 p-8 transition-shadow ${
                        isRec ? 'shadow-lg md:-my-2' : 'border border-slate-200 dark:border-slate-800 shadow-sm'
                      }`}
                      style={
                        isRec
                          ? {
                              borderWidth: '1.5px',
                              borderStyle: 'solid',
                              borderColor: pricingSection.accentColor,
                            }
                          : undefined
                      }
                    >
                      {isRec && (plan.badgeText || 'Recommended') && (
                        <span
                          className="absolute top-3 right-3 px-3 py-1 rounded-full text-[11px] font-semibold text-white shadow-xs"
                          style={{ backgroundColor: pricingSection.accentColor }}
                        >
                          {plan.badgeText || 'Recommended'}
                        </span>
                      )}

                      <div className="text-center space-y-3 pb-6 border-b border-slate-100 dark:border-slate-800">
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white pt-1">
                          {plan.name}
                        </h3>
                        <p className="flex items-baseline justify-center gap-1 tabular-nums">
                          <span
                            className="text-3xl sm:text-4xl font-extrabold font-display"
                            style={{ color: pricingSection.accentColor }}
                          >
                            {formatINR(displayPrice)}
                          </span>
                          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                            {suffix}
                          </span>
                        </p>
                      </div>

                      <ul className="space-y-3.5 py-6 flex-1">
                        {plan.features.map((feat, i) => (
                          <li
                            key={i}
                            className="flex items-start gap-2.5 text-sm text-slate-600 dark:text-slate-300"
                          >
                            <Check
                              className="w-4 h-4 shrink-0 mt-0.5"
                              style={{ color: pricingSection.accentColor }}
                            />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="pt-2 text-center">
                        <SmartLink
                          href={plan.ctaUrl}
                          className={`inline-flex w-full sm:w-auto min-w-[160px] items-center justify-center px-6 py-2.5 rounded-lg text-sm font-semibold transition-opacity hover:opacity-90 ${
                            isRec ? 'text-white shadow-sm' : 'bg-transparent border'
                          }`}
                          style={
                            isRec
                              ? { backgroundColor: pricingSection.accentColor }
                              : {
                                  borderColor: pricingSection.accentColor,
                                  color: pricingSection.accentColor,
                                }
                          }
                        >
                          {plan.ctaText || 'Choose Plan'}
                        </SmartLink>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Reference Section 3: Meet Our Team Cards */}
          {teamSection.enabled &&
            (settings.teamMembers || []).filter((m) => !m.hidden).length > 0 && (
            <section className="space-y-10">
              <div className="text-center max-w-2xl mx-auto space-y-2">
                <h2 className="text-3xl font-extrabold font-display text-slate-900 dark:text-white tracking-tight">
                  {teamSection.heading || 'Meet Our Team'}
                </h2>
                {teamSection.subtitle && (
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {teamSection.subtitle}
                  </p>
                )}
              </div>

              <div className={`grid ${teamGridCols} gap-7`}>
                {(settings.teamMembers || [])
                  .filter((m) => !m.hidden)
                  .map((member) => {
                  const initials =
                    (member.name || 'L')
                      .trim()
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((p) => p.charAt(0).toUpperCase())
                      .join('') || 'L';
                  const hasLinkedin = isSafeHref(member.linkedinUrl);
                  const hasTwitter = isSafeHref(member.twitterUrl);
                  const hasEmail = Boolean(member.email && member.email.trim());
                  const fit = member.photoFit || teamSection.imageFit;
                  const posX =
                    typeof member.photoPosX === 'number' && Number.isFinite(member.photoPosX)
                      ? Math.min(100, Math.max(0, member.photoPosX))
                      : 50;
                  const posY =
                    typeof member.photoPosY === 'number' && Number.isFinite(member.photoPosY)
                      ? Math.min(100, Math.max(0, member.photoPosY))
                      : 15;
                  const zoom =
                    typeof member.photoZoom === 'number' && Number.isFinite(member.photoZoom)
                      ? Math.min(2, Math.max(0.8, member.photoZoom))
                      : 1;
                  const frameBg =
                    typeof member.photoBgColor === 'string' && member.photoBgColor.trim()
                      ? member.photoBgColor.trim()
                      : undefined;

                  return (
                    <article
                      key={member.id}
                      className="flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm hover:shadow-md transition-shadow overflow-hidden"
                    >
                      <div
                        className={`w-full ${getAspectClass(teamSection.imageAspectRatio)} bg-slate-100 dark:bg-slate-800 overflow-hidden`}
                        style={frameBg ? { backgroundColor: frameBg } : undefined}
                      >
                        {isSafeMediaUrl(member.photo) ? (
                          <img
                            src={member.photo}
                            alt={member.name}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            className="w-full h-full"
                            style={{
                              objectFit: fit,
                              objectPosition: `${posX}% ${posY}%`,
                              transform: zoom !== 1 ? `scale(${zoom})` : undefined,
                              transformOrigin: `${posX}% ${posY}%`,
                            }}
                          />
                        ) : (
                          <div className="w-full h-full bg-[#0B1F3A] text-amber-300 text-3xl font-bold flex items-center justify-center">
                            {initials}
                          </div>
                        )}
                      </div>

                      <div className="p-6 flex flex-col flex-1 text-center space-y-3">
                        <div className="space-y-1">
                          <h3 className="text-base font-bold text-slate-900 dark:text-white">
                            {member.name}
                          </h3>
                          <p
                            className="text-xs font-semibold"
                            style={{ color: teamSection.accentColor }}
                          >
                            {member.role}
                          </p>
                        </div>

                        {member.bio && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed flex-1">
                            {member.bio}
                          </p>
                        )}

                        {(hasLinkedin || hasTwitter || hasEmail) && (
                          <div className="flex items-center justify-center gap-2.5 pt-2">
                            {hasLinkedin && (
                              <a
                                href={member.linkedinUrl!.trim()}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`${member.name} on LinkedIn`}
                                className="w-8 h-8 rounded-full flex items-center justify-center transition-opacity hover:opacity-80"
                                style={{
                                  backgroundColor: `${teamSection.accentColor}14`,
                                  color: teamSection.accentColor,
                                }}
                              >
                                <Linkedin className="w-3.5 h-3.5" />
                              </a>
                            )}
                            {hasTwitter && (
                              <a
                                href={member.twitterUrl!.trim()}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`${member.name} on Twitter`}
                                className="w-8 h-8 rounded-full flex items-center justify-center transition-opacity hover:opacity-80"
                                style={{
                                  backgroundColor: `${teamSection.accentColor}14`,
                                  color: teamSection.accentColor,
                                }}
                              >
                                <Twitter className="w-3.5 h-3.5" />
                              </a>
                            )}
                            {hasEmail && (
                              <a
                                href={`mailto:${member.email!.trim()}`}
                                aria-label={`Email ${member.name}`}
                                className="w-8 h-8 rounded-full flex items-center justify-center transition-opacity hover:opacity-80"
                                style={{
                                  backgroundColor: `${teamSection.accentColor}14`,
                                  color: teamSection.accentColor,
                                }}
                              >
                                <Mail className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* Partners Marquee */}
          {partnersConfig.enabled &&
            partnersConfig.showOnAboutPage &&
            activePartners.length > 0 && (
              <section className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-200/80 dark:border-slate-800/80 pb-3">
                  <div>
                    {partnersConfig.eyebrow && (
                      <p className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                        {partnersConfig.eyebrow}
                      </p>
                    )}
                    <h2 className="text-2xl font-bold font-display text-[#0B1F3A] dark:text-white">
                      {partnersConfig.title}
                    </h2>
                  </div>
                  {partnersConfig.subtitle && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {partnersConfig.subtitle}
                    </p>
                  )}
                </div>
                <PartnersMarquee partners={activePartners} config={partnersConfig} />
              </section>
            )}

          {/* Corporate Contact Card */}
          <section className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  Official Details
                </p>
                <h2 className="text-xl font-bold font-display text-[#0B1F3A] dark:text-white">
                  Registered Organization &amp; Contact
                </h2>
              </div>
              <Link
                to="/contact"
                className="inline-flex items-center justify-center px-4 py-2 rounded-xl text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] transition-colors shrink-0"
              >
                Contact Admissions &amp; Support
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm text-slate-600 dark:text-slate-300">
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Legal Entity
                </p>
                <p className="font-bold flex items-center gap-2 text-[#0B1F3A] dark:text-white">
                  <Building2 className="w-4 h-4 text-amber-500 shrink-0" />
                  {entityName}
                </p>
                <p className="text-xs text-slate-500">{BRAND_PARENT_UNIT}</p>
                {settings.gstin && (
                  <p className="text-xs font-mono text-slate-500 pt-0.5">
                    GSTIN: {settings.gstin}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Registered Address
                </p>
                <p className="flex items-start gap-2 leading-relaxed">
                  <MapPin className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <span>{settings.address}</span>
                </p>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Official Contact
                </p>
                <p className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-amber-500 shrink-0" />
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className="hover:underline break-all"
                  >
                    {settings.contactEmail}
                  </a>
                </p>
                <p className="flex items-center gap-2 tabular-nums">
                  <Phone className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>{settings.contactPhone}</span>
                </p>
                {settings.officeHours && (
                  <p className="flex items-center gap-2 text-xs text-slate-500">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>{settings.officeHours}</span>
                  </p>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </PublicLayout>
  );
}

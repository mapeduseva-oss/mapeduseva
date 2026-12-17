import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Award, Building2, CheckCircle2, ChevronDown, Clock, Download, FileText, Mail, MapPin, Phone, ShieldCheck, XCircle } from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { BrandLockup } from '../../components/BrandLockup';
import { SeoHead } from '../../components/SeoHead';
import { useSettings } from '../../contexts/SettingsContext';
import { BRAND_PARENT_UNIT, DEFAULT_WEBSITE_SETTINGS } from '../../data/demoSeedData';
import { getCertificateById } from '../../services/firestoreService';
import type { Certificate } from '../../types/academy';

export function FaqPage() {
  const { settings } = useSettings();
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const faqHeading = settings.faqHeadline?.trim() || 'Frequently Asked Questions';
  const faqSub =
    settings.faqSubtitle?.trim() ||
    'Answers regarding enrollments, certificates, payments, and learning access.';

  return (
    <PublicLayout>
      <SeoHead
        title={`${faqHeading} | ${settings.siteName}`}
        description={faqSub}
        canonicalPath="/faq"
        structuredData={
          settings.faqs.length > 0
            ? {
                '@context': 'https://schema.org',
                '@type': 'FAQPage',
                mainEntity: settings.faqs.map((f) => ({
                  '@type': 'Question',
                  name: f.question,
                  acceptedAnswer: { '@type': 'Answer', text: f.answer },
                })),
              }
            : null
        }
      />
      <section className="bg-[#0B1F3A] text-white border-b border-amber-500/30">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-2">
          <div>
            <p className="text-sm sm:text-base font-extrabold text-white tracking-tight font-display">
              {settings.siteName}
            </p>
            <p className="text-xs font-semibold text-amber-300">{BRAND_PARENT_UNIT}</p>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold font-display">{faqHeading}</h1>
          <p className="text-sm text-slate-300">{faqSub}</p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-4">
        {settings.faqs.length === 0 ? (
          <div className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center space-y-2">
            <p className="text-base font-bold text-[#0B1F3A] dark:text-white font-display">
              No FAQs published yet
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Please reach out to our support team if you have any questions.
            </p>
          </div>
        ) : (
          settings.faqs.map((faq, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden transition-colors hover:border-[#1D4ED8]/40"
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left"
                >
                  <span className="text-base font-bold text-[#0B1F3A] dark:text-white font-display">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#1D4ED8]' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800 pt-4">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </PublicLayout>
  );
}

export interface ParsedPolicySection {
  id: string;
  heading: string;
  blocks: Array<{ type: 'paragraph'; text: string } | { type: 'list'; items: string[] }>;
}

/**
 * Safely parses plain-text policy content edited in Admin CMS into structured sections.
 * Recognizes numbered headings ("1. Section Title"), markdown headings ("## Section Title"),
 * and bullet lines starting with "- " or "• ".
 */
export function parsePolicySections(rawText: string, fallbackHeading = 'Policy Overview'): ParsedPolicySection[] {
  const lines = (rawText || '').replace(/\r\n/g, '\n').split('\n');
  const sections: ParsedPolicySection[] = [];
  let current: ParsedPolicySection | null = null;
  let pendingList: string[] = [];

  const flushList = () => {
    if (pendingList.length > 0 && current) {
      current.blocks.push({ type: 'list', items: [...pendingList] });
      pendingList = [];
    }
  };

  const ensureSection = (heading: string) => {
    flushList();
    const clean = heading.trim();
    const slug = clean
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const id = `sec-${sections.length + 1}-${slug || 'clause'}`;
    current = { id, heading: clean, blocks: [] };
    sections.push(current);
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      continue;
    }

    const mdHeading = line.match(/^#{1,3}\s+(.+)$/);
    if (mdHeading) {
      ensureSection(mdHeading[1]);
      continue;
    }

    const numberedHeading = line.match(/^(\d{1,2}\.\s+[A-Z][^.!?;]{1,95})$/);
    if (numberedHeading && !line.endsWith('.')) {
      ensureSection(numberedHeading[1]);
      continue;
    }

    if (line === 'Cancellation Policy') {
      ensureSection('Cancellation Policy');
      continue;
    }

    const bullet = line.match(/^[-•*]\s+(.+)$/);
    if (bullet) {
      if (!current) ensureSection(fallbackHeading);
      pendingList.push(bullet[1].trim());
      continue;
    }

    flushList();
    if (!current) ensureSection(fallbackHeading);
    current!.blocks.push({ type: 'paragraph', text: line });
  }

  flushList();
  return sections;
}

export function LegalPolicyPage({
  type,
}: {
  type: 'privacy' | 'terms' | 'refund' | 'agreements';
}) {
  const { settings } = useSettings();
  const metaMap = {
    privacy: {
      title: 'Privacy Policy',
      subtitle:
        'How we collect, protect, process, and safeguard your personal, billing, and academic information.',
      canonical: '/privacy-policy',
    },
    terms: {
      title: 'Terms & Conditions',
      subtitle:
        'The governing agreement covering account eligibility, course payments, intellectual property, and platform usage.',
      canonical: '/terms',
    },
    refund: {
      title: 'Refund & Returns Policy',
      subtitle:
        'Clear eligibility rules, review timelines, cancellation guidelines, and billing support for digital courses.',
      canonical: '/refund-policy',
    },
    agreements: {
      title: settings.courseAgreementTitle || 'Student Enrollment & Course Agreements',
      subtitle:
        'Standard enrollment terms, academic integrity guidelines, certification requirements, and downloadable agreement copy for all courses.',
      canonical: '/agreements',
    },
  };

  const meta = metaMap[type];
  const primaryBody =
    type === 'privacy'
      ? settings.privacyPolicy
      : type === 'terms'
      ? settings.termsConditions
      : type === 'agreements'
      ? settings.courseAgreementBody || DEFAULT_WEBSITE_SETTINGS.courseAgreementBody || ''
      : settings.refundPolicy;

  const combinedBody =
    type === 'refund' && settings.cancellationPolicy?.trim()
      ? `${primaryBody}\n\n## Cancellation Policy\n${settings.cancellationPolicy}`
      : primaryBody;

  const sections = parsePolicySections(combinedBody, meta.title);
  const entityName = (settings.gstLegalName || '').trim() || settings.siteName;

  const corpConfig = {
    ...DEFAULT_WEBSITE_SETTINGS.corporateContactCard!,
    ...(settings.corporateContactCard || {}),
  };
  const showCorpCard =
    corpConfig.enabled &&
    ((type === 'privacy' && corpConfig.showOnPrivacy) ||
      (type === 'terms' && corpConfig.showOnTerms) ||
      (type === 'refund' && corpConfig.showOnRefund) ||
      (type === 'agreements' && corpConfig.showOnAgreements));

  const corpOrgName = corpConfig.organizationName?.trim() || entityName;
  const corpOrgSubtext = corpConfig.organizationSubtext?.trim() || '';
  const corpEmail = corpConfig.supportEmail?.trim() || settings.contactEmail;
  const corpPhone = corpConfig.supportPhone?.trim() || settings.contactPhone;
  const corpAddress = corpConfig.officeAddress?.trim() || settings.address;
  const corpHours = corpConfig.supportHours?.trim() || settings.officeHours || '';

  const assistConfig = {
    ...DEFAULT_WEBSITE_SETTINGS.needAssistanceCard!,
    ...(settings.needAssistanceCard || {}),
  };
  const showAssistCard =
    assistConfig.enabled &&
    ((type === 'privacy' && assistConfig.showOnPrivacy) ||
      (type === 'terms' && assistConfig.showOnTerms) ||
      (type === 'refund' && assistConfig.showOnRefund) ||
      (type === 'agreements' && assistConfig.showOnAgreements));
  const assistEmail = assistConfig.email?.trim() || settings.contactEmail;
  const assistPhone = assistConfig.phone?.trim() || settings.contactPhone;
  const assistCtaUrl = assistConfig.ctaUrl?.trim() || '';
  const assistCtaLabel = assistConfig.ctaLabel?.trim() || '';

  const updatedLabel = (() => {
    const raw = (settings as { updatedAt?: unknown }).updatedAt;
    try {
      const d =
        raw &&
        typeof raw === 'object' &&
        'toDate' in raw &&
        typeof (raw as { toDate?: unknown }).toDate === 'function'
          ? (raw as { toDate: () => Date }).toDate()
          : raw instanceof Date
          ? raw
          : typeof raw === 'string'
          ? new Date(raw)
          : new Date();
      if (Number.isNaN(d.getTime())) return 'Current Edition';
      return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
    } catch {
      return 'Current Edition';
    }
  })();

  const policyNav = [
    { to: '/about', label: 'About Us', active: false },
    { to: '/privacy-policy', label: 'Privacy Policy', active: type === 'privacy' },
    { to: '/terms', label: 'Terms & Conditions', active: type === 'terms' },
    { to: '/refund-policy', label: 'Refund & Returns Policy', active: type === 'refund' },
    { to: '/agreements', label: 'Agreements', active: type === 'agreements' },
  ];

  return (
    <PublicLayout>
      <SeoHead
        title={`${meta.title} | ${settings.siteName}`}
        description={`Read the ${meta.title} for ${settings.siteName} (${BRAND_PARENT_UNIT}).`}
        canonicalPath={meta.canonical}
      />

      {/* Institutional Reference Header */}
      <section className="bg-[#0B1F3A] text-white border-b-2 border-amber-500/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
            <Link to="/" className="hover:text-amber-300 transition-colors">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-amber-300 font-semibold">{meta.title}</span>
          </div>

          <div className="max-w-3xl space-y-2.5">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
              <ShieldCheck className="w-3.5 h-3.5" />
              {settings.siteName} · {BRAND_PARENT_UNIT}
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold font-display text-balance">
              {meta.title}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">{meta.subtitle}</p>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <p className="text-xs text-slate-400">
                Last Updated: <span className="text-slate-200 font-medium">{updatedLabel}</span>
              </p>
              {type === 'agreements' && settings.courseAgreementUrl && (
                <a
                  href={settings.courseAgreementUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-amber-400 text-[#0B1F3A] hover:bg-amber-300 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Official Agreement Copy PDF
                </a>
              )}
            </div>
          </div>

          {/* Quick Institutional Page Switcher */}
          <nav
            aria-label="Institutional & Policy pages"
            className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/10"
          >
            {policyNav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  item.active
                    ? 'bg-amber-500 text-[#0B1F3A]'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20 hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </section>

      {/* Main Content with Sticky Table of Contents */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Table of Contents Sidebar */}
          {(sections.length > 1 || showAssistCard) && (
            <aside className="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-24 space-y-4">
              {sections.length > 1 && (
                <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/70 space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#0B1F3A] dark:text-amber-300 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" />
                    Table of Contents
                  </p>
                  <ul className="space-y-1.5 text-xs">
                    {sections.map((sec) => (
                      <li key={sec.id}>
                        <a
                          href={`#${sec.id}`}
                          className="block py-1 px-2 rounded-md text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 hover:text-[#1D4ED8] dark:hover:text-blue-400 transition-colors leading-snug"
                        >
                          {sec.heading}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {showAssistCard && (
                <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5 text-xs">
                  <p className="font-bold text-[#0B1F3A] dark:text-white">
                    {assistConfig.title || 'Need Assistance?'}
                  </p>
                  {assistConfig.description && (
                    <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                      {assistConfig.description}
                    </p>
                  )}
                  {assistEmail && (
                    <a
                      href={`mailto:${assistEmail}`}
                      className="inline-flex items-center gap-1.5 font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline break-all"
                    >
                      <Mail className="w-3.5 h-3.5 shrink-0" />
                      {assistEmail}
                    </a>
                  )}
                  {assistPhone && (
                    <p className="text-slate-600 dark:text-slate-300 flex items-center gap-1.5 tabular-nums">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {assistPhone}
                    </p>
                  )}
                  {assistCtaLabel && assistCtaUrl && (
                    <div className="pt-1">
                      {/^https?:\/\//i.test(assistCtaUrl) ? (
                        <a
                          href={assistCtaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center w-full px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF] transition-colors"
                        >
                          {assistCtaLabel}
                        </a>
                      ) : (
                        <Link
                          to={assistCtaUrl}
                          className="inline-flex items-center justify-center w-full px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF] transition-colors"
                        >
                          {assistCtaLabel}
                        </Link>
                      )}
                    </div>
                  )}
                </div>
              )}
            </aside>
          )}

          {/* Structured Policy Document Body */}
          <article
            className={`${
              sections.length > 1 || showAssistCard
                ? 'lg:col-span-8 xl:col-span-9'
                : 'lg:col-span-12 max-w-4xl mx-auto'
            } space-y-6`}
          >
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden shadow-xs">
              {sections.map((sec) => (
                <section
                  key={sec.id}
                  id={sec.id}
                  className="p-6 sm:p-8 space-y-3 scroll-mt-24"
                >
                  <h2 className="text-lg sm:text-xl font-bold text-[#0B1F3A] dark:text-white font-display">
                    {sec.heading}
                  </h2>
                  <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {sec.blocks.map((block, bIdx) =>
                      block.type === 'paragraph' ? (
                        <p key={bIdx}>{block.text}</p>
                      ) : (
                        <ul key={bIdx} className="space-y-2 pl-1">
                          {block.items.map((item, iIdx) => (
                            <li key={iIdx} className="flex items-start gap-2.5">
                              <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      )
                    )}
                  </div>
                </section>
              ))}
            </div>

            {/* Dynamic Corporate & Grievance Contact Details Box */}
            {showCorpCard && (
              <div className="p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/70 space-y-4">
                <div className="flex items-center gap-2 text-sm font-bold text-[#0B1F3A] dark:text-white font-display">
                  <Building2 className="w-4 h-4 text-[#1D4ED8]" />
                  {corpConfig.cardTitle || 'Official Corporate & Grievance Contact Details'}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      {corpConfig.organizationLabel || 'Organization'}
                    </p>
                    <p className="font-semibold text-slate-900 dark:text-white">{corpOrgName}</p>
                    {corpOrgSubtext && (
                      <p className="text-xs text-slate-500">{corpOrgSubtext}</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      {corpConfig.supportDeskLabel || 'Support Desk'}
                    </p>
                    {corpEmail && (
                      <p className="flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                        <a href={`mailto:${corpEmail}`} className="hover:underline break-all">
                          {corpEmail}
                        </a>
                      </p>
                    )}
                    {corpPhone && (
                      <p className="flex items-center gap-1.5 tabular-nums">
                        <Phone className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                        <span>{corpPhone}</span>
                      </p>
                    )}
                  </div>
                  {corpAddress && (
                    <div className="space-y-1 sm:col-span-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        {corpConfig.addressLabel || 'Registered Office Address'}
                      </p>
                      <p className="flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0 mt-0.5" />
                        <span>{corpAddress}</span>
                      </p>
                    </div>
                  )}
                  {corpHours && (
                    <div className="space-y-1 sm:col-span-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        {corpConfig.hoursLabel || 'Support Hours'}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                        <span>{corpHours}</span>
                      </p>
                    </div>
                  )}
                  {corpConfig.extraNote?.trim() && (
                    <div className="sm:col-span-2 pt-2 border-t border-slate-200/80 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                      {corpConfig.extraNote}
                    </div>
                  )}
                </div>
              </div>
            )}
          </article>
        </div>
      </div>
    </PublicLayout>
  );
}


export function VerifyCertificatePage() {
  const { certificateId } = useParams<{ certificateId: string }>();
  const [cert, setCert] = useState<Certificate | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!certificateId) return;
    getCertificateById(certificateId)
      .then(setCert)
      .catch(() => setCert(null))
      .finally(() => setLoading(false));
  }, [certificateId]);

  const { settings } = useSettings();
  return (
    <PublicLayout>
      <SeoHead
        title={
          cert
            ? `Verified Credential: ${cert.studentName} | ${settings.siteName}`
            : `Verify Certificate | ${settings.siteName}`
        }
        description={
          cert
            ? `Official credential verification for ${cert.studentName} — ${cert.courseTitle} issued by ${settings.siteName}.`
            : `Verify QR-coded academic and professional certificates issued by ${settings.siteName}.`
        }
        canonicalPath={certificateId ? `/verify-certificate/${certificateId}` : '/verify-certificate'}
      />
      <div className="max-w-2xl mx-auto px-4 py-16">
        {loading ? (
          <div className="h-48 rounded-2xl bg-slate-100 dark:bg-slate-900 animate-pulse" />
        ) : !cert ? (
          <div className="p-8 rounded-2xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-center space-y-3">
            <XCircle className="w-10 h-10 text-red-600 mx-auto" />
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Certificate Not Found
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              No issued certificate matches ID <span className="font-mono">{certificateId}</span>.
            </p>
          </div>
        ) : (
          <div className="p-8 rounded-2xl border border-amber-500/40 bg-white dark:bg-slate-900 space-y-6 shadow-sm">
            <BrandLockup size="sm" />
            <div className="flex items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              {cert.status === 'issued' ? (
                <CheckCircle2 className="w-8 h-8 text-emerald-600" />
              ) : (
                <XCircle className="w-8 h-8 text-red-600" />
              )}
              <div>
                <h1 className="text-xl font-bold text-[#0B1F3A] dark:text-white font-display">
                  {cert.status === 'issued' ? 'Verified Credential' : 'Certificate Revoked'}
                </h1>
                <p className="text-xs font-mono text-slate-500">{cert.certificateNumber}</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-sm">
              <div>
                <p className="text-xs text-slate-500">Recipient</p>
                <p className="font-semibold">{cert.studentName}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Program</p>
                <p className="font-semibold">{cert.courseTitle}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Award className="w-4 h-4 text-amber-500" />
              Issued by Professional&apos;s Academy · {BRAND_PARENT_UNIT}
            </div>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}

export function NotFoundPage() {
  const { settings } = useSettings();
  return (
    <PublicLayout>
      <SeoHead
        title={`Page Not Found | ${settings.siteName}`}
        description={`The requested page could not be found on ${settings.siteName}.`}
        noIndex
      />
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-5">
        <p className="text-sm font-mono font-bold text-[#1D4ED8]">404</p>
        <h1 className="text-3xl font-bold text-[#0B1F3A] dark:text-white font-display">
          Page Not Found
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          The requested page does not exist or has moved.
        </p>
        <Link
          to="/"
          className="inline-flex px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] transition-colors"
        >
          Return Home
        </Link>
      </div>
    </PublicLayout>
  );
}

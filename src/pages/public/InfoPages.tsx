import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Award, CheckCircle2, ChevronDown, XCircle } from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { BrandLockup } from '../../components/BrandLockup';
import { SeoHead } from '../../components/SeoHead';
import { useSettings } from '../../contexts/SettingsContext';
import { BRAND_PARENT_UNIT } from '../../data/demoSeedData';
import { getCertificateById } from '../../services/firestoreService';
import type { Certificate } from '../../types/academy';

export function FaqPage() {
  const { settings } = useSettings();
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <PublicLayout>
      <SeoHead
        title={`Frequently Asked Questions | ${settings.siteName}`}
        description={`Answers regarding enrollments, QR-verified certificates, payments, and learning access at ${settings.siteName}.`}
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
          <h1 className="text-3xl sm:text-4xl font-bold font-display">
            Frequently Asked Questions
          </h1>
          <p className="text-sm text-slate-300">
            Answers regarding enrollments, certificates, payments, and learning access.
          </p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-4">
        {settings.faqs.map((faq, idx) => {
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
        })}
      </div>
    </PublicLayout>
  );
}

export function LegalPolicyPage({
  type,
}: {
  type: 'privacy' | 'terms' | 'refund';
}) {
  const { settings } = useSettings();
  const titleMap = {
    privacy: 'Privacy Policy',
    terms: 'Terms and Conditions',
    refund: 'Refund & Returns Policy',
  };
  const body =
    type === 'privacy'
      ? settings.privacyPolicy
      : type === 'terms'
      ? settings.termsConditions
      : `${settings.refundPolicy}\n\nCancellation Policy\n${settings.cancellationPolicy}`;

  const canonicalMap = {
    privacy: '/privacy-policy',
    terms: '/terms',
    refund: '/refund-policy',
  };

  return (
    <PublicLayout>
      <SeoHead
        title={`${titleMap[type]} | ${settings.siteName}`}
        description={`Read the ${titleMap[type]} for ${settings.siteName} (${BRAND_PARENT_UNIT}).`}
        canonicalPath={canonicalMap[type]}
      />
      <section className="bg-[#0B1F3A] text-white border-b border-amber-500/30">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-1.5">
          <p className="text-xs font-semibold text-amber-300">
            {settings.siteName} · {BRAND_PARENT_UNIT}
          </p>
          <h1 className="text-3xl font-bold font-display">
            {titleMap[type]}
          </h1>
        </div>
      </section>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
          {body}
        </div>
      </div>
    </PublicLayout>
  );
}

export function SitemapPage() {
  const sections = [
    {
      title: 'Public Website',
      links: [
        { to: '/', label: 'Home' },
        { to: '/courses', label: 'Course Marketplace' },
        { to: '/tutorials', label: 'Tutor Materials & Video Tutorials' },
        { to: '/categories', label: 'Course Categories' },
        { to: '/study-materials', label: 'Study Materials' },
        { to: '/about', label: 'About Us' },
        { to: '/contact', label: 'Contact Us' },
        { to: '/careers', label: 'Careers' },
        { to: '/blog', label: 'Blog & Insights' },
        { to: '/faq', label: 'Frequently Asked Questions' },
        { to: '/privacy-policy', label: 'Privacy Policy' },
        { to: '/terms', label: 'Terms and Conditions' },
        { to: '/refund-policy', label: 'Refund & Returns Policy' },
      ],
    },
    {
      title: 'Accounts & Portals',
      links: [
        { to: '/login', label: 'Student Login' },
        { to: '/admin/login', label: 'Admin & Staff Login' },
        { to: '/register', label: 'Student Registration' },
        { to: '/forgot-password', label: 'Reset Password' },
        { to: '/student/dashboard', label: 'Student Dashboard' },
        { to: '/student/my-courses', label: 'My Courses' },
        { to: '/student/certificates', label: 'My Certificates' },
      ],
    },
  ];

  const { settings } = useSettings();
  return (
    <PublicLayout>
      <SeoHead
        title={`Sitemap | ${settings.siteName}`}
        description={`Navigate all public pages, courses, study materials, and student portals on ${settings.siteName}.`}
        canonicalPath="/sitemap"
      />
      <section className="bg-[#0B1F3A] text-white border-b border-amber-500/30">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-2">
          <div>
            <p className="text-sm sm:text-base font-extrabold text-white tracking-tight font-display">
              Professional&apos;s Academy
            </p>
            <p className="text-xs font-semibold text-amber-300">{BRAND_PARENT_UNIT}</p>
          </div>
          <h1 className="text-3xl font-bold font-display">Sitemap</h1>
        </div>
      </section>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {sections.map((sec) => (
            <div
              key={sec.title}
              className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3"
            >
              <h2 className="text-base font-bold text-[#0B1F3A] dark:text-white font-display">
                {sec.title}
              </h2>
              <ul className="space-y-2 text-sm text-[#1D4ED8] dark:text-blue-400">
                {sec.links.map((l) => (
                  <li key={l.to}>
                    <Link to={l.to} className="hover:underline">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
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

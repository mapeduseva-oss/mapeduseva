import React from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  GraduationCap,
  Laptop,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { BrandLockup } from '../../components/BrandLockup';
import { SeoHead } from '../../components/SeoHead';
import { useSettings } from '../../contexts/SettingsContext';
import { BRAND_PARENT_UNIT } from '../../data/demoSeedData';

const OFFERING_PILLARS = [
  {
    icon: GraduationCap,
    title: 'Instructor-Led & Self-Paced Courses',
    desc: 'Structured curriculum across competitive exams, technology, business, and professional upskilling.',
  },
  {
    icon: Laptop,
    title: 'Hands-On Projects & Assessments',
    desc: 'Apply concepts through practical worksheets, assignments, and timed mock examinations.',
  },
  {
    icon: BookOpen,
    title: 'Focused Tutorials & Study Notes',
    desc: 'Downloadable PDF resources and short-format video tutorials curated by subject-matter educators.',
  },
  {
    icon: Award,
    title: 'QR-Verified Certificates',
    desc: 'Earn verifiable digital completion certificates upon finishing course requirements.',
  },
];

export function AboutPage() {
  const { settings } = useSettings();
  const entityName = (settings.gstLegalName || '').trim() || settings.siteName;

  return (
    <PublicLayout>
      <SeoHead
        title={`About ${settings.siteName} — ${BRAND_PARENT_UNIT}`}
        description={settings.aboutStory}
        canonicalPath="/about"
      />

      <div data-design-section="about">
      {/* Institutional Reference Hero */}
      <section className="bg-[#0B1F3A] text-white border-b-2 border-amber-500/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
            <Link to="/" className="hover:text-amber-300 transition-colors">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-amber-300 font-semibold">About Us</span>
          </div>

          <BrandLockup size="lg" tone="dark" />

          <div className="max-w-3xl space-y-3">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
              <ShieldCheck className="w-3.5 h-3.5" />
              {settings.tagline} · {BRAND_PARENT_UNIT}
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold font-display text-balance">
              About {settings.siteName}
            </h1>
            <p className="text-base text-slate-200 leading-relaxed whitespace-pre-line">
              {settings.aboutStory}
            </p>
          </div>

          {/* Quick Institutional Page Switcher */}
          <nav
            aria-label="Institutional & Policy pages"
            className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/10"
          >
            <Link
              to="/about"
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 text-[#0B1F3A]"
            >
              About Us
            </Link>
            <Link
              to="/privacy-policy"
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-white/10 text-slate-200 hover:bg-white/20 hover:text-white transition-colors"
            >
              Privacy Policy
            </Link>
            <Link
              to="/terms"
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-white/10 text-slate-200 hover:bg-white/20 hover:text-white transition-colors"
            >
              Terms &amp; Conditions
            </Link>
            <Link
              to="/refund-policy"
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-white/10 text-slate-200 hover:bg-white/20 hover:text-white transition-colors"
            >
              Refund &amp; Returns Policy
            </Link>
          </nav>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-16">
        {/* Achievements / Impact Metrics */}
        {(settings.achievements || []).length > 0 && (
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {settings.achievements.map((ach, idx) => (
              <div
                key={idx}
                className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1 shadow-xs"
              >
                <p className="text-2xl sm:text-3xl font-bold text-[#0B1F3A] dark:text-white font-display tabular-nums">
                  {ach.value}
                </p>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {ach.label}
                </p>
              </div>
            ))}
          </section>
        )}

        {/* Mission & Vision */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-3 hover:border-[#1D4ED8]/40 transition-colors">
            <p className="text-xs font-mono font-semibold text-amber-700 dark:text-amber-400">01</p>
            <h2 className="text-xl font-bold text-[#0B1F3A] dark:text-white font-display">
              Our Mission
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {settings.aboutMission}
            </p>
          </div>
          <div className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-3 hover:border-[#1D4ED8]/40 transition-colors">
            <p className="text-xs font-mono font-semibold text-amber-700 dark:text-amber-400">02</p>
            <h2 className="text-xl font-bold text-[#0B1F3A] dark:text-white font-display">
              Our Vision
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {settings.aboutVision}
            </p>
          </div>
        </section>

        {/* What We Offer Pillars (Reference Format) */}
        <section className="space-y-6">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 uppercase tracking-wider">
              What We Offer
            </p>
            <h2 className="text-2xl font-bold text-[#0B1F3A] dark:text-white font-display">
              Comprehensive Digital Learning Ecosystem
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {OFFERING_PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3 hover:border-[#1D4ED8]/40 transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-blue-400 flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-[#0B1F3A] dark:text-white font-display">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Teaching Methodology & Why Choose Us */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-6 space-y-4">
            <h2 className="text-2xl font-bold text-[#0B1F3A] dark:text-white font-display">
              Teaching Methodology &amp; Learning Approach
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {settings.aboutMethodology}
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {settings.aboutApproach}
            </p>
          </div>
          <div className="lg:col-span-6 space-y-4">
            <h2 className="text-2xl font-bold text-[#0B1F3A] dark:text-white font-display">
              Why Choose {settings.siteName}
            </h2>
            <ul className="space-y-3">
              {(settings.whyChooseUs || []).map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Academic Leadership & Faculty */}
        {(settings.teamMembers || []).length > 0 && (
          <section className="space-y-6">
            <h2 className="text-2xl font-bold text-[#0B1F3A] dark:text-white font-display">
              Academic Leadership &amp; Faculty
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {settings.teamMembers.map((member) => {
                const initials =
                  (member.name || 'L')
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((p) => p.charAt(0).toUpperCase())
                    .join('') || 'L';
                return (
                  <div
                    key={member.id}
                    className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 hover:border-[#1D4ED8]/50 hover:-translate-y-0.5 hover:shadow-md transition-all duration-200"
                  >
                    <div className="flex items-center gap-4">
                      {member.photo ? (
                        <img
                          src={member.photo}
                          alt={member.name}
                          referrerPolicy="no-referrer"
                          className="w-14 h-14 rounded-full object-cover border border-amber-500/40 shrink-0"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-full bg-[#0B1F3A] text-amber-300 font-bold text-base flex items-center justify-center border border-amber-500/40 shrink-0">
                          {initials}
                        </div>
                      )}
                      <div>
                        <h3 className="text-base font-bold text-[#0B1F3A] dark:text-white">
                          {member.name}
                        </h3>
                        <p className="text-xs font-medium text-[#1D4ED8] dark:text-blue-400">
                          {member.role}
                        </p>
                      </div>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {member.bio}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Partners */}
        {(settings.partners || []).length > 0 && (
          <section className="space-y-6">
            <div>
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                Trusted Collaborations
              </p>
              <h2 className="text-2xl font-bold text-[#0B1F3A] dark:text-white font-display">
                Our Partners
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {(settings.partners || []).map((partner) => {
                const hasValidWebsite =
                  typeof partner.website === 'string' &&
                  /^https?:\/\//i.test(partner.website.trim());
                return (
                  <div
                    key={partner.id}
                    className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-start gap-3.5"
                  >
                    {partner.logoUrl ? (
                      <img
                        src={partner.logoUrl}
                        alt={partner.name}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                        className="w-12 h-12 rounded-xl object-contain border border-slate-200 dark:border-slate-700 bg-white p-1.5 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-[#0B1F3A]/5 dark:bg-slate-800 text-[#0B1F3A] dark:text-amber-300 flex items-center justify-center shrink-0">
                        <Building2 className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1 space-y-1">
                      <h3 className="text-sm font-bold text-[#0B1F3A] dark:text-white leading-snug">
                        {partner.name}
                      </h3>
                      {partner.role && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {partner.role}
                        </p>
                      )}
                      {hasValidWebsite && (
                        <a
                          href={partner.website!.trim()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline"
                        >
                          Visit Website
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Corporate Entity & Registered Office Card (Reference Format) */}
        <section className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/70 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 uppercase tracking-wider">
                Corporate Identity &amp; Support
              </p>
              <h2 className="text-xl font-bold text-[#0B1F3A] dark:text-white font-display">
                Official Organization Details
              </h2>
            </div>
            <Link
              to="/contact"
              className="inline-flex items-center justify-center px-4 py-2 rounded-xl text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] transition-colors shrink-0"
            >
              Contact Admissions &amp; Support
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm text-slate-700 dark:text-slate-300">
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Legal Entity
              </p>
              <p className="font-bold text-[#0B1F3A] dark:text-white flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                {entityName}
              </p>
              <p className="text-xs text-slate-500">{BRAND_PARENT_UNIT}</p>
              {settings.gstin && (
                <p className="text-xs font-mono text-slate-500 pt-0.5">GSTIN: {settings.gstin}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Registered Address
              </p>
              <p className="flex items-start gap-2 text-xs sm:text-sm leading-relaxed">
                <MapPin className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                <span>{settings.address}</span>
              </p>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Official Contact
              </p>
              <p className="flex items-center gap-2 text-xs sm:text-sm">
                <Mail className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                <a href={`mailto:${settings.contactEmail}`} className="hover:underline break-all">
                  {settings.contactEmail}
                </a>
              </p>
              <p className="flex items-center gap-2 text-xs sm:text-sm tabular-nums">
                <Phone className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                <span>{settings.contactPhone}</span>
              </p>
              {settings.officeHours && (
                <p className="flex items-center gap-2 text-xs text-slate-500">
                  <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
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

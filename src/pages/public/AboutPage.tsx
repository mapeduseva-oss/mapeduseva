import React from 'react';
import { Building2, CheckCircle2, ExternalLink } from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { BrandLockup } from '../../components/BrandLockup';
import { SeoHead } from '../../components/SeoHead';
import { useSettings } from '../../contexts/SettingsContext';
import { BRAND_PARENT_UNIT } from '../../data/demoSeedData';

export function AboutPage() {
  const { settings } = useSettings();

  return (
    <PublicLayout>
      <SeoHead
        title={`About ${settings.siteName} — ${BRAND_PARENT_UNIT}`}
        description={settings.aboutStory}
        canonicalPath="/about"
      />
      <section className="bg-[#0B1F3A] text-white border-b border-amber-500/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
          <BrandLockup size="lg" tone="dark" />
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-semibold text-amber-300">
              {settings.tagline} · {BRAND_PARENT_UNIT}
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold font-display text-balance">
              About {settings.siteName}
            </h1>
            <p className="text-base text-slate-200 leading-relaxed">
              {settings.aboutStory}
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-16">
        <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-3 hover:border-[#1D4ED8]/40 transition-colors">
            <p className="text-xs font-mono font-semibold text-amber-700 dark:text-amber-400">01</p>
            <h2 className="text-xl font-bold text-[#0B1F3A] dark:text-white font-display">
              Our Mission
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {settings.aboutMission}
            </p>
          </div>
          <div className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-3 hover:border-[#1D4ED8]/40 transition-colors">
            <p className="text-xs font-mono font-semibold text-amber-700 dark:text-amber-400">02</p>
            <h2 className="text-xl font-bold text-[#0B1F3A] dark:text-white font-display">
              Our Vision
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {settings.aboutVision}
            </p>
          </div>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-6 space-y-4">
            <h2 className="text-2xl font-bold text-[#0B1F3A] dark:text-white font-display">
              Teaching Methodology &amp; Learning Approach
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {settings.aboutMethodology}
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {settings.aboutApproach}
            </p>
          </div>
          <div className="lg:col-span-6 space-y-4">
            <h2 className="text-2xl font-bold text-[#0B1F3A] dark:text-white font-display">
              Why Choose Us
            </h2>
            <ul className="space-y-3">
              {settings.whyChooseUs.map((item, idx) => (
                <li key={idx} className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Achievements */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-6 py-8 border-y border-slate-200 dark:border-slate-800">
          {settings.achievements.map((ach, idx) => (
            <div key={idx} className="space-y-1">
              <p className="text-2xl font-bold text-[#0B1F3A] dark:text-white font-display tabular-nums">
                {ach.value}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{ach.label}</p>
            </div>
          ))}
        </section>

        {/* Team */}
        <section className="space-y-6">
          <h2 className="text-2xl font-bold text-[#0B1F3A] dark:text-white font-display">
            Academic Leadership &amp; Faculty
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {settings.teamMembers.map((member) => (
              <div
                key={member.id}
                className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 hover:border-[#1D4ED8]/50 hover:-translate-y-0.5 hover:shadow-md transition-all duration-200"
              >
                <div className="flex items-center gap-4">
                  {member.photo && (
                    <img
                      src={member.photo}
                      alt={member.name}
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 rounded-full object-cover border border-amber-500/40"
                    />
                  )}
                  <div>
                    <h3 className="text-base font-bold text-[#0B1F3A] dark:text-white">
                      {member.name}
                    </h3>
                    <p className="text-xs font-medium text-[#1D4ED8] dark:text-blue-400">{member.role}</p>
                  </div>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {member.bio}
                </p>
              </div>
            ))}
          </div>
        </section>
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
                  typeof partner.website === 'string' && /^https?:\/\//i.test(partner.website.trim());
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
      </div>
    </PublicLayout>
  );
}

import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Clock, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { AcademyCampusMap } from '../../components/AcademyCampusMap';
import { SeoHead } from '../../components/SeoHead';
import { SocialLinksRow, getActiveSocialPlatforms } from '../../components/SocialLinksRow';
import { useSettings } from '../../contexts/SettingsContext';
import { BRAND_PARENT_UNIT } from '../../data/demoSeedData';
import { makeId, submitContactMessage } from '../../services/firestoreService';

export function ContactPage() {
  const { settings } = useSettings();
  const [searchParams] = useSearchParams();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [subject, setSubject] = useState(searchParams.get('subject') || '');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (name.trim().length < 2 || message.trim().length < 5) {
      setFeedback({ type: 'error', text: 'Please enter a valid name and message.' });
      return;
    }

    setSubmitting(true);
    try {
      await submitContactMessage({
        messageId: makeId('msg'),
        name: name.trim(),
        email: email.trim(),
        mobile: mobile.trim(),
        subject: subject.trim(),
        message: message.trim(),
      });
      setName('');
      setEmail('');
      setMobile('');
      setSubject('');
      setMessage('');
      setFeedback({
        type: 'success',
        text: 'Your inquiry has been saved. Our admissions team will respond shortly.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not submit inquiry.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappHref = `https://wa.me/${(settings.whatsappNumber || '').replace(/\D/g, '')}`;

  return (
    <PublicLayout>
      <SeoHead
        title={`Contact Admissions & Support | ${settings.siteName}`}
        description={`Reach out to ${settings.siteName} (${BRAND_PARENT_UNIT}) for course syllabus questions, institutional cohorts, or student enrollment support.`}
        canonicalPath="/contact"
      />
      <section className="bg-[#0B1F3A] text-white border-b border-amber-500/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-2">
          <div>
            <p className="text-sm sm:text-base font-extrabold text-white tracking-tight font-display">
              {settings.siteName}
            </p>
            <p className="text-xs font-semibold text-amber-300">{BRAND_PARENT_UNIT}</p>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold font-display">
            {settings.contactHeadline || 'Contact Admissions & Support'}
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl">
            {settings.contactSubtitle ||
              'Have a question about a course syllabus, institutional cohort, or enrollment? Reach us directly.'}
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5 shadow-xs"
          >
            <h2 className="text-lg font-bold text-[#0B1F3A] dark:text-white font-display">
              Send an Inquiry
            </h2>

            {feedback && (
              <div
                className={`p-3.5 rounded-xl text-sm border ${
                  feedback.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-200'
                    : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-800 dark:text-red-200'
                }`}
              >
                {feedback.text}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  maxLength={254}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  required
                  minLength={6}
                  maxLength={24}
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Subject
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={200}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Message
              </label>
              <textarea
                rows={4}
                required
                minLength={5}
                maxLength={3000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Sending...' : 'Submit Message'}
            </button>
          </form>

          {/* Info & Map */}
          <div className="lg:col-span-5 space-y-6">
            <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-4">
              <h2 className="text-lg font-bold text-[#0B1F3A] dark:text-white font-display">
                Campus &amp; Office Details
              </h2>
              <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-1" />
                  <span>{settings.address}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                  <div className="space-y-0.5">
                    <a href={`mailto:${settings.contactEmail}`} className="block hover:underline">
                      {settings.contactEmail}
                    </a>
                    {(settings.enquiryEmail || 'enquiry@mapeduseva.co.in') && (
                      <a
                        href={`mailto:${settings.enquiryEmail || 'enquiry@mapeduseva.co.in'}`}
                        className="block hover:underline"
                      >
                        {settings.enquiryEmail || 'enquiry@mapeduseva.co.in'}
                      </a>
                    )}
                    {(settings.inquiryEmail || 'info@mapeduseva.co.in') && (
                      <a
                        href={`mailto:${settings.inquiryEmail || 'info@mapeduseva.co.in'}`}
                        className="block text-xs text-slate-500 dark:text-slate-400 hover:underline"
                      >
                        Send an Inquiry - {settings.inquiryEmail || 'info@mapeduseva.co.in'}
                      </a>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3 tabular-nums">
                  <Phone className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                  <span>{settings.contactPhone}</span>
                </div>
                {settings.officeHours && (
                  <div className="flex items-center gap-3">
                    <Clock className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                    <span>{settings.officeHours}</span>
                  </div>
                )}
              </div>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 hover:-translate-y-0.5 transition-all duration-200"
              >
                <MessageCircle className="w-4 h-4" />
                Chat on WhatsApp
              </a>

              {getActiveSocialPlatforms(settings.socialPlatforms).length > 0 && (
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Connect on Social Platforms
                  </p>
                  <SocialLinksRow
                    platforms={settings.socialPlatforms}
                    tone="light"
                    variant="labeled"
                  />
                </div>
              )}
            </div>

            <AcademyCampusMap
              lat={settings.mapLat}
              lng={settings.mapLng}
              siteName={settings.siteName}
              address={settings.address}
            />
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}

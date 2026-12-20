import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { AcademyCampusMap } from '../../components/AcademyCampusMap';
import { DocumentSectionsView } from '../../components/DocumentSectionsView';
import { SeoHead } from '../../components/SeoHead';
import { SocialLinksRow, getActiveSocialPlatforms } from '../../components/SocialLinksRow';
import { useSettings } from '../../contexts/SettingsContext';
import { BRAND_PARENT_UNIT } from '../../data/demoSeedData';
import { makeId, submitContactMessage } from '../../services/firestoreService';
import {
  COUNTRY_OPTIONS,
  isSafeBgImageUrl,
  resolveContactPageLayout,
} from '../../utils/documentSectionsDefaults';

export function ContactPage() {
  const { settings } = useSettings();
  const [searchParams] = useSearchParams();
  const layout = resolveContactPageLayout(settings.contactPageLayout, settings);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [country, setCountry] = useState(layout.defaultCountry || 'India');
  const [subject, setSubject] = useState(searchParams.get('subject') || '');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Newsletter state
  const [nlEmail, setNlEmail] = useState('');
  const [nlConsent, setNlConsent] = useState(false);
  const [nlSubmitting, setNlSubmitting] = useState(false);
  const [nlFeedback, setNlFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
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
      const effectiveSubject = layout.showSubjectField
        ? subject.trim() || 'Contact Inquiry'
        : `Contact Inquiry${layout.showCountryField && country ? ` (${country})` : ''}`;

      await submitContactMessage({
        messageId: makeId('msg'),
        name: name.trim(),
        email: email.trim(),
        mobile: mobile.trim() || 'Not provided',
        subject: effectiveSubject,
        message:
          layout.showCountryField && country
            ? `Country: ${country}\n\n${message.trim()}`
            : message.trim(),
      });
      setName('');
      setEmail('');
      setMobile('');
      setSubject('');
      setMessage('');
      setFeedback({
        type: 'success',
        text: 'Your message has been sent. Our team will respond shortly.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not send message.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNlFeedback(null);
    const trimmed = nlEmail.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setNlFeedback({ type: 'error', text: 'Please enter a valid email address.' });
      return;
    }
    if (!nlConsent) {
      setNlFeedback({ type: 'error', text: 'Please agree to the privacy policy and terms.' });
      return;
    }
    setNlSubmitting(true);
    try {
      await submitContactMessage({
        messageId: makeId('nl'),
        name: 'Newsletter Subscriber',
        email: trimmed,
        mobile: 'Not provided',
        subject: 'Newsletter Subscription',
        message: `Newsletter signup requested by ${trimmed}. Consent accepted.`,
      });
      setNlEmail('');
      setNlConsent(false);
      setNlFeedback({
        type: 'success',
        text: 'Thank you for subscribing to our updates!',
      });
    } catch (err) {
      setNlFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not subscribe right now.',
      });
    } finally {
      setNlSubmitting(false);
    }
  };

  const whatsappHref = `https://wa.me/${(settings.whatsappNumber || '').replace(/\D/g, '')}`;
  const accent = layout.accentColor || '#3B51A3';
  const hasHeroBg = isSafeBgImageUrl(layout.heroBgImageUrl);
  const overlayAlpha = Math.min(0.95, Math.max(0, layout.heroOverlayOpacity / 100));

  return (
    <PublicLayout>
      <SeoHead
        title={`${layout.heroHeading || 'Contact Us'} | ${settings.siteName}`}
        description={
          layout.heroSubtitle ||
          `Reach out to ${settings.siteName} (${BRAND_PARENT_UNIT}) for course questions, agreements, or support.`
        }
        canonicalPath="/contact"
      />

      {/* Hero Banner matching reference screenshot */}
      <section className="relative overflow-hidden bg-slate-950 text-white">
        {hasHeroBg && (
          <img
            src={layout.heroBgImageUrl}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            backgroundColor: `rgba(15, 23, 42, ${overlayAlpha})`,
          }}
        />
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 text-center space-y-3">
          <h1 className="text-3xl sm:text-5xl font-extrabold font-display tracking-tight">
            {layout.heroHeading || 'Contact Us'}
          </h1>
          {layout.heroSubtitle && (
            <p className="text-sm sm:text-base text-slate-200 max-w-2xl mx-auto leading-relaxed">
              {layout.heroSubtitle}
            </p>
          )}
        </div>
      </section>

      {/* Main 2-Column White Elevated Cards */}
      <div className="bg-slate-50/70 dark:bg-slate-950 py-14 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Card: Need more help? */}
            <aside className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-[0_10px_40px_rgba(15,23,42,0.06)] p-8 sm:p-9 space-y-7">
              <div className="space-y-2.5">
                <h2 className="text-2xl font-extrabold font-display text-slate-900 dark:text-white tracking-tight">
                  {layout.helpCardTitle || 'Need more help?'}
                </h2>
                <div
                  className="w-10 h-0.5 rounded-full"
                  style={{ backgroundColor: accent }}
                />
              </div>

              <div className="space-y-6">
                {settings.contactPhone && (
                  <div className="flex items-start gap-4">
                    <div
                      className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${accent}14`, color: accent }}
                    >
                      <Phone className="w-4 h-4" />
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {layout.callLabel || 'Call Now'}
                      </p>
                      <a
                        href={`tel:${settings.contactPhone.replace(/\s+/g, '')}`}
                        className="text-sm text-slate-600 dark:text-slate-300 hover:underline tabular-nums block"
                      >
                        {settings.contactPhone}
                      </a>
                    </div>
                  </div>
                )}

                {settings.contactEmail && (
                  <div className="flex items-start gap-4">
                    <div
                      className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${accent}14`, color: accent }}
                    >
                      <Mail className="w-4 h-4" />
                    </div>
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {layout.emailLabel || 'Email Address'}
                      </p>
                      <a
                        href={`mailto:${settings.contactEmail}`}
                        className="text-sm text-slate-600 dark:text-slate-300 hover:underline break-all block"
                      >
                        {settings.contactEmail}
                      </a>
                    </div>
                  </div>
                )}

                {settings.address && (
                  <div className="flex items-start gap-4">
                    <div
                      className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${accent}14`, color: accent }}
                    >
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {layout.locationLabel || 'Location'}
                      </p>
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {settings.address}
                      </p>
                    </div>
                  </div>
                )}

                {layout.showOfficeHours && settings.officeHours && (
                  <div className="flex items-start gap-4">
                    <div
                      className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${accent}14`, color: accent }}
                    >
                      <Clock className="w-4 h-4" />
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        Support Hours
                      </p>
                      <p className="text-sm text-slate-600 dark:text-slate-300">
                        {settings.officeHours}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {layout.showWhatsappButton && settings.whatsappNumber && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Chat on WhatsApp
                </a>
              )}

              {layout.showSocialIcons &&
                getActiveSocialPlatforms(settings.socialPlatforms).length > 0 && (
                  <div className="pt-2">
                    <SocialLinksRow
                      platforms={settings.socialPlatforms}
                      tone="light"
                      variant="icon"
                    />
                  </div>
                )}
            </aside>

            {/* Right Card: Get in touch with us. */}
            <form
              onSubmit={handleSubmit}
              className="lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-[0_10px_40px_rgba(15,23,42,0.06)] p-8 sm:p-9 space-y-5"
            >
              <div className="space-y-2.5 pb-1">
                <h2 className="text-2xl font-extrabold font-display text-slate-900 dark:text-white tracking-tight">
                  {layout.formCardTitle || 'Get in touch with us.'}
                </h2>
                <div
                  className="w-10 h-0.5 rounded-full"
                  style={{ backgroundColor: accent }}
                />
              </div>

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

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {layout.nameLabel || 'Name'}
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={layout.namePlaceholder || 'Your name'}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#3B51A3]/40"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {layout.emailFieldLabel || 'Email'}
                </label>
                <input
                  type="email"
                  required
                  maxLength={254}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={layout.emailPlaceholder || 'Your email address'}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#3B51A3]/40"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {layout.phoneLabel || 'Phone'}
                </label>
                <input
                  type="tel"
                  required
                  minLength={6}
                  maxLength={24}
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder={layout.phonePlaceholder || 'Your phone number'}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#3B51A3]/40"
                />
              </div>

              {layout.showCountryField && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {layout.countryLabel || 'Country'}
                  </label>
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#3B51A3]/40"
                  >
                    {COUNTRY_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {layout.showSubjectField && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {layout.subjectLabel || 'Subject'}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={200}
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Subject of your inquiry"
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#3B51A3]/40"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {layout.messageLabel || 'Message'}
                </label>
                <textarea
                  rows={4}
                  required
                  minLength={5}
                  maxLength={3000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={layout.messagePlaceholder || 'Your message'}
                  className="w-full px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#3B51A3]/40"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center px-6 py-2.5 rounded-lg text-sm font-semibold text-white shadow-sm hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
                style={{ backgroundColor: accent }}
              >
                {submitting ? 'Sending...' : layout.submitButtonText || 'Send Message'}
              </button>
            </form>
          </div>

          {layout.showMap && (
            <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-xs bg-white dark:bg-slate-900">
              <AcademyCampusMap
                lat={settings.mapLat}
                lng={settings.mapLng}
                siteName={settings.siteName}
                address={settings.address}
              />
            </div>
          )}
        </div>
      </div>

      {/* Dynamic Downloadable PDF / Document Sections (matching reference "Agreements") */}
      {(settings.contactDocumentSections || []).length > 0 && (
        <div className="bg-white dark:bg-slate-950 py-14 sm:py-16 border-t border-slate-100 dark:border-slate-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <DocumentSectionsView sections={settings.contactDocumentSections} />
          </div>
        </div>
      )}

      {/* Optional Newsletter Subscription Band matching reference */}
      {layout.showNewsletter && (
        <section
          className="text-white py-16 sm:py-20"
          style={{ backgroundColor: layout.newsletterBgColor || '#3949AB' }}
        >
          <div className="max-w-2xl mx-auto px-4 sm:px-6 text-center space-y-5">
            <div className="space-y-1.5">
              <h2 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight">
                {layout.newsletterHeading || 'Subscribe for newsletters'}
              </h2>
              {layout.newsletterSubtitle && (
                <p className="text-sm text-white/85">{layout.newsletterSubtitle}</p>
              )}
            </div>

            <form onSubmit={handleNewsletterSubmit} className="space-y-4">
              <div className="flex flex-col sm:flex-row max-w-xl mx-auto rounded-lg overflow-hidden shadow-md bg-white">
                <input
                  type="email"
                  required
                  value={nlEmail}
                  onChange={(e) => setNlEmail(e.target.value)}
                  placeholder={layout.newsletterPlaceholder || 'Enter your email'}
                  className="flex-1 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={nlSubmitting}
                  className="px-6 py-3 text-sm font-semibold text-white hover:opacity-90 transition-opacity disabled:opacity-50 shrink-0 cursor-pointer"
                  style={{ backgroundColor: layout.newsletterButtonColor || '#E91E63' }}
                >
                  {nlSubmitting ? 'Subscribing...' : layout.newsletterButtonText || 'Subscribe'}
                </button>
              </div>

              <label className="inline-flex items-center justify-center gap-2 text-xs text-white/90 cursor-pointer">
                <input
                  type="checkbox"
                  checked={nlConsent}
                  onChange={(e) => setNlConsent(e.target.checked)}
                  className="rounded border-white/40"
                />
                <span>
                  {layout.newsletterConsentText || 'I agree with privacy policy and terms'}
                </span>
                <Link to="/privacy-policy" className="underline hover:text-white">
                  Privacy
                </Link>
              </label>

              {nlFeedback && (
                <p
                  className={`text-xs font-semibold ${
                    nlFeedback.type === 'success' ? 'text-emerald-200' : 'text-amber-200'
                  }`}
                >
                  {nlFeedback.text}
                </p>
              )}
            </form>
          </div>
        </section>
      )}
    </PublicLayout>
  );
}

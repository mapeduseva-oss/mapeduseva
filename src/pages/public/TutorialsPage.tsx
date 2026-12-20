import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Search } from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { SeoHead } from '../../components/SeoHead';
import { TutorialCard } from '../../components/TutorialCard';
import { DocumentSectionsView } from '../../components/DocumentSectionsView';
import { useSettings } from '../../contexts/SettingsContext';
import { BRAND_PARENT_UNIT, DEMO_TUTORIALS } from '../../data/demoSeedData';
import {
  makeId,
  submitContactMessage,
  subscribePublishedTutorials,
} from '../../services/firestoreService';
import {
  isSafeBgImageUrl,
  resolveTutorialsPageLayout,
} from '../../utils/documentSectionsDefaults';
import type { TutorialItem } from '../../types/academy';

export function TutorialsPage() {
  const { settings } = useSettings();
  const layout = resolveTutorialsPageLayout(settings.tutorialsPageLayout, settings);

  const [tutorials, setTutorials] = useState<TutorialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  // Newsletter state
  const [nlEmail, setNlEmail] = useState('');
  const [nlConsent, setNlConsent] = useState(false);
  const [nlSubmitting, setNlSubmitting] = useState(false);
  const [nlFeedback, setNlFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    setHeroImgFailed(false);
  }, [layout.heroBgImageUrl]);

  useEffect(() => {
    setLoading(true);
    const unsubscribe = subscribePublishedTutorials(
      (live) => {
        setTutorials(live.length > 0 ? live : (DEMO_TUTORIALS as TutorialItem[]));
        setLoading(false);
      },
      () => {
        setTutorials(DEMO_TUTORIALS as TutorialItem[]);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(tutorials.map((t) => t.category).filter(Boolean)));
    return ['All', ...unique];
  }, [tutorials]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tutorials.filter((t) => {
      if (selectedCategory !== 'All' && t.category !== selectedCategory) return false;
      if (q) {
        return (
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.mentorName.toLowerCase().includes(q) ||
          (t.tags || []).some((tag) => tag.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [tutorials, selectedCategory, search]);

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
        message: `Newsletter signup from Tutorials page by ${trimmed}. Consent accepted.`,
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

  const hasHeroBg = isSafeBgImageUrl(layout.heroBgImageUrl) && !heroImgFailed;
  const overlayAlpha = Math.min(0.95, Math.max(0, layout.heroOverlayOpacity / 100));
  const accent = layout.accentColor || '#1D4ED8';
  const gridColsClass =
    layout.gridColumns === 2
      ? 'grid-cols-1 sm:grid-cols-2'
      : layout.gridColumns === 3
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';
  const hasFilterBar = layout.showCategoryFilters || layout.showSearchBar;

  return (
    <PublicLayout>
      <SeoHead
        title={`${layout.heroHeading || 'Tutor Materials & Video Tutorials'} | ${settings.siteName}`}
        description={
          layout.heroSubtitle ||
          `Browse mentor-led video tutorials, exam sprint workshops, downloadable handouts, and practical walkthroughs at ${settings.siteName} (${BRAND_PARENT_UNIT}).`
        }
        canonicalPath="/tutorials"
      />

      {/* Customizable Hero Banner */}
      <section
        className="relative overflow-hidden text-white border-b border-amber-500/30"
        style={{ backgroundColor: layout.heroBgColor || '#0B1F3A' }}
      >
        {hasHeroBg && (
          <img
            src={layout.heroBgImageUrl}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        {hasHeroBg && (
          <div
            className="absolute inset-0"
            style={{ backgroundColor: `rgba(11, 31, 58, ${overlayAlpha})` }}
          />
        )}
        <div
          className={`relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-2.5 ${
            layout.heroTextAlign === 'center' ? 'text-center' : 'text-left'
          }`}
        >
          {layout.heroShowBrandLockup && (
            <div>
              <p className="text-sm sm:text-base font-extrabold text-white tracking-tight font-display">
                {settings.siteName}
              </p>
              <p className="text-xs font-semibold text-amber-300">{BRAND_PARENT_UNIT}</p>
            </div>
          )}
          <h1 className="text-3xl sm:text-4xl font-bold font-display tracking-tight">
            {layout.heroHeading || 'Tutor Material & Video Tutorials'}
          </h1>
          {layout.heroSubtitle && (
            <p
              className={`text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed ${
                layout.heroTextAlign === 'center' ? 'mx-auto' : ''
              }`}
            >
              {layout.heroSubtitle}
            </p>
          )}
        </div>
      </section>

      {/* Main Content Area — intentionally NOT tagged with data-design-section="tutorials"
          so the dark homepage tutorials band style never overrides this page's normal color. */}
      <div
        className={layout.pageBgColor ? '' : 'bg-white dark:bg-slate-950'}
        style={layout.pageBgColor ? { backgroundColor: layout.pageBgColor } : undefined}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
          {hasFilterBar && (
            <div
              className={`flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center p-4 rounded-2xl border border-slate-200 dark:border-slate-800 ${
                layout.filterBarBgColor ? '' : 'bg-slate-50/90 dark:bg-slate-900/75'
              }`}
              style={
                layout.filterBarBgColor
                  ? { backgroundColor: layout.filterBarBgColor }
                  : undefined
              }
            >
              {layout.showCategoryFilters && (
                <div className="flex flex-wrap gap-1.5">
                  {categories.map((cat) => {
                    const active = selectedCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'text-white shadow-xs'
                            : 'bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-slate-400'
                        }`}
                        style={active ? { backgroundColor: accent } : undefined}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              )}

              {layout.showSearchBar && (
                <div className="relative w-full md:w-72 md:ml-auto">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={layout.searchPlaceholder || 'Search tutorials or tags...'}
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  />
                </div>
              )}
            </div>
          )}

          {loading ? (
            <div className={`grid ${gridColsClass} gap-5`}>
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-96 rounded-2xl bg-slate-100 dark:bg-slate-900 animate-pulse border border-slate-200 dark:border-slate-800"
                />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30 space-y-2">
              <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {layout.emptyStateText || 'No tutorials match your selected category or search query.'}
              </p>
            </div>
          ) : (
            <div className={`grid ${gridColsClass} gap-5`}>
              {filtered.map((tut) => (
                <TutorialCard key={tut.tutorialId} tutorial={tut} />
              ))}
            </div>
          )}

          {/* Admin-Managed Downloadable PDF / Document Sections */}
          {(settings.tutorialDocumentSections || []).length > 0 && (
            <div className="pt-8 border-t border-slate-200 dark:border-slate-800">
              <DocumentSectionsView sections={settings.tutorialDocumentSections} />
            </div>
          )}
        </div>
      </div>

      {/* Customizable Bottom Newsletter Subscription Band */}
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

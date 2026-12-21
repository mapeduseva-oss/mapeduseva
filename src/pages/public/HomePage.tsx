import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  GraduationCap,
  Laptop,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { CourseCard } from '../../components/CourseCard';
import { BundleCard } from '../../components/BundleCard';
import { TutorialCard } from '../../components/TutorialCard';
import { PartnersMarquee, resolvePartnersSectionConfig } from '../../components/PartnersMarquee';
import { HeroShowcaseCarousel } from '../../components/HeroShowcaseCarousel';
import { SeoHead } from '../../components/SeoHead';
import { sanitizeHexColor } from '../../components/DesignStyleInjector';
import { SafeStyleTag } from '../../components/SafeStyleTag';
import { getActiveSocialPlatforms } from '../../components/SocialLinksRow';
import { useAuth } from '../../contexts/AuthContext';
import { useAuthModal } from '../../contexts/AuthModalContext';
import { useSettings } from '../../contexts/SettingsContext';
import { formatStatDisplayValue, resolvePublicStatItems } from '../../utils/publicStats';
import { isSafeCssColor, isSafeImageUrl, syncHeroFieldsFromShowcase } from '../../utils/showcaseUtils';
import {
  BRAND_LOGO_PATH,
  BRAND_PARENT_UNIT,
  DEFAULT_WEBSITE_SETTINGS,
  DEMO_CATEGORIES,
  DEMO_COURSES,
  DEMO_TUTORIALS,
  GENERATED_ASSETS,
  seedDemoDataToFirestore,
} from '../../data/demoSeedData';
import {
  getActiveCategories,
  getActiveInstructors,
  getPublicStats,
  getPublishedBundles,
  getPublishedCourses,
  getPublishedTutorials,
  getStudentEnrollments,
} from '../../services/firestoreService';
import type {
  Category,
  Course,
  CourseBundle,
  PublicStats,
  TutorialItem,
  WhyChooseIconType,
} from '../../types/academy';

function WhyChooseCardIcon({ icon }: { icon: WhyChooseIconType }) {
  const cls = 'w-10 h-10 text-[#3B4CCA] dark:text-blue-400 mx-auto';
  switch (icon) {
    case 'graduation':
      return <GraduationCap className={cls} />;
    case 'laptop':
      return <Laptop className={cls} />;
    case 'award':
      return <Award className={cls} />;
    case 'clock':
      return <Clock className={cls} />;
    case 'book':
      return <BookOpen className={cls} />;
    case 'shield':
      return <ShieldCheck className={cls} />;
    case 'sparkles':
      return <Sparkles className={cls} />;
    case 'users':
      return <Users className={cls} />;
    default:
      return <GraduationCap className={cls} />;
  }
}

function LearnerAvatar({ name, photoUrl }: { name: string; photoUrl?: string }) {
  const [imgFailed, setImgFailed] = useState(false);
  const initials = name
    .replace(/\(Demo\)/gi, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('') || 'L';

  if (photoUrl && !imgFailed) {
    return (
      <img
        src={photoUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className="w-12 h-12 rounded-full bg-[#0B1F3A] text-amber-300 font-bold text-sm flex items-center justify-center shrink-0"
    >
      {initials}
    </div>
  );
}

export function HomePage() {
  const { firebaseUser, isAdmin } = useAuth();
  const { openAuthModal } = useAuthModal();
  const { settings, effectiveShowcaseConfig, previewShowcase } = useSettings();
  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState('');
  const [courses, setCourses] = useState<Course[]>([]);
  const [bundles, setBundles] = useState<CourseBundle[]>([]);
  const [tutorials, setTutorials] = useState<TutorialItem[]>([]);
  const [tutorialCategory, setTutorialCategory] = useState('All');
  const [categories, setCategories] = useState<Category[]>([]);
  const [instructorCount, setInstructorCount] = useState(0);
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [enrolledIds, setEnrolledIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [usingDemoPreview, setUsingDemoPreview] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [liveCourses, liveCats, liveInstructors, liveStats, liveBundles, liveTutorials] =
        await Promise.all([
          getPublishedCourses(),
          getActiveCategories(),
          getActiveInstructors(),
          getPublicStats(),
          getPublishedBundles().catch(() => []),
          getPublishedTutorials().catch(() => []),
        ]);
      setBundles(liveBundles);
      setTutorials(liveTutorials.length > 0 ? liveTutorials : (DEMO_TUTORIALS as TutorialItem[]));

      if (liveCourses.length === 0) {
        setCourses(DEMO_COURSES as Course[]);
        setCategories(DEMO_CATEGORIES as Category[]);
        setInstructorCount(0);
        setUsingDemoPreview(true);
      } else {
        setCourses(liveCourses);
        setCategories(liveCats);
        setInstructorCount(liveInstructors.length);
        setUsingDemoPreview(false);
      }
      setStats(liveStats);
    } catch (err) {
      console.error('Error loading homepage catalog:', err);
      setCourses(DEMO_COURSES as Course[]);
      setCategories(DEMO_CATEGORIES as Category[]);
      setTutorials(DEMO_TUTORIALS as TutorialItem[]);
      setUsingDemoPreview(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!firebaseUser) {
      setEnrolledIds(new Set());
      return;
    }
    getStudentEnrollments(firebaseUser.uid)
      .then((list) =>
        setEnrolledIds(
          new Set(
            list
              .filter(
                (e) =>
                  e.paymentStatus === 'paid' &&
                  (e.enrollmentStatus === 'active' || e.enrollmentStatus === 'completed')
              )
              .map((e) => e.courseId)
          )
        )
      )
      .catch(() => {});
  }, [firebaseUser]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/courses?q=${encodeURIComponent(searchTerm.trim())}`);
  };

  const [seedError, setSeedError] = useState<string | null>(null);

  const handleSeedDemo = async () => {
    setSeeding(true);
    setSeedError(null);
    try {
      await seedDemoDataToFirestore();
      await loadData();
    } catch (err) {
      setSeedError(
        err instanceof Error
          ? err.message
          : 'Unable to initialize demonstration catalog in Firestore.'
      );
    } finally {
      setSeeding(false);
    }
  };

  const featuredCourses = courses.filter((c) => c.featured).slice(0, 6);
  const displayCourses = featuredCourses.length > 0 ? featuredCourses : courses.slice(0, 6);

  const tutorialCategories = useMemo(() => {
    const unique = Array.from(new Set(tutorials.map((t) => t.category).filter(Boolean)));
    return ['All', ...unique];
  }, [tutorials]);

  const filteredTutorials = useMemo(() => {
    const list =
      tutorialCategory === 'All'
        ? tutorials
        : tutorials.filter((t) => t.category === tutorialCategory);
    return list.slice(0, 8);
  }, [tutorials, tutorialCategory]);

  const liveMetrics = useMemo(
    () =>
      resolvePublicStatItems(stats, {
        totalCourses: usingDemoPreview ? 0 : courses.length,
        registeredStudents: 0,
        expertInstructors: usingDemoPreview ? 0 : instructorCount,
        successfulEnrollments: 0,
      }),
    [stats, usingDemoPreview, courses.length, instructorCount]
  );

  const statsGridClass = useMemo(() => {
    const count = liveMetrics.length;
    if (count <= 1) return 'grid-cols-1 max-w-sm mx-auto';
    if (count === 2) return 'grid-cols-2 max-w-2xl mx-auto';
    if (count === 3) return 'grid-cols-1 sm:grid-cols-3';
    if (count === 5) return 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5';
    if (count >= 6) return 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4';
    return 'grid-cols-2 lg:grid-cols-4';
  }, [liveMetrics.length]);

  const activeSocialUrls = getActiveSocialPlatforms(settings.socialPlatforms).map(
    (s) => s.safeUrl
  );

  const heroShowcaseSection = effectiveShowcaseConfig.sections.hero_showcase;
  const promoCtaSection = effectiveShowcaseConfig.sections.promo_cta;
  const customPromoSection = effectiveShowcaseConfig.sections.custom_promo;

  const syncedPreviewHero = useMemo(() => {
    if (!previewShowcase || !heroShowcaseSection) return null;
    return syncHeroFieldsFromShowcase(
      heroShowcaseSection,
      settings.heroCard,
      settings.heroBackground
    );
  }, [previewShowcase, heroShowcaseSection, settings.heroCard, settings.heroBackground]);

  const heroCard = {
    ...DEFAULT_WEBSITE_SETTINGS.heroCard!,
    ...(settings.heroCard || {}),
    ...(syncedPreviewHero ? syncedPreviewHero.heroCard : {}),
  };
  const heroBg = {
    ...DEFAULT_WEBSITE_SETTINGS.heroBackground!,
    ...(settings.heroBackground || {}),
    ...(syncedPreviewHero ? syncedPreviewHero.heroBackground : {}),
  };

  const showHeroCard = heroCard.enabled !== false;
  const heroBgImageUrl = typeof heroBg.imageUrl === 'string' ? heroBg.imageUrl.trim() : '';

  const cardSize = heroCard.cardSize || 'large';

  const heroContainerMaxClass =
    showHeroCard && (cardSize === 'large' || cardSize === 'xlarge' || cardSize === 'full')
      ? 'max-w-[1440px]'
      : 'max-w-7xl';

  const heroTextColClass = !showHeroCard
    ? 'lg:col-span-12 max-w-3xl'
    : cardSize === 'full'
    ? 'lg:col-span-12 max-w-4xl'
    : cardSize === 'xlarge'
    ? 'lg:col-span-5'
    : cardSize === 'large'
    ? 'lg:col-span-6'
    : cardSize === 'compact'
    ? 'lg:col-span-8'
    : 'lg:col-span-7';

  const heroCardColClass =
    cardSize === 'full'
      ? 'lg:col-span-12'
      : cardSize === 'xlarge'
      ? 'lg:col-span-7'
      : cardSize === 'large'
      ? 'lg:col-span-6'
      : cardSize === 'compact'
      ? 'lg:col-span-4'
      : 'lg:col-span-5';

  const heroDynamicCss = useMemo(() => {
    const heroBgColor = sanitizeHexColor(heroBg.backgroundColor) || '#0B1120';
    const heroGradFrom = sanitizeHexColor(heroBg.gradientFrom) || '#0B1120';
    const heroGradTo = sanitizeHexColor(heroBg.gradientTo) || '#1E293B';
    const heroImgOpacity = Math.min(100, Math.max(0, Number(heroBg.imageOpacity ?? 20))) / 100;
    const heroOverlayOpacity = Math.min(100, Math.max(0, Number(heroBg.overlayOpacity ?? 85))) / 100;

    return `
      #hero-banner-section {
        background: ${
          heroBg.backgroundType === 'gradient'
            ? `linear-gradient(135deg, ${heroGradFrom} 0%, ${heroGradTo} 100%)`
            : heroBgColor
        };
      }
      #hero-banner-bg-image {
        opacity: ${heroImgOpacity};
      }
      #hero-banner-bg-scrim {
        background: linear-gradient(90deg, ${heroBg.backgroundType === 'gradient' ? heroGradFrom : heroBgColor} 0%, ${heroBg.backgroundType === 'gradient' ? heroGradFrom : heroBgColor} 55%, transparent 100%);
        opacity: ${heroOverlayOpacity};
      }
    `;
  }, [heroBg]);

  return (
    <PublicLayout>
      <SafeStyleTag id="home-hero-dynamic-style" css={heroDynamicCss} />
      <SeoHead
        title={settings.seoTitle || `${settings.siteName} — ${BRAND_PARENT_UNIT}`}
        description={
          settings.seoDescription ||
          `${settings.siteName} (${BRAND_PARENT_UNIT}) offers structured mentor-led courses, study materials, mock exams, and QR-verified certificates.`
        }
        image={GENERATED_ASSETS.hero || settings.logo || BRAND_LOGO_PATH}
        imageAlt={`${settings.siteName} — ${BRAND_PARENT_UNIT}`}
        canonicalPath="/"
        structuredData={{
          '@context': 'https://schema.org',
          '@type': 'EducationalOrganization',
          name: `${settings.siteName} — ${BRAND_PARENT_UNIT}`,
          description: settings.seoDescription || settings.heroSubtitle,
          url: typeof window !== 'undefined' ? window.location.origin : undefined,
          ...(activeSocialUrls.length > 0 ? { sameAs: activeSocialUrls } : {}),
        }}
      />
      {/* Hero Section — Admin-customizable background & showcase card */}
      <section
        id="hero-banner-section"
        data-design-section="hero"
        className="relative bg-[#0B1120] text-white overflow-hidden border-b border-amber-500/25"
      >
        {heroBgImageUrl && (
          <>
            <img
              id="hero-banner-bg-image"
              src={heroBgImageUrl}
              alt=""
              aria-hidden="true"
              data-design-backdrop="true"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
            />
            <div
              id="hero-banner-bg-scrim"
              data-design-backdrop="true"
              className="absolute inset-0 pointer-events-none"
            />
          </>
        )}

        <div className={`relative ${heroContainerMaxClass} mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-14 lg:pt-16 lg:pb-20`}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className={`${heroTextColClass} flex flex-col justify-center space-y-6`}>
              <p
                data-design-section="heroEyebrow"
                data-design-eyebrow="true"
                className="text-base sm:text-lg lg:text-xl font-extrabold uppercase tracking-wider text-amber-400 leading-snug"
              >
                {settings.siteName} · {BRAND_PARENT_UNIT}
              </p>

              <h1 className="text-3xl sm:text-4xl lg:text-[50px] font-extrabold text-white leading-[1.1] tracking-tight text-balance font-display">
                {settings.heroTitle}
              </h1>

              <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
                {settings.heroSubtitle}
              </p>

              <form
                onSubmit={handleSearchSubmit}
                className="flex flex-col sm:flex-row gap-3 max-w-xl pt-1"
              >
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search courses, exams, skills..."
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-white/15 bg-white/95 dark:bg-slate-900/95 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-3 rounded-xl text-sm font-bold bg-[#1D4ED8] text-white hover:bg-[#1E40AF] transition-all duration-200 whitespace-nowrap shrink-0"
                >
                  Search Catalog
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/courses"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold bg-amber-400 text-[#0B1120] hover:bg-amber-300 hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 whitespace-nowrap shrink-0"
                >
                  Browse Courses
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/tutorials"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold border border-white/25 bg-white/10 text-white hover:bg-white/20 hover:-translate-y-0.5 transition-all duration-200 whitespace-nowrap shrink-0"
                >
                  Video Tutorials
                </Link>
              </div>
            </div>

            {showHeroCard && (
              <div className={heroCardColClass}>
                <HeroShowcaseCarousel heroCard={heroCard} cardId="hero-showcase-card" />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Clean Light KPI Stats Bar — Dynamic & Admin-Customizable */}
      {(loading || liveMetrics.length > 0) && (
        <section
          data-design-section="stats"
          className="bg-[#FAFAFA] dark:bg-slate-950 border-b border-slate-200/80 dark:border-slate-800/80 font-['Inter',system-ui,sans-serif]"
        >
          <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid ${statsGridClass} gap-6 text-center`}>
            {liveMetrics.map((m) => {
              const display = loading ? '—' : formatStatDisplayValue(m.value);
              return (
                <div key={m.id} className="space-y-2 px-2">
                  <p
                    data-design-heading="true"
                    className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#CFA229] dark:text-amber-400 leading-tight tracking-tight break-words"
                  >
                    {display.split(/(\+)/g).map((part, pIdx) =>
                      part === '+' ? (
                        <span
                          key={pIdx}
                          className="inline-block font-bold text-[1em] leading-none align-baseline"
                        >
                          +
                        </span>
                      ) : (
                        <React.Fragment key={pIdx}>{part}</React.Fragment>
                      )
                    )}
                  </p>
                  <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400 break-words">
                    {m.label}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Demo Preview Notice if Firestore catalog hasn't been initialized yet */}
      {usingDemoPreview && (
        <section className="bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-900/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-amber-950 dark:text-amber-200">
            <div className="space-y-1">
              <p>
                <strong>Demonstration Catalog Preview:</strong> Live Firestore course collection is currently empty. Courses shown below are sample demonstration items.
              </p>
              {seedError && (
                <p className="text-red-700 dark:text-red-300 font-semibold">{seedError}</p>
              )}
            </div>
            {isAdmin && (
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeedDemo}
                className="px-3 py-1.5 rounded-lg bg-[#0B1F3A] text-white font-semibold hover:bg-[#1D4ED8] transition-colors shrink-0 disabled:opacity-50"
              >
                {seeding ? 'Seeding Firestore...' : 'Initialize Demo Data in Firestore'}
              </button>
            )}
          </div>
        </section>
      )}

      {/* Featured Courses Section */}
      <section data-design-section="courses" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0B1F3A] dark:text-white font-display tracking-tight">
            Featured Courses
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Start learning with our most popular courses curated by our academic board
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-96 rounded-2xl bg-slate-100 dark:bg-slate-900 animate-pulse border border-slate-200 dark:border-slate-800"
              />
            ))}
          </div>
        ) : (
          <div data-showcase-grid="courses" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayCourses.map((course) => (
              <CourseCard
                key={course.courseId}
                course={course}
                enrolled={enrolledIds.has(course.courseId)}
              />
            ))}
          </div>
        )}

        <div className="text-center pt-2">
          <Link
            to="/courses"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 text-[#0B1F3A] dark:text-white hover:border-[#0B1F3A] dark:hover:border-amber-400 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors"
          >
            View All Courses
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Course Bundles Section */}
      {bundles.length > 0 && (
        <section data-design-section="bundles" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800/80 pb-5">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                Multi-Course Savings
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1F3A] dark:text-white font-display">
                Course Bundles
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Enroll in grouped multi-course pathways at discounted bundle pricing.
              </p>
            </div>
            <Link
              to="/courses#bundles"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
            >
              View All Bundles
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div data-showcase-grid="bundles" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {bundles.slice(0, 3).map((b) => (
              <BundleCard
                key={b.bundleId}
                bundle={b}
                includedCourses={courses.filter((c) => b.courseIds.includes(c.courseId))}
                enrolled={b.courseIds.length > 0 && b.courseIds.every((id) => enrolledIds.has(id))}
              />
            ))}
          </div>
        </section>
      )}

      {/* Optional Admin-Managed Highlighted Promotional Banner */}
      {customPromoSection?.enabled && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <div
            data-design-section="promo"
            className="relative overflow-hidden rounded-2xl bg-[#0B1F3A] text-white"
            style={{
              backgroundColor: isSafeCssColor(customPromoSection.backgroundColor) || '#0B1F3A',
            }}
          >
            {customPromoSection.backgroundType === 'image' &&
              isSafeImageUrl(customPromoSection.backgroundImageUrl) && (
                <>
                  <img
                    src={customPromoSection.backgroundImageUrl}
                    alt=""
                    aria-hidden="true"
                    data-design-backdrop="true"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
                    style={{
                      opacity: Math.max(0, Math.min(100, customPromoSection.backgroundOpacity)) / 100,
                      objectPosition: customPromoSection.imagePosition,
                    }}
                  />
                  <div
                    data-design-backdrop="true"
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      backgroundColor: isSafeCssColor(customPromoSection.backgroundColor) || '#0B1F3A',
                      opacity: Math.max(0, Math.min(100, customPromoSection.overlayOpacity)) / 100,
                    }}
                  />
                </>
              )}
            <div className="relative z-10 text-center max-w-3xl mx-auto space-y-4 px-4 py-8">
              {customPromoSection.eyebrowText && (
                <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  {customPromoSection.eyebrowText}
                </p>
              )}
              <h2 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight">
                {customPromoSection.headingText || customPromoSection.name}
              </h2>
              {customPromoSection.subtitleText && (
                <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                  {customPromoSection.subtitleText}
                </p>
              )}
              {customPromoSection.ctaText && (
                <div className="pt-1">
                  <Link
                    to={customPromoSection.ctaLink || '/courses'}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold bg-amber-400 text-[#0B1120] hover:bg-amber-300 transition-colors"
                  >
                    {customPromoSection.ctaText}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              )}
            </div>
            {(customPromoSection.cards || []).filter((c) => c.enabled !== false && c.imageUrl).length > 0 && (
              <div
                className="relative z-10 mt-6 grid gap-4"
                style={{
                  gridTemplateColumns: `repeat(${Math.max(1, customPromoSection.cardsPerRowDesktop || 3)}, minmax(0, 1fr))`,
                }}
              >
                {customPromoSection.cards
                  .filter((c) => c.enabled !== false && c.imageUrl)
                  .map((card) => (
                    <div
                      key={card.id}
                      className="rounded-xl overflow-hidden border border-white/15 bg-white/5"
                    >
                      <img
                        src={card.imageUrl}
                        alt={card.imageAlt || card.name}
                        referrerPolicy="no-referrer"
                        className={`w-full aspect-[16/9] ${
                          (card.imageFit || customPromoSection.imageFit) === 'contain'
                            ? 'object-contain p-2'
                            : (card.imageFit || customPromoSection.imageFit) === 'auto'
                            ? 'object-scale-down'
                            : 'object-cover'
                        }`}
                        style={{ objectPosition: card.objectPosition || customPromoSection.imagePosition }}
                      />
                    </div>
                  ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Categories & Methodology */}
      <section data-design-section="categories" className="border-y border-slate-200/80 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/35">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
              Academic Architecture
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1F3A] dark:text-white font-display text-balance">
              Structured Learning Across Key Disciplines
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {settings.aboutMethodology}
            </p>
            <ul className="space-y-3 pt-2">
              {settings.whyChooseUs.map((point, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <Link
                to="/about"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B1F3A] dark:text-white hover:text-[#1D4ED8] transition-colors"
              >
                Read Our Academic Philosophy
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/categories"
                className="text-sm font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline"
              >
                All Categories
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {categories.slice(0, 8).map((cat, idx) => (
              <Link
                key={cat.categoryId}
                to={`/courses?category=${encodeURIComponent(cat.categoryId)}`}
                className="group p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[#1D4ED8] hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 flex items-start justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <p className="text-[11px] font-mono font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </p>
                  <h3 className="text-sm font-bold text-[#0B1F3A] dark:text-slate-100 group-hover:text-[#1D4ED8] dark:group-hover:text-blue-400 transition-colors truncate font-display">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {cat.description || 'Explore structured courses & materials'}
                  </p>
                </div>
                <BookOpen className="w-4 h-4 text-slate-400 group-hover:text-[#1D4ED8] shrink-0 mt-1 transition-colors" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Focused Video Tutorials — Dark Showcase Grid (Reference-matched) */}
      {tutorials.length > 0 && (
        <section data-design-section="tutorials" className="bg-[#0B1120] text-white py-16 lg:py-20 border-b border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white font-display tracking-tight">
                {settings.tutorialsSectionTitle || 'Focused Video Tutorials'}
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                {settings.tutorialsSectionSubtitle ||
                  'The valuable tutorials crafted by our community of certified educators and industry experts'}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 max-w-4xl mx-auto">
              {tutorialCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setTutorialCategory(cat)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 ${
                    tutorialCategory === cat
                      ? 'bg-amber-400 text-[#0B1120] shadow-sm font-bold'
                      : 'bg-white/5 text-slate-200 border border-white/20 hover:bg-white/10 hover:border-amber-300/60'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div data-showcase-grid="tutorials" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {filteredTutorials.map((tut) => (
                <TutorialCard key={tut.tutorialId} tutorial={tut} />
              ))}
            </div>

            <div className="text-center pt-2">
              <Link
                to="/tutorials"
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold bg-amber-400 text-[#0B1120] hover:bg-amber-300 transition-colors shadow-sm"
              >
                Explore All Video Tutorials
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Why Choose Professional's Academy (Reference-matched) */}
      {(settings.whyChooseCards || []).length > 0 && (
        <section data-design-section="whyChoose" className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200/80 dark:border-slate-800/80 py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#1E293B] dark:text-white font-display tracking-tight">
                {settings.whyChooseSectionTitle || `Why Choose ${settings.siteName}?`}
              </h2>
              <div className="w-14 h-1 bg-[#DC2626] mx-auto rounded-full" />
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
                {settings.whyChooseSectionSubtitle ||
                  "We're committed to providing the best learning experience"}
              </p>
            </div>

            <div data-showcase-grid="why_choose" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {(settings.whyChooseCards || []).map((card) => (
                <div
                  key={card.id}
                  data-showcase-card="why_choose"
                  className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 p-7 text-center space-y-3.5"
                >
                  <div className="flex items-center justify-center">
                    <WhyChooseCardIcon icon={card.icon} />
                  </div>
                  <h3 className="text-base font-bold text-[#1E293B] dark:text-white font-display">
                    {card.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {card.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Your Learning Journey (Reference-matched) */}
      {(settings.learningPathSteps || []).length > 0 && (
        <section data-design-section="learningJourney" className="bg-[#EEF2FB] dark:bg-slate-900/50 border-b border-slate-200/80 dark:border-slate-800/80 py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#1E293B] dark:text-white font-display tracking-tight">
                {settings.learningJourneyTitle || 'Your Learning Journey'}
              </h2>
              <div className="w-14 h-1 bg-[#DC2626] mx-auto rounded-full" />
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
                {settings.learningJourneySubtitle || 'Follow a structured path to success'}
              </p>
            </div>

            <div className="max-w-5xl mx-auto space-y-4">
              {(settings.learningPathSteps || []).map((item, idx) => (
                <div
                  key={`${item.step}-${idx}`}
                  className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/75 dark:border-slate-800 shadow-sm px-6 py-5 flex items-center gap-5 hover:shadow-md transition-shadow"
                >
                  <div className="w-11 h-11 rounded-full bg-[#DC2626] text-white font-bold text-base flex items-center justify-center shrink-0 tabular-nums shadow-xs">
                    {idx + 1}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <h3 className="text-base sm:text-lg font-bold text-[#1E293B] dark:text-white font-display">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Institutional & Academic Partners */}
      {(() => {
        const partnersConfig = resolvePartnersSectionConfig(settings.partnersSection);
        const activePartners = (settings.partners || []).filter(
          (p) => p.visible !== false && ((p.name || '').trim() || (p.logoUrl || '').trim())
        );
        if (!partnersConfig.enabled || activePartners.length === 0) return null;
        return (
          <section data-design-section="partners" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-200/80 dark:border-slate-800/80 pb-4">
              <div className="space-y-1">
                {partnersConfig.eyebrow && (
                  <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                    {partnersConfig.eyebrow}
                  </p>
                )}
                <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1F3A] dark:text-white font-display">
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
        );
      })()}

      {/* Learner Outcomes */}
      {settings.testimonials.length > 0 && (
        <section data-design-section="testimonials" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-200/80 dark:border-slate-800/80 pb-4">
            <div>
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                Alumni &amp; Cohort Results
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1F3A] dark:text-white font-display text-balance">
                Learner Outcomes
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {settings.testimonials.some((t) => t.isDemo)
                ? 'Sample demonstration testimonials — editable or removable from Admin CMS.'
                : "Verified learner outcomes from Professional's Academy cohorts."}
            </p>
          </div>
          <div data-showcase-grid="testimonials" className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {settings.testimonials.map((t) => {
              const subtitle = [t.role, t.organization].filter(Boolean).join(' · ');
              return (
                <blockquote
                  key={t.id}
                  data-showcase-card="testimonials"
                  className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                >
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                  <footer className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-3.5">
                    <LearnerAvatar name={t.name} photoUrl={t.photoUrl} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#0B1F3A] dark:text-slate-100 truncate">
                        {t.name}
                      </p>
                      {subtitle && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {subtitle}
                        </p>
                      )}
                      {t.courseTitle && (
                        <p className="text-[11px] text-[#1D4ED8] dark:text-blue-400 truncate mt-0.5">
                          {t.courseTitle}
                        </p>
                      )}
                    </div>
                  </footer>
                </blockquote>
              );
            })}
          </div>
        </section>
      )}

      {/* Ready to Start Learning CTA Banner — Customizable via Showcase & Image Manager */}
      {(() => {
        const ctaBgImg =
          isSafeImageUrl(promoCtaSection?.backgroundImageUrl) || GENERATED_ASSETS.hero;
        const showCtaBgImg = promoCtaSection?.backgroundType !== 'solid' && promoCtaSection?.backgroundType !== 'gradient';
        const ctaImgOpacity =
          Math.max(0, Math.min(100, promoCtaSection?.backgroundOpacity ?? 20)) / 100;
        const ctaOverlayOpacity =
          Math.max(0, Math.min(100, promoCtaSection?.overlayOpacity ?? 75)) / 100;
        const ctaHeading = promoCtaSection?.headingText?.trim() || 'Ready to Start Learning?';
        const ctaSubtitle =
          promoCtaSection?.subtitleText?.trim() ||
          `Join learners advancing their academic and professional goals with ${settings.siteName}.`;
        const ctaBtnText = promoCtaSection?.ctaText?.trim() || 'Get Started';
        const ctaBtnLink = promoCtaSection?.ctaLink?.trim() || '/courses';
        return (
          <section
            data-design-section="cta"
            className="relative bg-[#0B1120] text-white py-16 lg:py-20 overflow-hidden border-t border-slate-800"
          >
            {showCtaBgImg && (
              <>
                <img
                  src={ctaBgImg}
                  alt=""
                  aria-hidden="true"
                  data-design-backdrop="true"
                  referrerPolicy="no-referrer"
                  className={`absolute inset-0 w-full h-full pointer-events-none select-none ${
                    promoCtaSection?.imageFit === 'contain' ? 'object-contain' : 'object-cover'
                  }`}
                  style={{
                    opacity: ctaImgOpacity,
                    objectPosition: promoCtaSection?.imagePosition || 'center center',
                  }}
                />
                <div
                  data-design-backdrop="true"
                  className="absolute inset-0 bg-[#0B1120] pointer-events-none"
                  style={{ opacity: ctaOverlayOpacity }}
                />
              </>
            )}
            <div className="relative max-w-3xl mx-auto px-4 text-center space-y-5">
              {promoCtaSection?.eyebrowText && (
                <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  {promoCtaSection.eyebrowText}
                </p>
              )}
              <h2 className="text-3xl sm:text-4xl font-extrabold font-display tracking-tight">
                {ctaHeading}
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                {ctaSubtitle}
              </p>
              <div className="pt-1">
                <Link
                  to={ctaBtnLink}
                  className="inline-flex items-center gap-2 px-7 py-3 rounded-xl text-sm font-bold bg-amber-400 text-[#0B1120] hover:bg-amber-300 hover:-translate-y-0.5 hover:shadow-lg transition-all duration-200"
                >
                  {ctaBtnText}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </section>
        );
      })()}
    </PublicLayout>
  );
}

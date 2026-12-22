import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Globe,
  Heart,
  Lock,
  PlayCircle,
  ShoppingCart,
  Star,
  Users,
  Video,
  X,
} from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { CourseBulletGlyph, PopupSectionRenderer } from '../../components/CourseQuickViewModal';
import { StarRating, isCourseRatingVisible } from '../../components/StarRating';
import {
  SeoHead,
  buildCourseSeoDescription,
  resolveAbsoluteUrl,
} from '../../components/SeoHead';
import { useAuth } from '../../contexts/AuthContext';
import { useAuthModal } from '../../contexts/AuthModalContext';
import { useCart } from '../../contexts/CartContext';
import { useSettings } from '../../contexts/SettingsContext';
import { formatCompactNumber } from '../../utils/numberFormat';
import { sanitizeSafeMediaSrc } from '../../utils/safeUrl';
import {
  formatCourseDate,
  getEffectiveEnrollmentCloseDate,
  getEnrollmentWindowInfo,
} from '../../utils/courseDates';
import {
  BRAND_LOGO_PATH,
  BRAND_PARENT_UNIT,
  DEMO_COURSES,
  DEMO_INSTRUCTORS,
} from '../../data/demoSeedData';
import {
  addCourseReview,
  getCourseBySlug,
  getCourseChapters,
  getCourseLessons,
  getCourseReviews,
  getInstructorById,
  getSingleEnrollment,
  getUserWishlist,
  isPaidActiveEnrollment,
  makeId,
  syncCourseReviewStats,
  toggleWishlistItem,
} from '../../services/firestoreService';
import { formatINR } from '../../services/paymentService';
import {
  resolveCourseQuickViewConfig,
  resolveEffectivePopupSections,
} from '../../utils/coursePopupDefaults';
import { getVideoEmbedInfo, normalizeVideoInputUrl } from '../../utils/videoUrl';
import type {
  Chapter,
  Course,
  CourseSectionStyle,
  Instructor,
  Lesson,
  Review,
} from '../../types/academy';

export function CourseDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { firebaseUser, profile } = useAuth();
  const { openAuthModal } = useAuthModal();
  const { addToCart } = useCart();
  const { settings } = useSettings();
  const navigate = useNavigate();

  const [course, setCourse] = useState<Course | null>(null);
  const [liveInstructor, setLiveInstructor] = useState<Instructor | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [promoOpen, setPromoOpen] = useState(false);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewMsg, setReviewMsg] = useState('');

  useEffect(() => {
    if (!slug) return;
    (async () => {
      setLoading(true);
      try {
        let found = await getCourseBySlug(slug);
        if (!found) {
          const demo = DEMO_COURSES.find((d) => d.slug === slug);
          if (demo) found = demo as Course;
        }
        setCourse(found);
        if (found) {
          const [ch, ls, rv, inst] = await Promise.all([
            getCourseChapters(found.courseId).catch(() => []),
            getCourseLessons(found.courseId).catch(() => []),
            getCourseReviews(found.courseId).catch(() => []),
            found.instructorId
              ? getInstructorById(found.instructorId).catch(() => null)
              : Promise.resolve(null),
          ]);
          setChapters(ch);
          setLessons(ls);
          setReviews(rv.filter((item) => item.published !== false));
          setLiveInstructor(inst);
        } else {
          setLiveInstructor(null);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [slug]);

  useEffect(() => {
    if (!firebaseUser || !course) return;
    getSingleEnrollment(firebaseUser.uid, course.courseId)
      .then((e) => {
        setIsEnrolled(isPaidActiveEnrollment(e));
      })
      .catch(() => {});
    getUserWishlist(firebaseUser.uid)
      .then((w) => setIsWishlisted(w.some((item) => item.courseId === course.courseId)))
      .catch(() => {});
  }, [firebaseUser, course]);

  const handleBuyOrEnroll = async () => {
    if (!course) return;
    if (isEnrolled) {
      navigate(`/student/learning/${course.courseId}`);
      return;
    }
    if (course.discountedPrice <= 0) {
      return;
    }
    await addToCart(course);
    navigate('/checkout');
  };

  const handleWishlist = async () => {
    if (!firebaseUser || !course) {
      openAuthModal('login', course ? `/courses/${course.slug}` : undefined);
      return;
    }
    await toggleWishlistItem(firebaseUser.uid, course.courseId, isWishlisted);
    setIsWishlisted((v) => !v);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !course) return;
    if (comment.trim().length < 3) return;
    const rev: Omit<Review, 'createdAt'> = {
      reviewId: makeId('rev'),
      studentId: firebaseUser.uid,
      studentName: profile?.fullName || firebaseUser.displayName || 'Student',
      courseId: course.courseId,
      rating,
      comment: comment.trim(),
      verified: isEnrolled,
      published: true,
      createdByAdmin: false,
    };
    await addCourseReview(rev);
    await syncCourseReviewStats(course.courseId);
    setReviews((prev) => [{ ...rev, createdAt: null }, ...prev]);
    setComment('');
    setReviewMsg('Review published.');
  };

  if (loading) {
    return (
      <PublicLayout>
        <SeoHead
          title={`Course Details | ${settings.siteName}`}
          description={`Explore structured curriculum, syllabus modules, and instructor guidance at ${settings.siteName} (${BRAND_PARENT_UNIT}).`}
          canonicalPath={slug ? `/courses/${slug}` : '/courses'}
        />
        <div className="max-w-7xl mx-auto px-4 py-16">
          <div className="h-64 rounded-xl bg-slate-100 dark:bg-slate-900 animate-pulse" />
        </div>
      </PublicLayout>
    );
  }

  if (!course) {
    return (
      <PublicLayout>
        <SeoHead
          title={`Course Not Found | ${settings.siteName}`}
          description={`The requested course could not be found. Browse our live course catalog at ${settings.siteName}.`}
          canonicalPath={slug ? `/courses/${slug}` : '/courses'}
          noIndex
        />
        <div className="max-w-3xl mx-auto px-4 py-24 text-center space-y-4">
          <h1 className="text-2xl font-bold">Course Not Found</h1>
          <Link
            to="/courses"
            className="inline-flex px-4 py-2 rounded-lg text-sm font-semibold bg-[#0B1F3A] text-white"
          >
            Back to Marketplace
          </Link>
        </div>
      </PublicLayout>
    );
  }

  const instructor =
    liveInstructor || DEMO_INSTRUCTORS.find((i) => i.instructorId === course.instructorId);
  const resolvedInstructorName =
    course.instructorName?.trim() || instructor?.name?.trim() || "Professional's Academy Faculty";
  const courseOgImage = course.banner || course.thumbnail || settings.logo || BRAND_LOGO_PATH;
  const resolvedOgImageUrl = resolveAbsoluteUrl(courseOgImage, settings.logo || BRAND_LOGO_PATH);
  const dynamicSeoDescription = buildCourseSeoDescription(course, resolvedInstructorName);
  const baseTitle = course.seoTitle?.trim() || `${course.title} — ${resolvedInstructorName}`;
  const dynamicSeoTitle = baseTitle.toLowerCase().includes(settings.siteName.toLowerCase())
    ? baseTitle
    : `${baseTitle} | ${settings.siteName}`;
  const courseCanonicalPath = `/courses/${course.slug}`;
  const courseStructuredData: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: course.title,
    description: dynamicSeoDescription,
    image: resolvedOgImageUrl,
    inLanguage: course.language || 'English',
    educationalLevel: course.level,
    provider: {
      '@type': 'EducationalOrganization',
      name: `${settings.siteName} — ${BRAND_PARENT_UNIT}`,
      url: typeof window !== 'undefined' ? window.location.origin : undefined,
    },
    hasCourseInstance: {
      '@type': 'CourseInstance',
      courseMode: 'online',
      instructor: {
        '@type': 'Person',
        name: resolvedInstructorName,
      },
    },
    offers: {
      '@type': 'Offer',
      price: course.discountedPrice ?? course.price ?? 0,
      priceCurrency: 'INR',
      availability: 'https://schema.org/InStock',
      url:
        typeof window !== 'undefined'
          ? `${window.location.origin}${courseCanonicalPath}`
          : courseCanonicalPath,
    },
    ...(isCourseRatingVisible(course) && typeof course.rating === 'number'
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: Number(course.rating.toFixed(1)),
            ratingCount: Math.max(1, course.reviewCount || reviews.length || 1),
          },
        }
      : {}),
  };

  const discountPct =
    course.price > 0 && course.discountedPrice < course.price
      ? Math.round(((course.price - course.discountedPrice) / course.price) * 100)
      : 0;

  const cs = course.courseStyle;
  const popupCfg = resolveCourseQuickViewConfig(settings.courseQuickViewConfig);
  const customPageSections =
    Array.isArray(course.popupSections) && course.popupSections.length > 0
      ? resolveEffectivePopupSections(course, popupCfg, 'page')
      : [];

  const getSec = (key: 'description' | 'objectives' | 'requirements' | 'audience' | 'included' | 'faqs') =>
    cs?.sections?.[key];
  const secBoxStyle = (sec?: CourseSectionStyle): React.CSSProperties => ({
    ...(sec?.fontFamily ? { fontFamily: `"${sec.fontFamily}", system-ui, sans-serif` } : {}),
    ...(sec?.bgColor ? { backgroundColor: sec.bgColor } : {}),
    ...(sec?.borderColor
      ? { borderColor: sec.borderColor, borderWidth: '1px', borderStyle: 'solid' }
      : {}),
  });
  const secHeadingStyle = (sec?: CourseSectionStyle): React.CSSProperties => ({
    ...(sec?.headingColor ? { color: sec.headingColor } : {}),
    ...(sec?.headingSizePx ? { fontSize: `${sec.headingSizePx}px`, lineHeight: 1.25 } : {}),
    ...(sec?.fontWeight ? { fontWeight: sec.fontWeight } : {}),
    ...(sec?.fontFamily ? { fontFamily: `"${sec.fontFamily}", system-ui, sans-serif` } : {}),
  });
  const secBodyStyle = (sec?: CourseSectionStyle): React.CSSProperties => ({
    ...(sec?.textColor ? { color: sec.textColor } : {}),
    ...(sec?.bodySizePx ? { fontSize: `${sec.bodySizePx}px`, lineHeight: 1.55 } : {}),
    ...(sec?.fontFamily ? { fontFamily: `"${sec.fontFamily}", system-ui, sans-serif` } : {}),
  });

  const descSec = getSec('description');
  const objSec = getSec('objectives');
  const reqSec = getSec('requirements');
  const audSec = getSec('audience');
  const incSec = getSec('included');
  const faqSec = getSec('faqs');

  return (
    <PublicLayout>
      <SeoHead
        title={dynamicSeoTitle}
        description={dynamicSeoDescription}
        image={courseOgImage}
        imageAlt={`${course.title} — Led by ${resolvedInstructorName} at ${settings.siteName}`}
        type="article"
        canonicalPath={courseCanonicalPath}
        structuredData={courseStructuredData}
      />
      {/* Course Header Banner */}
      <section
        style={{
          ...(cs?.heroBgColor ? { backgroundColor: cs.heroBgColor } : {}),
          ...(cs?.bodyFontFamily ? { fontFamily: `"${cs.bodyFontFamily}", system-ui, sans-serif` } : {}),
        }}
        className="bg-[#0B1F3A] text-white border-b border-slate-800"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-8 space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-amber-300 font-medium">
              <span>{course.categoryName || 'Course'}</span>
              {course.deliveryMode && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{course.deliveryMode}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>{course.level}</span>
              <span aria-hidden="true">·</span>
              <span>{course.language}</span>
              {course.isDemo && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Demonstration Course</span>
                </>
              )}
            </div>

            <div className="space-y-2">
              <h1
                style={{
                  ...(cs?.titleFontFamily ? { fontFamily: `"${cs.titleFontFamily}", system-ui, sans-serif` } : {}),
                  ...(cs?.titleSizePx ? { fontSize: `${cs.titleSizePx}px`, lineHeight: 1.15 } : {}),
                  ...(cs?.titleWeight ? { fontWeight: cs.titleWeight } : {}),
                  ...(cs?.titleColor ? { color: cs.titleColor } : {}),
                }}
                className="text-3xl sm:text-4xl font-bold leading-tight font-display text-balance"
              >
                {course.title}
              </h1>
              {course.subtitle && (
                <p
                  style={cs?.subtitleColor ? { color: cs.subtitleColor } : undefined}
                  className="text-sm sm:text-base font-semibold text-amber-300"
                >
                  {course.subtitle}
                </p>
              )}
            </div>

            <p
              style={cs?.shortDescColor ? { color: cs.shortDescColor } : undefined}
              className="text-base text-slate-300 leading-relaxed max-w-3xl"
            >
              {course.shortDescription}
            </p>

            {cs?.customHighlights && cs.customHighlights.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {cs.customHighlights.map((hl) => (
                  <span
                    key={hl.id}
                    style={{
                      backgroundColor: `${hl.color || '#F59E0B'}24`,
                      borderColor: `${hl.color || '#F59E0B'}66`,
                      color: hl.color || '#FCD34D',
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold"
                  >
                    <span className="opacity-80">{hl.label}:</span>
                    <span className="text-white">{hl.value}</span>
                  </span>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-300 pt-2 tabular-nums">
              {isCourseRatingVisible(course) && typeof course.rating === 'number' && (
                <StarRating
                  value={course.rating}
                  sizeClass="w-4 h-4"
                  valueClassName="text-slate-100 font-semibold"
                  emptyClassName="text-white/30"
                  filledClassName="text-amber-400 fill-amber-400"
                  suffix={<span className="text-slate-300">rating</span>}
                />
              )}
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-blue-300" />
                {course.duration}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-blue-300" />
                {course.language}
              </span>
              {course.accessValidity && (
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  {course.accessValidity}
                </span>
              )}
              {course.batchSchedule && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-blue-300" />
                  {course.batchSchedule}
                </span>
              )}
              {course.maxSeats !== undefined && course.maxSeats > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-amber-300" />
                  Batch Cap: {formatCompactNumber(course.maxSeats)} Seats
                </span>
              )}
              {course.certificateEnabled && (
                <span className="inline-flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-400" />
                  QR-Verified Certificate Included
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-1">
              <p className="text-sm text-slate-300">
                Led by <strong className="text-white">{course.instructorName || instructor?.name}</strong>
              </p>
              {(course.startDate || course.endDate) && (
                <span className="inline-flex items-center gap-1.5 text-xs text-blue-200 tabular-nums">
                  <Calendar className="w-3.5 h-3.5 text-amber-300" />
                  Course Dates:{' '}
                  <strong className="text-white">
                    {course.startDate ? formatCourseDate(course.startDate) : 'TBA'}
                    {course.endDate ? ` – ${formatCourseDate(course.endDate)}` : ''}
                  </strong>
                </span>
              )}
              {(course.enrollmentOpenDate || getEffectiveEnrollmentCloseDate(course)) && (
                <span className="text-xs text-amber-300 tabular-nums">
                  Enrollment Window:{' '}
                  {course.enrollmentOpenDate
                    ? `Opens ${formatCourseDate(course.enrollmentOpenDate)}`
                    : 'Open'}
                  {getEffectiveEnrollmentCloseDate(course)
                    ? ` · Closes ${formatCourseDate(getEffectiveEnrollmentCloseDate(course))}`
                    : ''}
                  {` (${getEnrollmentWindowInfo(course).label})`}
                </span>
              )}
            </div>

            {course.isRescheduled && (
              <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/40 text-xs text-amber-200">
                <strong className="text-amber-300">Schedule Updated (Rescheduled):</strong>{' '}
                {course.rescheduleNote ||
                  'Course dates have been updated by the administration. Please review the latest start, end, and enrollment dates above.'}
              </div>
            )}

            {course.promoVideoUrl && (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setPromoOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-colors"
                >
                  <Video className="w-4 h-4 text-amber-400" />
                  Watch Course Orientation
                </button>
              </div>
            )}
          </div>

          {/* Sticky Purchase Module */}
          <div className="lg:col-span-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl text-slate-900 dark:text-slate-100 rounded-2xl border border-amber-400/30 dark:border-slate-800 overflow-hidden shadow-2xl">
            <div className="bg-slate-900 relative overflow-hidden">
              {course.banner || course.thumbnail ? (
                <img
                  src={course.banner || course.thumbnail}
                  alt={course.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-auto max-h-64 object-contain mx-auto block"
                />
              ) : (
                <div className="aspect-[16/9] w-full flex items-center justify-center">
                  <BookOpen className="w-10 h-10 text-amber-400" />
                </div>
              )}
            </div>
            <div className="p-6 space-y-5">
              <div className="flex items-baseline gap-3 tabular-nums">
                <span
                  style={cs?.priceColor ? { color: cs.priceColor } : undefined}
                  className="text-3xl font-extrabold text-[#0B1F3A] dark:text-white"
                >
                  {course.discountedPrice > 0 ? formatINR(course.discountedPrice) : 'Fee Pending'}
                </span>
                {course.discountedPrice > 0 && discountPct > 0 && (
                  <>
                    <span className="text-sm text-slate-400 line-through">
                      {formatINR(course.price)}
                    </span>
                    <span
                      style={cs?.discountBadgeColor ? { color: cs.discountBadgeColor } : undefined}
                      className="text-xs font-bold text-amber-700 dark:text-amber-400"
                    >
                      {discountPct}% OFF
                    </span>
                  </>
                )}
                {course.discountedPrice > 0 && settings.gstEnabled !== false && settings.gstRate > 0 && (
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {settings.gstMode === 'exclusive'
                      ? `(+ ${settings.gstRate}% GST)`
                      : '(Incl. GST)'}
                  </span>
                )}
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={!isEnrolled && course.discountedPrice <= 0}
                  onClick={handleBuyOrEnroll}
                  style={
                    !isEnrolled && course.discountedPrice > 0 && (cs?.primaryBtnBg || cs?.primaryBtnText)
                      ? {
                          ...(cs?.primaryBtnBg ? { backgroundColor: cs.primaryBtnBg } : {}),
                          ...(cs?.primaryBtnText ? { color: cs.primaryBtnText } : {}),
                        }
                      : undefined
                  }
                  className="w-full py-3 px-4 rounded-xl text-sm font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF] hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isEnrolled
                    ? 'Go to Course Player'
                    : course.discountedPrice <= 0
                    ? 'Contact Admin for Fee'
                    : cs?.primaryBtnLabel || 'Buy Now'}
                </button>

                {!isEnrolled && course.discountedPrice > 0 && (
                  <button
                    type="button"
                    onClick={() => addToCart(course)}
                    className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-[#1D4ED8]/50 transition-all duration-200 inline-flex items-center justify-center gap-2"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    Add to Cart
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleWishlist}
                  className="w-full py-2 px-4 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-red-500 text-red-500' : ''}`} />
                  {isWishlisted ? 'Saved in Wishlist' : 'Add to Wishlist'}
                </button>
              </div>

              {incSec?.visible !== false && course.whatsIncluded && course.whatsIncluded.length > 0 && (
                <div
                  style={secBoxStyle(incSec)}
                  className={`pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2 ${
                    incSec?.bgColor || incSec?.borderColor ? 'p-3.5 rounded-xl mt-2' : ''
                  }`}
                >
                  <p
                    style={secHeadingStyle(incSec)}
                    className="text-[11px] font-bold uppercase tracking-wider text-slate-500"
                  >
                    {incSec?.heading || 'Program Includes'}
                  </p>
                  <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                    {course.whatsIncluded.map((perk, idx) => (
                      <li key={idx} style={secBodyStyle(incSec)} className="flex items-start gap-2">
                        <CourseBulletGlyph
                          styleType={incSec?.bulletStyle || 'check_amber'}
                          index={idx}
                          color={incSec?.bulletColor}
                          accentColor="#1D4ED8"
                          checkGreenColor={popupCfg.checkGreenColor}
                          checkAmberColor={incSec?.bulletColor || '#1D4ED8'}
                        />
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Details Content */}
      <div
        style={{
          ...(cs?.bodyFontFamily ? { fontFamily: `"${cs.bodyFontFamily}", system-ui, sans-serif` } : {}),
          ...(cs?.bodyColor ? { color: cs.bodyColor } : {}),
        }}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-12"
      >
        <div className="lg:col-span-8 space-y-10">
          {descSec?.visible !== false && (
            <section
              style={secBoxStyle(descSec)}
              className={`space-y-3 ${descSec?.bgColor || descSec?.borderColor ? 'p-6 rounded-xl' : ''}`}
            >
              <h2
                style={secHeadingStyle(descSec)}
                className="text-xl font-bold text-[#0B1F3A] dark:text-white font-display"
              >
                {descSec?.heading || 'About This Course'}
              </h2>
              <p
                style={secBodyStyle(descSec)}
                className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line"
              >
                {course.description}
              </p>
            </section>
          )}

          {objSec?.visible !== false && course.learningObjectives && course.learningObjectives.length > 0 && (
            <section
              style={secBoxStyle(objSec)}
              className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 space-y-4"
            >
              <h2
                style={secHeadingStyle(objSec)}
                className="text-lg font-bold text-[#0B1F3A] dark:text-white font-display"
              >
                {objSec?.heading || 'Learning Objectives'}
              </h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {course.learningObjectives.map((obj, idx) => (
                  <li
                    key={idx}
                    style={secBodyStyle(objSec)}
                    className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300"
                  >
                    <CourseBulletGlyph
                      styleType={objSec?.bulletStyle || 'check_green'}
                      index={idx}
                      color={objSec?.bulletColor}
                      accentColor="#1D4ED8"
                      checkGreenColor={objSec?.bulletColor || '#1D4ED8'}
                      checkAmberColor={popupCfg.checkAmberColor}
                    />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {customPageSections.length > 0 && (
            <div className="space-y-6">
              {customPageSections.map((sec) => (
                <PopupSectionRenderer
                  key={sec.id}
                  section={sec}
                  accentColor={popupCfg.accentColor}
                  checkGreenColor={popupCfg.checkGreenColor}
                  checkAmberColor={popupCfg.checkAmberColor}
                />
              ))}
            </div>
          )}

          {/* Curriculum */}
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-[#0B1F3A] dark:text-white font-display">
              Course Curriculum
            </h2>
            {chapters.length === 0 ? (
              <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-400">
                Syllabus modules will appear here once chapters are published for this course.
              </div>
            ) : (
              <div className="space-y-4">
                {chapters.map((ch) => {
                  const chLessons = lessons.filter((l) => l.chapterId === ch.chapterId);
                  return (
                    <div
                      key={ch.chapterId}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900"
                    >
                      <div className="px-5 py-4 bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {ch.title}
                        </h3>
                        {ch.description && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {ch.description}
                          </p>
                        )}
                      </div>
                      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                        {chLessons.map((lesson) => {
                          const canPlay = isEnrolled;
                          return (
                            <li
                              key={lesson.lessonId}
                              className="px-5 py-3 flex items-center justify-between gap-4 text-sm"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                {canPlay ? (
                                  <PlayCircle className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                                ) : (
                                  <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                                )}
                                <span className="text-slate-800 dark:text-slate-200 truncate">
                                  {lesson.title}
                                </span>
                              </div>
                              <div className="flex items-center gap-3 shrink-0 text-xs">
                                <span className="text-slate-500 tabular-nums">{lesson.duration}</span>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* PDFs & downloadable documents are centralized on the Categories page */}

          {/* Requirements & Target Audience */}
          {reqSec?.visible !== false && course.requirements && course.requirements.length > 0 && (
            <section
              style={secBoxStyle(reqSec)}
              className={`space-y-3 ${reqSec?.bgColor || reqSec?.borderColor ? 'p-6 rounded-xl' : ''}`}
            >
              <h2
                style={secHeadingStyle(reqSec)}
                className="text-xl font-bold text-[#0B1F3A] dark:text-white font-display"
              >
                {reqSec?.heading || 'Prerequisites & Requirements'}
              </h2>
              <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                {course.requirements.map((req, idx) => (
                  <li key={idx} style={secBodyStyle(reqSec)} className="flex items-start gap-2.5">
                    <CourseBulletGlyph
                      styleType={reqSec?.bulletStyle || 'bullet'}
                      index={idx}
                      color={reqSec?.bulletColor}
                      accentColor={reqSec?.bulletColor || '#1D4ED8'}
                      checkGreenColor={popupCfg.checkGreenColor}
                      checkAmberColor={popupCfg.checkAmberColor}
                    />
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {audSec?.visible !== false && course.targetAudience && course.targetAudience.length > 0 && (
            <section
              style={secBoxStyle(audSec)}
              className={`space-y-3 ${audSec?.bgColor || audSec?.borderColor ? 'p-6 rounded-xl' : ''}`}
            >
              <h2
                style={secHeadingStyle(audSec)}
                className="text-xl font-bold text-[#0B1F3A] dark:text-white font-display"
              >
                {audSec?.heading || 'Who This Course Is For'}
              </h2>
              <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                {course.targetAudience.map((aud, idx) => (
                  <li key={idx} style={secBodyStyle(audSec)} className="flex items-start gap-2.5">
                    <CourseBulletGlyph
                      styleType={audSec?.bulletStyle || 'bullet'}
                      index={idx}
                      color={audSec?.bulletColor}
                      accentColor={audSec?.bulletColor || '#1D4ED8'}
                      checkGreenColor={popupCfg.checkGreenColor}
                      checkAmberColor={popupCfg.checkAmberColor}
                    />
                    <span>{aud}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {course.tags && course.tags.length > 0 && (
            <section className="text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-slate-700 dark:text-slate-300 mr-2">Topics:</span>
              {course.tags.join(' · ')}
            </section>
          )}

          {/* Reviews */}
          <section id="reviews" className="space-y-5 pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-[#0B1F3A] dark:text-white font-display">
                Student Reviews ({formatCompactNumber(reviews.length)})
              </h2>
              {reviews.length > 0 && (
                <div className="inline-flex items-center gap-1.5 text-sm font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                  <Star className="w-4 h-4 fill-current" />
                  <span>
                    {(
                      reviews.reduce((s, r) => s + (Number(r.rating) || 5), 0) / reviews.length
                    ).toFixed(1)}{' '}
                    / 5
                  </span>
                </div>
              )}
            </div>

            {reviews.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 items-center">
                <div className="sm:col-span-4 text-center sm:border-r sm:border-slate-200 dark:sm:border-slate-800 sm:pr-5">
                  <p className="text-4xl font-extrabold text-[#0B1F3A] dark:text-white tabular-nums">
                    {(
                      reviews.reduce((s, r) => s + (Number(r.rating) || 5), 0) / reviews.length
                    ).toFixed(1)}
                  </p>
                  <div className="flex items-center justify-center gap-0.5 text-amber-500 mt-1">
                    {[1, 2, 3, 4, 5].map((s) => {
                      const avg =
                        reviews.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) /
                        reviews.length;
                      return (
                        <Star
                          key={s}
                          className={`w-4 h-4 ${
                            s <= Math.round(avg) ? 'fill-current' : 'text-slate-300 dark:text-slate-600'
                          }`}
                        />
                      );
                    })}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Based on {formatCompactNumber(reviews.length)} review{reviews.length === 1 ? '' : 's'}
                  </p>
                </div>

                <div className="sm:col-span-8 space-y-1.5 text-xs">
                  {[5, 4, 3, 2, 1].map((starLevel) => {
                    const count = reviews.filter(
                      (r) => Math.round(Number(r.rating) || 5) === starLevel
                    ).length;
                    const pct = reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0;
                    return (
                      <div key={starLevel} className="flex items-center gap-2.5 tabular-nums">
                        <span className="w-10 font-semibold text-slate-700 dark:text-slate-300 inline-flex items-center gap-0.5">
                          {starLevel} <Star className="w-3 h-3 text-amber-500 fill-current" />
                        </span>
                        <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-amber-400"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-8 text-right text-slate-500">{pct}%</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {firebaseUser && (
              <form
                onSubmit={handleSubmitReview}
                className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">Write a Review</span>
                  <select
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    aria-label="Course rating"
                    className="px-3 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  >
                    {[5, 4, 3, 2, 1].map((r) => (
                      <option key={r} value={r}>
                        {r} Stars
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={3}
                  placeholder="Share what you found valuable in this course..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  required
                />
                <div className="flex items-center justify-between">
                  <span className="text-xs text-emerald-600">{reviewMsg}</span>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8]"
                  >
                    Submit Review
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-4">
              {reviews.length === 0 ? (
                <p className="text-sm text-slate-500">No student reviews yet.</p>
              ) : (
                reviews.map((rev) => {
                  const dateObj = rev.createdAt?.toDate?.();
                  const dateLabel =
                    dateObj instanceof Date
                      ? dateObj.toLocaleDateString('en-IN', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })
                      : '';
                  return (
                    <div
                      key={rev.reviewId}
                      className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                              {rev.studentName}
                            </span>
                            {rev.verified && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Verified Learner
                              </span>
                            )}
                          </div>
                          {(rev.studentRole || dateLabel) && (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {[rev.studentRole, dateLabel].filter(Boolean).join(' · ')}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1 text-amber-500 shrink-0">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= Math.round(Number(rev.rating) || 5)
                                  ? 'fill-current'
                                  : 'text-slate-300 dark:text-slate-600'
                              }`}
                            />
                          ))}
                          <span className="ml-1 text-xs font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                            {rev.rating}.0
                          </span>
                        </div>
                      </div>
                      {rev.title && (
                        <p className="text-sm font-bold text-[#0B1F3A] dark:text-white">
                          {rev.title}
                        </p>
                      )}
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                        {rev.comment}
                      </p>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>

        {/* Instructor & FAQs Column */}
        <aside className="lg:col-span-4 space-y-8">
          <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
            <h3 className="text-base font-bold text-[#0B1F3A] dark:text-white font-display">
              Instructor Profile
            </h3>
            <div className="flex items-center gap-3">
              {instructor?.photo && (
                <img
                  src={instructor.photo}
                  alt={course.instructorName || instructor.name}
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                />
              )}
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {course.instructorName || instructor?.name || 'Academy Faculty'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {instructor?.qualification || 'Domain Mentor'}
                </p>
              </div>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {instructor?.biography || 'Experienced educator guiding structured learner outcomes.'}
            </p>
          </div>

          {faqSec?.visible !== false && course.faqs && course.faqs.length > 0 && (
            <div
              style={secBoxStyle(faqSec)}
              className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4"
            >
              <h3
                style={secHeadingStyle(faqSec)}
                className="text-base font-bold text-[#0B1F3A] dark:text-white font-display"
              >
                {faqSec?.heading || 'Course FAQs'}
              </h3>
              <div className="space-y-4">
                {course.faqs.map((faq, idx) => (
                  <div key={idx} className="space-y-1">
                    <p
                      style={secBodyStyle(faqSec)}
                      className="text-sm font-semibold text-slate-900 dark:text-slate-100"
                    >
                      {faq.question}
                    </p>
                    <p
                      style={secBodyStyle(faqSec)}
                      className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed"
                    >
                      {faq.answer}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>


      {/* Promo Video Modal */}
      {promoOpen && course.promoVideoUrl && (
        <div
          onClick={() => setPromoOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-3xl w-full bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Course Orientation: {course.title}
              </h3>
              <button
                type="button"
                onClick={() => setPromoOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5">
              {(() => {
                const promoUrl = normalizeVideoInputUrl(course.promoVideoUrl);
                const embed = getVideoEmbedInfo(promoUrl);
                if (embed.embedUrl) {
                  return (
                    <iframe
                      src={embed.embedUrl}
                      title={`Orientation video for ${course.title}`}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      referrerPolicy="strict-origin-when-cross-origin"
                      className="w-full aspect-video rounded-lg bg-black border-0"
                      allowFullScreen
                    />
                  );
                }
                const safePromoVideoSrc = sanitizeSafeMediaSrc(promoUrl);
                if (!safePromoVideoSrc) {
                  return (
                    <div className="w-full aspect-video rounded-lg bg-slate-900 text-slate-300 text-xs flex items-center justify-center">
                      This video link cannot be played directly.
                    </div>
                  );
                }
                return (
                  <video
                    src={safePromoVideoSrc}
                    controls
                    autoPlay
                    playsInline
                    className="w-full aspect-video rounded-lg bg-black"
                  />
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </PublicLayout>
  );
}

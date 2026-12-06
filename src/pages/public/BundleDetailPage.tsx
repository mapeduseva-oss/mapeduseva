import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Layers,
  Package,
  ShoppingCart,
} from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { SeoHead } from '../../components/SeoHead';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import { useSettings } from '../../contexts/SettingsContext';
import { BRAND_PARENT_UNIT } from '../../data/demoSeedData';
import {
  getBundleBySlug,
  getPublishedCourses,
  getStudentEnrollments,
} from '../../services/firestoreService';
import { formatINR } from '../../services/paymentService';
import type { Course, CourseBundle } from '../../types/academy';

export function BundleDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { firebaseUser } = useAuth();
  const { addBundleToCart } = useCart();
  const { settings } = useSettings();
  const navigate = useNavigate();

  const [bundle, setBundle] = useState<CourseBundle | null>(null);
  const [includedCourses, setIncludedCourses] = useState<Course[]>([]);
  const [enrolledIds, setEnrolledIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    (async () => {
      setLoading(true);
      try {
        const [b, allCourses] = await Promise.all([
          getBundleBySlug(slug),
          getPublishedCourses(),
        ]);
        setBundle(b);
        if (b) {
          const map = new Map(allCourses.map((c) => [c.courseId, c]));
          const matched = b.courseIds
            .map((id) => map.get(id))
            .filter((c): c is Course => Boolean(c));
          setIncludedCourses(matched);
        } else {
          setIncludedCourses([]);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [slug]);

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

  if (loading) {
    return (
      <PublicLayout>
        <div className="max-w-7xl mx-auto px-4 py-16 space-y-6">
          <div className="h-44 rounded-2xl bg-slate-100 dark:bg-slate-900 animate-pulse" />
          <div className="h-72 rounded-2xl bg-slate-100 dark:bg-slate-900 animate-pulse" />
        </div>
      </PublicLayout>
    );
  }

  if (!bundle) {
    return (
      <PublicLayout>
        <SeoHead
          title={`Bundle Not Found | ${settings.siteName}`}
          description="The requested course bundle could not be found."
          noIndex
        />
        <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
          <Package className="w-12 h-12 text-slate-400 mx-auto" />
          <h1 className="text-2xl font-bold font-display">Course Bundle Not Found</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            This bundle may have been archived or is not currently published.
          </p>
          <Link
            to="/courses"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Browse Courses &amp; Bundles
          </Link>
        </div>
      </PublicLayout>
    );
  }

  const allEnrolled =
    bundle.courseIds.length > 0 && bundle.courseIds.every((id) => enrolledIds.has(id));
  const hasDiscount = bundle.originalPrice > 0 && bundle.bundlePrice < bundle.originalPrice;
  const savings = Math.max(0, bundle.originalPrice - bundle.bundlePrice);
  const discountPct = hasDiscount
    ? Math.round((savings / bundle.originalPrice) * 100)
    : 0;

  const handleAddToCart = async () => {
    await addBundleToCart(bundle, includedCourses);
  };

  const handleBuyNow = async () => {
    if (allEnrolled) {
      navigate('/student/my-courses');
      return;
    }
    await addBundleToCart(bundle, includedCourses);
    navigate('/checkout');
  };

  return (
    <PublicLayout>
      <SeoHead
        title={`${bundle.title} | Course Bundle | ${settings.siteName}`}
        description={bundle.shortDescription || bundle.description.slice(0, 155)}
        image={bundle.thumbnail}
        imageAlt={bundle.title}
        canonicalPath={`/bundles/${bundle.slug}`}
      />

      <section className="bg-[#0B1F3A] text-white border-b border-amber-500/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-4">
            <Link
              to="/courses"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Course Marketplace
            </Link>

            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 font-semibold text-amber-300">
                <Layers className="w-3.5 h-3.5" />
                Course Bundle · {bundle.courseIds.length} Programs Included
              </span>
              {hasDiscount && (
                <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 font-semibold">
                  Save {formatINR(savings)} ({discountPct}% Off)
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold leading-tight font-display">
              {bundle.title}
            </h1>

            <p className="text-base text-slate-300 max-w-2xl leading-relaxed">
              {bundle.shortDescription}
            </p>

            <p className="text-xs text-slate-400">
              Offered by {settings.siteName} · {BRAND_PARENT_UNIT}
            </p>
          </div>

          {/* Sticky Purchase Summary */}
          <div className="lg:col-span-4">
            <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xl space-y-5">
              {bundle.thumbnail && (
                <div className="aspect-[16/9] rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800">
                  <img
                    src={bundle.thumbnail}
                    alt={bundle.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="space-y-1.5 tabular-nums">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Discounted Bundle Pricing
                </p>
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl font-extrabold text-[#0B1F3A] dark:text-white font-display">
                    {formatINR(bundle.bundlePrice)}
                  </span>
                  {hasDiscount && (
                    <span className="text-base text-slate-400 line-through">
                      {formatINR(bundle.originalPrice)}
                    </span>
                  )}
                </div>
                {hasDiscount && (
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    You save {formatINR(savings)} ({discountPct}%) compared to buying courses individually.
                  </p>
                )}
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={!allEnrolled && bundle.bundlePrice <= 0}
                  onClick={handleBuyNow}
                  className="w-full py-3 px-5 rounded-xl text-sm font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF] transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {allEnrolled
                    ? 'Open My Courses'
                    : bundle.bundlePrice <= 0
                    ? 'Contact Admin for Fee'
                    : 'Buy Bundle Now'}
                  <ArrowRight className="w-4 h-4" />
                </button>
                {!allEnrolled && (
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    className="w-full py-2.5 px-5 rounded-xl text-sm font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center justify-center gap-2"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    Add Bundle to Cart
                  </button>
                )}
              </div>

              <ul className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                  Instant access to all {bundle.courseIds.length} included courses
                </li>
                <li className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-500 shrink-0" />
                  Individual completion certificates per course
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        <section className="max-w-4xl space-y-3">
          <h2 className="text-2xl font-bold text-[#0B1F3A] dark:text-white font-display">
            About This Course Bundle
          </h2>
          <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
            {bundle.description}
          </p>
        </section>

        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h2 className="text-2xl font-bold text-[#0B1F3A] dark:text-white font-display">
                Courses Included in This Bundle ({includedCourses.length || bundle.courseIds.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                One bundle checkout automatically enrolls you in every program below.
              </p>
            </div>
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
              Combined Value: {formatINR(bundle.originalPrice)} → Bundle Price:{' '}
              <span className="text-[#1D4ED8] dark:text-blue-400">
                {formatINR(bundle.bundlePrice)}
              </span>
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {includedCourses.length > 0
              ? includedCourses.map((course, idx) => {
                  const isOwned = enrolledIds.has(course.courseId);
                  return (
                    <div
                      key={course.courseId}
                      className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-4 hover:border-[#1D4ED8]/50 transition-colors"
                    >
                      <Link
                        to={`/courses/${course.slug}`}
                        className="w-full sm:w-40 aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0"
                      >
                        {course.thumbnail ? (
                          <img
                            src={course.thumbnail}
                            alt={course.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-[#0B1F3A] text-amber-400">
                            <BookOpen className="w-7 h-7" />
                          </div>
                        )}
                      </Link>
                      <div className="flex-1 min-w-0 flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                          <span className="text-[#1D4ED8] dark:text-blue-400">
                            Course {idx + 1} · {course.categoryName || 'Program'}
                          </span>
                          {isOwned && (
                            <span className="text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Enrolled
                            </span>
                          )}
                        </div>
                        <Link
                          to={`/courses/${course.slug}`}
                          className="text-base font-bold text-[#0B1F3A] dark:text-white hover:text-[#1D4ED8] font-display line-clamp-2"
                        >
                          {course.title}
                        </Link>
                        <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                          {course.shortDescription}
                        </p>
                        <div className="mt-auto pt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            {course.duration} · {course.level}
                          </span>
                          <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                            Standalone: {course.discountedPrice === 0 ? 'Free' : formatINR(course.discountedPrice)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              : (bundle.courseTitles || bundle.courseIds).map((title, idx) => (
                  <div
                    key={idx}
                    className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-3"
                  >
                    <CheckCircle2 className="w-5 h-5 text-[#1D4ED8] shrink-0" />
                    <span className="font-semibold text-sm text-slate-900 dark:text-white">
                      {title}
                    </span>
                  </div>
                ))}
          </div>
        </section>
      </div>
    </PublicLayout>
  );
}

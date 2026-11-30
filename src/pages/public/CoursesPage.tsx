import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal } from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { CourseCard } from '../../components/CourseCard';
import { BundleCard } from '../../components/BundleCard';
import { SeoHead } from '../../components/SeoHead';
import { useAuth } from '../../contexts/AuthContext';
import { useSettings } from '../../contexts/SettingsContext';
import { BRAND_PARENT_UNIT, DEMO_CATEGORIES, DEMO_COURSES, DEMO_INSTRUCTORS } from '../../data/demoSeedData';
import {
  getActiveCategories,
  getActiveInstructors,
  getPublishedBundles,
  getPublishedCourses,
  getStudentEnrollments,
} from '../../services/firestoreService';
import type { Category, Course, CourseBundle, Instructor } from '../../types/academy';

const PAGE_SIZE = 9;

export function CoursesPage() {
  const { firebaseUser } = useAuth();
  const { settings } = useSettings();
  const [searchParams, setSearchParams] = useSearchParams();

  const [courses, setCourses] = useState<Course[]>([]);
  const [bundles, setBundles] = useState<CourseBundle[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [enrolledIds, setEnrolledIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [isDemoPreview, setIsDemoPreview] = useState(false);

  const [keyword, setKeyword] = useState(searchParams.get('q') || '');
  const [categoryId, setCategoryId] = useState(searchParams.get('category') || 'all');
  const [level, setLevel] = useState('all');
  const [deliveryMode, setDeliveryMode] = useState('all');
  const [instructorId, setInstructorId] = useState('all');
  const [pricingFilter, setPricingFilter] = useState<'all' | 'free' | 'paid'>('all');
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'newest' | 'popular' | 'price_asc' | 'price_desc'>('newest');
  const [page, setPage] = useState(1);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [c, cats, inst, b] = await Promise.all([
          getPublishedCourses(),
          getActiveCategories(),
          getActiveInstructors(),
          getPublishedBundles().catch(() => []),
        ]);
        setBundles(b);
        if (c.length === 0) {
          setCourses(DEMO_COURSES as Course[]);
          setCategories(DEMO_CATEGORIES as Category[]);
          setInstructors(DEMO_INSTRUCTORS as Instructor[]);
          setIsDemoPreview(true);
        } else {
          setCourses(c);
          setCategories(cats);
          setInstructors(inst);
          setIsDemoPreview(false);
        }
      } catch {
        setCourses(DEMO_COURSES as Course[]);
        setCategories(DEMO_CATEGORIES as Category[]);
        setInstructors(DEMO_INSTRUCTORS as Instructor[]);
        setIsDemoPreview(true);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!firebaseUser) return;
    getStudentEnrollments(firebaseUser.uid)
      .then((list) => setEnrolledIds(new Set(list.map((e) => e.courseId))))
      .catch(() => {});
  }, [firebaseUser]);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return courses
      .filter((c) => {
        if (q) {
          const match =
            c.title.toLowerCase().includes(q) ||
            (c.subtitle || '').toLowerCase().includes(q) ||
            c.shortDescription.toLowerCase().includes(q) ||
            (c.categoryName || '').toLowerCase().includes(q) ||
            (c.instructorName || '').toLowerCase().includes(q) ||
            (c.deliveryMode || '').toLowerCase().includes(q) ||
            (c.tags || []).some((t) => t.toLowerCase().includes(q));
          if (!match) return false;
        }
        if (categoryId !== 'all' && c.categoryId !== categoryId) return false;
        if (level !== 'all' && c.level !== level) return false;
        if (deliveryMode !== 'all' && (c.deliveryMode || 'Recorded') !== deliveryMode) return false;
        if (instructorId !== 'all' && c.instructorId !== instructorId) return false;
        if (pricingFilter === 'free' && c.discountedPrice > 0) return false;
        if (pricingFilter === 'paid' && c.discountedPrice === 0) return false;
        if (featuredOnly && !c.featured) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price_asc') return a.discountedPrice - b.discountedPrice;
        if (sortBy === 'price_desc') return b.discountedPrice - a.discountedPrice;
        if (sortBy === 'popular') return (b.enrollmentCount ?? 0) - (a.enrollmentCount ?? 0);
        return 0;
      });
  }, [courses, keyword, categoryId, level, deliveryMode, instructorId, pricingFilter, featuredOnly, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const resetFilters = () => {
    setKeyword('');
    setCategoryId('all');
    setLevel('all');
    setDeliveryMode('all');
    setInstructorId('all');
    setPricingFilter('all');
    setFeaturedOnly(false);
    setSortBy('newest');
    setPage(1);
    setSearchParams({});
  };

  return (
    <PublicLayout>
      <SeoHead
        title={`Course Marketplace | ${settings.siteName}`}
        description={`Browse mentor-led courses across competitive exams, engineering, banking, finance, and AI at ${settings.siteName} (${BRAND_PARENT_UNIT}).`}
        canonicalPath="/courses"
      />
      <section className="bg-[#0B1F3A] text-white border-b border-amber-500/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <div>
              <p className="text-sm sm:text-base font-extrabold text-white tracking-tight font-display">
                Professional&apos;s Academy
              </p>
              <p className="text-xs font-semibold text-amber-300">{BRAND_PARENT_UNIT}</p>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold font-display">
              Course Marketplace
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl">
              {isDemoPreview
                ? 'Showing sample demonstration catalog until live courses are published.'
                : `Browse ${courses.length} published programs across technical, academic, and competitive tracks.`}
            </p>
          </div>
          <div className="text-xs font-semibold text-amber-300 tabular-nums">
            Showing {filtered.length} {filtered.length === 1 ? 'course' : 'courses'}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Frosted Filter Console */}
        <div className="bg-slate-50/85 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-xs">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="relative md:col-span-2">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by title, skill, category, or instructor..."
                className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>

            <select
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by category"
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.categoryId} value={cat.categoryId}>
                  {cat.name}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label="Sort courses"
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              <option value="newest">Sort: Newest</option>
              <option value="popular">Sort: Popularity</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Filters:
            </span>

            <select
              value={level}
              onChange={(e) => {
                setLevel(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by level"
              className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            >
              <option value="all">All Levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
              <option value="All Levels">All Levels Track</option>
            </select>

            <select
              value={deliveryMode}
              onChange={(e) => {
                setDeliveryMode(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by delivery mode"
              className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            >
              <option value="all">All Formats</option>
              <option value="Recorded">Recorded</option>
              <option value="Live Cohort">Live Cohort</option>
              <option value="Hybrid">Hybrid</option>
              <option value="Workshop">Workshop</option>
            </select>

            <select
              value={instructorId}
              onChange={(e) => {
                setInstructorId(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by instructor"
              className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            >
              <option value="all">All Instructors</option>
              {instructors.map((i) => (
                <option key={i.instructorId} value={i.instructorId}>
                  {i.name}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800">
              {(['all', 'free', 'paid'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setPricingFilter(mode);
                    setPage(1);
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-medium capitalize transition-colors ${
                    pricingFilter === mode
                      ? 'bg-white dark:bg-slate-950 text-[#0B1F3A] dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={featuredOnly}
                onChange={(e) => {
                  setFeaturedOnly(e.target.checked);
                  setPage(1);
                }}
                className="rounded border-slate-300"
              />
              Featured Only
            </label>

            <button
              type="button"
              onClick={resetFilters}
              className="ml-auto text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline"
            >
              Reset Filters
            </button>
          </div>
        </div>

        {/* Results */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="h-96 rounded-2xl bg-slate-100 dark:bg-slate-900 animate-pulse border border-slate-200 dark:border-slate-800"
              />
            ))}
          </div>
        ) : paginated.length === 0 ? (
          <div className="py-20 text-center border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl space-y-3">
            <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
              No matching courses found
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Try clearing some filters or searching for another topic.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] transition-colors"
            >
              Show All Courses
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {paginated.map((course) => (
              <CourseCard
                key={course.courseId}
                course={course}
                enrolled={enrolledIds.has(course.courseId)}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 pt-4">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400 tabular-nums px-2">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}

        {/* Course Bundles Section */}
        {bundles.length > 0 && (
          <section id="bundles" className="pt-8 border-t border-slate-200 dark:border-slate-800 space-y-6">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                Multi-Course Value Packs
              </p>
              <h2 className="text-2xl font-bold text-[#0B1F3A] dark:text-white font-display">
                Course Bundles ({bundles.length})
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Save more by enrolling in curated course bundles designed around complete learning tracks.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {bundles.map((bundle) => (
                <BundleCard
                  key={bundle.bundleId}
                  bundle={bundle}
                  includedCourses={courses.filter((c) => bundle.courseIds.includes(c.courseId))}
                  enrolled={
                    bundle.courseIds.length > 0 &&
                    bundle.courseIds.every((id) => enrolledIds.has(id))
                  }
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </PublicLayout>
  );
}

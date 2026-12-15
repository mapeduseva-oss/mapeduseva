import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Heart, PlayCircle, ShoppingCart, Trash2 } from 'lucide-react';
import { StudentShell } from '../../components/StudentShell';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import {
  getCourseById,
  getPublishedCourses,
  getStudentEnrollments,
  getUserWishlist,
  toggleWishlistItem,
} from '../../services/firestoreService';
import { formatINR } from '../../services/paymentService';
import { formatCourseDate } from '../../utils/courseDates';
import type { Course, Enrollment } from '../../types/academy';

export function StudentMyCoursesPage() {
  const { firebaseUser } = useAuth();
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [courseMap, setCourseMap] = useState<Record<string, Course>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firebaseUser) return;
    (async () => {
      try {
        const enrolls = await getStudentEnrollments(firebaseUser.uid);
        setEnrollments(enrolls);
        const courses = await Promise.all(enrolls.map((e) => getCourseById(e.courseId)));
        const map: Record<string, Course> = {};
        courses.forEach((c) => {
          if (c) map[c.courseId] = c;
        });
        setCourseMap(map);
      } finally {
        setLoading(false);
      }
    })();
  }, [firebaseUser]);

  return (
    <StudentShell title="My Enrolled Courses">
      {loading ? (
        <div className="py-20 text-center text-sm text-slate-500">Loading your courses...</div>
      ) : enrollments.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center space-y-4">
          <BookOpen className="w-10 h-10 text-slate-400 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">No Enrolled Courses</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
            Enroll in any course from our marketplace to access video lessons, study notes, mock tests, and verified certificates.
          </p>
          <Link
            to="/courses"
            className="inline-flex px-5 py-2.5 rounded-lg text-sm font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8]"
          >
            Browse Course Marketplace
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {enrollments.map((enr) => {
            const course = courseMap[enr.courseId];
            return (
              <div
                key={enr.enrollmentId}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col"
              >
                <div className="aspect-video bg-slate-100 dark:bg-slate-800 relative">
                  {course?.thumbnail ? (
                    <img
                      src={course.thumbnail}
                      alt={course.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <BookOpen className="w-8 h-8" />
                    </div>
                  )}
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-[#1D4ED8] dark:text-blue-400">
                      {course?.categoryName || 'Enrolled Course'} · {course?.level || 'All Levels'}
                    </p>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white line-clamp-2">
                      {enr.courseTitle || course?.title || enr.courseId}
                    </h3>
                    {(course?.startDate || course?.endDate) && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        Dates: {course.startDate ? formatCourseDate(course.startDate) : 'TBA'}
                        {course.endDate ? ` – ${formatCourseDate(course.endDate)}` : ''}
                        {course.isRescheduled && (
                          <span className="ml-1.5 font-semibold text-amber-600 dark:text-amber-400">
                            (Rescheduled)
                          </span>
                        )}
                      </p>
                    )}
                    <div className="pt-2 space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>Course Progress</span>
                        <span className="font-mono font-semibold tabular-nums">
                          {enr.progress || 0}%
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-[#1D4ED8] rounded-full"
                          style={{ width: `${enr.progress || 0}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {enr.enrollmentStatus === 'suspended' ? (
                    <span className="text-xs font-semibold text-red-600 dark:text-red-400">
                      Enrollment Suspended — Contact Support
                    </span>
                  ) : enr.paymentStatus !== 'paid' ? (
                    <Link
                      to={course?.slug ? `/courses/${course.slug}` : '/courses'}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100 transition-colors"
                    >
                      Complete Payment to Unlock
                    </Link>
                  ) : (
                    <Link
                      to={`/student/learning/${enr.courseId}`}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] transition-colors"
                    >
                      <PlayCircle className="w-4 h-4" />
                      {enr.progress > 0 ? 'Continue Learning' : 'Start Course'}
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </StudentShell>
  );
}

export function StudentWishlistPage() {
  const { firebaseUser } = useAuth();
  const { addToCart } = useCart();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  const loadWishlist = async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const [wishItems, allPublished] = await Promise.all([
        getUserWishlist(firebaseUser.uid),
        getPublishedCourses(),
      ]);
      const ids = new Set(wishItems.map((w) => w.courseId));
      setCourses(allPublished.filter((c) => ids.has(c.courseId)));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWishlist();
  }, [firebaseUser]);

  const handleRemove = async (courseId: string) => {
    if (!firebaseUser) return;
    await toggleWishlistItem(firebaseUser.uid, courseId, true);
    setCourses((prev) => prev.filter((c) => c.courseId !== courseId));
  };

  return (
    <StudentShell title="Saved Wishlist">
      {loading ? (
        <div className="py-20 text-center text-sm text-slate-500">Loading wishlist...</div>
      ) : courses.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center space-y-4">
          <Heart className="w-10 h-10 text-slate-400 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Your Wishlist is Empty</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Save courses while browsing the marketplace to enroll later.
          </p>
          <Link
            to="/courses"
            className="inline-flex px-5 py-2.5 rounded-lg text-sm font-semibold bg-[#0B1F3A] text-white"
          >
            Browse Courses
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((course) => (
            <div
              key={course.courseId}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col"
            >
              {course.thumbnail && (
                <img
                  src={course.thumbnail}
                  alt={course.title}
                  className="aspect-video w-full object-cover"
                />
              )}
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    {course.categoryName} · {course.level}
                  </p>
                  <Link
                    to={`/courses/${course.slug}`}
                    className="block text-base font-bold text-slate-900 dark:text-white mt-1 hover:text-[#1D4ED8]"
                  >
                    {course.title}
                  </Link>
                  <p className="text-sm font-bold text-[#0B1F3A] dark:text-white mt-2 tabular-nums">
                    {formatINR(course.discountedPrice)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => addToCart(course)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8]"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    Add to Cart
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(course.courseId)}
                    aria-label="Remove from wishlist"
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </StudentShell>
  );
}

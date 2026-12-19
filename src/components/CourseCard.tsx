import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Award, BookOpen, Calendar, Clock, Eye, ShoppingCart, Star } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { formatINR } from '../services/paymentService';
import { formatCompactNumber } from '../utils/numberFormat';
import { formatCourseDate, getEffectiveEnrollmentCloseDate } from '../utils/courseDates';
import { CourseQuickViewModal } from './CourseQuickViewModal';
import type { Course } from '../types/academy';

interface CourseCardProps {
  course: Course;
  enrolled?: boolean;
}

export const CourseCard: React.FC<CourseCardProps> = ({ course, enrolled = false }) => {
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const [imgError, setImgError] = useState(false);
  const [quickViewOpen, setQuickViewOpen] = useState(false);

  const hasDiscount = course.price > 0 && course.discountedPrice < course.price;
  const discountPct = hasDiscount
    ? Math.round(((course.price - course.discountedPrice) / course.price) * 100)
    : 0;

  const handlePrimaryAction = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (enrolled) {
      navigate(`/student/learning/${course.courseId}`);
      return;
    }
    await addToCart(course);
  };

  return (
    <>
      <article
        data-showcase-card="courses"
        className="group flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-amber-400/70 hover:shadow-lg"
      >
        <Link
          to={`/courses/${course.slug}`}
          data-showcase-media="courses"
          className="block aspect-[16/10] w-full overflow-hidden bg-slate-100 dark:bg-slate-800 relative"
        >
          {course.thumbnail && !imgError ? (
            <img
              src={course.thumbnail}
              alt={course.title}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#0B1F3A] to-[#1D4ED8] text-white p-6 text-center">
              <BookOpen className="w-9 h-9 mb-2 text-amber-400" />
              <span className="text-xs font-medium text-slate-200 line-clamp-2">{course.title}</span>
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0B1120]/65 to-transparent" />

          {course.featured && (
            <span className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-[#DC2626] text-white text-[10px] font-bold tracking-wide shadow-sm">
              Featured
            </span>
          )}

          {course.certificateEnabled && (
            <span className="absolute bottom-2.5 left-3 px-2.5 py-1 rounded-md bg-[#0B1120]/85 backdrop-blur-xs text-amber-300 text-[10px] font-semibold inline-flex items-center gap-1 shadow-xs">
              <Award className="w-3 h-3 text-amber-400 shrink-0" />
              Certificate Included
            </span>
          )}
        </Link>

        <div className="flex-1 flex flex-col p-5 gap-2.5">
          {/* Level + Duration row matching reference */}
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-[#1D4ED8] dark:text-blue-400 truncate">
              {course.level}
              {course.categoryName ? ` · ${course.categoryName}` : ''}
            </span>
            <span className="inline-flex items-center gap-1 shrink-0 tabular-nums font-medium">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              {course.duration}
            </span>
          </div>

          <Link to={`/courses/${course.slug}`} className="block">
            <h3 className="text-base font-bold text-[#0B1F3A] dark:text-slate-100 leading-snug line-clamp-2 group-hover:text-[#1D4ED8] dark:group-hover:text-blue-400 transition-colors font-display">
              {course.title}
            </h3>
          </Link>

          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
            {course.shortDescription}
          </p>

          {(course.startDate || course.endDate || getEffectiveEnrollmentCloseDate(course)) && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 pt-0.5 tabular-nums">
              {(course.startDate || course.endDate) && (
                <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                  <Calendar className="w-3 h-3 text-[#1D4ED8] shrink-0" />
                  {course.startDate ? formatCourseDate(course.startDate) : 'TBA'}
                  {course.endDate ? ` – ${formatCourseDate(course.endDate)}` : ''}
                </span>
              )}
              {getEffectiveEnrollmentCloseDate(course) && (
                <span className="text-amber-700 dark:text-amber-400 font-medium">
                  Enroll by {formatCourseDate(getEffectiveEnrollmentCloseDate(course))}
                </span>
              )}
              {course.isRescheduled && (
                <span className="font-semibold text-amber-700 dark:text-amber-400">
                  Rescheduled
                </span>
              )}
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-0.5">
            <span className="truncate font-medium text-slate-700 dark:text-slate-300">
              {course.instructorName || 'Faculty Instructor'}
            </span>
            <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold shrink-0 tabular-nums">
              <Star className="w-3.5 h-3.5 fill-current" />
              {(course.rating ?? 4.8).toFixed(1)}
              {(course.reviewCount ?? 0) > 0 && (
                <span className="text-slate-400">({formatCompactNumber(course.reviewCount ?? 0)})</span>
              )}
            </span>
          </div>

          {/* Warm Amber Price + Clean Two-Button Footer matching reference */}
          <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-lg font-extrabold text-[#B45309] dark:text-amber-400">
                {formatINR(course.discountedPrice)}
              </span>
              {hasDiscount && (
                <>
                  <span className="text-xs text-slate-400 line-through">
                    {formatINR(course.price)}
                  </span>
                  <span className="text-[11px] font-bold text-[#DC2626] dark:text-rose-400">
                    {discountPct}% OFF
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Link
                to={`/courses/${course.slug}`}
                className="flex-1 text-center py-2 px-3 rounded-lg text-xs font-semibold border border-[#DC2626]/35 dark:border-amber-500/35 text-[#DC2626] dark:text-amber-300 hover:bg-red-50/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                View Details
              </Link>
              <button
                type="button"
                onClick={handlePrimaryAction}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap inline-flex items-center justify-center gap-1.5 shadow-xs ${
                  enrolled
                    ? 'bg-[#0B1F3A] text-white hover:bg-[#1D4ED8]'
                    : 'bg-amber-400 hover:bg-amber-300 text-[#0B1120]'
                }`}
              >
                {!enrolled && <ShoppingCart className="w-3.5 h-3.5" />}
                {enrolled ? 'Continue' : 'Add to Cart'}
              </button>
              <button
                type="button"
                onClick={() => setQuickViewOpen(true)}
                aria-label={`Quick view ${course.title}`}
                title="Quick View"
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors shrink-0"
              >
                <Eye className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </article>

      <CourseQuickViewModal
        course={quickViewOpen ? course : null}
        enrolled={enrolled}
        onClose={() => setQuickViewOpen(false)}
      />
    </>
  );
};

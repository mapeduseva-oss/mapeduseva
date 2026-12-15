import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Award, BookOpen, Calendar, Eye, ShoppingCart, Star } from 'lucide-react';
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

  const handleBuyNow = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (enrolled) {
      navigate(`/student/learning/${course.courseId}`);
      return;
    }
    await addToCart(course);
    navigate('/checkout');
  };

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    await addToCart(course);
  };

  return (
    <>
      <article className="group flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:border-[#1D4ED8]/50 hover:shadow-lg">
        <Link to={`/courses/${course.slug}`} className="block aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-800 relative">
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
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#0B1F3A]/45 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
        </Link>

        <div className="flex-1 flex flex-col p-5 gap-3">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
            <span className="text-[#1D4ED8] dark:text-blue-400 font-semibold truncate">{course.categoryName || 'Course'}</span>
            {course.deliveryMode && (
              <>
                <span aria-hidden="true">·</span>
                <span className="shrink-0">{course.deliveryMode}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="shrink-0">{course.level}</span>
            <span aria-hidden="true">·</span>
            <span className="shrink-0 tabular-nums">{course.duration}</span>
          </div>

          <Link to={`/courses/${course.slug}`} className="block">
            <h3 className="text-base font-bold text-[#0B1F3A] dark:text-slate-100 leading-snug line-clamp-2 group-hover:text-[#1D4ED8] dark:group-hover:text-blue-400 transition-colors font-display">
              {course.title}
            </h3>
          </Link>

          <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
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

          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1">
            <span className="truncate font-medium text-slate-700 dark:text-slate-300">
              {course.instructorName || 'Faculty Instructor'}
            </span>
            <div className="flex items-center gap-3 shrink-0 tabular-nums">
              <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold">
                <Star className="w-3.5 h-3.5 fill-current" />
                {(course.rating ?? 4.8).toFixed(1)}
                {(course.reviewCount ?? 0) > 0 && (
                  <span className="text-slate-400">({formatCompactNumber(course.reviewCount ?? 0)})</span>
                )}
              </span>
              {course.certificateEnabled && (
                <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                  <Award className="w-3.5 h-3.5 text-amber-500" />
                  Certificate
                </span>
              )}
            </div>
          </div>

          <div className="mt-auto pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-1.5 tabular-nums min-w-0">
              <span className="text-lg font-bold text-[#0B1F3A] dark:text-slate-100">
                {formatINR(course.discountedPrice)}
              </span>
              {hasDiscount && (
                <>
                  <span className="text-xs text-slate-400 line-through">
                    {formatINR(course.price)}
                  </span>
                  <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                    {discountPct}% off
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setQuickViewOpen(true)}
                aria-label={`Quick view ${course.title}`}
                title="Quick View Details"
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-[#1D4ED8]/50 transition-all duration-200"
              >
                <Eye className="w-4 h-4" />
              </button>
              {!enrolled && (
                <button
                  type="button"
                  onClick={handleAddToCart}
                  aria-label={`Add ${course.title} to cart`}
                  title="Add to Cart"
                  className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-[#1D4ED8]/50 transition-all duration-200"
                >
                  <ShoppingCart className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={handleBuyNow}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] hover:shadow-sm transition-all duration-200 whitespace-nowrap shrink-0"
              >
                {enrolled ? 'Continue' : 'Buy Now'}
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

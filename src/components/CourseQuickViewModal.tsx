import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Award, BookOpen, Calendar, CheckCircle2, Clock, Download, FileCheck, ShoppingCart, Star, X } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { formatINR } from '../services/paymentService';
import { formatCourseDate, getEffectiveEnrollmentCloseDate } from '../utils/courseDates';
import type { Course } from '../types/academy';

interface CourseQuickViewModalProps {
  course: Course | null;
  enrolled?: boolean;
  onClose: () => void;
}

export function CourseQuickViewModal({
  course,
  enrolled = false,
  onClose,
}: CourseQuickViewModalProps) {
  const { addToCart } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    if (!course) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [course, onClose]);

  if (!course) return null;

  const hasDiscount = course.price > 0 && course.discountedPrice < course.price;
  const objectives =
    course.learningObjectives && course.learningObjectives.length > 0
      ? course.learningObjectives
      : [
          'Master core conceptual frameworks with guided faculty instruction',
          'Practice problem-solving with downloadable chapter handouts and mock drills',
          'Validate examination or career readiness through milestone assessments',
        ];
  const requirements =
    course.requirements && course.requirements.length > 0
      ? course.requirements
      : ['Open to motivated learners — foundational orientation included in Module 01'];

  const handleAddToCart = async () => {
    await addToCart(course);
    onClose();
  };

  const handleBuyOrContinue = async () => {
    if (enrolled) {
      onClose();
      navigate(`/student/learning/${course.courseId}`);
      return;
    }
    await addToCart(course);
    onClose();
    navigate('/checkout');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-view-course-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1F3A]/60 backdrop-blur-sm overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-3xl my-auto rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
      >
        <div className="h-1 w-full bg-gradient-to-r from-[#0B1F3A] via-[#1D4ED8] to-amber-500" />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close course quick view"
          className="absolute top-4 right-4 z-10 p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="p-6 sm:p-8 space-y-6 max-h-[85vh] overflow-y-auto">
          <div className="flex flex-col sm:flex-row gap-6">
            <div className="sm:w-56 shrink-0 aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800">
              {course.thumbnail ? (
                <img
                  src={course.thumbnail}
                  alt={course.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-[#0B1F3A] text-amber-400">
                  <BookOpen className="w-10 h-10" />
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0 space-y-2.5 pr-8">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-[#1D4ED8] dark:text-blue-400">
                  {course.categoryName || 'Program'}
                </span>
                {course.deliveryMode && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{course.deliveryMode}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span>{course.level}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Clock className="w-3.5 h-3.5" />
                  {course.duration}
                </span>
              </div>

              <h2
                id="quick-view-course-title"
                className="text-xl sm:text-2xl font-bold text-[#0B1F3A] dark:text-white font-display leading-snug"
              >
                {course.title}
              </h2>

              {course.subtitle && (
                <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                  {course.subtitle}
                </p>
              )}

              <p className="text-xs text-slate-600 dark:text-slate-300">
                Instructor: <strong className="text-[#0B1F3A] dark:text-white">{course.instructorName || 'Faculty Instructor'}</strong>
                <span className="mx-2 text-slate-400">·</span>
                <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold">
                  <Star className="w-3.5 h-3.5 fill-current" />
                  {(course.rating ?? 4.8).toFixed(1)}
                </span>
                <span className="mx-2 text-slate-400">·</span>
                <span>{course.language}</span>
                {course.accessValidity && (
                  <>
                    <span className="mx-2 text-slate-400">·</span>
                    <span>{course.accessValidity}</span>
                  </>
                )}
              </p>

              {(course.batchSchedule ||
                course.startDate ||
                course.endDate ||
                course.enrollmentOpenDate ||
                getEffectiveEnrollmentCloseDate(course)) && (
                <div className="space-y-1 text-xs text-slate-600 dark:text-slate-300 pt-0.5">
                  {course.batchSchedule && (
                    <p className="inline-flex items-center gap-1.5 mr-3">
                      <Calendar className="w-3.5 h-3.5 text-[#1D4ED8]" />
                      <span>{course.batchSchedule}</span>
                    </p>
                  )}
                  {(course.startDate || course.endDate) && (
                    <p className="tabular-nums">
                      Course Dates:{' '}
                      <strong>
                        {course.startDate ? formatCourseDate(course.startDate) : 'TBA'}
                        {course.endDate ? ` – ${formatCourseDate(course.endDate)}` : ''}
                      </strong>
                      {course.isRescheduled && (
                        <span className="ml-2 text-amber-700 dark:text-amber-400 font-semibold">
                          (Rescheduled)
                        </span>
                      )}
                    </p>
                  )}
                  {(course.enrollmentOpenDate || getEffectiveEnrollmentCloseDate(course)) && (
                    <p className="tabular-nums text-amber-700 dark:text-amber-400 font-medium">
                      Admissions:{' '}
                      {course.enrollmentOpenDate
                        ? `Opens ${formatCourseDate(course.enrollmentOpenDate)}`
                        : 'Open'}
                      {getEffectiveEnrollmentCloseDate(course)
                        ? ` · Closes ${formatCourseDate(getEffectiveEnrollmentCloseDate(course))}`
                        : ''}
                    </p>
                  )}
                </div>
              )}

              <div className="flex items-baseline gap-2.5 pt-1 tabular-nums">
                <span className="text-2xl font-extrabold text-[#0B1F3A] dark:text-white">
                  {formatINR(course.discountedPrice)}
                </span>
                {hasDiscount && (
                  <span className="text-sm text-slate-400 line-through">
                    {formatINR(course.price)}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-5">
            <h3 className="text-sm font-bold text-[#0B1F3A] dark:text-white font-display">
              About This Course
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {course.description || course.shortDescription}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2.5">
              <h3 className="text-sm font-bold text-[#0B1F3A] dark:text-white font-display">
                What You&apos;ll Learn
              </h3>
              <ul className="space-y-2">
                {objectives.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-[#0B1F3A] dark:text-white font-display">
                  Prerequisites
                </h3>
                <ul className="space-y-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  {requirements.map((req, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-amber-600 font-bold">·</span>
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
                <h4 className="text-xs font-bold text-[#0B1F3A] dark:text-white uppercase tracking-wider">
                  What&apos;s Included
                </h4>
                <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  {course.whatsIncluded && course.whatsIncluded.length > 0 ? (
                    course.whatsIncluded.map((perk, idx) => (
                      <li key={idx} className="flex items-center gap-2">
                        <FileCheck className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                        <span>{perk}</span>
                      </li>
                    ))
                  ) : (
                    <>
                      <li className="flex items-center gap-2">
                        <BookOpen className="w-3.5 h-3.5 text-[#1D4ED8]" />
                        On-demand chapter videos &amp; study notes
                      </li>
                      <li className="flex items-center gap-2">
                        <FileCheck className="w-3.5 h-3.5 text-[#1D4ED8]" />
                        Practice worksheets &amp; timed mock assessments
                      </li>
                    </>
                  )}
                  {course.certificateEnabled && (
                    <li className="flex items-center gap-2">
                      <Award className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      QR-verified completion certificate
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4">
              <Link
                to={`/courses/${course.slug}`}
                onClick={onClose}
                className="text-xs sm:text-sm font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline"
              >
                View Full Syllabus &amp; Reviews →
              </Link>
              {course.brochureUrl && (
                <a
                  href={course.brochureUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-[#1D4ED8]"
                >
                  <Download className="w-3.5 h-3.5" />
                  Syllabus PDF
                </a>
              )}
            </div>
            <div className="flex items-center gap-2.5">
              {!enrolled && (
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  Add to Cart
                </button>
              )}
              <button
                type="button"
                onClick={handleBuyOrContinue}
                className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] transition-colors"
              >
                {enrolled ? 'Continue Learning' : 'Buy Now'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

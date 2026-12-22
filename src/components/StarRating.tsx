import React from 'react';
import { Star } from 'lucide-react';
import type { Course } from '../types/academy';

export function isCourseRatingVisible(
  course?: Pick<Course, 'rating' | 'ratingEnabled'> | null
): boolean {
  if (!course) return false;
  if (course.ratingEnabled === false) return false;
  return (
    typeof course.rating === 'number' &&
    Number.isFinite(course.rating) &&
    course.rating >= 1 &&
    course.rating <= 5
  );
}

export function normalizeCourseRatingValue(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '') return null;
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  const clamped = Math.min(5, Math.max(1, n));
  return Math.round(clamped * 10) / 10;
}

interface StarRatingProps {
  value: number;
  sizeClass?: string;
  showValue?: boolean;
  valueClassName?: string;
  emptyClassName?: string;
  filledClassName?: string;
  suffix?: React.ReactNode;
  className?: string;
}

export function StarRating({
  value,
  sizeClass = 'w-3.5 h-3.5',
  showValue = true,
  valueClassName = 'text-amber-600 dark:text-amber-400 font-semibold',
  emptyClassName = 'text-slate-300 dark:text-slate-600',
  filledClassName = 'text-amber-400 fill-amber-400',
  suffix,
  className = '',
}: StarRatingProps) {
  const safeVal = Math.min(5, Math.max(0, Number.isFinite(value) ? value : 0));

  return (
    <span
      className={`inline-flex items-center gap-1 shrink-0 tabular-nums ${className}`}
      aria-label={`Rated ${safeVal.toFixed(1)} out of 5 stars`}
    >
      <span className="inline-flex items-center gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((starIndex) => {
          const fillPct = Math.max(0, Math.min(1, safeVal - (starIndex - 1))) * 100;
          return (
            <span key={starIndex} className={`relative inline-flex ${sizeClass}`}>
              <Star className={`${sizeClass} ${emptyClassName}`} />
              {fillPct > 0 && (
                <span
                  className="absolute inset-y-0 left-0 overflow-hidden inline-flex"
                  style={{ width: `${fillPct}%` }}
                >
                  <Star className={`${sizeClass} shrink-0 ${filledClassName}`} />
                </span>
              )}
            </span>
          );
        })}
      </span>
      {showValue && <span className={valueClassName}>{safeVal.toFixed(1)}</span>}
      {suffix}
    </span>
  );
}

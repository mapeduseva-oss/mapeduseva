import type { Course } from '../types/academy';

export function formatCourseDate(dateStr?: string): string {
  if (!dateStr || typeof dateStr !== 'string') return '';
  const trimmed = dateStr.trim();
  if (!trimmed) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (match) {
    const [, y, m, d] = match;
    const dt = new Date(Number(y), Number(m) - 1, Number(d));
    if (!Number.isNaN(dt.getTime())) {
      return dt.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    }
  }
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  return trimmed;
}

export function getEffectiveEnrollmentCloseDate(course: Partial<Course>): string {
  return (course.enrollmentCloseDate || course.enrollmentDeadline || '').trim();
}

export interface EnrollmentWindowInfo {
  state: 'upcoming' | 'open' | 'closed' | 'always';
  label: string;
}

function toDayStart(dateStr: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!m) return null;
  const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 0, 0, 0, 0);
  return Number.isNaN(dt.getTime()) ? null : dt.getTime();
}

function toDayEnd(dateStr: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!m) return null;
  const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 23, 59, 59, 999);
  return Number.isNaN(dt.getTime()) ? null : dt.getTime();
}

export function getEnrollmentWindowInfo(course: Partial<Course>): EnrollmentWindowInfo {
  const openStr = (course.enrollmentOpenDate || '').trim();
  const closeStr = getEffectiveEnrollmentCloseDate(course);

  if (!openStr && !closeStr) {
    return { state: 'always', label: 'Enrollment Open' };
  }

  const now = Date.now();
  const openMs = openStr ? toDayStart(openStr) : null;
  const closeMs = closeStr ? toDayEnd(closeStr) : null;

  if (openMs !== null && now < openMs) {
    return { state: 'upcoming', label: `Opens ${formatCourseDate(openStr)}` };
  }

  if (closeMs !== null && now > closeMs) {
    return { state: 'closed', label: `Closed ${formatCourseDate(closeStr)}` };
  }

  if (closeStr) {
    return { state: 'open', label: `Open till ${formatCourseDate(closeStr)}` };
  }

  return { state: 'open', label: 'Admissions Open' };
}

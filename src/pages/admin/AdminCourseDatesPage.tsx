import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CalendarClock,
  Check,
  Edit3,
  RefreshCw,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { AdminShell } from '../../components/AdminShell';
import { useAuth } from '../../contexts/AuthContext';
import { getAllCourses, upsertCourse, writeAuditLog } from '../../services/firestoreService';
import {
  formatCourseDate,
  getEffectiveEnrollmentCloseDate,
  getEnrollmentWindowInfo,
} from '../../utils/courseDates';
import { formatCompactNumber } from '../../utils/numberFormat';
import type { Course } from '../../types/academy';

interface DateModalState {
  course: Course;
  mode: 'edit' | 'reschedule';
  startDate: string;
  endDate: string;
  enrollmentOpenDate: string;
  enrollmentCloseDate: string;
  batchSchedule: string;
  rescheduleNote: string;
}

export function AdminCourseDatesPage() {
  const { firebaseUser } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'scheduled' | 'unscheduled' | 'rescheduled'>('all');
  const [modal, setModal] = useState<DateModalState | null>(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadCourses = async () => {
    setLoading(true);
    try {
      const list = await getAllCourses();
      setCourses(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter((c) => {
      if (q) {
        const match =
          c.title.toLowerCase().includes(q) ||
          (c.categoryName || '').toLowerCase().includes(q) ||
          (c.instructorName || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      const hasDates = Boolean(
        c.startDate ||
          c.endDate ||
          c.enrollmentOpenDate ||
          getEffectiveEnrollmentCloseDate(c)
      );
      if (filter === 'scheduled' && !hasDates) return false;
      if (filter === 'unscheduled' && hasDates) return false;
      if (filter === 'rescheduled' && !c.isRescheduled) return false;
      return true;
    });
  }, [courses, search, filter]);

  const scheduledCount = courses.filter((c) =>
    Boolean(c.startDate || c.endDate || c.enrollmentOpenDate || getEffectiveEnrollmentCloseDate(c))
  ).length;
  const rescheduledCount = courses.filter((c) => c.isRescheduled).length;

  const openModal = (course: Course, mode: 'edit' | 'reschedule') => {
    setError(null);
    setModal({
      course,
      mode,
      startDate: course.startDate || '',
      endDate: course.endDate || '',
      enrollmentOpenDate: course.enrollmentOpenDate || '',
      enrollmentCloseDate: getEffectiveEnrollmentCloseDate(course),
      batchSchedule: course.batchSchedule || '',
      rescheduleNote:
        mode === 'reschedule'
          ? course.rescheduleNote || 'Schedule updated by Academic Administration.'
          : course.rescheduleNote || '',
    });
  };

  const handleSaveDates = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modal) return;
    setError(null);

    if (modal.startDate && modal.endDate && modal.endDate < modal.startDate) {
      setError('Course End Date cannot be earlier than Course Start Date.');
      return;
    }
    if (
      modal.enrollmentOpenDate &&
      modal.enrollmentCloseDate &&
      modal.enrollmentCloseDate < modal.enrollmentOpenDate
    ) {
      setError('Enrollment Closing Date cannot be earlier than Enrollment Opening Date.');
      return;
    }

    setSaving(true);
    try {
      const { course, mode } = modal;
      const isRescheduled =
        mode === 'reschedule' ? true : Boolean(course.isRescheduled);

      const updated: Omit<Course, 'createdAt' | 'updatedAt'> = {
        ...course,
        startDate: modal.startDate.trim(),
        endDate: modal.endDate.trim(),
        enrollmentOpenDate: modal.enrollmentOpenDate.trim(),
        enrollmentCloseDate: modal.enrollmentCloseDate.trim(),
        enrollmentDeadline: modal.enrollmentCloseDate.trim(),
        batchSchedule: modal.batchSchedule.trim().slice(0, 160),
        isRescheduled,
        rescheduleNote: isRescheduled ? modal.rescheduleNote.trim().slice(0, 300) : '',
      };

      await upsertCourse(updated, false);
      if (firebaseUser) {
        await writeAuditLog({
          adminId: firebaseUser.uid,
          adminEmail: firebaseUser.email || '',
          action:
            mode === 'reschedule' ? 'RESCHEDULE_COURSE_DATES' : 'UPDATE_COURSE_DATES',
          resourceType: 'course',
          resourceId: course.courseId,
          details: `${course.title} · Start: ${updated.startDate || '—'} · End: ${updated.endDate || '—'} · Enroll: ${updated.enrollmentOpenDate || '—'} to ${updated.enrollmentCloseDate || '—'}`,
        });
      }

      setNotice(
        mode === 'reschedule'
          ? `Rescheduled dates for "${course.title}". Updated schedule is now live.`
          : `Saved course dates for "${course.title}".`
      );
      setModal(null);
      await loadCourses();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save course dates.');
    } finally {
      setSaving(false);
    }
  };

  const handleClearDates = async (course: Course) => {
    setSaving(true);
    try {
      await upsertCourse(
        {
          ...course,
          startDate: '',
          endDate: '',
          enrollmentOpenDate: '',
          enrollmentCloseDate: '',
          enrollmentDeadline: '',
          isRescheduled: false,
          rescheduleNote: '',
        },
        false
      );
      if (firebaseUser) {
        await writeAuditLog({
          adminId: firebaseUser.uid,
          adminEmail: firebaseUser.email || '',
          action: 'CLEAR_COURSE_DATES',
          resourceType: 'course',
          resourceId: course.courseId,
          details: course.title,
        });
      }
      setNotice(`Cleared scheduled dates for "${course.title}".`);
      await loadCourses();
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell title="Course Date Management">
      <div className="space-y-6">
        {/* Header Summary */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-[#1D4ED8]" />
              <h2 className="text-base font-bold text-[#0B1F3A] dark:text-white font-display">
                Course Dates, Enrollment Windows &amp; Rescheduling
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Add or edit course start/end dates, set admissions open &amp; close windows, or reschedule batches. Updates automatically reflect across all course cards, detail pages, and student portals.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums shrink-0">
            <span>
              Total Courses: <strong>{formatCompactNumber(courses.length)}</strong>
            </span>
            <span className="text-slate-300">·</span>
            <span>
              Scheduled: <strong className="text-emerald-700 dark:text-emerald-400">{formatCompactNumber(scheduledCount)}</strong>
            </span>
            <span className="text-slate-300">·</span>
            <span>
              Rescheduled: <strong className="text-amber-700 dark:text-amber-400">{formatCompactNumber(rescheduledCount)}</strong>
            </span>
          </div>
        </div>

        {notice && (
          <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs font-medium text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-2">
            <span>{notice}</span>
            <Check className="w-4 h-4 shrink-0" />
          </div>
        )}

        {/* Filter Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search courses by title, category, or instructor..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs">
            {(['all', 'scheduled', 'unscheduled', 'rescheduled'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-1.5 rounded-md font-semibold capitalize transition-colors ${
                  filter === tab
                    ? 'bg-white dark:bg-slate-950 text-[#0B1F3A] dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Courses Schedule Table */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4 font-semibold">Course</th>
                  <th className="py-3 px-4 font-semibold">Course Duration Dates</th>
                  <th className="py-3 px-4 font-semibold">Enrollment Window</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-500">
                      Loading courses...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-500">
                      No courses match your search or schedule filter.
                    </td>
                  </tr>
                ) : (
                  filtered.map((course) => {
                    const win = getEnrollmentWindowInfo(course);
                    const closeDate = getEffectiveEnrollmentCloseDate(course);
                    return (
                      <tr
                        key={course.courseId}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {course.title}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {course.categoryName || 'Course'} · {course.deliveryMode || 'Recorded'}
                            {course.batchSchedule ? ` · ${course.batchSchedule}` : ''}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 tabular-nums">
                          {course.startDate || course.endDate ? (
                            <div className="space-y-0.5">
                              <p>
                                <span className="text-slate-500">Start:</span>{' '}
                                <strong>{course.startDate ? formatCourseDate(course.startDate) : 'TBA'}</strong>
                              </p>
                              <p>
                                <span className="text-slate-500">End:</span>{' '}
                                <strong>{course.endDate ? formatCourseDate(course.endDate) : 'TBA'}</strong>
                              </p>
                            </div>
                          ) : (
                            <span className="text-slate-400">No cohort dates set</span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 tabular-nums">
                          {course.enrollmentOpenDate || closeDate ? (
                            <div className="space-y-0.5">
                              <p>
                                <span className="text-slate-500">Opens:</span>{' '}
                                <strong>
                                  {course.enrollmentOpenDate
                                    ? formatCourseDate(course.enrollmentOpenDate)
                                    : 'Immediate'}
                                </strong>
                              </p>
                              <p>
                                <span className="text-slate-500">Closes:</span>{' '}
                                <strong>{closeDate ? formatCourseDate(closeDate) : 'Ongoing'}</strong>
                              </p>
                            </div>
                          ) : (
                            <span className="text-slate-400">Open Anytime</span>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="space-y-1">
                            <span
                              className={`inline-block font-semibold ${
                                win.state === 'closed'
                                  ? 'text-red-600 dark:text-red-400'
                                  : win.state === 'upcoming'
                                  ? 'text-amber-700 dark:text-amber-400'
                                  : 'text-emerald-700 dark:text-emerald-400'
                              }`}
                            >
                              {win.label}
                            </span>
                            {course.isRescheduled && (
                              <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                                Rescheduled
                                {course.rescheduleNote ? `: ${course.rescheduleNote}` : ''}
                              </p>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-1.5">
                          <button
                            type="button"
                            onClick={() => openModal(course, 'edit')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Set Dates
                          </button>
                          <button
                            type="button"
                            onClick={() => openModal(course, 'reschedule')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 font-semibold hover:bg-amber-100"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            Reschedule
                          </button>
                          {(course.startDate ||
                            course.endDate ||
                            course.enrollmentOpenDate ||
                            closeDate) && (
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleClearDates(course)}
                              title="Clear scheduled dates"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add / Edit / Reschedule Course Dates Modal */}
      {modal && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1F3A]/60 backdrop-blur-sm overflow-y-auto"
        >
          <form
            onSubmit={handleSaveDates}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                  {modal.mode === 'reschedule' ? 'Reschedule Course Dates' : 'Course Date Settings'}
                </p>
                <h3 className="text-sm font-bold text-[#0B1F3A] dark:text-white line-clamp-1">
                  {modal.course.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModal(null)}
                aria-label="Close date editor"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              {error && (
                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-300">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    Course Start Date
                  </span>
                  <input
                    type="date"
                    value={modal.startDate}
                    onChange={(e) => setModal({ ...modal, startDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    Course End Date
                  </span>
                  <input
                    type="date"
                    value={modal.endDate}
                    onChange={(e) => setModal({ ...modal, endDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-slate-700 dark:text-slate-300 block">
                    Enrollment Opening Date
                  </span>
                  <input
                    type="date"
                    value={modal.enrollmentOpenDate}
                    onChange={(e) =>
                      setModal({ ...modal, enrollmentOpenDate: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-slate-700 dark:text-slate-300 block">
                    Enrollment Closing Date
                  </span>
                  <input
                    type="date"
                    value={modal.enrollmentCloseDate}
                    onChange={(e) =>
                      setModal({ ...modal, enrollmentCloseDate: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </label>
              </div>

              <label className="space-y-1 block">
                <span className="font-semibold text-slate-700 dark:text-slate-300 block">
                  Batch Timing / Session Schedule
                </span>
                <input
                  maxLength={160}
                  value={modal.batchSchedule}
                  onChange={(e) => setModal({ ...modal, batchSchedule: e.target.value })}
                  placeholder="e.g. Mon–Fri · 7:00 PM IST"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </label>

              {modal.mode === 'reschedule' && (
                <label className="space-y-1 block">
                  <span className="font-semibold text-amber-800 dark:text-amber-300 block">
                    Reschedule Notice (Shown on Course Page)
                  </span>
                  <textarea
                    rows={2}
                    maxLength={300}
                    value={modal.rescheduleNote}
                    onChange={(e) => setModal({ ...modal, rescheduleNote: e.target.value })}
                    placeholder="e.g. Batch moved to next Monday due to extended board exam schedule."
                    className="w-full px-3 py-2 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50/40 dark:bg-amber-950/20"
                  />
                </label>
              )}
            </div>

            <div className="px-6 py-4 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] disabled:opacity-60"
              >
                {saving
                  ? 'Saving...'
                  : modal.mode === 'reschedule'
                  ? 'Confirm Reschedule'
                  : 'Save Course Dates'}
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}

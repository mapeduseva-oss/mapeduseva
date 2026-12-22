import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit2,
  Eye,
  EyeOff,
  Plus,
  Save,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import {
  addCourseReview,
  deleteReview,
  getAllReviews,
  getCourseReviews,
  makeId,
  syncCourseReviewStats,
  updateCourseReview,
} from '../../services/firestoreService';
import type { Course, Review } from '../../types/academy';

interface CourseReviewsManagerProps {
  /** When provided, scopes management strictly to this single course (e.g., inside CourseFormStudio). */
  courseId?: string;
  courseTitle?: string;
  /** Used in global /admin/reviews page so admin can filter/add reviews for any course. */
  courses?: Course[];
  compact?: boolean;
}

export function CourseReviewsManager({
  courseId,
  courseTitle,
  courses = [],
  compact = false,
}: CourseReviewsManagerProps) {
  const { firebaseUser } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterCourseId, setFilterCourseId] = useState<string>(courseId || 'all');

  // Form state
  const [editing, setEditing] = useState<Review | null>(null);
  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    courseId || courses[0]?.courseId || ''
  );
  const [studentName, setStudentName] = useState('');
  const [studentRole, setStudentRole] = useState('');
  const [title, setTitle] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [verified, setVerified] = useState(true);
  const [published, setPublished] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const courseNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of courses) {
      map.set(c.courseId, c.title);
    }
    if (courseId && courseTitle) {
      map.set(courseId, courseTitle);
    }
    return map;
  }, [courses, courseId, courseTitle]);

  useEffect(() => {
    if (!courseId && !selectedCourseId && courses.length > 0) {
      setSelectedCourseId(courses[0].courseId);
    }
  }, [courseId, selectedCourseId, courses]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = courseId ? await getCourseReviews(courseId) : await getAllReviews();
      const sorted = [...list].sort((a, b) => {
        const at = a.createdAt?.toMillis?.() ?? 0;
        const bt = b.createdAt?.toMillis?.() ?? 0;
        return bt - at;
      });
      setReviews(sorted);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to load course reviews.',
      });
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    load();
  }, [load]);

  const resetForm = () => {
    setEditing(null);
    setStudentName('');
    setStudentRole('');
    setTitle('');
    setRating(5);
    setComment('');
    setVerified(true);
    setPublished(true);
    if (!courseId && filterCourseId !== 'all') {
      setSelectedCourseId(filterCourseId);
    } else if (courseId) {
      setSelectedCourseId(courseId);
    }
  };

  const handleEdit = (r: Review) => {
    setEditing(r);
    setSelectedCourseId(r.courseId);
    setStudentName(r.studentName || '');
    setStudentRole(r.studentRole || '');
    setTitle(r.title || '');
    setRating(Math.min(5, Math.max(1, Math.round(Number(r.rating) || 5))));
    setComment(r.comment || '');
    setVerified(r.verified !== false);
    setPublished(r.published !== false);
    setFeedback(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const targetCourseId = courseId || selectedCourseId;
    if (!targetCourseId) {
      setFeedback({ type: 'error', text: 'Please select a course for this review.' });
      return;
    }
    if (studentName.trim().length < 2) {
      setFeedback({ type: 'error', text: 'Reviewer name must be at least 2 characters.' });
      return;
    }
    if (comment.trim().length < 3) {
      setFeedback({ type: 'error', text: 'Review comment must be at least 3 characters.' });
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await updateCourseReview(editing.reviewId, {
          studentName: studentName.trim(),
          studentRole: studentRole.trim(),
          title: title.trim(),
          rating,
          comment: comment.trim(),
          verified,
          published,
        });
        await syncCourseReviewStats(editing.courseId);
        setFeedback({ type: 'success', text: 'Review updated. Course headline star rating remains admin-controlled.' });
      } else {
        const reviewId = makeId('rev');
        await addCourseReview({
          reviewId,
          studentId: firebaseUser?.uid || 'admin',
          studentName: studentName.trim(),
          studentRole: studentRole.trim(),
          title: title.trim(),
          courseId: targetCourseId,
          rating,
          comment: comment.trim(),
          verified,
          published,
          createdByAdmin: true,
        });
        await syncCourseReviewStats(targetCourseId);
        setFeedback({ type: 'success', text: 'Review added and published to the course!' });
      }
      resetForm();
      await load();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save review.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublished = async (r: Review) => {
    setFeedback(null);
    try {
      await updateCourseReview(r.reviewId, { published: r.published === false });
      await syncCourseReviewStats(r.courseId);
      setReviews((prev) =>
        prev.map((item) =>
          item.reviewId === r.reviewId ? { ...item, published: r.published === false } : item
        )
      );
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update visibility.',
      });
    }
  };

  const handleDelete = async (r: Review) => {
    setFeedback(null);
    try {
      await deleteReview(r.reviewId);
      await syncCourseReviewStats(r.courseId);
      setConfirmDeleteId(null);
      setFeedback({ type: 'success', text: 'Review deleted. Course headline star rating remains admin-controlled.' });
      await load();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to delete review.',
      });
    }
  };

  const filteredReviews = useMemo(() => {
    if (courseId || filterCourseId === 'all') return reviews;
    return reviews.filter((r) => r.courseId === filterCourseId);
  }, [reviews, courseId, filterCourseId]);

  const publishedFiltered = useMemo(
    () => filteredReviews.filter((r) => r.published !== false),
    [filteredReviews]
  );

  const avgRating =
    publishedFiltered.length > 0
      ? (
          publishedFiltered.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) /
          publishedFiltered.length
        ).toFixed(1)
      : '—';

  return (
    <div className="space-y-5 text-xs">
      {/* Header Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Total Reviews
          </p>
          <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5 tabular-nums">
            {filteredReviews.length}
          </p>
        </div>
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Visible to Users
          </p>
          <p className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5 tabular-nums">
            {publishedFiltered.length}
          </p>
        </div>
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Review Average (Info Only)
          </p>
          <p className="text-xl font-extrabold text-amber-600 dark:text-amber-400 mt-0.5 inline-flex items-center gap-1 tabular-nums">
            {avgRating}
            <Star className="w-4 h-4 fill-current" />
          </p>
          <p className="text-[9px] text-slate-400 mt-0.5">Never overwrites course rating</p>
        </div>
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Hidden Reviews
          </p>
          <p className="text-xl font-extrabold text-slate-500 mt-0.5 tabular-nums">
            {filteredReviews.length - publishedFiltered.length}
          </p>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl font-semibold border flex items-center justify-between gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300'
              : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-0.5 hover:opacity-70 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className={`grid grid-cols-1 ${compact ? '' : 'lg:grid-cols-12'} gap-6 items-start`}>
        {/* Add / Edit Review Form */}
        <form
          onSubmit={handleSubmit}
          className={`${compact ? '' : 'lg:col-span-5'} p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3.5`}
        >
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white font-display flex items-center gap-1.5">
              {editing ? (
                <>
                  <Edit2 className="w-4 h-4 text-[#1D4ED8]" />
                  Edit Course Review
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 text-[#1D4ED8]" />
                  Add Course Review
                </>
              )}
            </h3>
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>

          {!courseId && (
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                Course *
              </label>
              <select
                required
                disabled={Boolean(editing)}
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 disabled:opacity-60"
              >
                <option value="">Select a course...</option>
                {courses.map((c) => (
                  <option key={c.courseId} value={c.courseId}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                Reviewer Name *
              </label>
              <input
                required
                minLength={2}
                maxLength={120}
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="e.g. Priya Sharma"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
                Role / Batch / Subtitle
              </label>
              <input
                maxLength={100}
                value={studentRole}
                onChange={(e) => setStudentRole(e.target.value)}
                placeholder="e.g. NEET 2026 Scholar"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
              Star Rating *
            </label>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((starVal) => (
                <button
                  key={starVal}
                  type="button"
                  onClick={() => setRating(starVal)}
                  aria-label={`Set rating to ${starVal} stars`}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-amber-400 transition-colors cursor-pointer"
                >
                  <Star
                    className={`w-4 h-4 ${
                      starVal <= rating
                        ? 'text-amber-500 fill-amber-500'
                        : 'text-slate-300 dark:text-slate-600'
                    }`}
                  />
                </button>
              ))}
              <span className="ml-2 font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                {rating} / 5
              </span>
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
              Review Headline (Optional)
            </label>
            <input
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Best structured preparation program"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="block font-semibold mb-1 text-slate-700 dark:text-slate-300">
              Review Comment *
            </label>
            <textarea
              required
              minLength={3}
              maxLength={1500}
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Write the student feedback that will appear on the course page..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={verified}
                onChange={(e) => setVerified(e.target.checked)}
                className="rounded accent-[#1D4ED8]"
              />
              Show Verified Badge
            </label>
            <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={published}
                onChange={(e) => setPublished(e.target.checked)}
                className="rounded accent-emerald-600"
              />
              Visible to Users
            </label>
          </div>

          {/* Live Card Preview */}
          {(studentName.trim() || comment.trim()) && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Live Preview
              </p>
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      {studentName.trim() || 'Student Name'}
                      {verified && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      )}
                    </p>
                    {studentRole.trim() && (
                      <p className="text-[10px] text-slate-500">{studentRole.trim()}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-0.5 text-amber-500 shrink-0">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3 h-3 ${s <= rating ? 'fill-current' : 'text-slate-300'}`}
                      />
                    ))}
                  </div>
                </div>
                {title.trim() && (
                  <p className="font-semibold text-slate-800 dark:text-slate-100">
                    {title.trim()}
                  </p>
                )}
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {comment.trim() || 'Review text appears here...'}
                </p>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-lg bg-[#0B1F3A] text-white font-semibold hover:bg-[#1D4ED8] disabled:opacity-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : editing ? 'Update Review' : 'Add Review to Course'}
          </button>
        </form>

        {/* Reviews List */}
        <div
          className={`${compact ? '' : 'lg:col-span-7'} bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden`}
        >
          <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-bold text-slate-900 dark:text-white">
              {courseId
                ? `Reviews for ${courseTitle || 'This Course'} (${filteredReviews.length})`
                : `All Course Reviews (${filteredReviews.length})`}
            </h4>
            {!courseId && (
              <select
                value={filterCourseId}
                onChange={(e) => setFilterCourseId(e.target.value)}
                className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11px]"
              >
                <option value="all">All Courses</option>
                {courses.map((c) => (
                  <option key={c.courseId} value={c.courseId}>
                    {c.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          {loading ? (
            <div className="p-8 text-center text-slate-500">Loading reviews...</div>
          ) : filteredReviews.length === 0 ? (
            <div className="p-10 text-center text-slate-500 space-y-1">
              <Star className="w-6 h-6 mx-auto text-slate-300" />
              <p className="font-semibold">No reviews added yet.</p>
              <p className="text-[11px]">
                Use the form to add verified reviews that display on the course page.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredReviews.map((r) => {
                const isHidden = r.published === false;
                return (
                  <div
                    key={r.reviewId}
                    className={`p-4 space-y-2 ${isHidden ? 'opacity-65 bg-slate-50/50 dark:bg-slate-950/30' : ''}`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900 dark:text-white">
                            {r.studentName}
                          </span>
                          {r.verified && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="w-3 h-3" /> Verified
                            </span>
                          )}
                          {isHidden && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                              Hidden
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                          {r.studentRole && <span>{r.studentRole}</span>}
                          {!courseId && (
                            <span className="font-medium text-[#1D4ED8] dark:text-blue-400">
                              {courseNameMap.get(r.courseId) || r.courseId}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="inline-flex items-center gap-0.5 text-amber-500 font-bold mr-1 tabular-nums">
                          {r.rating}
                          <Star className="w-3.5 h-3.5 fill-current" />
                        </span>
                        <button
                          type="button"
                          onClick={() => handleTogglePublished(r)}
                          title={isHidden ? 'Show review' : 'Hide review'}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          {isHidden ? (
                            <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                          ) : (
                            <Eye className="w-3.5 h-3.5 text-emerald-600" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEdit(r)}
                          title="Edit review"
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteId === r.reviewId ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDelete(r)}
                              className="px-2 py-1 rounded bg-red-600 text-white text-[10px] font-bold cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-1.5 py-1 rounded border border-slate-300 text-[10px] cursor-pointer"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(r.reviewId)}
                            title="Delete review"
                            className="p-1.5 rounded-lg border border-red-200 dark:border-red-900/60 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {r.title && (
                      <p className="font-semibold text-slate-800 dark:text-slate-100">{r.title}</p>
                    )}
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                      {r.comment}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

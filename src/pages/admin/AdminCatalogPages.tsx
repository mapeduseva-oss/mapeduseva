import React, { useEffect, useMemo, useState } from 'react';
import { Copy, Edit2, Eye, EyeOff, Plus, Save, Search, Star, Trash2 } from 'lucide-react';
import { AdminShell } from '../../components/AdminShell';
import { CourseQuickViewModal } from '../../components/CourseQuickViewModal';
import { StarRating, isCourseRatingVisible, normalizeCourseRatingValue } from '../../components/StarRating';
import { CourseFormStudio } from '../../components/admin/CourseFormStudio';
import { DocumentSectionsEditor } from '../../components/admin/DocumentSectionsEditor';
import { useAuth } from '../../contexts/AuthContext';
import { useSettings } from '../../contexts/SettingsContext';
import {
  deleteCategory,
  deleteChapter,
  deleteCourse,
  deleteLesson,
  getAllCategories,
  getAllCourses,
  getAllInstructors,
  getCourseChapters,
  getCourseLessons,
  getProtectedLessonContent,
  makeId,
  saveWebsiteSettings,
  slugify,
  updateCourseAdminRating,
  upsertCategory,
  upsertChapter,
  upsertCourse,
  upsertLessonWithContent,
  writeAuditLog,
} from '../../services/firestoreService';
import { uploadDocumentOrMediaWithFallback } from '../../services/storageService';
import { formatINR } from '../../services/paymentService';
import { formatCompactNumber } from '../../utils/numberFormat';
import { formatCourseDate, getEffectiveEnrollmentCloseDate } from '../../utils/courseDates';
import {
  getEffectiveCategoriesDocumentSections,
  getLegacyDocumentSectionsFromSettings,
  resolveDocumentSections,
} from '../../utils/documentSectionsDefaults';
import type { Category, Chapter, Course, DocumentSectionConfig, Instructor, Lesson } from '../../types/academy';

export function AdminCoursesPage() {
  const { firebaseUser } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [editing, setEditing] = useState<Course | null>(null);
  const [prefillFrom, setPrefillFrom] = useState<Course | null>(null);
  const [previewCourse, setPreviewCourse] = useState<Course | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft' | 'featured'>('all');
  const [ratingEditId, setRatingEditId] = useState<string | null>(null);
  const [ratingDraftVal, setRatingDraftVal] = useState<string>('');
  const [ratingDraftEnabled, setRatingDraftEnabled] = useState<boolean>(true);
  const [ratingSavingId, setRatingSavingId] = useState<string | null>(null);
  const [ratingFeedback, setRatingFeedback] = useState<string | null>(null);

  const loadAll = async () => {
    const [crs, cats, insts] = await Promise.all([
      getAllCourses(),
      getAllCategories(),
      getAllInstructors(),
    ]);
    setCourses(crs);
    setCategories(cats);
    setInstructors(insts);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setPrefillFrom(null);
    setShowForm(true);
  };

  const openEdit = (c: Course) => {
    setEditing(c);
    setPrefillFrom(null);
    setShowForm(true);
  };

  const openDuplicate = (c: Course) => {
    setEditing(null);
    setPrefillFrom(c);
    setShowForm(true);
  };

  const handleQuickToggle = async (c: Course, field: 'published' | 'featured') => {
    const { createdAt: _createdAt, updatedAt: _updatedAt, ...rest } = c;
    await upsertCourse(
      {
        ...rest,
        [field]: !c[field],
      },
      false
    );
    if (firebaseUser) {
      await writeAuditLog({
        adminId: firebaseUser.uid,
        adminEmail: firebaseUser.email || '',
        action: `Toggled ${field} on Course`,
        resourceType: 'course',
        resourceId: c.courseId,
        details: `${c.title} -> ${field}: ${!c[field]}`,
      });
    }
    await loadAll();
  };

  const handleDelete = async (c: Course) => {
    await deleteCourse(c.courseId);
    if (firebaseUser) {
      await writeAuditLog({
        adminId: firebaseUser.uid,
        adminEmail: firebaseUser.email || '',
        action: 'Deleted Course',
        resourceType: 'course',
        resourceId: c.courseId,
        details: c.title,
      });
    }
    await loadAll();
  };

  const openRatingEditor = (c: Course) => {
    const val = normalizeCourseRatingValue(c.rating);
    setRatingEditId(c.courseId);
    setRatingDraftVal(val !== null ? String(val) : '4.5');
    setRatingDraftEnabled(isCourseRatingVisible(c) || val === null);
    setRatingFeedback(null);
  };

  const handleSaveInlineRating = async (c: Course) => {
    const parsed = ratingDraftVal.trim() === '' ? null : normalizeCourseRatingValue(ratingDraftVal);
    setRatingSavingId(c.courseId);
    setRatingFeedback(null);
    try {
      await updateCourseAdminRating(c.courseId, parsed, parsed !== null && ratingDraftEnabled);
      setRatingEditId(null);
      setRatingFeedback(`Updated rating for "${c.title}".`);
      await loadAll();
    } catch (err) {
      setRatingFeedback(err instanceof Error ? err.message : 'Unable to update course rating.');
    } finally {
      setRatingSavingId(null);
    }
  };

  const handleClearInlineRating = async (c: Course) => {
    setRatingSavingId(c.courseId);
    setRatingFeedback(null);
    try {
      await updateCourseAdminRating(c.courseId, null, false);
      setRatingEditId(null);
      setRatingFeedback(`Removed rating from "${c.title}".`);
      await loadAll();
    } catch (err) {
      setRatingFeedback(err instanceof Error ? err.message : 'Unable to remove rating.');
    } finally {
      setRatingSavingId(null);
    }
  };

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return courses.filter((c) => {
      if (statusFilter === 'published' && !c.published) return false;
      if (statusFilter === 'draft' && c.published) return false;
      if (statusFilter === 'featured' && !c.featured) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        (c.categoryName || '').toLowerCase().includes(q) ||
        (c.instructorName || '').toLowerCase().includes(q) ||
        (c.deliveryMode || '').toLowerCase().includes(q) ||
        (c.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [courses, searchQuery, statusFilter]);

  const publishedCount = courses.filter((c) => c.published).length;
  const featuredCount = courses.filter((c) => c.featured).length;

  return (
    <AdminShell title="Manage Courses">
      <div className="space-y-6">
        {/* Top Metrics + Primary CTA */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
            <span>
              Total: <strong className="text-slate-900 dark:text-white">{formatCompactNumber(courses.length)}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Published: <strong className="text-emerald-700 dark:text-emerald-400">{formatCompactNumber(publishedCount)}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Drafts: <strong className="text-amber-700 dark:text-amber-400">{formatCompactNumber(courses.length - publishedCount)}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Featured: <strong className="text-[#1D4ED8] dark:text-blue-400">{formatCompactNumber(featuredCount)}</strong>
            </span>
          </div>

          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] whitespace-nowrap shrink-0 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add New Course
          </button>
        </div>

        {showForm && (
          <CourseFormStudio
            key={editing?.courseId || prefillFrom?.courseId || 'new-course'}
            editing={editing}
            prefillFrom={prefillFrom}
            categories={categories}
            instructors={instructors}
            adminUid={firebaseUser?.uid}
            adminEmail={firebaseUser?.email || ''}
            onCancel={() => {
              setShowForm(false);
              setEditing(null);
              setPrefillFrom(null);
            }}
            onSaved={async () => {
              setShowForm(false);
              setEditing(null);
              setPrefillFrom(null);
              await loadAll();
            }}
          />
        )}

        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 text-xs text-slate-600 dark:text-slate-400">
          Course PDFs, brochures, and agreements are managed centrally under{' '}
          <strong className="text-slate-900 dark:text-white">Admin &rarr; Categories &rarr; PDF Sections</strong>.
        </div>

        {ratingFeedback && (
          <div className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            {ratingFeedback}
          </div>
        )}

        {/* Filter & Search Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search courses by title, category, instructor, format, or tag..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs">
            {(['all', 'published', 'draft', 'featured'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 rounded-md font-semibold capitalize whitespace-nowrap transition-colors ${
                  statusFilter === tab
                    ? 'bg-white dark:bg-slate-950 text-[#0B1F3A] dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Courses Data Grid */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4 font-semibold">Course</th>
                  <th className="py-3 px-4 font-semibold">Category &amp; Format</th>
                  <th className="py-3 px-4 font-semibold">Instructor</th>
                  <th className="py-3 px-4 font-semibold">Price</th>
                  <th className="py-3 px-4 font-semibold">Admin Rating</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredCourses.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-500">
                      No courses match your current search or filter.
                    </td>
                  </tr>
                ) : (
                  filteredCourses.map((c) => (
                    <tr
                      key={c.courseId}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 dark:text-white">{c.title}</div>
                        <div className="text-[11px] text-slate-500">
                          {c.level} · {c.duration}
                          {c.accessValidity ? ` · ${c.accessValidity}` : ''}
                        </div>
                        {(c.startDate || c.endDate || getEffectiveEnrollmentCloseDate(c)) && (
                          <div className="text-[11px] text-[#1D4ED8] dark:text-blue-400 mt-0.5 tabular-nums">
                            {c.startDate ? `Start: ${formatCourseDate(c.startDate)}` : ''}
                            {c.endDate ? ` · End: ${formatCourseDate(c.endDate)}` : ''}
                            {getEffectiveEnrollmentCloseDate(c)
                              ? ` · Enroll till: ${formatCourseDate(getEffectiveEnrollmentCloseDate(c))}`
                              : ''}
                            {c.isRescheduled ? ' · Rescheduled' : ''}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium">{c.categoryName || c.categoryId}</div>
                        <div className="text-[11px] text-slate-500">
                          {c.deliveryMode || 'Recorded'}
                        </div>
                      </td>
                      <td className="py-3 px-4">{c.instructorName || '—'}</td>
                      <td className="py-3 px-4 tabular-nums">
                        <div>
                          <span className="font-semibold">{formatINR(c.discountedPrice)}</span>
                          {c.price > c.discountedPrice && (
                            <span className="ml-1.5 text-[11px] text-slate-400 line-through">
                              {formatINR(c.price)}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {ratingEditId === c.courseId ? (
                          <div className="space-y-1.5 min-w-[165px]">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                min={1}
                                max={5}
                                step={0.1}
                                value={ratingDraftVal}
                                onChange={(e) => setRatingDraftVal(e.target.value)}
                                className="w-16 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold tabular-nums"
                              />
                              <label className="inline-flex items-center gap-1 text-[10px] font-semibold cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={ratingDraftEnabled}
                                  onChange={(e) => setRatingDraftEnabled(e.target.checked)}
                                />
                                Show
                              </label>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={ratingSavingId === c.courseId}
                                onClick={() => handleSaveInlineRating(c)}
                                className="px-2 py-0.5 rounded bg-[#0B1F3A] text-white text-[10px] font-semibold cursor-pointer"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                disabled={ratingSavingId === c.courseId}
                                onClick={() => handleClearInlineRating(c)}
                                className="px-2 py-0.5 rounded border border-red-200 text-red-600 text-[10px] font-semibold cursor-pointer"
                              >
                                Clear
                              </button>
                              <button
                                type="button"
                                onClick={() => setRatingEditId(null)}
                                className="px-1.5 py-0.5 rounded border border-slate-300 text-[10px] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openRatingEditor(c)}
                            title="Click to edit or toggle course rating"
                            className="text-left group cursor-pointer"
                          >
                            {normalizeCourseRatingValue(c.rating) !== null ? (
                              <div className="space-y-0.5">
                                <StarRating value={normalizeCourseRatingValue(c.rating)!} sizeClass="w-3.5 h-3.5" />
                                <span
                                  className={`text-[10px] font-semibold ${
                                    isCourseRatingVisible(c)
                                      ? 'text-emerald-700 dark:text-emerald-400'
                                      : 'text-slate-400'
                                  }`}
                                >
                                  {isCourseRatingVisible(c) ? 'Visible' : 'Hidden'} · Edit
                                </span>
                              </div>
                            ) : (
                              <span className="text-[11px] font-semibold text-slate-400 group-hover:text-[#1D4ED8]">
                                + Set Rating
                              </span>
                            )}
                          </button>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleQuickToggle(c, 'published')}
                            title={c.published ? 'Click to move to Draft' : 'Click to Publish'}
                            className={`inline-flex items-center gap-1 font-semibold ${
                              c.published
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            {c.published ? (
                              <Eye className="w-3.5 h-3.5" />
                            ) : (
                              <EyeOff className="w-3.5 h-3.5" />
                            )}
                            {c.published ? 'Published' : 'Draft'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuickToggle(c, 'featured')}
                            title={c.featured ? 'Remove from Featured' : 'Mark as Featured'}
                            className={`p-1 rounded ${
                              c.featured
                                ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/30'
                                : 'text-slate-400 hover:text-amber-500'
                            }`}
                            aria-label="Toggle featured"
                          >
                            <Star className={`w-3.5 h-3.5 ${c.featured ? 'fill-current' : ''}`} />
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setPreviewCourse(c)}
                          title="Preview course popup"
                          className="p-1.5 rounded hover:bg-blue-50 dark:hover:bg-blue-950/30 text-[#1D4ED8] dark:text-blue-400"
                          aria-label="Preview course"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openDuplicate(c)}
                          title="Duplicate course"
                          className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                          aria-label="Duplicate course"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          title="Edit course"
                          className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                          aria-label="Edit course"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(c)}
                          title="Delete course"
                          className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-950/30 text-red-600"
                          aria-label="Delete course"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <CourseQuickViewModal
        course={previewCourse}
        onClose={() => setPreviewCourse(null)}
      />
    </AdminShell>
  );
}

export function AdminCategoriesPage() {
  const { settings, refreshSettings } = useSettings();
  const [categories, setCategories] = useState<Category[]>([]);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [sortOrder, setSortOrder] = useState(1);
  const [status, setStatus] = useState<'active' | 'inactive'>('active');

  const [pdfSections, setPdfSections] = useState<DocumentSectionConfig[]>(() =>
    getEffectiveCategoriesDocumentSections(settings)
  );
  const [savingPdfs, setSavingPdfs] = useState(false);
  const [pdfMessage, setPdfMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setPdfSections(getEffectiveCategoriesDocumentSections(settings));
  }, [settings]);

  const legacySections = useMemo(
    () => getLegacyDocumentSectionsFromSettings(settings),
    [settings]
  );

  const load = async () => setCategories(await getAllCategories());
  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = editing ? editing.categoryId : makeId('cat');
    await upsertCategory(
      {
        categoryId: id,
        name: name.trim(),
        slug: editing ? editing.slug : slugify(name),
        description: description.trim(),
        sortOrder: Number(sortOrder),
        status,
      },
      !editing
    );
    setEditing(null);
    setName('');
    setDescription('');
    setSortOrder(categories.length + 1);
    await load();
  };

  const handleSavePdfSections = async () => {
    setSavingPdfs(true);
    setPdfMessage(null);
    try {
      const cleaned = resolveDocumentSections(pdfSections, []);
      await saveWebsiteSettings({ categoriesDocumentSections: cleaned });
      await refreshSettings();
      setPdfMessage({
        type: 'success',
        text: 'Categories page PDF sections saved and published successfully.',
      });
    } catch (err) {
      setPdfMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save PDF sections.',
      });
    } finally {
      setSavingPdfs(false);
    }
  };

  const handleImportLegacy = () => {
    if (legacySections.length === 0) return;
    setPdfSections(legacySections);
    setPdfMessage({
      type: 'success',
      text: `Imported ${legacySections.length} legacy PDF section(s). Click Save PDF Sections to publish.`,
    });
  };

  return (
    <AdminShell title="Manage Categories & PDF Library">
      <div className="space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleSave}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 h-fit text-xs"
        >
          <h3 className="text-sm font-bold text-slate-900 dark:text-white font-display">
            {editing ? 'Edit Category' : 'Add Category'}
          </h3>
          <div>
            <label className="block font-semibold mb-1">Category Name</label>
            <input
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Sort Order</label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'active' | 'inactive')}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
          <div className="flex gap-2">
            {editing && (
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setName('');
                  setDescription('');
                }}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              className="flex-1 py-2 rounded-lg font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8]"
            >
              {editing ? 'Update Category' : 'Create Category'}
            </button>
          </div>
        </form>

        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70">
              <tr>
                <th className="py-3 px-4 font-semibold">Order</th>
                <th className="py-3 px-4 font-semibold">Name</th>
                <th className="py-3 px-4 font-semibold">Slug</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {categories.map((cat) => (
                <tr key={cat.categoryId}>
                  <td className="py-3 px-4 font-mono tabular-nums">{cat.sortOrder}</td>
                  <td className="py-3 px-4 font-semibold">{cat.name}</td>
                  <td className="py-3 px-4 font-mono text-slate-500">{cat.slug}</td>
                  <td className="py-3 px-4 capitalize">{cat.status}</td>
                  <td className="py-3 px-4 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(cat);
                        setName(cat.name);
                        setDescription(cat.description || '');
                        setSortOrder(cat.sortOrder);
                        setStatus(cat.status);
                      }}
                      className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteCategory(cat.categoryId);
                        await load();
                      }}
                      className="p-1.5 rounded hover:bg-red-50 text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </div>

        {/* Dynamic PDF Sections Manager for Categories Page */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5">
          {pdfMessage && (
            <div
              className={`p-3 rounded-lg text-xs font-semibold border ${
                pdfMessage.type === 'success'
                  ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                  : 'border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300'
              }`}
            >
              {pdfMessage.text}
            </div>
          )}

          <DocumentSectionsEditor
            title="Categories Page PDF Sections"
            description="Create unlimited custom PDF sections (e.g. Study Materials, Agreements, Syllabi) displayed exclusively on the Categories page with per-PDF View Only or View & Download permissions."
            storageFolder="public/categories-pdfs"
            sections={pdfSections}
            onChange={setPdfSections}
            defaultNewSectionHeading="Study Materials & Agreements"
            defaultNewSectionSubtitle="Browse official academy PDFs, brochures, and agreements."
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              {legacySections.length > 0 && (
                <button
                  type="button"
                  onClick={handleImportLegacy}
                  className="px-3.5 py-2 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 text-xs font-semibold hover:opacity-90 cursor-pointer"
                >
                  Import Legacy PDFs ({legacySections.length} sections)
                </button>
              )}
              <span className="text-[11px] text-slate-500">
                Changes appear publicly on /categories after saving.
              </span>
            </div>
            <button
              type="button"
              disabled={savingPdfs}
              onClick={handleSavePdfSections}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#1D4ED8] disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {savingPdfs ? 'Saving...' : 'Save PDF Sections'}
            </button>
          </div>
        </section>
      </div>
    </AdminShell>
  );
}

export function AdminCurriculumPage({ mode }: { mode: 'chapters' | 'lessons' }) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);

  const [chapterTitle, setChapterTitle] = useState('');
  const [chapterOrder, setChapterOrder] = useState(1);

  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [lessonChapterId, setLessonChapterId] = useState('');
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonDuration, setLessonDuration] = useState('15 mins');
  const [lessonOrder, setLessonOrder] = useState(1);
  const [lessonPublished, setLessonPublished] = useState(true);
  const [lessonDesc, setLessonDesc] = useState('');
  const [videoURL, setVideoURL] = useState('');
  const [notesURL, setNotesURL] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    getAllCourses().then((list) => {
      setCourses(list);
      if (list.length > 0) setSelectedCourseId(list[0].courseId);
    });
  }, []);

  const loadCurriculum = async (cId: string) => {
    if (!cId) return;
    const [ch, ls] = await Promise.all([
      getCourseChapters(cId),
      getCourseLessons(cId, true),
    ]);
    setChapters(ch);
    setLessons(ls);
    if (ch.length > 0 && !lessonChapterId) setLessonChapterId(ch[0].chapterId);
  };

  useEffect(() => {
    loadCurriculum(selectedCourseId);
  }, [selectedCourseId]);

  const handleAddChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourseId) return;
    await upsertChapter(
      {
        chapterId: makeId('chap'),
        courseId: selectedCourseId,
        title: chapterTitle.trim(),
        sortOrder: Number(chapterOrder),
      },
      true
    );
    setChapterTitle('');
    setChapterOrder(chapters.length + 2);
    await loadCurriculum(selectedCourseId);
  };

  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourseId || !lessonChapterId) return;
    const lessonId = editingLesson ? editingLesson.lessonId : makeId('les');
    await upsertLessonWithContent(
      {
        lessonId,
        courseId: selectedCourseId,
        chapterId: lessonChapterId,
        title: lessonTitle.trim(),
        duration: lessonDuration.trim(),
        isFreePreview: false,
        published: lessonPublished,
        sortOrder: Number(lessonOrder),
      },
      {
        lessonId,
        courseId: selectedCourseId,
        isFreePreview: false,
        description: lessonDesc.trim(),
        videoURL: videoURL.trim(),
        notesURL: notesURL.trim(),
      },
      !editingLesson
    );
    setEditingLesson(null);
    setLessonTitle('');
    setLessonDesc('');
    setVideoURL('');
    setNotesURL('');
    await loadCurriculum(selectedCourseId);
  };

  const handleSelectLessonEdit = async (l: Lesson) => {
    setEditingLesson(l);
    setLessonChapterId(l.chapterId);
    setLessonTitle(l.title);
    setLessonDuration(l.duration);
    setLessonOrder(l.sortOrder);
    setLessonPublished(l.published);
    const content = await getProtectedLessonContent(l.lessonId);
    setLessonDesc(content?.description || '');
    setVideoURL(content?.videoURL || '');
    setNotesURL(content?.notesURL || '');
  };

  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    folder: string,
    setter: (u: string) => void
  ) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setUploading(true);
    setUploadError(null);
    try {
      const { url } = await uploadDocumentOrMediaWithFallback(folder, f);
      setter(url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to upload file.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <AdminShell title={mode === 'chapters' ? 'Course Chapters' : 'Course Lessons & Media'}>
      <div className="space-y-6">
        {uploadError && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs font-semibold">
            {uploadError}
          </div>
        )}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Select Course Curriculum:
          </label>
          <select
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="flex-1 max-w-md px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
          >
            {courses.map((c) => (
              <option key={c.courseId} value={c.courseId}>
                {c.title}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Chapters Panel */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white font-display">
              Chapters ({chapters.length})
            </h3>
            <form onSubmit={handleAddChapter} className="flex gap-2 text-xs">
              <input
                required
                minLength={2}
                placeholder="New chapter title..."
                value={chapterTitle}
                onChange={(e) => setChapterTitle(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="number"
                value={chapterOrder}
                onChange={(e) => setChapterOrder(Number(e.target.value))}
                className="w-16 px-2 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <button
                type="submit"
                className="px-3 py-2 rounded-lg font-semibold bg-[#0B1F3A] text-white"
              >
                Add
              </button>
            </form>

            <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {chapters.map((ch) => (
                <li key={ch.chapterId} className="py-2.5 flex items-center justify-between">
                  <span>
                    <strong className="font-mono mr-2">#{ch.sortOrder}</strong>
                    {ch.title}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteChapter(ch.chapterId);
                      await loadCurriculum(selectedCourseId);
                    }}
                    className="text-red-600 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Lessons Panel */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white font-display">
              {editingLesson ? 'Edit Lesson' : 'Add Lesson'}
            </h3>
            <form onSubmit={handleSaveLesson} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Chapter</label>
                  <select
                    required
                    value={lessonChapterId}
                    onChange={(e) => setLessonChapterId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="">Choose chapter...</option>
                    {chapters.map((ch) => (
                      <option key={ch.chapterId} value={ch.chapterId}>
                        {ch.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Lesson Title</label>
                  <input
                    required
                    minLength={2}
                    value={lessonTitle}
                    onChange={(e) => setLessonTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Duration</label>
                  <input
                    required
                    value={lessonDuration}
                    onChange={(e) => setLessonDuration(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Order</label>
                  <input
                    type="number"
                    value={lessonOrder}
                    onChange={(e) => setLessonOrder(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Video URL (YouTube / Vimeo / MP4)</label>
                <div className="flex gap-2">
                  <input
                    value={videoURL}
                    onChange={(e) => setVideoURL(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <label className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer">
                    {uploading ? '...' : 'Upload'}
                    <input
                      type="file"
                      accept="video/*"
                      className="hidden"
                      onChange={(e) => handleUpload(e, `courses/${selectedCourseId}/videos`, setVideoURL)}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Notes PDF URL</label>
                <div className="flex gap-2">
                  <input
                    value={notesURL}
                    onChange={(e) => setNotesURL(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <label className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer">
                    Upload
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) => handleUpload(e, `courses/${selectedCourseId}/notes`, setNotesURL)}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Lesson Summary / Notes</label>
                <textarea
                  rows={2}
                  value={lessonDesc}
                  onChange={(e) => setLessonDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div className="flex gap-5">
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={lessonPublished}
                    onChange={(e) => setLessonPublished(e.target.checked)}
                  />
                  Published (Paid Access Only)
                </label>
              </div>

              <div className="flex gap-2">
                {editingLesson && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingLesson(null);
                      setLessonTitle('');
                    }}
                    className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  disabled={!lessonChapterId}
                  className="flex-1 py-2 rounded-lg font-semibold bg-[#1D4ED8] text-white disabled:opacity-50"
                >
                  {editingLesson ? 'Update Lesson' : 'Add Lesson'}
                </button>
              </div>
            </form>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70">
              <tr>
                <th className="py-3 px-4 font-semibold">Order</th>
                <th className="py-3 px-4 font-semibold">Lesson Title</th>
                <th className="py-3 px-4 font-semibold">Duration</th>
                <th className="py-3 px-4 font-semibold">Preview</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {lessons.map((l) => (
                <tr key={l.lessonId}>
                  <td className="py-3 px-4 font-mono">#{l.sortOrder}</td>
                  <td className="py-3 px-4 font-semibold">{l.title}</td>
                  <td className="py-3 px-4">{l.duration}</td>
                  <td className="py-3 px-4">Paid Enrolled</td>
                  <td className="py-3 px-4 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => handleSelectLessonEdit(l)}
                      className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteLesson(l.lessonId);
                        await loadCurriculum(selectedCourseId);
                      }}
                      className="p-1.5 rounded text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}

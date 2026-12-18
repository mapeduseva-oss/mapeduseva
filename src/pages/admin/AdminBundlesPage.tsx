import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  Edit2,
  ExternalLink,
  Layers,
  Package,
  Plus,
  Search,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import { AdminShell } from '../../components/AdminShell';
import { useAuth } from '../../contexts/AuthContext';
import {
  deleteBundle,
  getAllBundles,
  getAllCourses,
  makeId,
  slugify,
  upsertBundle,
  writeAuditLog,
} from '../../services/firestoreService';
import { formatINR } from '../../services/paymentService';
import { uploadCmsImageWithFallback } from '../../services/storageService';
import type { Course, CourseBundle } from '../../types/academy';

export function AdminBundlesPage() {
  const { firebaseUser } = useAuth();
  const [bundles, setBundles] = useState<CourseBundle[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [editing, setEditing] = useState<CourseBundle | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [thumbnail, setThumbnail] = useState('');
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);
  const [bundlePrice, setBundlePrice] = useState(2999);
  const [featured, setFeatured] = useState(true);
  const [published, setPublished] = useState(true);
  const [courseSearch, setCourseSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadAll = async () => {
    const [b, c] = await Promise.all([getAllBundles(), getAllCourses()]);
    setBundles(b);
    setCourses(c);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const selectedCourses = useMemo(
    () => courses.filter((c) => selectedCourseIds.includes(c.courseId)),
    [courses, selectedCourseIds]
  );

  const computedOriginalPrice = useMemo(() => {
    return selectedCourses.reduce((sum, c) => {
      const individualValue = c.discountedPrice > 0 ? c.discountedPrice : c.price;
      return sum + (Number.isFinite(individualValue) ? individualValue : 0);
    }, 0);
  }, [selectedCourses]);

  const filteredCoursePicker = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        (c.categoryName || '').toLowerCase().includes(q) ||
        (c.instructorName || '').toLowerCase().includes(q)
    );
  }, [courses, courseSearch]);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setShortDescription('');
    setDescription('');
    setThumbnail('');
    setSelectedCourseIds([]);
    setBundlePrice(0);
    setFeatured(true);
    setPublished(true);
    setCourseSearch('');
    setError(null);
    setStatusMsg(null);
    setShowForm(true);
  };

  const openEdit = (b: CourseBundle) => {
    setEditing(b);
    setTitle(b.title);
    setShortDescription(b.shortDescription);
    setDescription(b.description);
    setThumbnail(b.thumbnail || '');
    setSelectedCourseIds(b.courseIds || []);
    setBundlePrice(b.bundlePrice);
    setFeatured(b.featured);
    setPublished(b.published);
    setCourseSearch('');
    setError(null);
    setStatusMsg(null);
    setShowForm(true);
  };

  const toggleCourse = (courseId: string) => {
    setError(null);
    setSelectedCourseIds((prev) => {
      const exists = prev.includes(courseId);
      const next = exists ? prev.filter((id) => id !== courseId) : [...prev, courseId];
      // Suggest default 20% bundle discount on initial multi-course selection when creating
      if (!editing && !exists && next.length >= 2) {
        const nextOrig = courses
          .filter((c) => next.includes(c.courseId))
          .reduce((sum, c) => sum + (c.discountedPrice > 0 ? c.discountedPrice : c.price), 0);
        if (bundlePrice === 0 || bundlePrice > nextOrig) {
          setBundlePrice(Math.round(nextOrig * 0.8));
        }
      }
      return next;
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const { url } = await uploadCmsImageWithFallback('public/bundles/media', file);
      setThumbnail(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload bundle image.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);

    if (selectedCourseIds.length < 2) {
      setError('A course bundle must group at least 2 courses.');
      return;
    }
    if (selectedCourseIds.length > 20) {
      setError('A single course bundle can contain at most 20 courses.');
      return;
    }
    const cleanBundlePrice = Math.max(0, Number(bundlePrice));
    if (cleanBundlePrice <= 0) {
      setError('Bundle price must be at least ₹1. Free bundles are disabled.');
      return;
    }
    const cleanOriginalPrice = Math.max(cleanBundlePrice, computedOriginalPrice);

    if (cleanBundlePrice > cleanOriginalPrice) {
      setError('Discounted bundle price cannot exceed the combined original price.');
      return;
    }

    setSaving(true);
    try {
      const bundleId = editing ? editing.bundleId : makeId('bnd');
      const orderedCourses = selectedCourseIds
        .map((id) => courses.find((c) => c.courseId === id))
        .filter((c): c is Course => Boolean(c));

      await upsertBundle(
        {
          bundleId,
          title: title.trim(),
          slug: editing ? editing.slug : `${slugify(title)}-${bundleId.slice(-4)}`,
          shortDescription: shortDescription.trim(),
          description: description.trim() || shortDescription.trim(),
          thumbnail: thumbnail.trim(),
          courseIds: orderedCourses.map((c) => c.courseId),
          courseTitles: orderedCourses.map((c) => c.title),
          originalPrice: cleanOriginalPrice,
          bundlePrice: cleanBundlePrice,
          featured,
          published,
          enrollmentCount: editing?.enrollmentCount ?? 0,
          isDemo: editing?.isDemo ?? false,
        },
        !editing
      );

      if (firebaseUser) {
        await writeAuditLog({
          adminId: firebaseUser.uid,
          adminEmail: firebaseUser.email || '',
          action: editing ? 'Updated Course Bundle' : 'Created Course Bundle',
          resourceType: 'courseBundle',
          resourceId: bundleId,
          details: `${title.trim()} (${orderedCourses.length} courses · ${formatINR(cleanBundlePrice)})`,
        });
      }

      setShowForm(false);
      setStatusMsg(editing ? 'Course bundle updated.' : 'Course bundle created.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save course bundle.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublished = async (b: CourseBundle) => {
    await upsertBundle({ ...b, published: !b.published }, false);
    await loadAll();
  };

  const handleDelete = async (b: CourseBundle) => {
    await deleteBundle(b.bundleId);
    if (firebaseUser) {
      await writeAuditLog({
        adminId: firebaseUser.uid,
        adminEmail: firebaseUser.email || '',
        action: 'Deleted Course Bundle',
        resourceType: 'courseBundle',
        resourceId: b.bundleId,
        details: b.title,
      });
    }
    await loadAll();
  };

  const savings = Math.max(0, computedOriginalPrice - Number(bundlePrice || 0));
  const discountPct =
    computedOriginalPrice > 0 && Number(bundlePrice || 0) < computedOriginalPrice
      ? Math.round((savings / computedOriginalPrice) * 100)
      : 0;

  return (
    <AdminShell title="Manage Course Bundles">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
            <span>
              Total Bundles: <strong className="text-slate-900 dark:text-white">{bundles.length}</strong>
            </span>
            <span>
              Published:{' '}
              <strong className="text-emerald-700 dark:text-emerald-400">
                {bundles.filter((b) => b.published).length}
              </strong>
            </span>
            <span>
              Featured:{' '}
              <strong className="text-[#1D4ED8] dark:text-blue-400">
                {bundles.filter((b) => b.featured).length}
              </strong>
            </span>
          </div>

          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] transition-colors"
          >
            <Plus className="w-4 h-4" />
            Create Course Bundle
          </button>
        </div>

        {statusMsg && (
          <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
            {statusMsg}
          </div>
        )}

        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-[#1D4ED8]" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white font-display">
                  {editing ? 'Edit Course Bundle' : 'Create New Course Bundle'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="text-slate-500 hover:text-slate-800 dark:hover:text-white font-semibold"
              >
                Cancel
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold mb-1">Bundle Title</label>
                <input
                  required
                  minLength={3}
                  maxLength={180}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Full-Stack Engineering & AI Career Combo"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Bundle Cover Thumbnail URL</label>
                <div className="flex gap-2">
                  <input
                    value={thumbnail}
                    onChange={(e) => setThumbnail(e.target.value)}
                    placeholder="https://... or upload image"
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <label className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer flex items-center gap-1 shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleImageUpload}
                    />
                  </label>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Recommended: 1200 × 900 px (4:3 card ratio) · Min 800 × 600 px · JPG, PNG, WEBP up to 20 MB
                </p>
              </div>

              <div className="md:col-span-2">
                <label className="block font-semibold mb-1">Short Tagline / Summary</label>
                <input
                  required
                  minLength={2}
                  maxLength={400}
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  placeholder="Combine core courses into one structured learning path with bundle savings."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block font-semibold mb-1">Full Bundle Description</label>
                <textarea
                  required
                  minLength={2}
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe who this bundle is designed for, learning sequence, and outcomes..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>

            {/* Course Selection */}
            <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-[#1D4ED8]" />
                    Select Courses to Group ({selectedCourseIds.length} selected — min 2)
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Purchasing this bundle automatically enrolls students into every selected course.
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={courseSearch}
                    onChange={(e) => setCourseSearch(e.target.value)}
                    placeholder="Filter courses..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>

              {courses.length === 0 ? (
                <p className="p-4 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-slate-500">
                  No courses available yet. Create or seed courses first before creating bundles.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1">
                  {filteredCoursePicker.map((c) => {
                    const checked = selectedCourseIds.includes(c.courseId);
                    const unitVal = c.discountedPrice > 0 ? c.discountedPrice : c.price;
                    return (
                      <button
                        key={c.courseId}
                        type="button"
                        onClick={() => toggleCourse(c.courseId)}
                        className={`p-3 rounded-xl border text-left flex items-start gap-2.5 transition-colors ${
                          checked
                            ? 'border-[#1D4ED8] bg-blue-50/60 dark:bg-blue-950/30'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        {checked ? (
                          <CheckSquare className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-slate-900 dark:text-slate-100 line-clamp-1">
                            {c.title}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2 mt-0.5">
                            <span className="truncate">{c.categoryName || 'Course'}</span>
                            <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums shrink-0">
                              {unitVal === 0 ? 'Free' : formatINR(unitVal)}
                            </span>
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Pricing & Flags */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
              <div>
                <p className="font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Combined Original Value
                </p>
                <p className="text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                  {formatINR(computedOriginalPrice)}
                </p>
                <p className="text-[11px] text-slate-500">
                  Sum of {selectedCourses.length} selected courses
                </p>
              </div>

              <div>
                <label className="block font-semibold mb-1">
                  Discounted Bundle Price (INR)
                </label>
                <input
                  type="number"
                  min={0}
                  max={computedOriginalPrice > 0 ? computedOriginalPrice : undefined}
                  required
                  value={bundlePrice}
                  onChange={(e) => setBundlePrice(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold"
                />
              </div>

              <div>
                <p className="font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Student Bundle Savings
                </p>
                <p className="text-lg font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {formatINR(savings)} ({discountPct}% Off)
                </p>
                <div className="flex items-center gap-4 pt-1">
                  <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={published}
                      onChange={(e) => setPublished(e.target.checked)}
                    />
                    Published
                  </label>
                  <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={featured}
                      onChange={(e) => setFeatured(e.target.checked)}
                    />
                    Featured
                  </label>
                </div>
              </div>
            </div>

            {error && <p className="text-red-600 font-semibold">{error}</p>}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-lg font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF] disabled:opacity-50"
              >
                {saving
                  ? 'Saving Bundle...'
                  : editing
                  ? 'Save Bundle Changes'
                  : 'Create Course Bundle'}
              </button>
            </div>
          </form>
        )}

        {/* Bundles Table */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70">
                <tr>
                  <th className="py-3 px-4 font-semibold">Bundle</th>
                  <th className="py-3 px-4 font-semibold">Included Courses</th>
                  <th className="py-3 px-4 font-semibold">Pricing</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {bundles.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-500">
                      No course bundles created yet. Click &ldquo;Create Course Bundle&rdquo; to group courses with discounted pricing.
                    </td>
                  </tr>
                ) : (
                  bundles.map((b) => {
                    const pct =
                      b.originalPrice > 0 && b.bundlePrice < b.originalPrice
                        ? Math.round(((b.originalPrice - b.bundlePrice) / b.originalPrice) * 100)
                        : 0;
                    return (
                      <tr key={b.bundleId}>
                        <td className="py-3 px-4">
                          <p className="font-bold text-slate-900 dark:text-white">{b.title}</p>
                          <p className="text-slate-500 line-clamp-1">{b.shortDescription}</p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-[#1D4ED8] dark:text-blue-400">
                            {b.courseIds.length} courses
                          </p>
                          <p className="text-[11px] text-slate-500 line-clamp-1">
                            {(b.courseTitles || []).join(', ')}
                          </p>
                        </td>
                        <td className="py-3 px-4 tabular-nums">
                          <span className="font-bold text-slate-900 dark:text-white">
                            {b.bundlePrice === 0 ? 'Free' : formatINR(b.bundlePrice)}
                          </span>
                          {pct > 0 && (
                            <span className="ml-2 text-slate-400 line-through">
                              {formatINR(b.originalPrice)}
                            </span>
                          )}
                          {pct > 0 && (
                            <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                              {pct}% Off
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => handleTogglePublished(b)}
                            className={`px-2 py-0.5 rounded font-semibold ${
                              b.published
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                          >
                            {b.published ? 'Published' : 'Draft'}
                          </button>
                          {b.featured && (
                            <span className="ml-1.5 text-[11px] font-semibold text-amber-600">
                              · Featured
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                          {b.published && (
                            <a
                              href={`/bundles/${b.slug}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-slate-500 hover:text-[#1D4ED8]"
                              title="View live bundle page"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => openEdit(b)}
                            className="inline-flex items-center gap-1 text-[#1D4ED8] font-semibold"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(b)}
                            className="inline-flex items-center gap-1 text-red-600 font-semibold"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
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
    </AdminShell>
  );
}

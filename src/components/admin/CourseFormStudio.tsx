import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  Globe,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  Plus,
  Search,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  Users,
  Video,
  X,
} from 'lucide-react';
import { GENERATED_ASSETS } from '../../data/demoSeedData';
import { useSettings } from '../../contexts/SettingsContext';
import { makeId, normalizeCustomSlug, slugify, upsertChapter, upsertCourse, writeAuditLog } from '../../services/firestoreService';
import { calculateOrderGst, formatINR } from '../../services/paymentService';
import { uploadDocumentOrMediaWithFallback } from '../../services/storageService';
import type { Category, Course, CourseFaq, Instructor } from '../../types/academy';

export interface CourseFormStudioProps {
  editing: Course | null;
  prefillFrom?: Course | null;
  categories: Category[];
  instructors: Instructor[];
  adminUid?: string;
  adminEmail?: string;
  onCancel: () => void;
  onSaved: () => Promise<void>;
}

type StudioStep = 'basics' | 'pricing' | 'curriculum' | 'seo';

const STEPS: { id: StudioStep; num: string; label: string }[] = [
  { id: 'basics', num: '01', label: 'Basics & Media' },
  { id: 'pricing', num: '02', label: 'Pricing & Schedule' },
  { id: 'curriculum', num: '03', label: 'Outcomes, FAQs & Modules' },
  { id: 'seo', num: '04', label: 'Perks, SEO & Publish' },
];

const DELIVERY_MODES: NonNullable<Course['deliveryMode']>[] = [
  'Recorded',
  'Live Cohort',
  'Hybrid',
  'Workshop',
];

const DURATION_PRESETS = ['4 Weeks', '8 Weeks', '12 Weeks', '6 Months', '40 Hours'];
const LANGUAGE_PRESETS = ['English', 'Hindi', 'English / Hindi', 'Bilingual'];
const VALIDITY_PRESETS = ['Lifetime Access', '12 Months', '6 Months', 'Until Exam Date'];

const INCLUDED_PERK_PRESETS = [
  'On-demand HD video lectures',
  'Downloadable PDF chapter notes',
  'Timed MCQ mock tests & rubric checks',
  '1-on-1 faculty doubt clearing',
  'Hands-on projects & datasets',
  'Previous year solved question bank',
];

const ASSET_PRESETS = [
  { label: 'Academy Campus', url: GENERATED_ASSETS.hero },
  { label: 'Software & Cloud', url: GENERATED_ASSETS.webEng },
  { label: 'Data & AI', url: GENERATED_ASSETS.dataAi },
  { label: 'Banking & Finance', url: GENERATED_ASSETS.finance },
];

export function CourseFormStudio({
  editing,
  prefillFrom,
  categories,
  instructors,
  adminUid,
  adminEmail,
  onCancel,
  onSaved,
}: CourseFormStudioProps) {
  const seed = editing || prefillFrom || null;

  const [step, setStep] = useState<StudioStep>('basics');

  // Step 1: Basics & Media
  const [title, setTitle] = useState(
    editing ? editing.title : prefillFrom ? `${prefillFrom.title} (Copy)` : ''
  );
  const [subtitle, setSubtitle] = useState(seed?.subtitle || '');
  const [customSlug, setCustomSlug] = useState(
    editing ? editing.slug : prefillFrom ? `${prefillFrom.slug}-copy` : ''
  );
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(Boolean(editing));
  const [shortDescription, setShortDescription] = useState(seed?.shortDescription || '');
  const [description, setDescription] = useState(seed?.description || '');
  const [categoryId, setCategoryId] = useState(seed?.categoryId || categories[0]?.categoryId || '');
  const [instructorId, setInstructorId] = useState(
    seed?.instructorId || instructors[0]?.instructorId || ''
  );
  const [level, setLevel] = useState<Course['level']>(seed?.level || 'Intermediate');
  const [deliveryMode, setDeliveryMode] = useState<NonNullable<Course['deliveryMode']>>(
    seed?.deliveryMode || 'Recorded'
  );
  const [duration, setDuration] = useState(seed?.duration || '12 Weeks');
  const [language, setLanguage] = useState(seed?.language || 'English / Hindi');
  const [thumbnail, setThumbnail] = useState(seed?.thumbnail || '');
  const [banner, setBanner] = useState(seed?.banner || '');
  const [promoVideoUrl, setPromoVideoUrl] = useState(seed?.promoVideoUrl || '');
  const [brochureUrl, setBrochureUrl] = useState(seed?.brochureUrl || '');
  const [agreementTitle, setAgreementTitle] = useState(seed?.agreementTitle || '');
  const [agreementUrl, setAgreementUrl] = useState(seed?.agreementUrl || '');
  const [uploadingField, setUploadingField] = useState<string | null>(null);

  // Step 2: Pricing & Schedule
  const [price, setPrice] = useState(seed?.price ?? 2999);
  const [discountedPrice, setDiscountedPrice] = useState(seed?.discountedPrice ?? 1499);
  const [batchSchedule, setBatchSchedule] = useState(seed?.batchSchedule || '');
  const [accessValidity, setAccessValidity] = useState(seed?.accessValidity || 'Lifetime Access');
  const [maxSeats, setMaxSeats] = useState<number>(seed?.maxSeats ?? 0);
  const [startDate, setStartDate] = useState(seed?.startDate || '');
  const [endDate, setEndDate] = useState(seed?.endDate || '');
  const [enrollmentOpenDate, setEnrollmentOpenDate] = useState(seed?.enrollmentOpenDate || '');
  const [enrollmentCloseDate, setEnrollmentCloseDate] = useState(
    seed?.enrollmentCloseDate || seed?.enrollmentDeadline || ''
  );
  const [isRescheduled, setIsRescheduled] = useState<boolean>(Boolean(seed?.isRescheduled));
  const [rescheduleNote, setRescheduleNote] = useState(seed?.rescheduleNote || '');

  // Step 3: Outcomes, Requirements, Target Audience, FAQs, Quick Chapters
  const [learningObjectives, setLearningObjectives] = useState<string[]>(
    seed?.learningObjectives?.length ? seed.learningObjectives : ['']
  );
  const [requirements, setRequirements] = useState<string[]>(
    seed?.requirements?.length ? seed.requirements : ['']
  );
  const [targetAudience, setTargetAudience] = useState<string[]>(
    seed?.targetAudience?.length ? seed.targetAudience : ['']
  );
  const [faqs, setFaqs] = useState<CourseFaq[]>(seed?.faqs?.length ? seed.faqs : []);
  const [quickChapters, setQuickChapters] = useState<Array<{ title: string; description: string }>>(
    editing
      ? []
      : [
          { title: 'Module 01: Core Foundations & Orientation', description: '' },
          { title: 'Module 02: Applied Frameworks & Problem Solving', description: '' },
        ]
  );

  // Step 4: Included Perks, Tags, SEO & Publish
  const [whatsIncluded, setWhatsIncluded] = useState<string[]>(
    seed?.whatsIncluded?.length
      ? seed.whatsIncluded
      : ['On-demand HD video lectures', 'Downloadable PDF chapter notes']
  );
  const [customPerkInput, setCustomPerkInput] = useState('');
  const [tags, setTags] = useState<string[]>(seed?.tags || []);
  const [tagInput, setTagInput] = useState('');
  const [seoTitle, setSeoTitle] = useState(seed?.seoTitle || '');
  const [seoDescription, setSeoDescription] = useState(seed?.seoDescription || '');
  const [published, setPublished] = useState(seed?.published ?? true);
  const [featured, setFeatured] = useState(seed?.featured ?? false);
  const [certificateEnabled, setCertificateEnabled] = useState(seed?.certificateEnabled ?? true);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { settings } = useSettings();

  const gstPreview = useMemo(
    () =>
      calculateOrderGst({
        discountedBase: discountedPrice,
        gstEnabled: settings.gstEnabled,
        gstRate: settings.gstRate,
        gstMode: settings.gstMode,
      }),
    [discountedPrice, settings.gstEnabled, settings.gstRate, settings.gstMode]
  );

  const activeCategory = categories.find((c) => c.categoryId === categoryId);
  const activeInstructor = instructors.find((i) => i.instructorId === instructorId);

  const discountPct = useMemo(() => {
    if (price > 0 && discountedPrice < price) {
      return Math.round(((price - discountedPrice) / price) * 100);
    }
    return 0;
  }, [price, discountedPrice]);

  const effectiveSlug = useMemo(() => {
    const raw = slugManuallyEdited ? normalizeCustomSlug(customSlug) : slugify(title);
    return raw || 'new-course';
  }, [slugManuallyEdited, customSlug, title]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugManuallyEdited && !editing) {
      setCustomSlug(slugify(val));
    }
  };

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    folder: string,
    fieldKey: string,
    setter: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingField(fieldKey);
    setError(null);
    try {
      const { url } = await uploadDocumentOrMediaWithFallback(folder, file);
      setter(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'File upload failed.');
    } finally {
      setUploadingField(null);
      e.target.value = '';
    }
  };

  const updateListItem = (
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    index: number,
    value: string
  ) => {
    setter((prev) => prev.map((item, i) => (i === index ? value : item)));
  };

  const addListItem = (setter: React.Dispatch<React.SetStateAction<string[]>>, max: number) => {
    setter((prev) => (prev.length >= max ? prev : [...prev, '']));
  };

  const removeListItem = (
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    index: number
  ) => {
    setter((prev) => {
      const next = prev.filter((_, i) => i !== index);
      return next.length > 0 ? next : [''];
    });
  };

  const togglePerk = (perk: string) => {
    setWhatsIncluded((prev) =>
      prev.includes(perk)
        ? prev.filter((p) => p !== perk)
        : prev.length < 20
        ? [...prev, perk]
        : prev
    );
  };

  const addCustomPerk = () => {
    const clean = customPerkInput.trim();
    if (!clean || whatsIncluded.includes(clean) || whatsIncluded.length >= 20) return;
    setWhatsIncluded((prev) => [...prev, clean]);
    setCustomPerkInput('');
  };

  const addTag = (raw: string) => {
    const clean = raw.replace(/,/g, '').trim();
    if (!clean || tags.includes(clean) || tags.length >= 15) return;
    setTags((prev) => [...prev, clean.slice(0, 40)]);
    setTagInput('');
  };

  const applyDiscountPreset = (pct: number) => {
    if (price <= 0) return;
    const next = Math.max(0, Math.round(price * (1 - pct / 100)));
    setDiscountedPrice(next);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanTitle = title.trim();
    const cleanShort = shortDescription.trim();
    const cleanDesc = description.trim();

    if (cleanTitle.length < 3 || cleanTitle.length > 180) {
      setError('Course title must be between 3 and 180 characters.');
      setStep('basics');
      return;
    }
    if (cleanShort.length < 2 || cleanShort.length > 400) {
      setError('Short description must be between 2 and 400 characters.');
      setStep('basics');
      return;
    }
    if (cleanDesc.length < 2 || cleanDesc.length > 12000) {
      setError('Full course description must be between 2 and 12,000 characters.');
      setStep('basics');
      return;
    }
    if (!categoryId || !instructorId) {
      setError('Please select both a category and an instructor.');
      setStep('basics');
      return;
    }
    if (!duration.trim() || !language.trim()) {
      setError('Duration and language are required.');
      setStep('basics');
      return;
    }
    if (discountedPrice < 0 || price < 0) {
      setError('Prices cannot be negative.');
      setStep('pricing');
      return;
    }
    if (discountedPrice > price) {
      setError('Discounted price cannot exceed original price.');
      setStep('pricing');
      return;
    }

    setSaving(true);
    try {
      const courseId = editing ? editing.courseId : makeId('crs');
      const finalSlug = editing
        ? slugManuallyEdited
          ? effectiveSlug
          : editing.slug
        : `${effectiveSlug}-${courseId.slice(-4)}`;

      const cleanObjectives = learningObjectives.map((s) => s.trim()).filter(Boolean).slice(0, 30);
      const cleanReqs = requirements.map((s) => s.trim()).filter(Boolean).slice(0, 30);
      const cleanAudience = targetAudience.map((s) => s.trim()).filter(Boolean).slice(0, 20);
      const cleanPerks = whatsIncluded.map((s) => s.trim()).filter(Boolean).slice(0, 20);
      const cleanTags = tags.map((s) => s.trim()).filter(Boolean).slice(0, 15);
      const cleanFaqs = faqs
        .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }))
        .filter((f) => f.question && f.answer)
        .slice(0, 30);

      const payload: Omit<Course, 'createdAt' | 'updatedAt'> = {
        courseId,
        title: cleanTitle,
        subtitle: subtitle.trim().slice(0, 200),
        slug: finalSlug.slice(0, 200),
        shortDescription: cleanShort,
        description: cleanDesc,
        thumbnail: thumbnail.trim().slice(0, 400000),
        banner: banner.trim().slice(0, 400000),
        promoVideoUrl: promoVideoUrl.trim().slice(0, 400000),
        brochureUrl: brochureUrl.trim().slice(0, 400000),
        agreementTitle: agreementTitle.trim().slice(0, 180),
        agreementUrl: agreementUrl.trim().slice(0, 400000),
        categoryId,
        categoryName: activeCategory?.name || '',
        instructorId,
        instructorUid: activeInstructor?.uid || '',
        instructorName: activeInstructor?.name || '',
        price: Number(price),
        discountedPrice: Number(discountedPrice),
        level,
        deliveryMode,
        batchSchedule: batchSchedule.trim().slice(0, 160),
        accessValidity: accessValidity.trim().slice(0, 80),
        maxSeats: Math.max(0, Number(maxSeats) || 0),
        enrollmentDeadline: enrollmentCloseDate.trim().slice(0, 40),
        startDate: startDate.trim().slice(0, 40),
        endDate: endDate.trim().slice(0, 40),
        enrollmentOpenDate: enrollmentOpenDate.trim().slice(0, 40),
        enrollmentCloseDate: enrollmentCloseDate.trim().slice(0, 40),
        isRescheduled,
        rescheduleNote: isRescheduled ? rescheduleNote.trim().slice(0, 300) : '',
        duration: duration.trim().slice(0, 60),
        language: language.trim().slice(0, 60),
        learningObjectives: cleanObjectives,
        requirements: cleanReqs,
        targetAudience: cleanAudience,
        whatsIncluded: cleanPerks,
        tags: cleanTags,
        faqs: cleanFaqs,
        featured,
        published,
        certificateEnabled,
        enrollmentCount: editing?.enrollmentCount ?? 0,
        rating: editing?.rating ?? 5,
        reviewCount: editing?.reviewCount ?? 0,
        seoTitle: seoTitle.trim().slice(0, 180),
        seoDescription: seoDescription.trim().slice(0, 400),
        isDemo: editing?.isDemo ?? false,
      };

      await upsertCourse(payload, !editing);

      // If creating a new course and quick starter modules were configured, create them immediately
      if (!editing && quickChapters.length > 0) {
        const validChapters = quickChapters.filter((ch) => ch.title.trim().length >= 2);
        await Promise.all(
          validChapters.map((ch, idx) =>
            upsertChapter(
              {
                chapterId: makeId('chap'),
                courseId,
                title: ch.title.trim().slice(0, 180),
                description: ch.description.trim().slice(0, 1000),
                sortOrder: idx + 1,
              },
              true
            )
          )
        );
      }

      if (adminUid) {
        await writeAuditLog({
          adminId: adminUid,
          adminEmail: adminEmail || '',
          action: editing ? 'Updated Course' : 'Created Course',
          resourceType: 'course',
          resourceId: courseId,
          details: cleanTitle,
        });
      }

      await onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save course.');
    } finally {
      setSaving(false);
    }
  };

  const currentStepIndex = STEPS.findIndex((s) => s.id === step);

  return (
    <form
      onSubmit={handleSave}
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm"
    >
      {/* Top Studio Header */}
      <div className="px-6 py-4 bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <h3 className="text-base font-bold text-[#0B1F3A] dark:text-white font-display">
              {editing
                ? `Editing: ${editing.title}`
                : prefillFrom
                ? `Duplicating: ${prefillFrom.title}`
                : 'Course Creation Studio'}
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Configure curriculum metadata, cohort delivery format, pricing, starter modules, FAQs, and SEO.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] disabled:opacity-50 whitespace-nowrap transition-colors"
          >
            {saving ? 'Saving Course...' : editing ? 'Update Course' : 'Publish / Save Course'}
          </button>
        </div>
      </div>

      {/* Stepper Navigation */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        {STEPS.map((s) => {
          const active = step === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              className={`px-4 py-3 text-left border-b-2 transition-colors flex items-center gap-2.5 whitespace-nowrap ${
                active
                  ? 'border-[#1D4ED8] bg-blue-50/50 dark:bg-blue-950/20 text-[#0B1F3A] dark:text-white'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/40'
              }`}
            >
              <span
                className={`text-[11px] font-mono font-bold px-1.5 py-0.5 rounded ${
                  active
                    ? 'bg-[#1D4ED8] text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                {s.num}
              </span>
              <span className="text-xs font-semibold truncate">{s.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Split Workspace: Left Form Steps + Right Live Card Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 divide-y xl:divide-y-0 xl:divide-x divide-slate-200 dark:divide-slate-800">
        <div className="xl:col-span-8 p-6 space-y-6 text-xs">
          {error && (
            <div className="p-3.5 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 font-medium flex items-center justify-between gap-3">
              <span>{error}</span>
              <button type="button" onClick={() => setError(null)} aria-label="Dismiss error">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* STEP 1: BASICS & MEDIA */}
          {step === 'basics' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Course Title *
                  </label>
                  <input
                    required
                    minLength={3}
                    maxLength={180}
                    value={title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    placeholder="e.g. Complete UPSC CSE Prelims & Mains Foundation 2027"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Subtitle / Target Track Highlight
                  </label>
                  <input
                    maxLength={200}
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="e.g. Includes 12 Full-Length Mock Exams & Evaluation"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Course URL Slug
                  </label>
                  <div className="flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 overflow-hidden">
                    <span className="px-2.5 py-2 text-[11px] font-mono text-slate-500 border-r border-slate-200 dark:border-slate-800 shrink-0">
                      /courses/
                    </span>
                    <input
                      value={slugManuallyEdited ? customSlug : effectiveSlug}
                      onChange={(e) => {
                        setSlugManuallyEdited(true);
                        setCustomSlug(e.target.value);
                      }}
                      placeholder="auto-generated-from-title"
                      className="w-full px-2.5 py-2 bg-transparent font-mono text-[11px] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Category *
                  </label>
                  <select
                    required
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {categories.length === 0 && <option value="">No categories available</option>}
                    {categories.map((cat) => (
                      <option key={cat.categoryId} value={cat.categoryId}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Lead Instructor *
                  </label>
                  <select
                    required
                    value={instructorId}
                    onChange={(e) => setInstructorId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {instructors.length === 0 && <option value="">No instructors available</option>}
                    {instructors.map((inst) => (
                      <option key={inst.instructorId} value={inst.instructorId}>
                        {inst.name} — {inst.qualification}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Format & Difficulty Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Difficulty Level
                  </label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value as Course['level'])}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                    <option value="All Levels">All Levels</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Delivery Mode
                  </label>
                  <select
                    value={deliveryMode}
                    onChange={(e) =>
                      setDeliveryMode(e.target.value as NonNullable<Course['deliveryMode']>)
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {DELIVERY_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Duration *
                  </label>
                  <input
                    required
                    maxLength={60}
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    placeholder="e.g. 12 Weeks"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {DURATION_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setDuration(preset)}
                        className="px-1.5 py-0.5 text-[10px] rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Language *
                  </label>
                  <input
                    required
                    maxLength={60}
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    placeholder="e.g. English / Hindi"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {LANGUAGE_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setLanguage(preset)}
                        className="px-1.5 py-0.5 text-[10px] rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Descriptions */}
              <div className="space-y-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-200">
                      Short Description *
                    </label>
                    <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                      {shortDescription.length}/400
                    </span>
                  </div>
                  <input
                    required
                    minLength={2}
                    maxLength={400}
                    value={shortDescription}
                    onChange={(e) => setShortDescription(e.target.value)}
                    placeholder="Concise 1–2 sentence hook shown on marketplace cards..."
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-semibold text-slate-700 dark:text-slate-200">
                      Full Course Description *
                    </label>
                    <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                      {description.length}/12000
                    </span>
                  </div>
                  <textarea
                    required
                    minLength={2}
                    maxLength={12000}
                    rows={5}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Detailed program overview, methodology, evaluation structure, and outcomes..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 leading-relaxed"
                  />
                </div>
              </div>

              {/* Media & Attachments */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-[#1D4ED8]" />
                    Course Media, Promo Video &amp; Brochure PDF
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-slate-500">1-Click Cover Presets:</span>
                    {ASSET_PRESETS.map((asset) => (
                      <button
                        key={asset.label}
                        type="button"
                        onClick={() => {
                          setThumbnail(asset.url);
                          if (!banner) setBanner(asset.url);
                        }}
                        className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-medium hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                      >
                        {asset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold mb-1">Thumbnail Image URL</label>
                    <div className="flex gap-2">
                      <input
                        maxLength={400000}
                        value={thumbnail}
                        onChange={(e) => setThumbnail(e.target.value)}
                        placeholder="https://... or upload"
                        className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                      <label className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer flex items-center gap-1.5 hover:border-[#1D4ED8]">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingField === 'thumbnail' ? '...' : 'Upload'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            handleFileUpload(e, 'courses/media', 'thumbnail', setThumbnail)
                          }
                        />
                      </label>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Recommended: 1280 × 800 px (16:10 card ratio) · Min 800 × 500 px · JPG, PNG, WEBP up to 20 MB
                    </p>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">Hero Banner Image URL</label>
                    <div className="flex gap-2">
                      <input
                        maxLength={400000}
                        value={banner}
                        onChange={(e) => setBanner(e.target.value)}
                        placeholder="Optional wide banner image"
                        className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                      <label className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer flex items-center gap-1.5 hover:border-[#1D4ED8]">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingField === 'banner' ? '...' : 'Upload'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            handleFileUpload(e, 'courses/media', 'banner', setBanner)
                          }
                        />
                      </label>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Recommended: 1280 × 720 px (16:9) or 1600 × 600 px wide banner · JPG, PNG, WEBP up to 20 MB
                    </p>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1 inline-flex items-center gap-1">
                      <Video className="w-3.5 h-3.5 text-[#1D4ED8]" />
                      Promo / Orientation Video URL (YouTube / MP4)
                    </label>
                    <input
                      maxLength={400000}
                      value={promoVideoUrl}
                      onChange={(e) => setPromoVideoUrl(e.target.value)}
                      placeholder="https://www.youtube.com/watch?v=... or MP4 URL"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold mb-1 inline-flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5 text-[#1D4ED8]" />
                      Downloadable Syllabus / Brochure PDF
                    </label>
                    <div className="flex gap-2">
                      <input
                        maxLength={400000}
                        value={brochureUrl}
                        onChange={(e) => setBrochureUrl(e.target.value)}
                        placeholder="https://.../syllabus.pdf or upload PDF"
                        className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                      <label className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer flex items-center gap-1.5 hover:border-[#1D4ED8]">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingField === 'brochure' ? '...' : 'PDF'}</span>
                        <input
                          type="file"
                          accept=".pdf,application/pdf"
                          className="hidden"
                          onChange={(e) =>
                            handleFileUpload(e, 'courses/brochures', 'brochure', setBrochureUrl)
                          }
                        />
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1 inline-flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5 text-amber-600" />
                      Course Agreement Title (optional override)
                    </label>
                    <input
                      maxLength={180}
                      value={agreementTitle}
                      onChange={(e) => setAgreementTitle(e.target.value)}
                      placeholder="Uses Global All-Courses Agreement if blank"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold mb-1 inline-flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5 text-amber-600" />
                      Course Agreement Copy PDF (optional override)
                    </label>
                    <div className="flex gap-2">
                      <input
                        maxLength={400000}
                        value={agreementUrl}
                        onChange={(e) => setAgreementUrl(e.target.value)}
                        placeholder="https://.../course-agreement.pdf or upload"
                        className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                      <label className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer flex items-center gap-1.5 hover:border-[#1D4ED8]">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingField === 'agreement' ? '...' : 'PDF'}</span>
                        <input
                          type="file"
                          accept=".pdf,application/pdf,.doc,.docx"
                          className="hidden"
                          onChange={(e) =>
                            handleFileUpload(e, 'courses/agreements', 'agreement', setAgreementUrl)
                          }
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: PRICING & SCHEDULE */}
          {step === 'pricing' && (
            <div className="space-y-6">
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    Fee Structure &amp; Quick Presets
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[999, 1999, 2999, 4999, 9999].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => {
                          setPrice(amt);
                          setDiscountedPrice(Math.round(amt * 0.7));
                        }}
                        className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-medium tabular-nums hover:border-[#1D4ED8]"
                      >
                        {formatINR(amt)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold mb-1">Original MRP (INR) *</label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={price}
                      onChange={(e) => setPrice(Math.max(1, Number(e.target.value)))}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums font-semibold"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="font-semibold">Selling Price (INR, Min ₹1) *</label>
                      <div className="flex items-center gap-1">
                        {[20, 35, 50].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => applyDiscountPreset(pct)}
                            className="px-1.5 py-0.5 text-[10px] rounded bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-semibold"
                          >
                            -{pct}%
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      type="number"
                      min={1}
                      required
                      value={discountedPrice}
                      onChange={(e) => setDiscountedPrice(Math.max(1, Number(e.target.value)))}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums font-semibold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800 tabular-nums">
                  <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <p className="text-[11px] text-slate-500">Student Price</p>
                    <p className="text-base font-bold text-[#0B1F3A] dark:text-white">
                      {formatINR(discountedPrice)}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <p className="text-[11px] text-slate-500">Instant Savings</p>
                    <p className="text-base font-bold text-amber-600 dark:text-amber-400">
                      {discountPct}% ({formatINR(Math.max(0, price - discountedPrice))})
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <p className="text-[11px] text-slate-500">
                      {!gstPreview.gstEnabled || gstPreview.gstRate === 0
                        ? 'GST Disabled (0%)'
                        : gstPreview.gstMode === 'exclusive'
                        ? `Added GST (+${gstPreview.gstRate}%)`
                        : `Included GST (${gstPreview.gstRate}%)`}
                    </p>
                    <p className="text-base font-bold text-slate-700 dark:text-slate-200">
                      {formatINR(gstPreview.tax)}
                    </p>
                    {gstPreview.gstMode === 'exclusive' && gstPreview.tax > 0 && (
                      <p className="text-[11px] text-[#1D4ED8] dark:text-blue-400">
                        Checkout Total: {formatINR(gstPreview.totalAmount)}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Cohort Schedule, Access & Capacity */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1 inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    Batch / Live Schedule
                  </label>
                  <input
                    maxLength={160}
                    value={batchSchedule}
                    onChange={(e) => setBatchSchedule(e.target.value)}
                    placeholder="e.g. Mon–Fri · 7:00 PM IST · Starts 15th Every Month"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1 inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    Course Access Validity
                  </label>
                  <input
                    maxLength={80}
                    value={accessValidity}
                    onChange={(e) => setAccessValidity(e.target.value)}
                    placeholder="e.g. Lifetime Access / 12 Months"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {VALIDITY_PRESETS.map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setAccessValidity(v)}
                        className="px-1.5 py-0.5 text-[10px] rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-[#1D4ED8]"
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block font-semibold mb-1 inline-flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    Maximum Cohort Seats (0 = Unlimited)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={maxSeats}
                    onChange={(e) => setMaxSeats(Math.max(0, Number(e.target.value)))}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Course Start Date</label>
                  <input
                    type="date"
                    maxLength={40}
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Course End Date</label>
                  <input
                    type="date"
                    maxLength={40}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Enrollment Opening Date</label>
                  <input
                    type="date"
                    maxLength={40}
                    value={enrollmentOpenDate}
                    onChange={(e) => setEnrollmentOpenDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Enrollment Closing Date</label>
                  <input
                    type="date"
                    maxLength={40}
                    value={enrollmentCloseDate}
                    onChange={(e) => setEnrollmentCloseDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>

                <div className="md:col-span-2 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <label className="inline-flex items-center gap-2 font-semibold text-amber-800 dark:text-amber-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isRescheduled}
                      onChange={(e) => setIsRescheduled(e.target.checked)}
                      className="rounded accent-amber-600"
                    />
                    Mark course dates as Rescheduled (displays notice to students)
                  </label>
                  {isRescheduled && (
                    <input
                      maxLength={300}
                      value={rescheduleNote}
                      onChange={(e) => setRescheduleNote(e.target.value)}
                      placeholder="Optional reschedule reason or revised cohort note..."
                      className="w-full px-3.5 py-2 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50/40 dark:bg-amber-950/20"
                    />
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: OUTCOMES, TARGET AUDIENCE, FAQs & QUICK CHAPTERS */}
          {step === 'curriculum' && (
            <div className="space-y-6">
              {/* Learning Objectives */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-800 dark:text-slate-100">
                    Learning Objectives ({learningObjectives.filter((x) => x.trim()).length}/30)
                  </label>
                  <button
                    type="button"
                    onClick={() => addListItem(setLearningObjectives, 30)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold hover:bg-slate-200 dark:hover:bg-slate-700"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Objective
                  </button>
                </div>
                <div className="space-y-2">
                  {learningObjectives.map((obj, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="w-6 text-center font-mono text-[11px] text-slate-400 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <input
                        value={obj}
                        onChange={(e) => updateListItem(setLearningObjectives, idx, e.target.value)}
                        placeholder="What tangible skill or exam competency will students master?"
                        className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                      <button
                        type="button"
                        onClick={() => removeListItem(setLearningObjectives, idx)}
                        aria-label="Remove objective"
                        className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Requirements & Target Audience */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-slate-800 dark:text-slate-100">
                      Prerequisites &amp; Requirements
                    </label>
                    <button
                      type="button"
                      onClick={() => addListItem(setRequirements, 30)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 font-semibold"
                    >
                      <Plus className="w-3 h-3" />
                      Add
                    </button>
                  </div>
                  <div className="space-y-2">
                    {requirements.map((req, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          value={req}
                          onChange={(e) => updateListItem(setRequirements, idx, e.target.value)}
                          placeholder="e.g. Basic arithmetic or laptop access"
                          className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                        <button
                          type="button"
                          onClick={() => removeListItem(setRequirements, idx)}
                          aria-label="Remove requirement"
                          className="p-2 rounded-lg text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-slate-800 dark:text-slate-100">
                      Who Should Join (Target Audience)
                    </label>
                    <button
                      type="button"
                      onClick={() => addListItem(setTargetAudience, 20)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 font-semibold"
                    >
                      <Plus className="w-3 h-3" />
                      Add
                    </button>
                  </div>
                  <div className="space-y-2">
                    {targetAudience.map((aud, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          value={aud}
                          onChange={(e) => updateListItem(setTargetAudience, idx, e.target.value)}
                          placeholder="e.g. Final-year undergraduates & banking aspirants"
                          className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                        <button
                          type="button"
                          onClick={() => removeListItem(setTargetAudience, idx)}
                          aria-label="Remove target audience item"
                          className="p-2 rounded-lg text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Starter Modules Builder (only when creating a new course) */}
              {!editing && (
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5">
                        <Layers className="w-4 h-4 text-[#1D4ED8]" />
                        Quick Starter Syllabus Modules (Auto-created on Save)
                      </span>
                      <p className="text-[11px] text-slate-500">
                        Pre-seed initial syllabus modules now, then attach video lessons later in Chapters &amp; Lessons.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setQuickChapters((prev) => [
                          ...prev,
                          {
                            title: `Module ${String(prev.length + 1).padStart(2, '0')}: `,
                            description: '',
                          },
                        ])
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0B1F3A] text-white font-semibold"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Module
                    </button>
                  </div>

                  {quickChapters.length === 0 ? (
                    <p className="text-[11px] text-slate-500 italic">
                      No starter modules queued. Click &ldquo;Add Module&rdquo; to pre-create syllabus chapters.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {quickChapters.map((ch, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-2 items-center"
                        >
                          <div className="md:col-span-5">
                            <input
                              value={ch.title}
                              onChange={(e) =>
                                setQuickChapters((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, title: e.target.value } : item
                                  )
                                )
                              }
                              placeholder="Module title"
                              className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-medium"
                            />
                          </div>
                          <div className="md:col-span-6">
                            <input
                              value={ch.description}
                              onChange={(e) =>
                                setQuickChapters((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, description: e.target.value } : item
                                  )
                                )
                              }
                              placeholder="Brief module focus (optional)"
                              className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                            />
                          </div>
                          <div className="md:col-span-1 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setQuickChapters((prev) => prev.filter((_, i) => i !== idx))
                              }
                              aria-label="Remove module"
                              className="p-1.5 rounded text-slate-400 hover:text-red-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Course FAQs Builder */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5">
                    <HelpCircle className="w-4 h-4 text-[#1D4ED8]" />
                    Course FAQs ({faqs.length}/30)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      faqs.length < 30 && setFaqs((prev) => [...prev, { question: '', answer: '' }])
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add FAQ
                  </button>
                </div>

                {faqs.length === 0 ? (
                  <p className="text-[11px] text-slate-500">
                    No course-specific FAQs added yet. Common questions build learner confidence before checkout.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {faqs.map((faq, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 space-y-2"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            value={faq.question}
                            onChange={(e) =>
                              setFaqs((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, question: e.target.value } : item
                                )
                              )
                            }
                            placeholder={`Question #${idx + 1} (e.g. Are recordings provided if I miss a live class?)`}
                            className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
                          />
                          <button
                            type="button"
                            onClick={() => setFaqs((prev) => prev.filter((_, i) => i !== idx))}
                            aria-label="Remove FAQ"
                            className="p-1.5 rounded text-slate-400 hover:text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          value={faq.answer}
                          onChange={(e) =>
                            setFaqs((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, answer: e.target.value } : item
                              )
                            )
                          }
                          placeholder="Clear, concise answer..."
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 4: PERKS, TAGS, SEO & PUBLISH */}
          {step === 'seo' && (
            <div className="space-y-6">
              {/* Included Perks Checklist */}
              <div className="space-y-3">
                <label className="block font-bold text-slate-800 dark:text-slate-100">
                  What&apos;s Included in This Course ({whatsIncluded.length}/20)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {INCLUDED_PERK_PRESETS.map((perk) => {
                    const checked = whatsIncluded.includes(perk);
                    return (
                      <label
                        key={perk}
                        className={`flex items-center gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                          checked
                            ? 'border-[#1D4ED8] bg-blue-50/50 dark:bg-blue-950/20 text-[#0B1F3A] dark:text-white'
                            : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => togglePerk(perk)}
                          className="rounded border-slate-300"
                        />
                        <span className="font-medium">{perk}</span>
                      </label>
                    );
                  })}
                </div>

                {/* Custom Perks */}
                {whatsIncluded.filter((p) => !INCLUDED_PERK_PRESETS.includes(p)).length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {whatsIncluded
                      .filter((p) => !INCLUDED_PERK_PRESETS.includes(p))
                      .map((custom) => (
                        <span
                          key={custom}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-medium"
                        >
                          <Check className="w-3 h-3 text-[#1D4ED8]" />
                          {custom}
                          <button
                            type="button"
                            onClick={() => togglePerk(custom)}
                            aria-label={`Remove ${custom}`}
                            className="text-slate-400 hover:text-red-600"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                  </div>
                )}

                <div className="flex gap-2">
                  <input
                    value={customPerkInput}
                    onChange={(e) => setCustomPerkInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addCustomPerk();
                      }
                    }}
                    placeholder="Add custom perk (e.g. Offline tablet sync or Hardcopy workbook)..."
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <button
                    type="button"
                    onClick={addCustomPerk}
                    className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    Add Perk
                  </button>
                </div>
              </div>

              {/* Search Topic Tags */}
              <div className="space-y-2">
                <label className="block font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  Searchable Topic Tags ({tags.length}/15)
                </label>
                <div className="flex gap-2">
                  <input
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ',') {
                        e.preventDefault();
                        addTag(tagInput);
                      }
                    }}
                    placeholder="Type tag & press Enter (e.g. UPSC, Quantitative Aptitude, Python)"
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <button
                    type="button"
                    onClick={() => addTag(tagInput)}
                    className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold"
                  >
                    Add Tag
                  </button>
                </div>
                {tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {tags.map((t) => (
                      <span
                        key={t}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-medium"
                      >
                        #{t}
                        <button
                          type="button"
                          onClick={() => setTags((prev) => prev.filter((x) => x !== t))}
                          aria-label={`Remove tag ${t}`}
                          className="text-slate-400 hover:text-red-600"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* SEO Metadata + Live Search Snippet Preview */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5">
                    <Search className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    SEO &amp; OpenGraph Metadata
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <div className="flex justify-between mb-1">
                      <label className="font-semibold">SEO Title (Optional)</label>
                      <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                        {seoTitle.length}/180
                      </span>
                    </div>
                    <input
                      maxLength={180}
                      value={seoTitle}
                      onChange={(e) => setSeoTitle(e.target.value)}
                      placeholder={title || 'Defaults to Course Title'}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <label className="font-semibold">SEO Meta Description</label>
                      <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                        {seoDescription.length}/400
                      </span>
                    </div>
                    <input
                      maxLength={400}
                      value={seoDescription}
                      onChange={(e) => setSeoDescription(e.target.value)}
                      placeholder={shortDescription || 'Defaults to Short Description'}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-mono truncate">
                    professionalsacademy.in/courses/{effectiveSlug}
                  </p>
                  <p className="text-sm font-semibold text-[#1D4ED8] dark:text-blue-400 truncate">
                    {seoTitle.trim() || title.trim() || 'Course Title'} —{' '}
                    {activeInstructor?.name || "Professional's Academy Faculty"}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                    {seoDescription.trim() ||
                      shortDescription.trim() ||
                      'Structured mentor-led course with downloadable study materials and verified certification.'}
                  </p>
                </div>
              </div>

              {/* Publish Switches */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={published}
                    onChange={(e) => setPublished(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300"
                  />
                  <div>
                    <span className="block font-bold text-slate-800 dark:text-slate-100">
                      Published Live
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Visible to learners in Marketplace
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300"
                  />
                  <div>
                    <span className="block font-bold text-slate-800 dark:text-slate-100">
                      Featured Program
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Spotlight on Academy Homepage
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={certificateEnabled}
                    onChange={(e) => setCertificateEnabled(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300"
                  />
                  <div>
                    <span className="block font-bold text-slate-800 dark:text-slate-100">
                      QR Certificate
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Issue verified digital credential
                    </span>
                  </div>
                </label>
              </div>
            </div>
          )}

          {/* Step Footer Navigation */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <button
              type="button"
              disabled={currentStepIndex === 0}
              onClick={() => setStep(STEPS[currentStepIndex - 1].id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
              Previous Step
            </button>

            <div className="flex items-center gap-2">
              {currentStepIndex < STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setStep(STEPS[currentStepIndex + 1].id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D4ED8] text-white font-semibold hover:bg-[#1E40AF]"
                >
                  Next: {STEPS[currentStepIndex + 1].label}
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#0B1F3A] text-white font-semibold hover:bg-[#1D4ED8] disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create & Launch Course'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Live Student Card Preview */}
        <aside className="xl:col-span-4 p-6 bg-slate-50/70 dark:bg-slate-950/40 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 inline-flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-[#1D4ED8]" />
              Live Marketplace Card Preview
            </span>
            <span className="text-[11px] font-semibold text-slate-500">
              {published ? 'Live' : 'Draft'}
              {featured ? ' · Featured' : ''}
            </span>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
            <div className="aspect-[4/3] w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              {thumbnail.trim() ? (
                <img
                  src={thumbnail.trim()}
                  alt={title || 'Course thumbnail preview'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#0B1F3A] to-[#1D4ED8] text-white p-6 text-center">
                  <BookOpen className="w-9 h-9 mb-2 text-amber-400" />
                  <span className="text-xs font-medium text-slate-200 line-clamp-2">
                    {title || 'Your Course Title Here'}
                  </span>
                </div>
              )}
            </div>

            <div className="p-5 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                <span className="text-[#1D4ED8] dark:text-blue-400 font-semibold truncate">
                  {activeCategory?.name || 'Category'}
                </span>
                <span>·</span>
                <span className="shrink-0">{deliveryMode}</span>
                <span>·</span>
                <span className="shrink-0">{level}</span>
                <span>·</span>
                <span className="shrink-0 tabular-nums">{duration || 'Duration'}</span>
              </div>

              <div>
                <h4 className="text-base font-bold text-[#0B1F3A] dark:text-white leading-snug line-clamp-2 font-display">
                  {title.trim() || 'Untitled Academy Course'}
                </h4>
                {subtitle.trim() && (
                  <p className="text-xs font-medium text-amber-700 dark:text-amber-400 mt-1 line-clamp-1">
                    {subtitle}
                  </p>
                )}
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                {shortDescription.trim() ||
                  'Your concise marketplace hook appears here to help students evaluate outcomes quickly.'}
              </p>

              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1">
                <span className="truncate font-medium text-slate-700 dark:text-slate-300">
                  {activeInstructor?.name || 'Faculty Instructor'}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  {certificateEnabled && (
                    <span className="inline-flex items-center gap-1">
                      <Award className="w-3.5 h-3.5 text-amber-500" />
                      Certificate
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 tabular-nums">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-lg font-bold text-[#0B1F3A] dark:text-white">
                    {formatINR(discountedPrice)}
                  </span>
                  {discountPct > 0 && (
                    <>
                      <span className="text-xs text-slate-400 line-through">
                        {formatINR(price)}
                      </span>
                      <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                        {discountPct}% off
                      </span>
                    </>
                  )}
                </div>
                <span className="px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-[#0B1F3A] text-white">
                  Buy Now
                </span>
              </div>
            </div>
          </div>

          {/* Summary Checklist */}
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
            <p className="font-bold text-slate-800 dark:text-slate-100">Configuration Summary</p>
            <div className="space-y-1.5 text-slate-600 dark:text-slate-400 tabular-nums">
              <div className="flex justify-between">
                <span>Format &amp; Language</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {deliveryMode} · {language || '—'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Access Validity</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {accessValidity || 'Lifetime Access'}
                </span>
              </div>
              {batchSchedule && (
                <div className="flex justify-between gap-2">
                  <span>Schedule</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {batchSchedule}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Seat Cap</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {maxSeats > 0 ? `${maxSeats} Seats` : 'Unlimited'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Objectives / FAQs / Perks</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {learningObjectives.filter((x) => x.trim()).length} / {faqs.filter((f) => f.question.trim()).length} / {whatsIncluded.length}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Promo Video / Brochure</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1">
                  <Globe className="w-3 h-3 text-[#1D4ED8]" />
                  {promoVideoUrl.trim() ? 'Video' : 'No Video'} ·{' '}
                  {brochureUrl.trim() ? 'PDF' : 'No PDF'}
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </form>
  );
}

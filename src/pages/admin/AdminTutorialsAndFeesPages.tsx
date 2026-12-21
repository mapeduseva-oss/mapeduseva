import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, CheckCircle2, Edit3, ExternalLink, Eye, Film, Plus, Search, Trash2, Upload, Video } from 'lucide-react';
import { AdminShell } from '../../components/AdminShell';
import { useSettings } from '../../contexts/SettingsContext';
import { GENERATED_ASSETS } from '../../data/demoSeedData';
import {
  deleteTutorial,
  getAllSchoolFeePayments,
  getAllTutorials,
  getTutorialByIdFresh,
  makeId,
  saveWebsiteSettings,
  slugify,
  updateTutorialPriceCardConfig,
  upsertTutorial,
} from '../../services/firestoreService';
import { formatINR } from '../../services/paymentService';
import {
  uploadCmsImageWithFallback,
  uploadDocumentOrMediaWithFallback,
} from '../../services/storageService';
import { getVideoEmbedInfo, normalizeVideoInputUrl } from '../../utils/videoUrl';
import { sanitizeSafeExternalHttpUrl, sanitizeSafeMediaSrc } from '../../utils/safeUrl';
import { formatCompactNumber } from '../../utils/numberFormat';
import { TutorialPageEditor } from '../../components/admin/TutorialPageEditor';
import { DocumentSectionsEditor } from '../../components/admin/DocumentSectionsEditor';
import { TutorialsLayoutEditor } from '../../components/admin/TutorialsLayoutEditor';
import {
  resolveDocumentSections,
  resolveTutorialsPageLayout,
} from '../../utils/documentSectionsDefaults';
import {
  DEFAULT_TUTORIAL_HERO_CONFIG,
  DEFAULT_TUTORIAL_PRICE_CARD_CONFIG,
  DEFAULT_TUTORIAL_SECTION_SETTINGS,
  DEFAULT_TUTORIAL_SHARE_CONFIG,
  resolveHeroConfig,
  resolvePriceCardConfig,
  resolveSectionSettings,
  resolveShareConfig,
} from '../../utils/tutorialDefaults';
import type {
  DocumentSectionConfig,
  PartnerSchoolItem,
  SchoolFeePayment,
  TutorialCustomSegment,
  TutorialHeroConfig,
  TutorialItem,
  TutorialPriceCardConfig,
  TutorialResource,
  TutorialSectionSettings,
  TutorialShareConfig,
} from '../../types/academy';

const TUTORIAL_CATEGORY_PRESETS = [
  'Competitive Exams',
  'School',
  'Career Guidance',
  'Industry Upskilling',
  'Web Dev',
  'Data Science',
  'AI & ML',
  'Design',
  'Backend',
  'Cloud',
  'JavaScript',
];

export function AdminTutorialsPage() {
  const { settings, refreshSettings } = useSettings();
  const [tutorials, setTutorials] = useState<TutorialItem[]>([]);
  const [editing, setEditing] = useState<TutorialItem | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [tutorialsPageLayout, setTutorialsPageLayout] = useState(() =>
    resolveTutorialsPageLayout(settings.tutorialsPageLayout, settings)
  );
  const [tutorialDocSections, setTutorialDocSections] = useState<DocumentSectionConfig[]>(() =>
    resolveDocumentSections(settings.tutorialDocumentSections, [])
  );
  const [savingDocs, setSavingDocs] = useState(false);
  const [docsFeedback, setDocsFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Competitive Exams');
  const [description, setDescription] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState<string>(GENERATED_ASSETS.webEng);
  const [videoUrl, setVideoUrl] = useState(
    'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4'
  );
  const [price, setPrice] = useState(399);
  const [duration, setDuration] = useState('45 min');
  const [viewsCount, setViewsCount] = useState(0);
  const [likesCount, setLikesCount] = useState(0);
  const [mentorName, setMentorName] = useState('Dr. Arvind Raghavan');
  const [mentorAvatarUrl, setMentorAvatarUrl] = useState<string>(GENERATED_ASSETS.instructor);
  const [mentorRole, setMentorRole] = useState('Academic Director');
  const [mentorBio, setMentorBio] = useState('');
  const [tagsList, setTagsList] = useState<string[]>([]);
  const [keyPointsList, setKeyPointsList] = useState<string[]>([]);
  const [prerequisitesList, setPrerequisitesList] = useState<string[]>([]);
  const [resourcesList, setResourcesList] = useState<TutorialResource[]>([]);
  const [heroConfig, setHeroConfig] = useState<TutorialHeroConfig>({
    ...DEFAULT_TUTORIAL_HERO_CONFIG,
  });
  const [priceCardConfig, setPriceCardConfig] = useState<TutorialPriceCardConfig>({
    ...DEFAULT_TUTORIAL_PRICE_CARD_CONFIG,
  });
  const [shareConfig, setShareConfig] = useState<TutorialShareConfig>({
    ...DEFAULT_TUTORIAL_SHARE_CONFIG,
  });
  const [sectionSettings, setSectionSettings] = useState<TutorialSectionSettings>({
    ...DEFAULT_TUTORIAL_SECTION_SETTINGS,
  });
  const [customSegments, setCustomSegments] = useState<TutorialCustomSegment[]>([]);
  const [published, setPublished] = useState(true);
  const [featured, setFeatured] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<{
    title: string;
    slug: string;
    published: boolean;
  } | null>(null);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [showVideoPreview, setShowVideoPreview] = useState(false);
  const [togglingEnrollId, setTogglingEnrollId] = useState<string | null>(null);

  const load = async () => {
    const list = await getAllTutorials();
    setTutorials(list);
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    setTutorialsPageLayout(resolveTutorialsPageLayout(settings.tutorialsPageLayout, settings));
    setTutorialDocSections(resolveDocumentSections(settings.tutorialDocumentSections, []));
  }, [settings.tutorialsPageLayout, settings.tutorialDocumentSections, settings.siteName]);

  const handleSaveTutorialPage = async () => {
    setSavingDocs(true);
    setDocsFeedback(null);
    try {
      await saveWebsiteSettings({
        tutorialsPageLayout: resolveTutorialsPageLayout(tutorialsPageLayout, settings),
        tutorialDocumentSections: resolveDocumentSections(tutorialDocSections, []),
      });
      await refreshSettings();
      setDocsFeedback({
        type: 'success',
        text: 'Tutorials page design, hero, newsletter, and PDF/document sections saved live!',
      });
    } catch (err) {
      setDocsFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to save Tutorials page settings.',
      });
    } finally {
      setSavingDocs(false);
    }
  };

  const handleToggleEnrollButton = async (t: TutorialItem) => {
    setTogglingEnrollId(t.tutorialId);
    setSaveError(null);
    try {
      const currentCfg = resolvePriceCardConfig(t);
      const nextPriceCardConfig: TutorialPriceCardConfig = {
        ...currentCfg,
        buttonEnabled: currentCfg.buttonEnabled === false,
      };
      await updateTutorialPriceCardConfig(t.tutorialId, nextPriceCardConfig);
      setTutorials((prev) =>
        prev.map((item) =>
          item.tutorialId === t.tutorialId
            ? { ...item, priceCardConfig: nextPriceCardConfig }
            : item
        )
      );
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : 'Unable to update Enroll button status for this tutorial.'
      );
    } finally {
      setTogglingEnrollId(null);
    }
  };

  const openNew = () => {
    setIsNew(true);
    setEditing({} as TutorialItem);
    setTitle('');
    setCategory('Competitive Exams');
    setDescription('');
    setThumbnailUrl(GENERATED_ASSETS.webEng);
    setVideoUrl(
      'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4'
    );
    setPrice(399);
    setDuration('45 min');
    setViewsCount(0);
    setLikesCount(0);
    setMentorName('Dr. Arvind Raghavan');
    setMentorAvatarUrl(GENERATED_ASSETS.instructor);
    setMentorRole('Academic Director');
    setMentorBio('');
    setTagsList(['Problem Solving', 'Study Notes']);
    setKeyPointsList([]);
    setPrerequisitesList([]);
    setResourcesList([]);
    setHeroConfig({ ...DEFAULT_TUTORIAL_HERO_CONFIG });
    setPriceCardConfig({ ...DEFAULT_TUTORIAL_PRICE_CARD_CONFIG });
    setShareConfig({ ...DEFAULT_TUTORIAL_SHARE_CONFIG });
    setSectionSettings({ ...DEFAULT_TUTORIAL_SECTION_SETTINGS });
    setCustomSegments([]);
    setPublished(true);
    setFeatured(true);
    setSaveError(null);
    setSavedNotice(null);
    setShowVideoPreview(false);
  };

  const applyTutorialToForm = (t: TutorialItem) => {
    setEditing(t);
    setTitle(t.title);
    setCategory(t.category);
    setDescription(t.description);
    setThumbnailUrl(t.thumbnailUrl || GENERATED_ASSETS.webEng);
    setVideoUrl(t.videoUrl);
    setPrice(t.price);
    setDuration(t.duration);
    setViewsCount(t.views ?? 0);
    setLikesCount(t.likes ?? 0);
    setMentorName(t.mentorName);
    setMentorAvatarUrl(t.mentorAvatarUrl || GENERATED_ASSETS.instructor);
    setMentorRole(t.mentorRole);
    setMentorBio(t.mentorBio);
    setTagsList([...(t.tags || [])]);
    setKeyPointsList([...(t.keyPoints || [])]);
    setPrerequisitesList([...(t.prerequisites || [])]);
    setResourcesList([...(t.resources || [])]);
    setHeroConfig(resolveHeroConfig(t));
    setPriceCardConfig(resolvePriceCardConfig(t));
    setShareConfig(resolveShareConfig(t));
    setSectionSettings(resolveSectionSettings(t));
    setCustomSegments([...(t.customSegments || [])]);
    setPublished(t.published);
    setFeatured(t.featured);
  };

  const openEdit = (t: TutorialItem) => {
    setIsNew(false);
    applyTutorialToForm(t);
    setSaveError(null);
    setSavedNotice(null);
    setShowVideoPreview(false);
    void getTutorialByIdFresh(t.tutorialId)
      .then((fresh) => {
        if (fresh) {
          setEditing((curr) => {
            if (curr && curr.tutorialId === t.tutorialId) {
              applyTutorialToForm(fresh);
              return fresh;
            }
            return curr;
          });
        }
      })
      .catch(() => {
        // Keep existing cached record if fresh fetch fails transiently
      });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedTitle = title.trim();
    const cleanedVideoUrl = normalizeVideoInputUrl(videoUrl);
    if (cleanedTitle.length < 3) {
      setSaveError('Tutorial title must be at least 3 characters.');
      return;
    }
    if (!cleanedVideoUrl) {
      setSaveError('Please enter a valid video URL.');
      return;
    }
    setSaving(true);
    setSaveError(null);
    setSavedNotice(null);
    try {
      const tutorialId = isNew ? makeId('tut') : editing!.tutorialId;
      // Preserve existing slug when editing so open links to the live tutorial page stay valid
      let nextSlug =
        !isNew && editing?.slug && editing.slug.trim().length >= 2
          ? editing.slug.trim()
          : slugify(cleanedTitle);
      if (nextSlug.length < 3 || nextSlug === 'item') {
        nextSlug = `${nextSlug}-${tutorialId.slice(-5)}`;
      }
      if (
        tutorials.some(
          (existing) => existing.slug === nextSlug && existing.tutorialId !== tutorialId
        )
      ) {
        nextSlug = `${nextSlug}-${tutorialId.slice(-4)}`;
      }

      await upsertTutorial(
        {
          tutorialId,
          title: cleanedTitle,
          slug: nextSlug,
          description: description.trim() || cleanedTitle,
          thumbnailUrl: thumbnailUrl.trim(),
          videoUrl: cleanedVideoUrl,
          price: Number(price),
          mentorName: mentorName.trim(),
          mentorAvatarUrl: mentorAvatarUrl.trim() || GENERATED_ASSETS.instructor,
          mentorRole: mentorRole.trim(),
          mentorBio: mentorBio.trim(),
          duration: duration.trim(),
          views: Math.max(0, Math.floor(Number(viewsCount) || 0)),
          likes: Math.max(0, Math.floor(Number(likesCount) || 0)),
          tags: tagsList.map((s) => s.trim()).filter(Boolean).slice(0, 20),
          category: category.trim(),
          publishedDate:
            editing?.publishedDate || new Date().toISOString().slice(0, 10),
          keyPoints: keyPointsList.map((s) => s.trim()).filter(Boolean).slice(0, 40),
          prerequisites: prerequisitesList.map((s) => s.trim()).filter(Boolean).slice(0, 30),
          resources: resourcesList
            .filter((r) => r.title && r.title.trim())
            .map((r) => ({
              title: r.title.trim(),
              type: r.type,
              subtitle: r.subtitle?.trim() || '',
              url: r.url?.trim() || '',
            }))
            .slice(0, 30),
          heroConfig: {
            ...heroConfig,
            backgroundImageUrl: (heroConfig.backgroundImageUrl || '').trim(),
          },
          priceCardConfig: {
            ...priceCardConfig,
            features: (priceCardConfig.features || [])
              .filter((f) => typeof f?.text === 'string' && f.text.trim())
              .slice(0, 16),
          },
          shareConfig: {
            ...shareConfig,
            channels: (shareConfig.channels || []).slice(0, 8),
          },
          sectionSettings,
          customSegments: customSegments
            .filter((seg) => seg.title && seg.title.trim())
            .map((seg) => ({
              ...seg,
              title: seg.title.trim(),
              items: (seg.items || []).filter((it) => it.title && it.title.trim()),
            }))
            .slice(0, 20),
          published,
          featured,
        },
        isNew
      );
      setSavedNotice({ title: cleanedTitle, slug: nextSlug, published });
      setEditing(null);
      await load();
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : 'Unable to save video tutorial. Please verify all fields and try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const normalizedPreviewUrl = normalizeVideoInputUrl(videoUrl);
  const videoInfo = getVideoEmbedInfo(normalizedPreviewUrl);

  return (
    <AdminShell title="Focused Video Tutorials &amp; Tutor Material">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Add or update video tutorial URLs (YouTube, Vimeo, Google Drive, or MP4 uploads) shown in Focused Video Tutorials.
          </p>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8]"
          >
            <Plus className="w-4 h-4" /> Add Video Tutorial
          </button>
        </div>

        {savedNotice && (
          <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>
                Saved &ldquo;{savedNotice.title}&rdquo; to Firebase
                {!savedNotice.published ? ' (saved as Draft — enable Published for public visitors).' : ' — live on the website.'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                to={`/tutorials/${savedNotice.slug}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700"
              >
                <Eye className="w-3.5 h-3.5" /> View Live Page
              </Link>
              <button
                type="button"
                onClick={() => setSavedNotice(null)}
                className="px-2 py-1 text-emerald-800 dark:text-emerald-300 hover:underline font-semibold"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {!editing && saveError && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center justify-between gap-3">
            <span>{saveError}</span>
            <button
              type="button"
              onClick={() => setSaveError(null)}
              className="hover:underline shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {editing && (
          <form
            onSubmit={handleSave}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 text-xs"
          >
            <h3 className="text-sm font-bold font-display">
              {isNew ? 'Create Video Tutorial' : 'Edit Video Tutorial'}
            </h3>
            {saveError && (
              <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs">
                {saveError}
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold mb-1">Tutorial Title *</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Category *</label>
                <input
                  required
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Competitive Exams, School, Web Dev, AI & ML..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {TUTORIAL_CATEGORY_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCategory(preset)}
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition-colors ${
                        category === preset
                          ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#1D4ED8]'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">One-Time Access Price (INR)</label>
                <input
                  type="number"
                  min={0}
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Duration (e.g. 48 min)</label>
                <input
                  required
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Views Count</label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={viewsCount}
                  onChange={(e) => setViewsCount(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Likes Count</label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={likesCount}
                  onChange={(e) => setLikesCount(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div className="md:col-span-2 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="font-semibold flex items-center gap-1.5 text-[#0B1F3A] dark:text-white">
                    <Film className="w-4 h-4 text-[#1D4ED8]" />
                    Video URL (YouTube, Vimeo, Google Drive, or Direct MP4) *
                  </label>
                  <span className="text-[11px] font-semibold text-[#1D4ED8] dark:text-blue-400">
                    Detected: {videoInfo.label}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    required
                    type="text"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=... or https://.../video.mp4"
                    className="flex-1 min-w-[240px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <label className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer inline-flex items-center gap-1.5 font-semibold hover:border-[#1D4ED8]">
                    <Upload className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    {uploadingVideo ? 'Uploading Video...' : 'Upload MP4'}
                    <input
                      type="file"
                      accept="video/*"
                      className="hidden"
                      disabled={uploadingVideo}
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          setUploadingVideo(true);
                          setSaveError(null);
                          try {
                            const { url } = await uploadDocumentOrMediaWithFallback(
                              'public/tutorials/videos',
                              f
                            );
                            setVideoUrl(url);
                          } catch (err) {
                            setSaveError(
                              err instanceof Error ? err.message : 'Unable to upload video file.'
                            );
                          } finally {
                            setUploadingVideo(false);
                            e.target.value = '';
                          }
                        }
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowVideoPreview((prev) => !prev)}
                    className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 inline-flex items-center gap-1 font-semibold hover:border-[#1D4ED8]"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    {showVideoPreview ? 'Hide Preview' : 'Preview Video'}
                  </button>
                  {sanitizeSafeExternalHttpUrl(normalizedPreviewUrl) && (
                    <a
                      href={sanitizeSafeExternalHttpUrl(normalizedPreviewUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 inline-flex items-center gap-1 font-semibold hover:border-[#1D4ED8]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Open
                    </a>
                  )}
                </div>

                {showVideoPreview && normalizedPreviewUrl && (
                  <div className="aspect-video max-w-xl rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-black mt-2">
                    {videoInfo.embedUrl ? (
                      <iframe
                        src={videoInfo.embedUrl}
                        title={title || 'Video preview'}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                        className="w-full h-full border-0"
                      />
                    ) : sanitizeSafeMediaSrc(normalizedPreviewUrl) ? (
                      <video
                        src={sanitizeSafeMediaSrc(normalizedPreviewUrl)}
                        poster={thumbnailUrl}
                        controls
                        playsInline
                        className="w-full h-full object-contain"
                      />
                    ) : null}
                  </div>
                )}
              </div>

              <div>
                <label className="block font-semibold mb-1">Thumbnail URL</label>
                <div className="flex gap-2">
                  <input
                    value={thumbnailUrl}
                    onChange={(e) => setThumbnailUrl(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <label className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer inline-flex items-center gap-1">
                    <Upload className="w-3.5 h-3.5" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          setSaveError(null);
                          try {
                            const { url } = await uploadCmsImageWithFallback('public/tutorials', f);
                            setThumbnailUrl(url);
                          } catch (err) {
                            setSaveError(
                              err instanceof Error ? err.message : 'Unable to upload thumbnail.'
                            );
                          } finally {
                            e.target.value = '';
                          }
                        }
                      }}
                    />
                  </label>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Recommended: 1280 × 720 px (16:9 ratio) · Min 800 × 450 px · JPG, PNG, WEBP up to 20 MB
                </p>
              </div>

              <div>
                <label className="block font-semibold mb-1">Mentor Avatar URL</label>
                <div className="flex gap-2">
                  <input
                    value={mentorAvatarUrl}
                    onChange={(e) => setMentorAvatarUrl(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <label className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer inline-flex items-center gap-1">
                    <Upload className="w-3.5 h-3.5" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          setSaveError(null);
                          try {
                            const { url } = await uploadCmsImageWithFallback(
                              'public/instructors',
                              f,
                              undefined,
                              { maxWidth: 640, maxHeight: 640, maxChars: 120_000 }
                            );
                            setMentorAvatarUrl(url);
                          } catch (err) {
                            setSaveError(
                              err instanceof Error ? err.message : 'Unable to upload mentor avatar.'
                            );
                          } finally {
                            e.target.value = '';
                          }
                        }
                      }}
                    />
                  </label>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Recommended: 300 × 300 px (1:1 square, cropped circular) · PNG, JPG, WEBP up to 20 MB
                </p>
              </div>

              <div>
                <label className="block font-semibold mb-1">Mentor Name *</label>
                <input
                  required
                  value={mentorName}
                  onChange={(e) => setMentorName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Mentor Role *</label>
                <input
                  required
                  value={mentorRole}
                  onChange={(e) => setMentorRole(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1">Description *</label>
              <textarea
                rows={2}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Mentor Bio</label>
              <input
                value={mentorBio}
                onChange={(e) => setMentorBio(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <TutorialPageEditor
              title={title}
              category={category}
              price={price}
              thumbnailUrl={thumbnailUrl}
              tags={tagsList}
              onChangeTags={setTagsList}
              keyPoints={keyPointsList}
              onChangeKeyPoints={setKeyPointsList}
              prerequisites={prerequisitesList}
              onChangePrerequisites={setPrerequisitesList}
              resources={resourcesList}
              onChangeResources={setResourcesList}
              heroConfig={heroConfig}
              onChangeHeroConfig={setHeroConfig}
              priceCardConfig={priceCardConfig}
              onChangePriceCardConfig={setPriceCardConfig}
              shareConfig={shareConfig}
              onChangeShareConfig={setShareConfig}
              sectionSettings={sectionSettings}
              onChangeSectionSettings={setSectionSettings}
              customSegments={customSegments}
              onChangeCustomSegments={setCustomSegments}
              onError={setSaveError}
            />

            <div className="flex flex-wrap gap-6 pt-1">
              <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={published}
                  onChange={(e) => setPublished(e.target.checked)}
                />
                Published
              </label>
              <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                />
                Featured on Homepage
              </label>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-[#1D4ED8] text-white font-semibold disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Tutorial'}
              </button>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3 font-semibold">Tutorial</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Video Source</th>
                  <th className="px-4 py-3 font-semibold">Mentor</th>
                  <th className="px-4 py-3 font-semibold">Views / Likes</th>
                  <th className="px-4 py-3 font-semibold">Price</th>
                  <th className="px-4 py-3 font-semibold">Enroll Button</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {tutorials.map((t) => {
                  const src = getVideoEmbedInfo(t.videoUrl || '');
                  return (
                    <tr key={t.tutorialId}>
                      <td className="px-4 py-3 font-semibold text-[#0B1F3A] dark:text-white">
                        <div className="flex items-center gap-2">
                          <Video className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                          <span className="line-clamp-1">{t.title}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">{t.category}</td>
                      <td className="px-4 py-3 text-slate-500">
                        {sanitizeSafeExternalHttpUrl(normalizeVideoInputUrl(t.videoUrl)) ? (
                          <a
                            href={sanitizeSafeExternalHttpUrl(normalizeVideoInputUrl(t.videoUrl))}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#1D4ED8] hover:underline"
                          >
                            {src.label}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span>{src.label}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">{t.mentorName}</td>
                      <td className="px-4 py-3 tabular-nums text-slate-600 dark:text-slate-300">
                        {formatCompactNumber(t.views ?? 0)} / {formatCompactNumber(t.likes ?? 0)}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {t.price === 0 ? 'Free' : formatINR(t.price)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {(() => {
                          const isEnrollActive = t.priceCardConfig?.buttonEnabled !== false;
                          const isBusy = togglingEnrollId === t.tutorialId;
                          return (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleToggleEnrollButton(t)}
                              title="Click to switch between Working (Active) and Visible Only (does not proceed)"
                              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer disabled:opacity-50 ${
                                isEnrollActive
                                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/50'
                                  : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/50'
                              }`}
                            >
                              {isBusy
                                ? 'Saving...'
                                : isEnrollActive
                                ? 'Active (Working)'
                                : 'View Only'}
                            </button>
                          );
                        })()}
                      </td>
                      <td className="px-4 py-3">
                        {t.published ? (
                          <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                            Published
                          </span>
                        ) : (
                          <span className="text-slate-400">Draft</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                        <Link
                          to={`/tutorials/${t.slug || t.tutorialId}`}
                          aria-label={`View ${t.title}`}
                          title="Open Tutorial Page"
                          className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-emerald-600"
                        >
                          <Eye className="w-4 h-4 inline" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => openEdit(t)}
                          aria-label={`Edit ${t.title}`}
                          className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-[#1D4ED8]"
                        >
                          <Edit3 className="w-4 h-4 inline" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              setSaveError(null);
                              await deleteTutorial(t.tutorialId);
                              await load();
                            } catch (err) {
                              setSaveError(
                                err instanceof Error
                                  ? err.message
                                  : 'Unable to delete this tutorial.'
                              );
                            }
                          }}
                          aria-label={`Delete ${t.title}`}
                          className="p-1.5 text-slate-500 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4 inline" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {tutorials.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-slate-500">
                      No tutorials published in Firestore yet. Click Add Video Tutorial or Initialize Complete Firebase Database in Homepage CMS.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Tutorials Page Design, Hero, Newsletter & Downloadable PDF / Document Sections */}
        <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-6">
          <TutorialsLayoutEditor
            value={tutorialsPageLayout}
            onChange={setTutorialsPageLayout}
            siteName={settings.siteName}
          />

          <div className="pt-6 border-t border-slate-200 dark:border-slate-800">
            <DocumentSectionsEditor
              title="Downloadable PDF & Document Sections (Tutorials Page)"
              description="Create custom sections on the public Tutorials page and upload any PDF, study sheet, or document users can open or download."
              storageFolder="cms/tutorial-docs"
              sections={tutorialDocSections}
              onChange={setTutorialDocSections}
              defaultNewSectionHeading="Tutorial Resources & PDFs"
              defaultNewSectionSubtitle="Download reference sheets, handouts, and practice guides."
            />
          </div>

          {docsFeedback && (
            <div
              className={`p-3 rounded-xl text-xs font-semibold border ${
                docsFeedback.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300'
                  : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
              }`}
            >
              {docsFeedback.text}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Link
              to="/tutorials"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:underline"
            >
              View Live Tutorials Page <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              disabled={savingDocs}
              onClick={handleSaveTutorialPage}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#1D4ED8] disabled:opacity-50 cursor-pointer"
            >
              {savingDocs ? 'Saving...' : 'Save Tutorials Page Design & Docs'}
            </button>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

export function AdminSchoolFeesPage() {
  const { settings, refreshSettings } = useSettings();
  const [schools, setSchools] = useState<PartnerSchoolItem[]>(settings.partnerSchools || []);
  const [payments, setPayments] = useState<SchoolFeePayment[]>([]);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    setSchools(settings.partnerSchools || []);
  }, [settings.partnerSchools]);

  useEffect(() => {
    getAllSchoolFeePayments()
      .then(setPayments)
      .catch(() => setPayments([]));
  }, []);

  const handleSaveSchools = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      const cleaned = schools
        .filter((s) => s.schoolName.trim())
        .map((s) => ({
          ...s,
          id: s.id || makeId('sch'),
          schoolName: s.schoolName.trim(),
          city: s.city.trim(),
          pincode: s.pincode.trim(),
          board: s.board.trim(),
          tuitionFee: Number(s.tuitionFee || 0),
          activityFee: Number(s.activityFee || 0),
        }));
      await saveWebsiteSettings({ partnerSchools: cleaned });
      await refreshSettings();
      setSavedMsg('Partner schools saved to Firestore.');
    } finally {
      setSaving(false);
    }
  };

  const filteredPayments = payments.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.studentUniqueID.toLowerCase().includes(q) ||
      p.studentName.toLowerCase().includes(q) ||
      p.schoolName.toLowerCase().includes(q) ||
      p.transactionRef.toLowerCase().includes(q)
    );
  });

  return (
    <AdminShell title="School Fee Portal & Transactions">
      <div className="space-y-8">
        {savedMsg && (
          <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
            {savedMsg}
          </div>
        )}

        {/* Partner Schools Config */}
        <form
          onSubmit={handleSaveSchools}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#1D4ED8]" />
              <h2 className="text-sm font-bold font-display">
                Partner Schools Registry ({schools.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={() =>
                setSchools((prev) => [
                  {
                    id: makeId('sch'),
                    schoolName: '',
                    city: '',
                    pincode: '',
                    board: 'CBSE',
                    sampleStudentId: '',
                    sampleParentMobile: '',
                    sampleDob: '2012-01-15',
                    tuitionFee: 14000,
                    activityFee: 1500,
                  },
                  ...prev,
                ])
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Add Partner School
            </button>
          </div>

          <div className="space-y-3">
            {schools.map((s) => (
              <div
                key={s.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {s.schoolName || 'New Partner School'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSchools((prev) => prev.filter((item) => item.id !== s.id))}
                    className="p-1 text-slate-400 hover:text-red-600"
                    aria-label="Remove school"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">School Name *</label>
                    <input
                      required
                      value={s.schoolName}
                      onChange={(e) =>
                        setSchools((prev) =>
                          prev.map((item) =>
                            item.id === s.id ? { ...item, schoolName: e.target.value } : item
                          )
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">City</label>
                    <input
                      value={s.city}
                      onChange={(e) =>
                        setSchools((prev) =>
                          prev.map((item) =>
                            item.id === s.id ? { ...item, city: e.target.value } : item
                          )
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Education Board</label>
                    <input
                      value={s.board}
                      onChange={(e) =>
                        setSchools((prev) =>
                          prev.map((item) =>
                            item.id === s.id ? { ...item, board: e.target.value } : item
                          )
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Tuition Fee (INR)</label>
                    <input
                      type="number"
                      min={0}
                      value={s.tuitionFee}
                      onChange={(e) =>
                        setSchools((prev) =>
                          prev.map((item) =>
                            item.id === s.id
                              ? { ...item, tuitionFee: Number(e.target.value) }
                              : item
                          )
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Activity / Lab Fee (INR)</label>
                    <input
                      type="number"
                      min={0}
                      value={s.activityFee}
                      onChange={(e) =>
                        setSchools((prev) =>
                          prev.map((item) =>
                            item.id === s.id
                              ? { ...item, activityFee: Number(e.target.value) }
                              : item
                          )
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Sample Student ID</label>
                    <input
                      value={s.sampleStudentId || ''}
                      onChange={(e) =>
                        setSchools((prev) =>
                          prev.map((item) =>
                            item.id === s.id ? { ...item, sampleStudentId: e.target.value } : item
                          )
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-[#0B1F3A] text-white font-semibold hover:bg-[#1D4ED8] disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Partner Schools'}
          </button>
        </form>

        {/* Fee Payment Transactions */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-bold font-display">
              Recorded School Fee Payments ({filteredPayments.length})
            </h2>
            <div className="relative w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search student ID or ref..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-3 py-2.5 font-semibold">Transaction Ref</th>
                  <th className="px-3 py-2.5 font-semibold">Student</th>
                  <th className="px-3 py-2.5 font-semibold">School</th>
                  <th className="px-3 py-2.5 font-semibold">Method</th>
                  <th className="px-3 py-2.5 font-semibold">Amount</th>
                  <th className="px-3 py-2.5 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredPayments.map((p) => (
                  <tr key={p.feePaymentId}>
                    <td className="px-3 py-2.5 font-mono">{p.transactionRef}</td>
                    <td className="px-3 py-2.5">
                      <strong>{p.studentName}</strong> ({p.studentUniqueID})
                    </td>
                    <td className="px-3 py-2.5">{p.schoolName}</td>
                    <td className="px-3 py-2.5 uppercase">{p.paymentMethod}</td>
                    <td className="px-3 py-2.5 font-semibold tabular-nums">
                      {formatINR(p.totalAmount)}
                    </td>
                    <td className="px-3 py-2.5 text-emerald-700 dark:text-emerald-400 font-semibold capitalize">
                      {p.status}
                    </td>
                  </tr>
                ))}
                {filteredPayments.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-3 py-8 text-center text-slate-500">
                      No school fee transactions recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

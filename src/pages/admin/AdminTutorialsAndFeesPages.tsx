import React, { useEffect, useState } from 'react';
import { Building2, Edit3, ExternalLink, Eye, Film, Plus, Search, Trash2, Upload, Video } from 'lucide-react';
import { AdminShell } from '../../components/AdminShell';
import { useSettings } from '../../contexts/SettingsContext';
import { GENERATED_ASSETS } from '../../data/demoSeedData';
import {
  deleteTutorial,
  getAllSchoolFeePayments,
  getAllTutorials,
  makeId,
  saveWebsiteSettings,
  slugify,
  upsertTutorial,
} from '../../services/firestoreService';
import { formatINR } from '../../services/paymentService';
import {
  uploadCmsImageWithFallback,
  uploadDocumentOrMediaWithFallback,
} from '../../services/storageService';
import { getVideoEmbedInfo, normalizeVideoInputUrl } from '../../utils/videoUrl';
import { formatCompactNumber } from '../../utils/numberFormat';
import type { PartnerSchoolItem, SchoolFeePayment, TutorialItem } from '../../types/academy';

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
  const [tutorials, setTutorials] = useState<TutorialItem[]>([]);
  const [editing, setEditing] = useState<TutorialItem | null>(null);
  const [isNew, setIsNew] = useState(false);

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
  const [tagsText, setTagsText] = useState('');
  const [keyPointsText, setKeyPointsText] = useState('');
  const [prerequisitesText, setPrerequisitesText] = useState('');
  const [published, setPublished] = useState(true);
  const [featured, setFeatured] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [showVideoPreview, setShowVideoPreview] = useState(false);

  const load = async () => {
    const list = await getAllTutorials();
    setTutorials(list);
  };

  useEffect(() => {
    load();
  }, []);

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
    setTagsText('Problem Solving, Study Notes');
    setKeyPointsText('');
    setPrerequisitesText('');
    setPublished(true);
    setFeatured(true);
    setSaveError(null);
    setShowVideoPreview(false);
  };

  const openEdit = (t: TutorialItem) => {
    setIsNew(false);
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
    setTagsText((t.tags || []).join(', '));
    setKeyPointsText((t.keyPoints || []).join('\n'));
    setPrerequisitesText((t.prerequisites || []).join('\n'));
    setPublished(t.published);
    setFeatured(t.featured);
    setSaveError(null);
    setShowVideoPreview(false);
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
    try {
      const tutorialId = isNew ? makeId('tut') : editing!.tutorialId;
      let nextSlug = slugify(cleanedTitle);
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
          tags: tagsText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          category: category.trim(),
          publishedDate:
            editing?.publishedDate || new Date().toISOString().slice(0, 10),
          keyPoints: keyPointsText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          prerequisites: prerequisitesText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          resources: editing?.resources || [],
          published,
          featured,
        },
        isNew
      );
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
                  {normalizedPreviewUrl && (
                    <a
                      href={normalizedPreviewUrl}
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
                    ) : (
                      <video
                        src={normalizedPreviewUrl}
                        poster={thumbnailUrl}
                        controls
                        playsInline
                        className="w-full h-full object-contain"
                      />
                    )}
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

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold mb-1">Tags (comma-separated)</label>
                <input
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Key Points (1 per line)</label>
                <textarea
                  rows={3}
                  value={keyPointsText}
                  onChange={(e) => setKeyPointsText(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Prerequisites (1 per line)</label>
                <textarea
                  rows={3}
                  value={prerequisitesText}
                  onChange={(e) => setPrerequisitesText(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>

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
                        <a
                          href={normalizeVideoInputUrl(t.videoUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#1D4ED8] hover:underline"
                        >
                          {src.label}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </td>
                      <td className="px-4 py-3">{t.mentorName}</td>
                      <td className="px-4 py-3 tabular-nums text-slate-600 dark:text-slate-300">
                        {formatCompactNumber(t.views ?? 0)} / {formatCompactNumber(t.likes ?? 0)}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {t.price === 0 ? 'Free' : formatINR(t.price)}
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
                      <td className="px-4 py-3 text-right space-x-2">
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
                            await deleteTutorial(t.tutorialId);
                            await load();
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
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                      No tutorials published in Firestore yet. Click Add Video Tutorial or Initialize Complete Firebase Database in Homepage CMS.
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

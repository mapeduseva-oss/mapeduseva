import React, { useEffect, useState } from 'react';
import {
  Award,
  Check,
  Clock,
  RotateCcw,
  Save,
  ShoppingCart,
  Sparkles,
  Star,
  User,
  X,
} from 'lucide-react';
import { useSettings } from '../../contexts/SettingsContext';
import { saveWebsiteSettings } from '../../services/firestoreService';
import {
  buildDefaultCoursePopupSections,
  DEFAULT_COURSE_QUICK_VIEW_CONFIG,
  resolveCourseQuickViewConfig,
} from '../../utils/coursePopupDefaults';
import { PopupSectionRenderer } from '../CourseQuickViewModal';
import type { CourseQuickViewConfig } from '../../types/academy';

export function CoursePopupSettingsEditor() {
  const { settings, refreshSettings } = useSettings();
  const [cfg, setCfg] = useState<Required<CourseQuickViewConfig>>(() =>
    resolveCourseQuickViewConfig(settings.courseQuickViewConfig)
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    setCfg(resolveCourseQuickViewConfig(settings.courseQuickViewConfig));
  }, [settings.courseQuickViewConfig]);

  const patch = (p: Partial<CourseQuickViewConfig>) =>
    setCfg((prev) => ({ ...prev, ...p }));

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      await saveWebsiteSettings({
        courseQuickViewConfig: resolveCourseQuickViewConfig(cfg),
      });
      await refreshSettings();
      setFeedback({
        type: 'success',
        text: 'Course View Details popup settings saved live!',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save popup settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  const sampleSections = buildDefaultCoursePopupSections(
    {
      description:
        'End-to-end preparation covering core concepts, guided problem solving, mock exams, and mentorship.',
      learningObjectives: [
        'Master core concepts with structured guidance',
        'Solve exam-level questions with accuracy & speed',
      ],
      topicsCovered: ['Module 01: Foundations', 'Module 02: Core Concepts & Practice'],
      whatsIncluded: ['200+ hours of video lectures', '25 full-length mock tests'],
      certificateEnabled: true,
    },
    cfg
  );

  return (
    <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h4 className="text-sm font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#B91C1C]" />
            Course &ldquo;View Details&rdquo; Popup Window Settings (Global)
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Configure the popup appearance, button labels, colors, badges, and default sections across all course cards. You can customize individual course sections &amp; points inside <strong>Admin → Courses → Edit Course → Popup Details</strong>.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCfg({ ...DEFAULT_COURSE_QUICK_VIEW_CONFIG })}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-[11px] font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Reset Defaults
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-[11px] font-semibold hover:bg-[#1D4ED8] disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save Popup Settings'}
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-2.5 rounded-lg text-[11px] font-semibold border flex items-center gap-1.5 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300'
              : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
          }`}
        >
          {feedback.type === 'success' && <Check className="w-3.5 h-3.5 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left Settings */}
        <div className="xl:col-span-7 space-y-4">
          {/* Behavior & Labels */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-3">
            <p className="font-bold text-slate-800 dark:text-slate-100">Behavior &amp; Button Labels</p>
            <label className="flex items-center gap-2.5 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg.viewDetailsOpensPopup}
                onChange={(e) => patch({ viewDetailsOpensPopup: e.target.checked })}
                className="rounded accent-[#1D4ED8]"
              />
              <span>
                <strong className="block text-slate-800 dark:text-slate-100">
                  Open Popup Modal on &ldquo;View Details&rdquo; Click
                </strong>
                <span className="text-[10px] text-slate-500">
                  Turn off if you want View Details to open the full course page directly instead.
                </span>
              </span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                  View Details Button
                </label>
                <input
                  maxLength={40}
                  value={cfg.viewDetailsLabel}
                  onChange={(e) => patch({ viewDetailsLabel: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                  Add to Cart Button
                </label>
                <input
                  maxLength={40}
                  value={cfg.addToCartLabel}
                  onChange={(e) => patch({ addToCartLabel: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                  Added State Button
                </label>
                <input
                  maxLength={40}
                  value={cfg.addedLabel}
                  onChange={(e) => patch({ addedLabel: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>
          </div>

          {/* Size & Colors */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-3">
            <p className="font-bold text-slate-800 dark:text-slate-100">Popup Size &amp; Colors</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="flex justify-between text-[10px] font-semibold text-slate-500">
                  <span>Popup Max Width</span>
                  <span className="font-mono text-[#1D4ED8]">{cfg.modalMaxWidthPx}px</span>
                </span>
                <input
                  type="range"
                  min={480}
                  max={960}
                  step={20}
                  value={cfg.modalMaxWidthPx}
                  onChange={(e) => patch({ modalMaxWidthPx: Number(e.target.value) })}
                  className="w-full accent-[#1D4ED8]"
                />
              </label>
              <label className="space-y-1">
                <span className="flex justify-between text-[10px] font-semibold text-slate-500">
                  <span>Header Image Height</span>
                  <span className="font-mono text-[#1D4ED8]">{cfg.headerHeightPx}px</span>
                </span>
                <input
                  type="range"
                  min={120}
                  max={340}
                  step={10}
                  value={cfg.headerHeightPx}
                  onChange={(e) => patch({ headerHeightPx: Number(e.target.value) })}
                  className="w-full accent-[#1D4ED8]"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              {[
                { key: 'accentColor', label: 'Accent & Icons' },
                { key: 'viewDetailsColor', label: 'View Details Color' },
                { key: 'addToCartBg', label: 'Add to Cart BG' },
                { key: 'addToCartText', label: 'Add to Cart Text' },
                { key: 'addedBg', label: 'Added Button BG' },
                { key: 'addedText', label: 'Added Button Text' },
                { key: 'checkGreenColor', label: 'Learn Check Color' },
                { key: 'checkAmberColor', label: 'Included Check' },
              ].map((item) => (
                <div key={item.key}>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                    {item.label}
                  </label>
                  <input
                    type="color"
                    value={String(cfg[item.key as keyof CourseQuickViewConfig] || '#0B1F3A')}
                    onChange={(e) => patch({ [item.key]: e.target.value })}
                    className="w-full h-8 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Default 4 Section Headings & Visibility */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-3">
            <p className="font-bold text-slate-800 dark:text-slate-100">
              Default 4 Built-In Sections (Global Headings &amp; Show/Hide)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { toggle: 'showAboutSection', input: 'defaultAboutHeading', label: 'Section 1 · About' },
                { toggle: 'showLearnSection', input: 'defaultLearnHeading', label: "Section 2 · What You'll Learn" },
                { toggle: 'showTopicsSection', input: 'defaultTopicsHeading', label: 'Section 3 · Topics Covered' },
                { toggle: 'showIncludedSection', input: 'defaultIncludedHeading', label: "Section 4 · What's Included" },
              ].map((sec) => (
                <div key={sec.input} className="space-y-1">
                  <label className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(cfg[sec.toggle as keyof CourseQuickViewConfig])}
                      onChange={(e) => patch({ [sec.toggle]: e.target.checked })}
                      className="rounded accent-[#1D4ED8]"
                    />
                    {sec.label}
                  </label>
                  <input
                    maxLength={80}
                    value={String(cfg[sec.input as keyof CourseQuickViewConfig] || '')}
                    onChange={(e) => patch({ [sec.input]: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Header & Footer Visibility Toggles */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-2.5">
            <p className="font-bold text-slate-800 dark:text-slate-100">Header Badges &amp; Footer Links</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { key: 'showLevelBadge', label: 'Level Badge' },
                { key: 'showCertificateBadge', label: 'Certificate Pill' },
                { key: 'showInstructor', label: 'Instructor Name' },
                { key: 'showDuration', label: 'Duration' },
                { key: 'showRating', label: 'Star Rating' },
                { key: 'showFullPageLink', label: 'Full Page Link' },
                { key: 'showSyllabusPdfLink', label: 'Syllabus PDF Link' },
              ].map((t) => (
                <label
                  key={t.key}
                  className="inline-flex items-center gap-2 p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer text-[11px] font-medium"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(cfg[t.key as keyof CourseQuickViewConfig])}
                    onChange={(e) => patch({ [t.key]: e.target.checked })}
                    className="rounded accent-[#1D4ED8]"
                  />
                  {t.label}
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Right Live Preview */}
        <div className="xl:col-span-5 space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Live Popup Preview
          </p>
          <div className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg overflow-hidden">
            <div
              className="relative w-full bg-gradient-to-br from-[#0B1F3A] to-[#1E3A8A] overflow-hidden"
              style={{ height: `${Math.min(240, cfg.headerHeightPx)}px` }}
            >
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent" />
              <span className="absolute top-3 right-3 w-7 h-7 rounded-full bg-white/90 text-slate-900 flex items-center justify-center">
                <X className="w-3.5 h-3.5" />
              </span>
              <div className="absolute inset-x-0 bottom-0 p-4 space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {cfg.showLevelBadge && (
                    <span
                      className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white"
                      style={{ backgroundColor: cfg.accentColor }}
                    >
                      Advanced
                    </span>
                  )}
                  {cfg.showCertificateBadge && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-400 text-[#0B1120] text-[10px] font-bold inline-flex items-center gap-1">
                      <Award className="w-3 h-3" />
                      Certificate of Completion
                    </span>
                  )}
                </div>
                <p className="text-base font-extrabold text-white font-display leading-snug">
                  Complete Medical Entrance Preparation
                </p>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-200">
                  {cfg.showInstructor && (
                    <span className="inline-flex items-center gap-1">
                      <User className="w-3 h-3" /> Faculty Name
                    </span>
                  )}
                  {cfg.showDuration && (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" /> 48 weeks
                    </span>
                  )}
                  {cfg.showRating && (
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-3 h-3 text-amber-400 fill-current" /> 4.9
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="p-4 space-y-4 max-h-[320px] overflow-y-auto">
              {sampleSections.map((sec) => (
                <PopupSectionRenderer
                  key={sec.id}
                  section={sec}
                  accentColor={cfg.accentColor}
                  checkGreenColor={cfg.checkGreenColor}
                  checkAmberColor={cfg.checkAmberColor}
                />
              ))}
            </div>

            <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <span className="text-base font-extrabold text-[#B45309] dark:text-amber-400 tabular-nums">
                ₹26,000
              </span>
              <div className="flex items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold"
                  style={{ backgroundColor: cfg.addToCartBg, color: cfg.addToCartText }}
                >
                  <ShoppingCart className="w-3 h-3" />
                  {cfg.addToCartLabel}
                </span>
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold"
                  style={{ backgroundColor: cfg.addedBg, color: cfg.addedText }}
                >
                  <Check className="w-3 h-3" />
                  {cfg.addedLabel}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

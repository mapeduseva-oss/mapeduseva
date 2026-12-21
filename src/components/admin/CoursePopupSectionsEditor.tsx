import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  Palette,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useSettings } from '../../contexts/SettingsContext';
import { ALLOWED_DESIGN_FONTS } from '../DesignStyleInjector';
import {
  buildDefaultCoursePopupSections,
  COURSE_WEIGHT_OPTIONS,
  POPUP_ICON_OPTIONS,
  POPUP_STYLE_OPTIONS,
  resolveCourseQuickViewConfig,
} from '../../utils/coursePopupDefaults';
import { PopupSectionRenderer } from '../CourseQuickViewModal';
import type {
  Course,
  CoursePopupSection,
  CoursePopupSectionIcon,
  CoursePopupSectionStyle,
  CourseSectionFontWeight,
} from '../../types/academy';

interface CoursePopupSectionsEditorProps {
  sections: CoursePopupSection[];
  onChange: (next: CoursePopupSection[]) => void;
  courseDraft: Partial<Course>;
}

export function CoursePopupSectionsEditor({
  sections,
  onChange,
  courseDraft,
}: CoursePopupSectionsEditorProps) {
  const { settings } = useSettings();
  const cfg = resolveCourseQuickViewConfig(settings.courseQuickViewConfig);
  const [newPointDrafts, setNewPointDrafts] = useState<Record<string, string>>({});
  const [expandedStyleIds, setExpandedStyleIds] = useState<Record<string, boolean>>({});
  const [inlinePreviewIds, setInlinePreviewIds] = useState<Record<string, boolean>>({});
  const [showPreview, setShowPreview] = useState(true);

  const toggleStylePanel = (id: string) =>
    setExpandedStyleIds((prev) => ({ ...prev, [id]: !prev[id] }));

  const toggleInlinePreview = (id: string) =>
    setInlinePreviewIds((prev) => ({ ...prev, [id]: prev[id] === false ? true : false }));

  const loadDefaults = () => {
    const built = buildDefaultCoursePopupSections(courseDraft, cfg);
    onChange(built);
  };

  const addCustomSection = () => {
    if (sections.length >= 20) return;
    const id = `sec_${Date.now().toString(36)}`;
    onChange([
      ...sections,
      {
        id,
        heading: 'New Custom Section',
        icon: 'sparkles',
        style: 'check_green',
        placement: 'both',
        body: '',
        items: ['Add your first point here'],
        enabled: true,
      },
    ]);
  };

  const updateSection = (id: string, patch: Partial<CoursePopupSection>) => {
    onChange(sections.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const moveSection = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChange(next);
  };

  const duplicateSection = (index: number) => {
    if (sections.length >= 20) return;
    const source = sections[index];
    const copy: CoursePopupSection = {
      ...source,
      id: `sec_${Date.now().toString(36)}_${Math.floor(Math.random() * 100)}`,
      heading: `${source.heading} (Copy)`,
      items: source.items ? [...source.items] : [],
    };
    const next = [...sections];
    next.splice(index + 1, 0, copy);
    onChange(next);
  };

  const deleteSection = (id: string) => {
    onChange(sections.filter((s) => s.id !== id));
  };

  const updatePoint = (sectionId: string, pointIdx: number, val: string) => {
    onChange(
      sections.map((s) => {
        if (s.id !== sectionId) return s;
        const items = [...(s.items || [])];
        items[pointIdx] = val;
        return { ...s, items };
      })
    );
  };

  const addPoint = (sectionId: string) => {
    const draft = (newPointDrafts[sectionId] || '').trim();
    if (!draft) return;
    onChange(
      sections.map((s) => {
        if (s.id !== sectionId) return s;
        const items = [...(s.items || [])];
        if (items.length >= 40) return s;
        items.push(draft.slice(0, 300));
        return { ...s, items };
      })
    );
    setNewPointDrafts((prev) => ({ ...prev, [sectionId]: '' }));
  };

  const removePoint = (sectionId: string, pointIdx: number) => {
    onChange(
      sections.map((s) => {
        if (s.id !== sectionId) return s;
        return { ...s, items: (s.items || []).filter((_, i) => i !== pointIdx) };
      })
    );
  };

  const movePoint = (sectionId: string, pointIdx: number, delta: -1 | 1) => {
    onChange(
      sections.map((s) => {
        if (s.id !== sectionId) return s;
        const items = [...(s.items || [])];
        const target = pointIdx + delta;
        if (target < 0 || target >= items.length) return s;
        const [moved] = items.splice(pointIdx, 1);
        items.splice(target, 0, moved);
        return { ...s, items };
      })
    );
  };

  const previewSections =
    sections.length > 0
      ? sections.filter((s) => s.enabled !== false)
      : buildDefaultCoursePopupSections(courseDraft, cfg);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
        <div>
          <h4 className="text-sm font-bold text-[#0B1F3A] dark:text-white font-display flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#B91C1C]" />
            Popup &amp; Custom Course Sections ({sections.length}/20)
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Add, edit, duplicate, reorder, delete, and decorate sections with bullets, fonts, colors, and box styling. Choose whether each section appears in the <strong>View Details Popup</strong>, the <strong>Full Course Page</strong>, or <strong>Both</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPreview((p) => !p)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold hover:bg-slate-100 cursor-pointer"
          >
            {showPreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {showPreview ? 'Hide Full Preview' : 'Show Full Preview'}
          </button>
          <button
            type="button"
            onClick={loadDefaults}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#1D4ED8] text-[#1D4ED8] bg-white dark:bg-slate-900 text-[11px] font-semibold hover:bg-blue-50 cursor-pointer"
          >
            Load 4 Default Sections
          </button>
          <button
            type="button"
            onClick={addCustomSection}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-[11px] font-semibold hover:bg-[#1D4ED8] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Section
          </button>
        </div>
      </div>

      {sections.length === 0 ? (
        <div className="p-6 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2.5 bg-slate-50/40 dark:bg-slate-950/20">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Using Automatic Popup Sections
          </p>
          <p className="text-[11px] text-slate-500 max-w-md mx-auto">
            Right now, clicking <strong>View Details</strong> automatically builds <strong>About This Course</strong>, <strong>What You&apos;ll Learn</strong>, <strong>Topics Covered</strong>, and <strong>What&apos;s Included</strong> from your course fields. Click <strong>Load 4 Default Sections</strong> to edit every heading, bullet, font, color &amp; point manually or add extra sections.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {sections.map((sec, idx) => {
            const styleOpen = Boolean(expandedStyleIds[sec.id]);
            const showInline = inlinePreviewIds[sec.id] !== false;
            return (
              <div
                key={sec.id}
                className={`p-4 rounded-xl border bg-white dark:bg-slate-900 space-y-3 ${
                  sec.enabled === false
                    ? 'border-slate-200 dark:border-slate-800 opacity-70'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                {/* Section Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                    <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span>{sec.heading || 'Untitled Section'}</span>
                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/40 text-[#1D4ED8] dark:text-blue-300">
                      {sec.placement === 'popup'
                        ? 'Popup Only'
                        : sec.placement === 'page'
                        ? 'Course Page Only'
                        : 'Popup + Page'}
                    </span>
                    {sec.enabled === false && (
                      <span className="text-[10px] text-amber-600 font-semibold">(Hidden)</span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => toggleStylePanel(sec.id)}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-semibold border cursor-pointer ${
                        styleOpen
                          ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#1D4ED8]'
                      }`}
                    >
                      <Palette className="w-3 h-3" />
                      Fonts &amp; Colors
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleInlinePreview(sec.id)}
                      title={showInline ? 'Hide inline preview' : 'Show inline preview'}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-semibold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                    >
                      {showInline ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      Preview
                    </button>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveSection(idx, -1)}
                      title="Move Up"
                      className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === sections.length - 1}
                      onClick={() => moveSection(idx, 1)}
                      title="Move Down"
                      className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSection(sec.id, { enabled: sec.enabled === false })}
                      title={sec.enabled === false ? 'Show Section' : 'Hide Section'}
                      className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {sec.enabled === false ? (
                        <Eye className="w-3.5 h-3.5 text-slate-400" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateSection(idx)}
                      title="Duplicate Section"
                      className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSection(sec.id)}
                      title="Delete Section"
                      className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-950/30 text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Section Heading, Icon, Bullet Style, Display Target */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                      Section Heading
                    </label>
                    <input
                      maxLength={120}
                      value={sec.heading}
                      onChange={(e) => updateSection(sec.id, { heading: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                      Icon
                    </label>
                    <select
                      value={sec.icon || 'book'}
                      onChange={(e) =>
                        updateSection(sec.id, { icon: e.target.value as CoursePopupSectionIcon })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      {POPUP_ICON_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                      Content / Bullet Style
                    </label>
                    <select
                      value={sec.style}
                      onChange={(e) =>
                        updateSection(sec.id, { style: e.target.value as CoursePopupSectionStyle })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      {POPUP_STYLE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                      Show Section In
                    </label>
                    <select
                      value={sec.placement || 'both'}
                      onChange={(e) =>
                        updateSection(sec.id, {
                          placement: e.target.value as CoursePopupSection['placement'],
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="both">Both Popup &amp; Full Page</option>
                      <option value="popup">View Details Popup Only</option>
                      <option value="page">Full Course Page Only</option>
                    </select>
                  </div>
                </div>

                {/* Expanded Fonts, Colors & Box Decoration Controls */}
                {styleOpen && (
                  <div className="p-3 rounded-xl border border-blue-200/80 dark:border-blue-900/50 bg-blue-50/30 dark:bg-blue-950/20 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-[11px]">
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                        Font Family
                      </label>
                      <select
                        value={sec.fontFamily || ''}
                        onChange={(e) =>
                          updateSection(sec.id, { fontFamily: e.target.value || undefined })
                        }
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      >
                        <option value="">Theme Default</option>
                        {ALLOWED_DESIGN_FONTS.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                        Heading Weight
                      </label>
                      <select
                        value={sec.fontWeight || ''}
                        onChange={(e) =>
                          updateSection(sec.id, {
                            fontWeight: (e.target.value || undefined) as CourseSectionFontWeight | undefined,
                          })
                        }
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      >
                        {COURSE_WEIGHT_OPTIONS.map((w) => (
                          <option key={w.value || 'def'} value={w.value}>
                            {w.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                        Heading Size (px)
                      </label>
                      <input
                        type="number"
                        min={12}
                        max={42}
                        placeholder="Auto"
                        value={sec.headingSizePx ?? ''}
                        onChange={(e) =>
                          updateSection(sec.id, {
                            headingSizePx: e.target.value ? Number(e.target.value) : undefined,
                          })
                        }
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                        Body Size (px)
                      </label>
                      <input
                        type="number"
                        min={11}
                        max={24}
                        placeholder="Auto"
                        value={sec.bodySizePx ?? ''}
                        onChange={(e) =>
                          updateSection(sec.id, {
                            bodySizePx: e.target.value ? Number(e.target.value) : undefined,
                          })
                        }
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                      />
                    </div>

                    {(
                      [
                        { key: 'accentColor', label: 'Icon / Bullet Color', fallback: cfg.accentColor },
                        { key: 'headingColor', label: 'Heading Color', fallback: '#0B1F3A' },
                        { key: 'textColor', label: 'Text Color', fallback: '#334155' },
                        { key: 'bgColor', label: 'Box Background', fallback: '#FFFFFF' },
                        { key: 'borderColor', label: 'Box Border Color', fallback: '#E2E8F0' },
                      ] as const
                    ).map((cf) => (
                      <div key={cf.key}>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                          {cf.label}
                        </label>
                        <div className="flex items-center gap-1">
                          <input
                            type="color"
                            value={sec[cf.key] || cf.fallback}
                            onChange={(e) => updateSection(sec.id, { [cf.key]: e.target.value })}
                            className="w-7 h-7 rounded border border-slate-300 dark:border-slate-700 cursor-pointer shrink-0"
                          />
                          <input
                            type="text"
                            value={sec[cf.key] || ''}
                            placeholder="Auto"
                            onChange={(e) =>
                              updateSection(sec.id, { [cf.key]: e.target.value || undefined })
                            }
                            className="flex-1 min-w-0 px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[10px]"
                          />
                        </div>
                      </div>
                    ))}

                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                        Corner Radius (px)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={28}
                        placeholder="12"
                        value={sec.borderRadiusPx ?? ''}
                        onChange={(e) =>
                          updateSection(sec.id, {
                            borderRadiusPx: e.target.value ? Number(e.target.value) : undefined,
                          })
                        }
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                      />
                    </div>
                  </div>
                )}

                {/* Section Content */}
                {sec.style === 'paragraph' ? (
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                      Paragraph Text
                    </label>
                    <textarea
                      rows={3}
                      maxLength={4000}
                      value={sec.body || ''}
                      onChange={(e) => updateSection(sec.id, { body: e.target.value })}
                      placeholder="Write overview text for this section..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 leading-relaxed"
                    />
                  </div>
                ) : (
                  <div className="space-y-2">
                    <label className="block text-[10px] font-semibold text-slate-500">
                      Points ({(sec.items || []).length}/40)
                    </label>
                    <div className="space-y-1.5">
                      {(sec.items || []).map((pt, pIdx) => (
                        <div key={pIdx} className="flex items-center gap-1.5">
                          <span className="w-5 text-center font-mono text-[10px] text-slate-400">
                            {pIdx + 1}
                          </span>
                          <input
                            maxLength={300}
                            value={pt}
                            onChange={(e) => updatePoint(sec.id, pIdx, e.target.value)}
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                          <button
                            type="button"
                            disabled={pIdx === 0}
                            onClick={() => movePoint(sec.id, pIdx, -1)}
                            className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                            title="Move up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={pIdx === (sec.items || []).length - 1}
                            onClick={() => movePoint(sec.id, pIdx, 1)}
                            className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                            title="Move down"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removePoint(sec.id, pIdx)}
                            className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                            title="Delete point"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        value={newPointDrafts[sec.id] || ''}
                        onChange={(e) =>
                          setNewPointDrafts((prev) => ({ ...prev, [sec.id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addPoint(sec.id);
                          }
                        }}
                        placeholder="Type a new point and click Add Point..."
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                      <button
                        type="button"
                        onClick={() => addPoint(sec.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 font-semibold cursor-pointer"
                      >
                        <Plus className="w-3 h-3" /> Add Point
                      </button>
                    </div>
                  </div>
                )}

                {/* Inline Live Preview Right Inside This Section Card */}
                {showInline && (
                  <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                      Section Live Preview
                    </p>
                    <div className="p-3 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/30">
                      <PopupSectionRenderer
                        section={sec}
                        accentColor={cfg.accentColor}
                        checkGreenColor={cfg.checkGreenColor}
                        checkAmberColor={cfg.checkAmberColor}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Combined Live Preview of All Visible Sections */}
      {showPreview && previewSections.length > 0 && (
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-4">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-500">
            <span>Combined Live Popup Body Preview</span>
            <span>{previewSections.length} visible section(s)</span>
          </div>
          <div className="space-y-5 max-h-[380px] overflow-y-auto pr-1">
            {previewSections.map((sec) => (
              <PopupSectionRenderer
                key={sec.id}
                section={sec}
                accentColor={cfg.accentColor}
                checkGreenColor={cfg.checkGreenColor}
                checkAmberColor={cfg.checkAmberColor}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

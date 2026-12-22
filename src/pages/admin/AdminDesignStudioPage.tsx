import React, { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Check,
  ExternalLink,
  Eye,
  Hash,
  Image as ImageIcon,
  Palette,
  PanelTop,
  RotateCcw,
  Save,
  Sparkles,
  Type,
} from 'lucide-react';
import { AdminShell } from '../../components/AdminShell';
import { HeaderBrandEditor } from '../../components/admin/HeaderBrandEditor';
import { HeaderNavEditor } from '../../components/admin/HeaderNavEditor';
import { PageHeroManagerEditor } from '../../components/admin/PageHeroManagerEditor';
import { CoursePopupSettingsEditor } from '../../components/admin/CoursePopupSettingsEditor';
import {
  ALLOWED_DESIGN_FONTS,
  sanitizeAlign,
  sanitizeFontFamily,
  sanitizeFontSize,
  sanitizeFontStyle,
  sanitizeHexColor,
  sanitizeRadius,
  sanitizeTextTransform,
  sanitizeWeight,
} from '../../components/DesignStyleInjector';
import { SafeStyleTag } from '../../components/SafeStyleTag';
import { useAuth } from '../../contexts/AuthContext';
import { useSettings } from '../../contexts/SettingsContext';
import { saveWebsiteSettings, writeAuditLog } from '../../services/firestoreService';
import {
  DEFAULT_NUMBER_FORMATTING,
  formatCompactCurrencyINR,
  formatCompactNumber,
} from '../../utils/numberFormat';
import type {
  NumberFormattingConfig,
  SectionDesignStyle,
  WebsiteDesignSettings,
  WebsiteSegmentKey,
} from '../../types/academy';

const SEGMENT_META: Array<{
  key: WebsiteSegmentKey;
  label: string;
  description: string;
}> = [
  { key: 'global', label: 'Global Website', description: 'Base typography, root font size, background & text across all pages.' },
  { key: 'header', label: 'Header & Navigation', description: 'Top navigation bar font, colors & alignment.' },
  { key: 'hero', label: 'Homepage Hero', description: 'Main hero banner, headline & CTA surface.' },
  { key: 'heroEyebrow', label: 'Hero Brand Tagline', description: 'Top brand line ("PROFESSIONAL\'S ACADEMY · A UNIT OF M.A.P. ENTERPRISES") on the Hero banner.' },
  { key: 'stats', label: 'Statistics Strip', description: 'Impact counter numbers & labels strip below the hero.' },
  { key: 'courses', label: 'Courses Showcase', description: 'Featured programs & marketplace course section.' },
  { key: 'bundles', label: 'Course Bundles', description: 'Multi-course bundle cards & pricing showcase section.' },
  { key: 'categories', label: 'Academic Categories', description: 'Academic Architecture & discipline directory section.' },
  { key: 'tutorials', label: 'Video Tutorials', description: 'Focused video tutorials showcase & catalog.' },
  { key: 'whyChoose', label: 'Why Choose Us', description: 'Feature pillars section on the homepage.' },
  { key: 'learningJourney', label: 'Learning Journey', description: 'Step-by-step learner roadmap section.' },
  { key: 'partners', label: 'Our Partners', description: 'Institutional & academic partner collaborations section.' },
  { key: 'testimonials', label: 'Testimonials', description: 'Learner outcomes and alumni reviews.' },
  { key: 'cta', label: 'Bottom CTA Banner', description: 'Ready to Start Learning banner above the footer.' },
  { key: 'about', label: 'About Us Page', description: 'Institutional overview, vision & leadership.' },
  { key: 'footer', label: 'Footer', description: 'Bottom institutional footer & contact links.' },
];

const WEIGHT_OPTIONS: Array<{ value: SectionDesignStyle['fontWeight']; label: string }> = [
  { value: '', label: 'Default' },
  { value: '400', label: 'Regular (400)' },
  { value: '500', label: 'Medium (500)' },
  { value: '600', label: 'SemiBold (600)' },
  { value: '700', label: 'Bold (700)' },
  { value: '800', label: 'ExtraBold (800)' },
];

const FONT_STYLE_OPTIONS: Array<{ value: NonNullable<SectionDesignStyle['fontStyle']>; label: string }> = [
  { value: '', label: 'Theme Default' },
  { value: 'normal', label: 'Normal (Upright)' },
  { value: 'italic', label: 'Italic' },
];

const TEXT_TRANSFORM_OPTIONS: Array<{
  value: NonNullable<SectionDesignStyle['textTransform']>;
  label: string;
}> = [
  { value: '', label: 'Theme Default' },
  { value: 'uppercase', label: 'UPPERCASE' },
  { value: 'capitalize', label: 'Title Case' },
  { value: 'lowercase', label: 'lowercase' },
  { value: 'none', label: 'Normal Case' },
];

const SAMPLE_NUMBERS = [1000, 10000, 100000, 1000000, 24999];

export function AdminDesignStudioPage() {
  const { firebaseUser, isSuperAdmin } = useAuth();
  const {
    settings,
    refreshSettings,
    previewDesign,
    setPreviewDesign,
    previewNumberFormatting,
    setPreviewNumberFormatting,
    clearPreview,
  } = useSettings();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<'design' | 'numbers' | 'header' | 'banners' | 'popup'>('design');
  const [selectedSegment, setSelectedSegment] = useState<WebsiteSegmentKey>('global');

  const [draftDesign, setDraftDesign] = useState<WebsiteDesignSettings>(() => ({
    accentColor:
      previewDesign?.accentColor || settings.designSettings?.accentColor || '#1D4ED8',
    borderRadiusPx:
      previewDesign?.borderRadiusPx ?? settings.designSettings?.borderRadiusPx ?? 12,
    segments: {
      ...(previewDesign?.segments || settings.designSettings?.segments || {}),
    },
  }));

  const [draftNumberFormat, setDraftNumberFormat] = useState<NumberFormattingConfig>(() => ({
    ...DEFAULT_NUMBER_FORMATTING,
    ...(previewNumberFormatting || settings.numberFormatting || {}),
  }));

  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const draftDesignRef = useRef<WebsiteDesignSettings>(draftDesign);
  draftDesignRef.current = draftDesign;
  const draftNumberFormatRef = useRef<NumberFormattingConfig>(draftNumberFormat);
  draftNumberFormatRef.current = draftNumberFormat;

  const activeSegmentStyle: SectionDesignStyle =
    draftDesign.segments[selectedSegment] || {};

  const updateSegmentStyle = (patch: Partial<SectionDesignStyle>) => {
    const prev = draftDesignRef.current;
    const next: WebsiteDesignSettings = {
      ...prev,
      segments: {
        ...prev.segments,
        [selectedSegment]: {
          ...(prev.segments[selectedSegment] || {}),
          ...patch,
        },
      },
    };
    draftDesignRef.current = next;
    setDraftDesign(next);
    setPreviewDesign(next);
  };

  const updateGlobalDesign = (patch: Partial<WebsiteDesignSettings>) => {
    const prev = draftDesignRef.current;
    const next: WebsiteDesignSettings = { ...prev, ...patch };
    draftDesignRef.current = next;
    setDraftDesign(next);
    setPreviewDesign(next);
  };

  const updateNumberFormat = (patch: Partial<NumberFormattingConfig>) => {
    const prev = draftNumberFormatRef.current;
    const next: NumberFormattingConfig = { ...prev, ...patch };
    draftNumberFormatRef.current = next;
    setDraftNumberFormat(next);
    setPreviewNumberFormatting(next);
  };

  const handleResetSegment = () => {
    const prev = draftDesignRef.current;
    const nextSegments = { ...prev.segments };
    delete nextSegments[selectedSegment];
    const next: WebsiteDesignSettings = { ...prev, segments: nextSegments };
    draftDesignRef.current = next;
    setDraftDesign(next);
    setPreviewDesign(next);
    setNotice(`Reset ${SEGMENT_META.find((s) => s.key === selectedSegment)?.label || selectedSegment} to theme defaults (preview active).`);
  };

  const handleResetAllDesign = () => {
    const cleanDesign: WebsiteDesignSettings = {
      accentColor: '#1D4ED8',
      borderRadiusPx: 12,
      segments: {},
    };
    const cleanNum = { ...DEFAULT_NUMBER_FORMATTING };
    draftDesignRef.current = cleanDesign;
    draftNumberFormatRef.current = cleanNum;
    setDraftDesign(cleanDesign);
    setDraftNumberFormat(cleanNum);
    setPreviewDesign(cleanDesign);
    setPreviewNumberFormatting(cleanNum);
    setNotice('Loaded factory design & formatting defaults into preview. Click Publish Changes to apply permanently.');
  };

  const handlePreviewOnLiveSite = () => {
    setPreviewDesign(draftDesign);
    setPreviewNumberFormatting(draftNumberFormat);
    navigate('/');
  };

  const handlePublish = async () => {
    setSaving(true);
    setNotice(null);
    try {
      await saveWebsiteSettings({
        designSettings: draftDesign,
        numberFormatting: draftNumberFormat,
      });
      await writeAuditLog({
        adminId: firebaseUser?.uid || '',
        adminEmail: firebaseUser?.email || '',
        action: 'UPDATE_DESIGN_AND_NUMBER_FORMATTING',
        resourceType: 'websiteSettings',
        resourceId: 'main',
        details: `Updated design studio (${Object.keys(draftDesign.segments).length} customized segments) & number formatting (${draftNumberFormat.enabled ? 'enabled' : 'disabled'})`,
      });
      clearPreview();
      await refreshSettings();
      setNotice('Design, typography, and number formatting settings published live across the website.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to publish design settings.');
    } finally {
      setSaving(false);
    }
  };

  // Helper preview classes resolved without inline styles by applying scoped preview stylesheet
  const previewCss = useMemo(() => {
    const seg = draftDesign.segments[selectedSegment] || {};
    const globalSeg = draftDesign.segments.global || {};
    const isEyebrow = selectedSegment === 'heroEyebrow';
    const ff = sanitizeFontFamily(seg.fontFamily) || sanitizeFontFamily(globalSeg.fontFamily) || 'Plus Jakarta Sans';
    const hfs = sanitizeFontSize(seg.headingFontSizePx, 12, 76) || sanitizeFontSize(globalSeg.headingFontSizePx, 12, 76);
    const fs = isEyebrow
      ? sanitizeFontSize(seg.fontSizePx, 10, 64) || sanitizeFontSize(seg.headingFontSizePx, 10, 64) || 20
      : sanitizeFontSize(seg.fontSizePx, 10, 48) || sanitizeFontSize(globalSeg.fontSizePx, 10, 48) || 15;
    const fw = sanitizeWeight(seg.fontWeight) || (isEyebrow ? '800' : sanitizeWeight(globalSeg.fontWeight) || '500');
    const headingFw = sanitizeWeight(seg.fontWeight) || '700';
    const fst = sanitizeFontStyle(seg.fontStyle) || sanitizeFontStyle(globalSeg.fontStyle) || 'normal';
    const tt = sanitizeTextTransform(seg.textTransform) || (isEyebrow ? 'uppercase' : sanitizeTextTransform(globalSeg.textTransform) || 'none');
    const ta = sanitizeAlign(seg.textAlign) || sanitizeAlign(globalSeg.textAlign) || 'left';
    const tc =
      sanitizeHexColor(seg.textColor) ||
      (isEyebrow ? '#FBBF24' : sanitizeHexColor(globalSeg.textColor) || '');
    const hc =
      sanitizeHexColor(seg.headingColor) || sanitizeHexColor(globalSeg.headingColor) || tc;
    const bg =
      sanitizeHexColor(seg.backgroundColor) ||
      (isEyebrow ? '#0B1120' : sanitizeHexColor(globalSeg.backgroundColor) || '');
    const accent = sanitizeHexColor(draftDesign.accentColor) || '#1D4ED8';
    const rad = sanitizeRadius(draftDesign.borderRadiusPx) ?? 12;

    return `
      #design-studio-preview-box {
        font-family: "${ff}", system-ui, sans-serif;
        font-size: ${isEyebrow ? 15 : fs}px;
        font-weight: ${fw};
        text-align: ${ta};
        ${!isEyebrow && tc ? `color: ${tc};` : ''}
        ${isEyebrow ? 'background-color: #0B1120; color: #FFFFFF;' : bg ? `background-color: ${bg};` : ''}
        border-radius: ${rad}px;
      }
      #design-studio-preview-box .preview-eyebrow {
        font-family: "${ff}", system-ui, sans-serif;
        font-size: ${isEyebrow ? fs : 16}px;
        font-weight: ${isEyebrow ? fw : '800'};
        font-style: ${fst};
        text-transform: ${tt};
        text-align: ${ta};
        line-height: 1.25;
        color: ${isEyebrow ? tc : '#FBBF24'};
        ${isEyebrow && sanitizeHexColor(seg.backgroundColor) ? `background-color: ${sanitizeHexColor(seg.backgroundColor)}; padding: 0.35rem 0.75rem; border-radius: 0.5rem; display: inline-block;` : ''}
      }
      #design-studio-preview-box .preview-heading {
        font-family: "${ff}", system-ui, sans-serif;
        ${!isEyebrow && hfs ? `font-size: ${hfs}px; line-height: 1.15;` : ''}
        font-weight: ${headingFw};
        font-style: ${fst};
        text-transform: ${isEyebrow ? 'none' : tt};
        text-align: ${ta};
        ${!isEyebrow && hc ? `color: ${hc};` : ''}
      }
      #design-studio-preview-box .preview-body {
        font-size: ${isEyebrow ? 14 : fs}px;
        font-style: ${isEyebrow ? 'normal' : fst};
        ${!isEyebrow && tc ? `color: ${tc};` : ''}
      }
      #design-studio-preview-box .preview-btn {
        background-color: ${accent};
        border-radius: ${Math.max(4, Math.min(20, rad))}px;
      }
      #design-studio-preview-box .preview-card {
        border-radius: ${rad}px;
      }
    `;
  }, [draftDesign, selectedSegment]);

  return (
    <AdminShell title="Design, Typography & Number Formatting">
      <SafeStyleTag id="admin-design-studio-preview" css={previewCss} />
      <div className="space-y-6">
        {/* Top Action Bar */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#1D4ED8]" />
              <h2 className="text-base font-bold text-[#0B1F3A] dark:text-white font-display">
                Centralized Visual &amp; Number Control Studio
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Customize fonts, colors, weights, alignment, and smart alphanumeric numbers across the entire website with instant live preview before publishing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isSuperAdmin && (
              <Link
                to="/admin/design/showcase"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-amber-400/70 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-300 hover:bg-amber-100/80 dark:hover:bg-amber-950/50 transition-colors whitespace-nowrap shrink-0"
              >
                Showcase &amp; Image Manager
              </Link>
            )}
            {(activeTab === 'design' || activeTab === 'numbers') && (
              <>
                <button
                  type="button"
                  onClick={handlePreviewOnLiveSite}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-[#1D4ED8] text-[#1D4ED8] dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Preview on Live Website
                  <ExternalLink className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={handleResetAllDesign}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Defaults
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handlePublish}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] disabled:opacity-60 transition-colors"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Publishing...' : 'Publish Changes'}
                </button>
              </>
            )}
          </div>
        </div>

        {notice && (
          <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs font-medium text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-2">
            <span>{notice}</span>
            <Check className="w-4 h-4 shrink-0" />
          </div>
        )}

        {/* Mode Switch Tabs */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('design')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors ${
              activeTab === 'design'
                ? 'bg-[#0B1F3A] text-white shadow-xs'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Palette className="w-4 h-4" />
            Global &amp; Section Design Control
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('numbers')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors ${
              activeTab === 'numbers'
                ? 'bg-[#0B1F3A] text-white shadow-xs'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Hash className="w-4 h-4" />
            Dynamic Number Formatting (1K / 10K / 1M)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('header')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors ${
              activeTab === 'header'
                ? 'bg-[#0B1F3A] text-white shadow-xs'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <PanelTop className="w-4 h-4" />
            Header &amp; Logo Size
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('banners')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors ${
              activeTab === 'banners'
                ? 'bg-[#0B1F3A] text-white shadow-xs'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <ImageIcon className="w-4 h-4" />
            Page Hero Banners
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('popup')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors ${
              activeTab === 'popup'
                ? 'bg-[#0B1F3A] text-white shadow-xs'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Eye className="w-4 h-4" />
            Course Details Popup
          </button>
        </div>

        {activeTab === 'header' && (
          <div className="space-y-6">
            <HeaderBrandEditor />
            <HeaderNavEditor />
          </div>
        )}
        {activeTab === 'banners' && <PageHeroManagerEditor />}
        {activeTab === 'popup' && <CoursePopupSettingsEditor />}

        {(activeTab === 'design' || activeTab === 'numbers') && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Editor Panel */}
          <div className="xl:col-span-7 space-y-6">
            {activeTab === 'design' ? (
              <>
                {/* Global Styling Tokens */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#0B1F3A] dark:text-white font-display">
                      Global Theme Accent &amp; Card Geometry
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <label className="space-y-1.5">
                      <span className="font-semibold text-slate-700 dark:text-slate-300 block">
                        Primary Accent Color
                      </span>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={sanitizeHexColor(draftDesign.accentColor) || '#1D4ED8'}
                          onChange={(e) => updateGlobalDesign({ accentColor: e.target.value })}
                          className="h-9 w-12 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent"
                        />
                        <input
                          type="text"
                          value={draftDesign.accentColor || '#1D4ED8'}
                          onChange={(e) => updateGlobalDesign({ accentColor: e.target.value })}
                          placeholder="#1D4ED8"
                          className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                        />
                      </div>
                    </label>

                    <label className="space-y-1.5">
                      <span className="font-semibold text-slate-700 dark:text-slate-300 block">
                        Card &amp; Button Border Radius ({draftDesign.borderRadiusPx ?? 12}px)
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={28}
                        value={draftDesign.borderRadiusPx ?? 12}
                        onChange={(e) =>
                          updateGlobalDesign({ borderRadiusPx: Number(e.target.value) })
                        }
                        className="w-full accent-[#1D4ED8] mt-2"
                      />
                    </label>
                  </div>
                </div>

                {/* Per-Section & Global Selector */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-[#0B1F3A] dark:text-white font-display flex items-center gap-1.5">
                        <Type className="w-4 h-4 text-[#1D4ED8]" />
                        Website Segment Typography &amp; Colors
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {SEGMENT_META.find((s) => s.key === selectedSegment)?.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleResetSegment}
                      className="text-xs font-semibold text-slate-500 hover:text-red-600 self-start sm:self-auto"
                    >
                      Clear Segment Overrides
                    </button>
                  </div>

                  {/* Segment Pills */}
                  <div className="flex flex-wrap gap-1.5">
                    {SEGMENT_META.map((seg) => {
                      const hasOverrides = Boolean(
                        draftDesign.segments[seg.key] &&
                          Object.values(draftDesign.segments[seg.key] || {}).some(
                            (v) => v !== undefined && v !== ''
                          )
                      );
                      return (
                        <button
                          key={seg.key}
                          type="button"
                          onClick={() => setSelectedSegment(seg.key)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                            selectedSegment === seg.key
                              ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                              : hasOverrides
                              ? 'bg-blue-50 dark:bg-blue-950/30 text-[#1D4ED8] dark:text-blue-300 border-blue-200 dark:border-blue-800'
                              : 'bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {seg.label}
                          {hasOverrides ? ' •' : ''}
                        </button>
                      );
                    })}
                  </div>

                  {/* Controls Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
                    <label className="space-y-1.5">
                      <span className="font-semibold text-slate-700 dark:text-slate-300 block">
                        Font Family
                      </span>
                      <select
                        value={activeSegmentStyle.fontFamily || ''}
                        onChange={(e) => updateSegmentStyle({ fontFamily: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      >
                        <option value="">Theme Default</option>
                        {ALLOWED_DESIGN_FONTS.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="space-y-1.5">
                      <span className="font-semibold text-slate-700 dark:text-slate-300 block">
                        Font Weight
                      </span>
                      <select
                        value={activeSegmentStyle.fontWeight || ''}
                        onChange={(e) =>
                          updateSegmentStyle({
                            fontWeight: e.target.value as SectionDesignStyle['fontWeight'],
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      >
                        {WEIGHT_OPTIONS.map((w) => (
                          <option key={w.value || 'def'} value={w.value}>
                            {w.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="space-y-1.5">
                      <span className="font-semibold text-slate-700 dark:text-slate-300 block">
                        Font Style
                      </span>
                      <select
                        value={activeSegmentStyle.fontStyle || ''}
                        onChange={(e) =>
                          updateSegmentStyle({
                            fontStyle: e.target.value as SectionDesignStyle['fontStyle'],
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      >
                        {FONT_STYLE_OPTIONS.map((opt) => (
                          <option key={opt.value || 'def-style'} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="space-y-1.5">
                      <span className="font-semibold text-slate-700 dark:text-slate-300 block">
                        Text Case / Transform
                      </span>
                      <select
                        value={activeSegmentStyle.textTransform || ''}
                        onChange={(e) =>
                          updateSegmentStyle({
                            textTransform: e.target.value as SectionDesignStyle['textTransform'],
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      >
                        {TEXT_TRANSFORM_OPTIONS.map((opt) => (
                          <option key={opt.value || 'def-case'} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    {selectedSegment !== 'heroEyebrow' && (
                      <div className="space-y-2 sm:col-span-2 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200/80 dark:border-slate-800">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            Heading / Title Font Size ({activeSegmentStyle.headingFontSizePx ? `${activeSegmentStyle.headingFontSizePx}px` : 'Default'})
                          </span>
                          <div className="flex flex-wrap items-center gap-1">
                            {[
                              { label: 'XS', val: 18 },
                              { label: 'Small', val: 24 },
                              { label: 'Medium', val: 34 },
                              { label: 'Large', val: 48 },
                              { label: 'XL', val: 60 },
                            ].map((preset) => (
                              <button
                                key={preset.label}
                                type="button"
                                onClick={() => updateSegmentStyle({ headingFontSizePx: preset.val })}
                                className={`px-2 py-0.5 rounded border text-[11px] font-semibold transition-colors ${
                                  activeSegmentStyle.headingFontSizePx === preset.val
                                    ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#1D4ED8]'
                                }`}
                              >
                                {preset.label}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => updateSegmentStyle({ headingFontSizePx: undefined })}
                              className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${
                                !activeSegmentStyle.headingFontSizePx
                                  ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                                  : 'border-slate-200 dark:border-slate-700 text-slate-500'
                              }`}
                            >
                              Auto
                            </button>
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <input
                            type="range"
                            aria-label="Heading font size slider"
                            min={selectedSegment === 'global' ? 16 : 12}
                            max={selectedSegment === 'global' ? 64 : 76}
                            value={activeSegmentStyle.headingFontSizePx || 32}
                            onChange={(e) =>
                              updateSegmentStyle({ headingFontSizePx: Number(e.target.value) })
                            }
                            className="flex-1 accent-[#1D4ED8]"
                          />
                          <div className="flex items-center gap-1 shrink-0">
                            <input
                              type="number"
                              aria-label="Heading font size in pixels"
                              min={selectedSegment === 'global' ? 16 : 12}
                              max={selectedSegment === 'global' ? 64 : 76}
                              value={activeSegmentStyle.headingFontSizePx ?? ''}
                              placeholder="Auto"
                              onChange={(e) => {
                                const raw = e.target.value;
                                if (!raw) {
                                  updateSegmentStyle({ headingFontSizePx: undefined });
                                  return;
                                }
                                const num = Number(raw);
                                if (Number.isFinite(num)) {
                                  updateSegmentStyle({ headingFontSizePx: num });
                                }
                              }}
                              className="w-16 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-center"
                            />
                            <span className="text-[11px] text-slate-500">px</span>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="space-y-2 sm:col-span-2 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200/80 dark:border-slate-800">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          {selectedSegment === 'heroEyebrow'
                            ? `Brand Tagline Font Size (${activeSegmentStyle.fontSizePx ? `${activeSegmentStyle.fontSizePx}px` : 'Default (20px desktop)'})`
                            : `Body / Text Font Size (${activeSegmentStyle.fontSizePx ? `${activeSegmentStyle.fontSizePx}px` : 'Default'})`}
                        </span>
                        <div className="flex flex-wrap items-center gap-1">
                          {(selectedSegment === 'heroEyebrow'
                            ? [
                                { label: 'SM', val: 14 },
                                { label: 'MD', val: 18 },
                                { label: 'LG', val: 22 },
                                { label: 'XL', val: 28 },
                                { label: '2XL', val: 36 },
                              ]
                            : [
                                { label: 'XS', val: 11 },
                                { label: 'Small', val: 13 },
                                { label: 'Normal', val: 16 },
                                { label: 'Large', val: 20 },
                                { label: 'XL', val: 26 },
                              ]
                          ).map((preset) => (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() => updateSegmentStyle({ fontSizePx: preset.val })}
                              className={`px-2 py-0.5 rounded border text-[11px] font-semibold transition-colors ${
                                activeSegmentStyle.fontSizePx === preset.val
                                  ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#1D4ED8]'
                              }`}
                            >
                              {preset.label}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => updateSegmentStyle({ fontSizePx: undefined })}
                            className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${
                              !activeSegmentStyle.fontSizePx
                                ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                                : 'border-slate-200 dark:border-slate-700 text-slate-500'
                            }`}
                          >
                            Auto
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <input
                          type="range"
                          aria-label="Font size slider"
                          min={selectedSegment === 'global' ? 11 : 10}
                          max={
                            selectedSegment === 'global'
                              ? 28
                              : selectedSegment === 'heroEyebrow'
                              ? 64
                              : 48
                          }
                          value={
                            activeSegmentStyle.fontSizePx ||
                            (selectedSegment === 'heroEyebrow' ? 20 : 16)
                          }
                          onChange={(e) =>
                            updateSegmentStyle({ fontSizePx: Number(e.target.value) })
                          }
                          className="flex-1 accent-[#1D4ED8]"
                        />
                        <div className="flex items-center gap-1 shrink-0">
                          <input
                            type="number"
                            aria-label="Font size in pixels"
                            min={selectedSegment === 'global' ? 11 : 10}
                            max={
                              selectedSegment === 'global'
                                ? 28
                                : selectedSegment === 'heroEyebrow'
                                ? 64
                                : 48
                            }
                            value={activeSegmentStyle.fontSizePx ?? ''}
                            placeholder="Auto"
                            onChange={(e) => {
                              const raw = e.target.value;
                              if (!raw) {
                                updateSegmentStyle({ fontSizePx: undefined });
                                return;
                              }
                              const num = Number(raw);
                              if (Number.isFinite(num)) {
                                updateSegmentStyle({ fontSizePx: num });
                              }
                            }}
                            className="w-16 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-center"
                          />
                          <span className="text-[11px] text-slate-500">px</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5 sm:col-span-2">
                      <span className="font-semibold text-slate-700 dark:text-slate-300 block">
                        Text Alignment
                      </span>
                      <div className="grid grid-cols-5 gap-1">
                        <button
                          type="button"
                          onClick={() => updateSegmentStyle({ textAlign: '' })}
                          className={`py-2 rounded-lg border text-[11px] font-semibold ${
                            !activeSegmentStyle.textAlign
                              ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          Auto
                        </button>
                        {(
                          [
                            { v: 'left', icon: AlignLeft, label: 'Left' },
                            { v: 'center', icon: AlignCenter, label: 'Center' },
                            { v: 'right', icon: AlignRight, label: 'Right' },
                            { v: 'justify', icon: AlignJustify, label: 'Justify' },
                          ] as const
                        ).map((item) => {
                          const Icon = item.icon;
                          const active = activeSegmentStyle.textAlign === item.v;
                          return (
                            <button
                              key={item.v}
                              type="button"
                              title={item.label}
                              aria-label={`Align ${item.label}`}
                              onClick={() => updateSegmentStyle({ textAlign: item.v })}
                              className={`py-2 rounded-lg border flex items-center justify-center ${
                                active
                                  ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {selectedSegment !== 'heroEyebrow' && (
                      <div className="space-y-1.5">
                        <span className="font-semibold text-slate-700 dark:text-slate-300 block">
                          Heading / Title Color
                        </span>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            aria-label="Heading color picker"
                            value={sanitizeHexColor(activeSegmentStyle.headingColor) || '#0B1F3A'}
                            onChange={(e) => updateSegmentStyle({ headingColor: e.target.value })}
                            className="h-9 w-12 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent"
                          />
                          <input
                            type="text"
                            aria-label="Heading color hex"
                            value={activeSegmentStyle.headingColor || ''}
                            onChange={(e) => updateSegmentStyle({ headingColor: e.target.value })}
                            placeholder="Same as font color"
                            className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                          />
                          {activeSegmentStyle.headingColor && (
                            <button
                              type="button"
                              onClick={() => updateSegmentStyle({ headingColor: '' })}
                              className="px-2 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px]"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    <div className={`space-y-1.5 ${selectedSegment === 'heroEyebrow' ? 'sm:col-span-2' : ''}`}>
                      <span className="font-semibold text-slate-700 dark:text-slate-300 block">
                        {selectedSegment === 'heroEyebrow' ? 'Brand Tagline Text Color' : 'Body / Font Color'}
                      </span>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          aria-label="Body font color picker"
                          value={
                            sanitizeHexColor(activeSegmentStyle.textColor) ||
                            (selectedSegment === 'heroEyebrow' ? '#FBBF24' : '#0B1F3A')
                          }
                          onChange={(e) => updateSegmentStyle({ textColor: e.target.value })}
                          className="h-9 w-12 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent"
                        />
                        <input
                          type="text"
                          aria-label="Body font color hex"
                          value={activeSegmentStyle.textColor || ''}
                          onChange={(e) => updateSegmentStyle({ textColor: e.target.value })}
                          placeholder={
                            selectedSegment === 'heroEyebrow'
                              ? 'Theme default (#FBBF24 Amber)'
                              : 'Theme default (#0B1F3A)'
                          }
                          className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                        />
                        {activeSegmentStyle.textColor && (
                          <button
                            type="button"
                            onClick={() => updateSegmentStyle({ textColor: '' })}
                            className="px-2 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px]"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5 sm:col-span-2">
                      <span className="font-semibold text-slate-700 dark:text-slate-300 block">
                        Section Background Color
                      </span>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          aria-label="Section background color picker"
                          value={
                            sanitizeHexColor(activeSegmentStyle.backgroundColor) || '#FFFFFF'
                          }
                          onChange={(e) =>
                            updateSegmentStyle({ backgroundColor: e.target.value })
                          }
                          className="h-9 w-12 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent"
                        />
                        <input
                          type="text"
                          aria-label="Section background color hex"
                          value={activeSegmentStyle.backgroundColor || ''}
                          onChange={(e) =>
                            updateSegmentStyle({ backgroundColor: e.target.value })
                          }
                          placeholder="Theme default"
                          className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                        />
                        {activeSegmentStyle.backgroundColor && (
                          <button
                            type="button"
                            onClick={() => updateSegmentStyle({ backgroundColor: '' })}
                            className="px-2 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px]"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              /* Dynamic Number Formatting Controls */
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5 text-xs">
                <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <h3 className="text-sm font-bold text-[#0B1F3A] dark:text-white font-display">
                      Smart Alphanumeric Number Formatting
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Automatically abbreviates large numbers (1,000 → 1K, 1,00,000 → 100K, 1,000,000 → 1M) across courses, prices, tutorials, statistics, and dashboards.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={draftNumberFormat.enabled}
                      onChange={(e) => updateNumberFormat({ enabled: e.target.checked })}
                      className="rounded accent-[#1D4ED8] w-4 h-4"
                    />
                    <span className="font-bold text-slate-900 dark:text-white">
                      {draftNumberFormat.enabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="space-y-1.5">
                    <span className="font-semibold text-slate-700 dark:text-slate-300 block">
                      Abbreviation Threshold
                    </span>
                    <select
                      value={draftNumberFormat.threshold}
                      onChange={(e) =>
                        updateNumberFormat({ threshold: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value={1000}>Start at 1,000 (1K)</option>
                      <option value={10000}>Start at 10,000 (10K)</option>
                      <option value={100000}>Start at 1,00,000 (100K)</option>
                      <option value={1000000}>Start at 1,000,000 (1M)</option>
                    </select>
                  </label>

                  <label className="space-y-1.5">
                    <span className="font-semibold text-slate-700 dark:text-slate-300 block">
                      Decimal Precision
                    </span>
                    <select
                      value={draftNumberFormat.decimals}
                      onChange={(e) =>
                        updateNumberFormat({ decimals: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value={0}>0 decimals (1K, 25K)</option>
                      <option value={1}>1 decimal (1.5K, 24.9K)</option>
                      <option value={2}>2 decimals (1.25K, 2.45M)</option>
                    </select>
                  </label>

                  <label className="flex items-center gap-2.5 p-3 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draftNumberFormat.trimTrailingZeros}
                      onChange={(e) =>
                        updateNumberFormat({ trimTrailingZeros: e.target.checked })
                      }
                      className="rounded accent-[#1D4ED8]"
                    />
                    <span>
                      <strong className="block text-slate-900 dark:text-white">
                        Trim Trailing Zeros
                      </strong>
                      <span className="text-[11px] text-slate-500">
                        Show 1K instead of 1.0K for round figures
                      </span>
                    </span>
                  </label>

                  <label className="flex items-center gap-2.5 p-3 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draftNumberFormat.uppercaseSuffix}
                      onChange={(e) =>
                        updateNumberFormat({ uppercaseSuffix: e.target.checked })
                      }
                      className="rounded accent-[#1D4ED8]"
                    />
                    <span>
                      <strong className="block text-slate-900 dark:text-white">
                        Uppercase Suffix (K / M / B)
                      </strong>
                      <span className="text-[11px] text-slate-500">
                        Uncheck for lowercase (1k, 1m, 1b)
                      </span>
                    </span>
                  </label>

                  <label className="flex items-center gap-2.5 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 cursor-not-allowed opacity-85">
                    <input
                      type="checkbox"
                      checked={false}
                      disabled
                      className="rounded accent-[#1D4ED8]"
                    />
                    <span>
                      <strong className="block text-slate-900 dark:text-white">
                        Course Pricing Format Locked to Exact (₹12,999)
                      </strong>
                      <span className="text-[11px] text-slate-500">
                        All course, bundle, tutorial &amp; checkout prices display full Indian comma format (e.g., ₹12,999)
                      </span>
                    </span>
                  </label>

                  <label className="flex items-center gap-2.5 p-3 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draftNumberFormat.applyToCounts}
                      onChange={(e) =>
                        updateNumberFormat({ applyToCounts: e.target.checked })
                      }
                      className="rounded accent-[#1D4ED8]"
                    />
                    <span>
                      <strong className="block text-slate-900 dark:text-white">
                        Apply to Views, Likes, Enrollments &amp; Stats
                      </strong>
                      <span className="text-[11px] text-slate-500">
                        Format student counts, tutorial views &amp; dashboard metrics
                      </span>
                    </span>
                  </label>
                </div>

                {/* Live Formatting Preview Matrix */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <p className="font-bold text-slate-900 dark:text-white">
                    Live Output Examples
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    {SAMPLE_NUMBERS.map((num) => (
                      <div
                        key={num}
                        className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1"
                      >
                        <p className="text-[10px] text-slate-500 tabular-nums">
                          {num.toLocaleString('en-IN')}
                        </p>
                        <p className="text-sm font-extrabold text-[#0B1F3A] dark:text-white tabular-nums">
                          {formatCompactNumber(num, { config: draftNumberFormat })}
                        </p>
                        <p className="text-[11px] font-semibold text-[#1D4ED8] dark:text-blue-400 tabular-nums">
                          {formatCompactCurrencyINR(num, { exact: true })}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Live Interactive Preview */}
          <div className="xl:col-span-5 space-y-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-[#0B1F3A] dark:text-white font-display">
                    Interactive Live Preview
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Previewing: <strong>{SEGMENT_META.find((s) => s.key === selectedSegment)?.label}</strong>
                  </p>
                </div>
                <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                  Live Draft
                </span>
              </div>

              <div
                id="design-studio-preview-box"
                className="p-5 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 space-y-4 transition-all"
              >
                <div className="space-y-2">
                  <p className="preview-eyebrow tracking-wider">
                    {settings.siteName} · A UNIT OF M.A.P. ENTERPRISES
                  </p>
                  <h4 className="preview-heading text-xl leading-snug">
                    Structured Learning &amp; Exam Preparation
                  </h4>
                  <p className="preview-body opacity-85 leading-relaxed">
                    Experience mentor-led courses, focused video tutorials, and verified credentials tailored for career readiness.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div className="preview-card p-2.5 bg-white/90 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                    <p className="text-base font-extrabold tabular-nums">
                      {formatCompactNumber(12500, { config: draftNumberFormat })}
                    </p>
                    <p className="text-[10px] opacity-70">Students</p>
                  </div>
                  <div className="preview-card p-2.5 bg-white/90 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                    <p className="text-base font-extrabold tabular-nums">
                      {formatCompactNumber(100000, { config: draftNumberFormat })}
                    </p>
                    <p className="text-[10px] opacity-70">Video Views</p>
                  </div>
                  <div className="preview-card p-2.5 bg-white/90 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                    <p className="text-base font-extrabold tabular-nums">
                      {formatCompactCurrencyINR(12999, { exact: true })}
                    </p>
                    <p className="text-[10px] opacity-70">Program Fee</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="preview-btn inline-flex items-center px-4 py-2 text-xs font-semibold text-white shadow-xs">
                    Explore Courses
                  </span>
                  <span className="preview-card inline-flex items-center px-3.5 py-2 text-xs font-semibold border border-slate-300 dark:border-slate-700">
                    {formatCompactNumber(4850, { config: draftNumberFormat })} Likes
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Tip: Click <strong>Preview on Live Website</strong> above to inspect your unpublished changes across the actual Homepage, Course Cards, Tutorials, and Footer before clicking <strong>Publish Changes</strong>.
              </p>
            </div>
          </div>
        </div>
        )}
      </div>
    </AdminShell>
  );
}

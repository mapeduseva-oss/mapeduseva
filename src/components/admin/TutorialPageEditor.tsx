import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  GraduationCap,
  Image as ImageIcon,
  Infinity as InfinityIcon,
  Layers,
  ListChecks,
  Maximize2,
  Palette,
  Plus,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  Wrench,
} from 'lucide-react';
import { formatINR } from '../../services/paymentService';
import { uploadCmsImageWithFallback } from '../../services/storageService';
import {
  ALL_SHARE_CHANNELS,
  DEFAULT_TUTORIAL_HERO_CONFIG,
  DEFAULT_TUTORIAL_PRICE_CARD_CONFIG,
  DEFAULT_TUTORIAL_SECTION_SETTINGS,
  DEFAULT_TUTORIAL_SHARE_CONFIG,
  hexToRgba,
  makeSimpleId,
  toHexInputColor,
} from '../../utils/tutorialDefaults';
import type {
  TutorialCustomSegment,
  TutorialCustomSegmentIcon,
  TutorialCustomSegmentItem,
  TutorialCustomSegmentStyle,
  TutorialHeroConfig,
  TutorialPriceCardConfig,
  TutorialPriceFeatureIcon,
  TutorialResource,
  TutorialSectionSettings,
  TutorialShareChannel,
  TutorialShareConfig,
} from '../../types/academy';

interface TutorialPageEditorProps {
  title: string;
  category: string;
  price: number;
  thumbnailUrl: string;
  tags: string[];
  onChangeTags: (tags: string[]) => void;
  keyPoints: string[];
  onChangeKeyPoints: (points: string[]) => void;
  prerequisites: string[];
  onChangePrerequisites: (items: string[]) => void;
  resources: TutorialResource[];
  onChangeResources: (resources: TutorialResource[]) => void;
  heroConfig: TutorialHeroConfig;
  onChangeHeroConfig: (cfg: TutorialHeroConfig) => void;
  priceCardConfig: TutorialPriceCardConfig;
  onChangePriceCardConfig: (cfg: TutorialPriceCardConfig) => void;
  shareConfig: TutorialShareConfig;
  onChangeShareConfig: (cfg: TutorialShareConfig) => void;
  sectionSettings: TutorialSectionSettings;
  onChangeSectionSettings: (cfg: TutorialSectionSettings) => void;
  customSegments: TutorialCustomSegment[];
  onChangeCustomSegments: (segments: TutorialCustomSegment[]) => void;
  onError: (msg: string | null) => void;
}

type EditorTab = 'hero' | 'price' | 'sections' | 'share' | 'custom';

const PRICE_FEATURE_ICONS: Array<{ value: TutorialPriceFeatureIcon; label: string }> = [
  { value: 'infinity', label: 'Infinity / Lifetime' },
  { value: 'award', label: 'Certificate / Award' },
  { value: 'smartphone', label: 'Mobile & Desktop' },
  { value: 'download', label: 'Downloadable' },
  { value: 'clock', label: 'Duration / Clock' },
  { value: 'check', label: 'Checkmark' },
  { value: 'shield', label: 'Shield / Verified' },
  { value: 'sparkles', label: 'Highlight / Star' },
];

const RESOURCE_TYPES: Array<{ value: TutorialResource['type']; label: string }> = [
  { value: 'documentation', label: 'Documentation (Blue Doc)' },
  { value: 'tool', label: 'Tool (Amber Wrench)' },
  { value: 'github', label: 'Code / GitHub' },
  { value: 'pdf', label: 'PDF Download' },
  { value: 'article', label: 'Article / Guide' },
  { value: 'template', label: 'Template' },
  { value: 'video', label: 'Video' },
  { value: 'link', label: 'External Link' },
];

const CUSTOM_ICON_OPTIONS: Array<{ value: TutorialCustomSegmentIcon; label: string }> = [
  { value: 'graduation', label: 'Graduation Cap' },
  { value: 'wrench', label: 'Toolbox / Wrench' },
  { value: 'book', label: 'Book / Notes' },
  { value: 'list', label: 'Checklist' },
  { value: 'layers', label: 'Layers / Modules' },
  { value: 'award', label: 'Award / Badge' },
  { value: 'tag', label: 'Tag' },
  { value: 'sparkles', label: 'Sparkles' },
  { value: 'share', label: 'Share' },
];

const CUSTOM_STYLE_OPTIONS: Array<{ value: TutorialCustomSegmentStyle; label: string }> = [
  { value: 'checklist', label: '2-Column Checklist (Green Check)' },
  { value: 'resources', label: 'Resource Rows (Icon + Subtitle + Link)' },
  { value: 'bullets', label: 'Chevron Bullet List' },
  { value: 'tags', label: 'Rounded Tag Pills' },
  { value: 'text', label: 'Text Paragraph Card' },
];

function PreviewFeatureIcon({ icon, color }: { icon: TutorialPriceFeatureIcon; color: string }) {
  const props = { className: 'w-3.5 h-3.5 shrink-0', style: { color } };
  switch (icon) {
    case 'award':
      return <Award {...props} />;
    case 'smartphone':
      return <Smartphone {...props} />;
    case 'download':
      return <Download {...props} />;
    case 'clock':
      return <Clock {...props} />;
    case 'check':
      return <CheckCircle2 {...props} />;
    case 'shield':
      return <ShieldCheck {...props} />;
    case 'sparkles':
      return <Sparkles {...props} />;
    default:
      return <InfinityIcon {...props} />;
  }
}

function ColorInput({
  label,
  value,
  fallback,
  onChange,
}: {
  label: string;
  value?: string;
  fallback: string;
  onChange: (next: string) => void;
}) {
  const hex = toHexInputColor(value, fallback);
  return (
    <div className="space-y-1">
      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
        {label}
      </label>
      <div className="flex items-center gap-1.5">
        <input
          type="color"
          value={hex}
          onChange={(e) => onChange(e.target.value)}
          className="w-8 h-8 rounded border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent p-0.5"
        />
        <input
          type="text"
          value={value ?? fallback}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 min-w-0 px-2 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
        />
      </div>
    </div>
  );
}

export function TutorialPageEditor({
  title,
  category,
  price,
  thumbnailUrl,
  tags,
  onChangeTags,
  keyPoints,
  onChangeKeyPoints,
  prerequisites,
  onChangePrerequisites,
  resources,
  onChangeResources,
  heroConfig,
  onChangeHeroConfig,
  priceCardConfig,
  onChangePriceCardConfig,
  shareConfig,
  onChangeShareConfig,
  sectionSettings,
  onChangeSectionSettings,
  customSegments,
  onChangeCustomSegments,
  onError,
}: TutorialPageEditorProps) {
  const [activeTab, setActiveTab] = useState<EditorTab>('hero');
  const [uploadingHero, setUploadingHero] = useState(false);
  const [newTagInput, setNewTagInput] = useState('');
  const [newLearnInput, setNewLearnInput] = useState('');
  const [newPrereqInput, setNewPrereqInput] = useState('');

  const h = { ...DEFAULT_TUTORIAL_HERO_CONFIG, ...heroConfig };
  const p = {
    ...DEFAULT_TUTORIAL_PRICE_CARD_CONFIG,
    ...priceCardConfig,
    features:
      Array.isArray(priceCardConfig.features)
        ? priceCardConfig.features
        : DEFAULT_TUTORIAL_PRICE_CARD_CONFIG.features,
  };
  const s = {
    ...DEFAULT_TUTORIAL_SHARE_CONFIG,
    ...shareConfig,
    channels:
      Array.isArray(shareConfig.channels)
        ? shareConfig.channels
        : DEFAULT_TUTORIAL_SHARE_CONFIG.channels,
  };
  const sec = { ...DEFAULT_TUTORIAL_SECTION_SETTINGS, ...sectionSettings };

  const patchHero = (partial: Partial<TutorialHeroConfig>) =>
    onChangeHeroConfig({ ...h, ...partial });
  const patchPrice = (partial: Partial<TutorialPriceCardConfig>) =>
    onChangePriceCardConfig({ ...p, ...partial });
  const patchShare = (partial: Partial<TutorialShareConfig>) =>
    onChangeShareConfig({ ...s, ...partial });
  const patchSec = (partial: Partial<TutorialSectionSettings>) =>
    onChangeSectionSettings({ ...sec, ...partial });

  const moveItem = <T,>(arr: T[], idx: number, dir: -1 | 1): T[] => {
    const next = [...arr];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return arr;
    const tmp = next[idx];
    next[idx] = next[target];
    next[target] = tmp;
    return next;
  };

  const addTag = () => {
    const clean = newTagInput.trim();
    if (!clean) return;
    if (!tags.includes(clean)) onChangeTags([...tags, clean]);
    setNewTagInput('');
  };

  const addLearnPoint = () => {
    const clean = newLearnInput.trim();
    if (!clean) return;
    onChangeKeyPoints([...keyPoints, clean]);
    setNewLearnInput('');
  };

  const addPrereq = () => {
    const clean = newPrereqInput.trim();
    if (!clean) return;
    onChangePrerequisites([...prerequisites, clean]);
    setNewPrereqInput('');
  };

  const addResource = () => {
    onChangeResources([
      ...resources,
      { title: '', type: 'documentation', subtitle: 'Documentation', url: '' },
    ]);
  };

  const toggleShareChannel = (channel: TutorialShareChannel) => {
    const exists = s.channels.includes(channel);
    const next = exists
      ? s.channels.filter((c) => c !== channel)
      : [...s.channels, channel];
    patchShare({ channels: next });
  };

  const addCustomSegment = () => {
    onChangeCustomSegments([
      ...customSegments,
      {
        id: makeSimpleId('seg'),
        title: 'New Custom Segment',
        icon: 'layers',
        placement: 'left',
        style: 'checklist',
        enabled: true,
        body: '',
        items: [
          {
            id: makeSimpleId('item'),
            title: 'Option 1',
            subtitle: '',
            url: '',
            iconType: 'check',
          },
        ],
      },
    ]);
  };

  const updateSegment = (idx: number, patch: Partial<TutorialCustomSegment>) => {
    const next = [...customSegments];
    next[idx] = { ...next[idx], ...patch };
    onChangeCustomSegments(next);
  };

  const updateSegmentItem = (
    segIdx: number,
    itemIdx: number,
    patch: Partial<TutorialCustomSegmentItem>
  ) => {
    const next = [...customSegments];
    const items = [...(next[segIdx].items || [])];
    items[itemIdx] = { ...items[itemIdx], ...patch };
    next[segIdx] = { ...next[segIdx], items };
    onChangeCustomSegments(next);
  };

  const tabs: Array<{ id: EditorTab; label: string; icon: React.ReactNode }> = [
    { id: 'hero', label: 'Hero & Style', icon: <Palette className="w-3.5 h-3.5" /> },
    { id: 'price', label: 'Price Card', icon: <CreditCard className="w-3.5 h-3.5" /> },
    { id: 'sections', label: 'Built-in Segments', icon: <GraduationCap className="w-3.5 h-3.5" /> },
    { id: 'share', label: 'Share & Tags', icon: <Share2 className="w-3.5 h-3.5" /> },
    {
      id: 'custom',
      label: `Custom Segments (${customSegments.length})`,
      icon: <Layers className="w-3.5 h-3.5" />,
    },
  ];

  const heroPreviewImg = h.backgroundImageUrl || thumbnailUrl;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 overflow-hidden">
      {/* Header & Tabs */}
      <div className="px-4 pt-3 pb-0 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-xs font-bold text-[#0B1F3A] dark:text-white font-display">
              Dynamic Tutorial Page Designer &amp; Segment Builder
            </h4>
            <p className="text-[11px] text-slate-500">
              Customize Hero Banner background/font/colors, Price Card, What You&apos;ll Learn, Resources &amp; Tools, Tags, Share buttons, and add/delete custom segments.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-t-lg text-[11px] font-semibold border border-b-0 transition-colors ${
                activeTab === tab.id
                  ? 'bg-slate-50 dark:bg-slate-950 text-[#1D4ED8] dark:text-blue-400 border-slate-200 dark:border-slate-700 -mb-px'
                  : 'bg-transparent text-slate-600 dark:text-slate-400 border-transparent hover:text-[#0B1F3A] dark:hover:text-white'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* TAB 1: HERO BANNER & TYPOGRAPHY (Image 6) */}
        {activeTab === 'hero' && (
          <div className="space-y-4">
            {/* Live Mini Hero Preview */}
            {(() => {
              const previewMaxWidth =
                h.bannerMaxWidthPx > 0 ? `${Math.min(100, Math.round((h.bannerMaxWidthPx / 1440) * 100))}%` : '100%';
              const previewAspect =
                h.bannerAspectRatio && h.bannerAspectRatio !== 'auto'
                  ? h.bannerAspectRatio.replace('/', ' / ')
                  : undefined;
              const previewMinHeight = previewAspect
                ? undefined
                : `${Math.max(120, Math.min(340, Math.round(h.bannerHeightPx * 0.56)))}px`;
              const justifyClass =
                h.contentVerticalAlign === 'top'
                  ? 'justify-start'
                  : h.contentVerticalAlign === 'center'
                  ? 'justify-center'
                  : 'justify-end';
              const fitClass =
                h.backgroundImageFit === 'contain'
                  ? 'object-contain'
                  : h.backgroundImageFit === 'auto'
                  ? 'object-scale-down'
                  : 'object-cover';
              return (
                <div className="w-full flex justify-center">
                  <div
                    className={`relative w-full overflow-hidden border border-slate-300/60 dark:border-slate-700 flex flex-col ${justifyClass} transition-all duration-200`}
                    style={{
                      backgroundColor: h.backgroundColor,
                      maxWidth: previewMaxWidth,
                      minHeight: previewMinHeight,
                      aspectRatio: previewAspect,
                      borderRadius: `${h.bannerBorderRadiusPx > 0 ? Math.min(28, h.bannerBorderRadiusPx) : 12}px`,
                      paddingLeft: '20px',
                      paddingRight: '20px',
                      paddingTop: `${Math.max(16, Math.round(h.bannerPaddingY * 0.5))}px`,
                      paddingBottom: `${Math.max(16, Math.round(h.bannerPaddingY * 0.5))}px`,
                    }}
                  >
                    {heroPreviewImg && (
                      <img
                        src={heroPreviewImg}
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        className={`absolute inset-0 w-full h-full ${fitClass}`}
                        style={{ objectPosition: h.backgroundImagePosition || 'center center' }}
                      />
                    )}
                    <div
                      className="absolute inset-0"
                      style={{
                        background: `linear-gradient(to top, ${hexToRgba(h.overlayColor, Math.min(98, h.overlayOpacity + 15))}, ${hexToRgba(h.overlayColor, h.overlayOpacity)})`,
                      }}
                    />
                    <div className="relative space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {h.showBackButton && (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-white/15 border border-white/25 text-white">
                            ← {h.backButtonLabel || 'Back'}
                          </span>
                        )}
                        <span
                          className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider"
                          style={{
                            backgroundColor: h.categoryBadgeBg,
                            color: h.categoryBadgeColor,
                          }}
                        >
                          {category || 'Category'}
                        </span>
                      </div>
                      <p
                        className="font-extrabold font-display leading-tight"
                        style={{
                          color: h.titleColor,
                          fontSize: `${Math.min(34, Math.max(18, Math.round(h.titleFontSizePx * 0.72)))}px`,
                        }}
                      >
                        {title || 'Tutorial Title Preview'}
                      </p>
                      {h.showTagsInHero && tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {tags.slice(0, 4).map((t) => (
                            <span
                              key={t}
                              className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold border"
                              style={{
                                backgroundColor: h.tagBg,
                                color: h.tagColor,
                                borderColor: h.tagBorderColor,
                              }}
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Background Image Controls */}
            <div className="p-3.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-bold flex items-center gap-1.5 text-[#0B1F3A] dark:text-white">
                  <ImageIcon className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  Hero Banner Background Image
                </label>
                {h.backgroundImageUrl && (
                  <button
                    type="button"
                    onClick={() => patchHero({ backgroundImageUrl: '' })}
                    className="text-[11px] font-semibold text-rose-600 hover:underline"
                  >
                    Remove (Use Thumbnail)
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={h.backgroundImageUrl}
                  onChange={(e) => patchHero({ backgroundImageUrl: e.target.value })}
                  placeholder="Paste image URL or leave blank to use tutorial thumbnail"
                  className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                />
                <label className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer inline-flex items-center gap-1.5 font-semibold hover:border-[#1D4ED8]">
                  <Upload className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  {uploadingHero ? 'Uploading...' : 'Upload Background'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploadingHero}
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setUploadingHero(true);
                      onError(null);
                      try {
                        const { url } = await uploadCmsImageWithFallback(
                          'public/tutorials',
                          f,
                          undefined,
                          { maxWidth: 1600, maxHeight: 720, maxChars: 240_000 }
                        );
                        patchHero({ backgroundImageUrl: url });
                      } catch (err) {
                        onError(
                          err instanceof Error
                            ? err.message
                            : 'Unable to upload hero background image.'
                        );
                      } finally {
                        setUploadingHero(false);
                        e.target.value = '';
                      }
                    }}
                  />
                </label>
              </div>
              <p className="text-[11px] text-slate-500 tabular-nums">
                {(() => {
                  const recW = h.bannerMaxWidthPx > 0 ? Math.min(2000, Math.round(h.bannerMaxWidthPx * 1.25)) : 1600;
                  const ratioMap: Record<string, number> = {
                    '21/9': 21 / 9,
                    '3/1': 3,
                    '8/3': 8 / 3,
                    '16/6': 16 / 6,
                    '16/9': 16 / 9,
                    '4/3': 4 / 3,
                  };
                  const recH =
                    h.bannerAspectRatio && ratioMap[h.bannerAspectRatio]
                      ? Math.round(recW / ratioMap[h.bannerAspectRatio])
                      : Math.max(360, Math.round(h.bannerHeightPx * 1.67));
                  return (
                    <>
                      Recommended: <strong>{recW} × {recH} px</strong>
                      {h.bannerAspectRatio && h.bannerAspectRatio !== 'auto'
                        ? ` (${h.bannerAspectRatio.replace('/', ':')} ratio)`
                        : ' (wide banner)'}{' '}
                      · JPG, PNG, WEBP up to 20 MB
                    </>
                  );
                })()}
              </p>
            </div>

            {/* Hero Banner Box Size & Image Framing Controls */}
            <div className="p-3.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-[11px] font-bold flex items-center gap-1.5 text-[#0B1F3A] dark:text-white">
                  <Maximize2 className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  Hero Banner Box Size &amp; Image Framing
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { label: 'Compact', height: 240, maxW: 0, ratio: 'auto', padY: 32, radius: 0 },
                      { label: 'Standard', height: 360, maxW: 0, ratio: 'auto', padY: 56, radius: 0 },
                      { label: 'Tall', height: 480, maxW: 0, ratio: 'auto', padY: 72, radius: 0 },
                      { label: 'Boxed 16:9', height: 400, maxW: 1280, ratio: '16/9', padY: 48, radius: 20 },
                    ] as const
                  ).map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        patchHero({
                          bannerHeightPx: preset.height,
                          bannerMaxWidthPx: preset.maxW,
                          bannerAspectRatio: preset.ratio,
                          bannerPaddingY: preset.padY,
                          bannerBorderRadiusPx: preset.radius,
                        })
                      }
                      className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <label className="font-semibold text-slate-600 dark:text-slate-300">
                      Box Height (px)
                    </label>
                    <input
                      type="number"
                      min={180}
                      max={760}
                      step={10}
                      value={h.bannerHeightPx}
                      disabled={h.bannerAspectRatio !== 'auto'}
                      onChange={(e) => {
                        const v = Math.round(Number(e.target.value));
                        if (Number.isFinite(v)) {
                          patchHero({ bannerHeightPx: Math.min(760, Math.max(180, v)) });
                        }
                      }}
                      className="w-16 px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11px] font-semibold text-right tabular-nums disabled:opacity-50"
                    />
                  </div>
                  <input
                    type="range"
                    min={180}
                    max={760}
                    step={10}
                    disabled={h.bannerAspectRatio !== 'auto'}
                    value={h.bannerHeightPx}
                    onChange={(e) => patchHero({ bannerHeightPx: Number(e.target.value) })}
                    className="w-full accent-[#1D4ED8] disabled:opacity-40"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Box Aspect Ratio
                  </label>
                  <select
                    value={h.bannerAspectRatio}
                    onChange={(e) =>
                      patchHero({
                        bannerAspectRatio: e.target.value as TutorialHeroConfig['bannerAspectRatio'],
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  >
                    <option value="auto">Auto (Use Height)</option>
                    <option value="3/1">3:1 (Slim Wide)</option>
                    <option value="8/3">8:3 (Hero Banner)</option>
                    <option value="16/6">16:6 (Wide)</option>
                    <option value="21/9">21:9 (Ultrawide)</option>
                    <option value="16/9">16:9 (Widescreen)</option>
                    <option value="4/3">4:3 (Tall Box)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Box Max Width
                  </label>
                  <select
                    value={h.bannerMaxWidthPx}
                    onChange={(e) => patchHero({ bannerMaxWidthPx: Number(e.target.value) })}
                    className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  >
                    <option value={0}>Full Width (100%)</option>
                    <option value={1440}>1440 px (Wide Box)</option>
                    <option value={1280}>1280 px (Standard Box)</option>
                    <option value={1152}>1152 px (Medium Box)</option>
                    <option value={1024}>1024 px (Compact Box)</option>
                    <option value={896}>896 px (Narrow Box)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <label className="font-semibold text-slate-600 dark:text-slate-300">
                      Corner Radius
                    </label>
                    <span className="font-bold tabular-nums">{h.bannerBorderRadiusPx}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={40}
                    step={2}
                    value={h.bannerBorderRadiusPx}
                    onChange={(e) => patchHero({ bannerBorderRadiusPx: Number(e.target.value) })}
                    className="w-full accent-[#1D4ED8]"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <label className="font-semibold text-slate-600 dark:text-slate-300">
                      Vertical Padding
                    </label>
                    <span className="font-bold tabular-nums">{h.bannerPaddingY}px</span>
                  </div>
                  <input
                    type="range"
                    min={16}
                    max={140}
                    step={4}
                    value={h.bannerPaddingY}
                    onChange={(e) => patchHero({ bannerPaddingY: Number(e.target.value) })}
                    className="w-full accent-[#1D4ED8]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Image Fit Mode
                  </label>
                  <select
                    value={h.backgroundImageFit}
                    onChange={(e) =>
                      patchHero({
                        backgroundImageFit: e.target.value as TutorialHeroConfig['backgroundImageFit'],
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  >
                    <option value="cover">Cover (Fill Box)</option>
                    <option value="contain">Contain (Full Image)</option>
                    <option value="auto">Auto (Natural)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Image Position
                  </label>
                  <select
                    value={h.backgroundImagePosition}
                    onChange={(e) => patchHero({ backgroundImagePosition: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  >
                    <option value="center center">Center</option>
                    <option value="center top">Top Center</option>
                    <option value="center bottom">Bottom Center</option>
                    <option value="left center">Left Center</option>
                    <option value="right center">Right Center</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Text Vertical Align
                  </label>
                  <select
                    value={h.contentVerticalAlign}
                    onChange={(e) =>
                      patchHero({
                        contentVerticalAlign: e.target.value as TutorialHeroConfig['contentVerticalAlign'],
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  >
                    <option value="bottom">Bottom</option>
                    <option value="center">Center</option>
                    <option value="top">Top</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Sliders & Colors */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Title Font Size: <strong>{h.titleFontSizePx}px</strong>
                </label>
                <input
                  type="range"
                  min={20}
                  max={60}
                  step={1}
                  value={h.titleFontSizePx}
                  onChange={(e) => patchHero({ titleFontSizePx: Number(e.target.value) })}
                  className="w-full accent-[#1D4ED8]"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Overlay Darkness: <strong>{h.overlayOpacity}%</strong>
                </label>
                <input
                  type="range"
                  min={0}
                  max={95}
                  step={1}
                  value={h.overlayOpacity}
                  onChange={(e) => patchHero({ overlayOpacity: Number(e.target.value) })}
                  className="w-full accent-[#1D4ED8]"
                />
              </div>
              <ColorInput
                label="Background Fallback Color"
                value={h.backgroundColor}
                fallback="#1E293B"
                onChange={(val) => patchHero({ backgroundColor: val })}
              />
              <ColorInput
                label="Overlay Tint Color"
                value={h.overlayColor}
                fallback="#0B1120"
                onChange={(val) => patchHero({ overlayColor: val })}
              />
              <ColorInput
                label="Title Text Color"
                value={h.titleColor}
                fallback="#FFFFFF"
                onChange={(val) => patchHero({ titleColor: val })}
              />
              <ColorInput
                label="Meta / Author Color"
                value={h.metaColor}
                fallback="#E2E8F0"
                onChange={(val) => patchHero({ metaColor: val })}
              />
              <ColorInput
                label="Category Badge BG"
                value={h.categoryBadgeBg}
                fallback="#DC2626"
                onChange={(val) => patchHero({ categoryBadgeBg: val })}
              />
              <ColorInput
                label="Category Badge Text"
                value={h.categoryBadgeColor}
                fallback="#FFFFFF"
                onChange={(val) => patchHero({ categoryBadgeColor: val })}
              />
              <ColorInput
                label="Hero Tag BG"
                value={h.tagBg}
                fallback="#4E3A0D"
                onChange={(val) => patchHero({ tagBg: val })}
              />
              <ColorInput
                label="Hero Tag Text"
                value={h.tagColor}
                fallback="#F5D061"
                onChange={(val) => patchHero({ tagColor: val })}
              />
              <ColorInput
                label="Hero Tag Border"
                value={h.tagBorderColor}
                fallback="#9A781A"
                onChange={(val) => patchHero({ tagBorderColor: val })}
              />
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Back Button Label
                </label>
                <input
                  type="text"
                  value={h.backButtonLabel}
                  onChange={(e) => patchHero({ backButtonLabel: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-1 text-[11px]">
              <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={h.showBackButton}
                  onChange={(e) => patchHero({ showBackButton: e.target.checked })}
                />
                Show Back Button
              </label>
              <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={h.showStatsInHero}
                  onChange={(e) => patchHero({ showStatsInHero: e.target.checked })}
                />
                Show Author, Views, Likes &amp; Date Row
              </label>
              <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={h.showTagsInHero}
                  onChange={(e) => patchHero({ showTagsInHero: e.target.checked })}
                />
                Show Tag Pills in Hero
              </label>
              <button
                type="button"
                onClick={() => onChangeHeroConfig({ ...DEFAULT_TUTORIAL_HERO_CONFIG })}
                className="ml-auto text-[11px] font-semibold text-slate-500 hover:text-[#1D4ED8] underline"
              >
                Reset Hero Colors &amp; Font
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: PRICE & ENROLL CARD (Image 5) */}
        {activeTab === 'price' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-8 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 font-bold text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={p.enabled}
                    onChange={(e) => patchPrice({ enabled: e.target.checked })}
                  />
                  Show Price &amp; Enroll Card in Right Sidebar
                </label>
                <button
                  type="button"
                  onClick={() => onChangePriceCardConfig({ ...DEFAULT_TUTORIAL_PRICE_CARD_CONFIG })}
                  className="text-[11px] font-semibold text-slate-500 hover:text-[#1D4ED8] underline"
                >
                  Reset Price Card Style
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Price Override Text (optional)
                  </label>
                  <input
                    type="text"
                    value={p.customPriceText}
                    onChange={(e) => patchPrice({ customPriceText: e.target.value })}
                    placeholder={`Auto: ${formatINR(price, { exact: true })}`}
                    className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Subtitle Next to Price
                  </label>
                  <input
                    type="text"
                    value={p.subLabel}
                    onChange={(e) => patchPrice({ subLabel: e.target.value })}
                    placeholder="One-time access"
                    className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Primary Button Text
                  </label>
                  <input
                    type="text"
                    value={p.buttonText}
                    onChange={(e) => patchPrice({ buttonText: e.target.value })}
                    placeholder="Enroll Now"
                    className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Primary Button Action
                  </label>
                  <select
                    value={p.buttonAction}
                    onChange={(e) =>
                      patchPrice({
                        buttonAction: e.target.value as TutorialPriceCardConfig['buttonAction'],
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  >
                    <option value="enroll">Add to Cart &amp; Go to Checkout (Enroll)</option>
                    <option value="cart">Add to Cart Only</option>
                    <option value="link">Open Custom URL</option>
                  </select>
                </div>
                {p.buttonAction === 'link' && (
                  <div className="sm:col-span-2 space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      Custom Button URL
                    </label>
                    <input
                      type="text"
                      value={p.buttonUrl}
                      onChange={(e) => patchPrice({ buttonUrl: e.target.value })}
                      placeholder="https://..."
                      className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    />
                  </div>
                )}

                <div className="sm:col-span-2 p-3 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-bold text-[#0B1F3A] dark:text-white">
                        Primary Button Mode (Enroll Now)
                      </p>
                      <p className="text-[10px] text-slate-500">
                        Choose whether clicking the button proceeds to the next step or stays visible-only (looks normal &amp; clickable, does not proceed).
                      </p>
                    </div>
                    <div className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden bg-white dark:bg-slate-900">
                      <button
                        type="button"
                        onClick={() => patchPrice({ buttonEnabled: true })}
                        className={`px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                          p.buttonEnabled !== false
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        Working (Active)
                      </button>
                      <button
                        type="button"
                        onClick={() => patchPrice({ buttonEnabled: false })}
                        className={`px-3 py-1.5 text-[11px] font-semibold transition-colors border-l border-slate-300 dark:border-slate-700 ${
                          p.buttonEnabled === false
                            ? 'bg-amber-600 text-white'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        Visible Only
                      </button>
                    </div>
                  </div>
                  {p.buttonEnabled === false && (
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        Optional Note Under Button
                      </label>
                      <input
                        type="text"
                        value={p.buttonDisabledMessage || ''}
                        onChange={(e) => patchPrice({ buttonDisabledMessage: e.target.value })}
                        placeholder="e.g. Enrollment is currently closed — preview only"
                        className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-[11px]">
                <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={p.showSecondaryCartButton}
                    onChange={(e) => patchPrice({ showSecondaryCartButton: e.target.checked })}
                  />
                  Show Secondary &quot;Add to Cart&quot; Button
                </label>
                {p.showSecondaryCartButton && (
                  <input
                    type="text"
                    value={p.secondaryButtonText}
                    onChange={(e) => patchPrice({ secondaryButtonText: e.target.value })}
                    placeholder="Add to Cart"
                    className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <ColorInput
                  label="Card BG"
                  value={p.backgroundColor}
                  fallback="#1F1704"
                  onChange={(v) => patchPrice({ backgroundColor: v })}
                />
                <ColorInput
                  label="Border"
                  value={p.borderColor}
                  fallback="#4B390B"
                  onChange={(v) => patchPrice({ borderColor: v })}
                />
                <ColorInput
                  label="Price Color"
                  value={p.priceColor}
                  fallback="#ECC440"
                  onChange={(v) => patchPrice({ priceColor: v })}
                />
                <ColorInput
                  label="Icon Accent"
                  value={p.accentColor}
                  fallback="#ECC440"
                  onChange={(v) => patchPrice({ accentColor: v })}
                />
                <ColorInput
                  label="Feature Text"
                  value={p.textColor}
                  fallback="#F1F5F9"
                  onChange={(v) => patchPrice({ textColor: v })}
                />
                <ColorInput
                  label="Sub-label"
                  value={p.subLabelColor}
                  fallback="#94A3B8"
                  onChange={(v) => patchPrice({ subLabelColor: v })}
                />
                <ColorInput
                  label="Button BG"
                  value={p.buttonBg}
                  fallback="#ECC440"
                  onChange={(v) => patchPrice({ buttonBg: v })}
                />
                <ColorInput
                  label="Button Text"
                  value={p.buttonTextColor}
                  fallback="#0B1120"
                  onChange={(v) => patchPrice({ buttonTextColor: v })}
                />
              </div>

              {/* Dynamic Features List */}
              <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h5 className="text-[11px] font-bold">Included Feature Bullets</h5>
                  <button
                    type="button"
                    onClick={() =>
                      patchPrice({
                        features: [
                          ...p.features,
                          { id: makeSimpleId('pf'), icon: 'check', text: 'New benefit' },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#1D4ED8] text-white"
                  >
                    <Plus className="w-3 h-3" /> Add Feature
                  </button>
                </div>
                <div className="space-y-2">
                  {p.features.map((feat, idx) => (
                    <div key={feat.id} className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                      <select
                        value={feat.icon}
                        onChange={(e) => {
                          const next = [...p.features];
                          next[idx] = {
                            ...feat,
                            icon: e.target.value as TutorialPriceFeatureIcon,
                          };
                          patchPrice({ features: next });
                        }}
                        className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11px]"
                      >
                        {PRICE_FEATURE_ICONS.map((ic) => (
                          <option key={ic.value} value={ic.value}>
                            {ic.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={feat.text}
                        onChange={(e) => {
                          const next = [...p.features];
                          next[idx] = { ...feat, text: e.target.value };
                          patchPrice({ features: next });
                        }}
                        className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => patchPrice({ features: moveItem(p.features, idx, -1) })}
                        disabled={idx === 0}
                        className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                        aria-label="Move up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => patchPrice({ features: moveItem(p.features, idx, 1) })}
                        disabled={idx === p.features.length - 1}
                        className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                        aria-label="Move down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          patchPrice({ features: p.features.filter((_, i) => i !== idx) })
                        }
                        className="p-1 text-slate-400 hover:text-rose-600"
                        aria-label="Delete feature"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Live Price Card Preview */}
            <div className="lg:col-span-4">
              <p className="text-[11px] font-semibold text-slate-500 mb-2">Live Preview</p>
              <div
                className="p-5 rounded-2xl border shadow-lg space-y-4"
                style={{
                  backgroundColor: p.backgroundColor,
                  borderColor: p.borderColor,
                }}
              >
                <div className="flex items-baseline gap-2 flex-wrap tabular-nums">
                  <span
                    className="text-2xl font-extrabold font-display"
                    style={{ color: p.priceColor }}
                  >
                    {(p.customPriceText || '').trim() || formatINR(price, { exact: true })}
                  </span>
                  {p.subLabel && (
                    <span className="text-[11px]" style={{ color: p.subLabelColor }}>
                      {p.subLabel}
                    </span>
                  )}
                </div>
                <ul className="space-y-2 text-xs" style={{ color: p.textColor }}>
                  {p.features.map((feat) => (
                    <li key={feat.id} className="flex items-center gap-2">
                      <PreviewFeatureIcon icon={feat.icon} color={p.accentColor} />
                      <span>{feat.text}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  className="w-full py-2.5 rounded-xl text-center text-xs font-bold transition-all hover:opacity-90 active:scale-[0.985] cursor-pointer"
                  style={{
                    backgroundColor: p.buttonBg,
                    color: p.buttonTextColor,
                  }}
                >
                  {p.buttonText || 'Enroll Now'}
                </button>
                {p.buttonEnabled === false && (p.buttonDisabledMessage || '').trim() && (
                  <p className="text-[10px] text-center opacity-85 leading-snug" style={{ color: p.subLabelColor }}>
                    {p.buttonDisabledMessage}
                  </p>
                )}
                {p.showSecondaryCartButton && (
                  <div className="w-full py-2 rounded-xl text-center text-[11px] font-semibold border border-white/20 text-white">
                    {p.secondaryButtonText || 'Add to Cart'}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: BUILT-IN SEGMENTS (What You'll Learn, Prerequisites, Resources & Tools, About, Mentor, Related) */}
        {activeTab === 'sections' && (
          <div className="space-y-4">
            {/* Section Header Names & Visibility */}
            <div className="p-3.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <h5 className="text-[11px] font-bold text-[#0B1F3A] dark:text-white">
                Built-in Section Headings &amp; Visibility
              </h5>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={sec.aboutEnabled}
                    onChange={(e) => patchSec({ aboutEnabled: e.target.checked })}
                  />
                  <input
                    type="text"
                    value={sec.aboutTitle}
                    onChange={(e) => patchSec({ aboutTitle: e.target.value })}
                    placeholder="About This Tutorial"
                    className="flex-1 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={sec.mentorCardEnabled}
                    onChange={(e) => patchSec({ mentorCardEnabled: e.target.checked })}
                  />
                  <span className="font-semibold">Show Mentor Profile Card</span>
                  <label className="ml-auto inline-flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sec.mentorVerified}
                      onChange={(e) => patchSec({ mentorVerified: e.target.checked })}
                    />
                    Verified badge
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={sec.relatedEnabled}
                    onChange={(e) => patchSec({ relatedEnabled: e.target.checked })}
                  />
                  <input
                    type="text"
                    value={sec.relatedTitlePrefix}
                    onChange={(e) => patchSec({ relatedTitlePrefix: e.target.value })}
                    placeholder="More from"
                    className="flex-1 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={sec.videoFooterLeft}
                    onChange={(e) => patchSec({ videoFooterLeft: e.target.value })}
                    placeholder="Video bar left label (auto-detected)"
                    className="flex-1 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <label className="inline-flex items-center gap-1 shrink-0 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sec.showOpenExternalLink}
                      onChange={(e) => patchSec({ showOpenExternalLink: e.target.checked })}
                    />
                    Open link
                  </label>
                </div>
              </div>
            </div>

            {/* 1. What You'll Learn (Image 1) */}
            <div className="p-3.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                  <GraduationCap className="w-4 h-4 text-[#DC2626] shrink-0" />
                  <input
                    type="text"
                    value={sec.learnTitle}
                    onChange={(e) => patchSec({ learnTitle: e.target.value })}
                    className="font-bold text-xs px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-transparent flex-1 max-w-xs"
                  />
                </div>
                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sec.learnEnabled}
                    onChange={(e) => patchSec({ learnEnabled: e.target.checked })}
                  />
                  Visible
                </label>
              </div>
              <div className="space-y-1.5">
                {keyPoints.map((pt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <input
                      type="text"
                      value={pt}
                      onChange={(e) => {
                        const next = [...keyPoints];
                        next[idx] = e.target.value;
                        onChangeKeyPoints(next);
                      }}
                      className="flex-1 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => onChangeKeyPoints(moveItem(keyPoints, idx, -1))}
                      disabled={idx === 0}
                      className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                      aria-label="Move up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeKeyPoints(moveItem(keyPoints, idx, 1))}
                      disabled={idx === keyPoints.length - 1}
                      className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                      aria-label="Move down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeKeyPoints(keyPoints.filter((_, i) => i !== idx))}
                      className="p-1 text-slate-400 hover:text-rose-600"
                      aria-label="Delete point"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newLearnInput}
                  onChange={(e) => setNewLearnInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addLearnPoint();
                    }
                  }}
                  placeholder="Add a learning outcome..."
                  className="flex-1 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                />
                <button
                  type="button"
                  onClick={addLearnPoint}
                  className="px-3 py-1.5 rounded bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
            </div>

            {/* Prerequisites */}
            <div className="p-3.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                  <ListChecks className="w-4 h-4 text-[#DC2626] shrink-0" />
                  <input
                    type="text"
                    value={sec.prerequisitesTitle}
                    onChange={(e) => patchSec({ prerequisitesTitle: e.target.value })}
                    className="font-bold text-xs px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-transparent flex-1 max-w-xs"
                  />
                </div>
                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sec.prerequisitesEnabled}
                    onChange={(e) => patchSec({ prerequisitesEnabled: e.target.checked })}
                  />
                  Visible
                </label>
              </div>
              <div className="space-y-1.5">
                {prerequisites.map((req, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={req}
                      onChange={(e) => {
                        const next = [...prerequisites];
                        next[idx] = e.target.value;
                        onChangePrerequisites(next);
                      }}
                      className="flex-1 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => onChangePrerequisites(prerequisites.filter((_, i) => i !== idx))}
                      className="p-1 text-slate-400 hover:text-rose-600"
                      aria-label="Delete prerequisite"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newPrereqInput}
                  onChange={(e) => setNewPrereqInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addPrereq();
                    }
                  }}
                  placeholder="Add a prerequisite..."
                  className="flex-1 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                />
                <button
                  type="button"
                  onClick={addPrereq}
                  className="px-3 py-1.5 rounded bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
            </div>

            {/* 2. Resources & Tools (Image 2) */}
            <div className="p-3.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                  <Wrench className="w-4 h-4 text-[#DC2626] shrink-0" />
                  <input
                    type="text"
                    value={sec.resourcesTitle}
                    onChange={(e) => patchSec({ resourcesTitle: e.target.value })}
                    className="font-bold text-xs px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-transparent flex-1 max-w-xs"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sec.resourcesEnabled}
                      onChange={(e) => patchSec({ resourcesEnabled: e.target.checked })}
                    />
                    Visible
                  </label>
                  <button
                    type="button"
                    onClick={addResource}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#1D4ED8] text-white text-[11px] font-semibold"
                  >
                    <Plus className="w-3 h-3" /> Add Resource
                  </button>
                </div>
              </div>
              <div className="space-y-2.5">
                {resources.length === 0 && (
                  <p className="text-[11px] text-slate-500">
                    No resources yet. Click &quot;Add Resource&quot; to add Documentation, Tools, PDFs, or Links.
                  </p>
                )}
                {resources.map((res, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-2"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <select
                        value={res.type}
                        onChange={(e) => {
                          const next = [...resources];
                          next[idx] = {
                            ...res,
                            type: e.target.value as TutorialResource['type'],
                          };
                          onChangeResources(next);
                        }}
                        className="sm:col-span-4 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11px]"
                      >
                        {RESOURCE_TYPES.map((rt) => (
                          <option key={rt.value} value={rt.value}>
                            {rt.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={res.title}
                        onChange={(e) => {
                          const next = [...resources];
                          next[idx] = { ...res, title: e.target.value };
                          onChangeResources(next);
                        }}
                        placeholder="Resource title (e.g. Official Documentation)"
                        className="sm:col-span-5 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                      />
                      <input
                        type="text"
                        value={res.subtitle || ''}
                        onChange={(e) => {
                          const next = [...resources];
                          next[idx] = { ...res, subtitle: e.target.value };
                          onChangeResources(next);
                        }}
                        placeholder="Subtitle (e.g. Tool)"
                        className="sm:col-span-3 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={res.url || ''}
                        onChange={(e) => {
                          const next = [...resources];
                          next[idx] = { ...res, url: e.target.value };
                          onChangeResources(next);
                        }}
                        placeholder="Optional URL (https://...)"
                        className="flex-1 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => onChangeResources(moveItem(resources, idx, -1))}
                        disabled={idx === 0}
                        className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                        aria-label="Move up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeResources(moveItem(resources, idx, 1))}
                        disabled={idx === resources.length - 1}
                        className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                        aria-label="Move down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeResources(resources.filter((_, i) => i !== idx))}
                        className="p-1 text-slate-400 hover:text-rose-600"
                        aria-label="Delete resource"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: TAGS & SHARE THIS TUTORIAL (Images 3 & 4) */}
        {activeTab === 'share' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Tags Card Editor */}
            <div className="p-3.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-1">
                  <Tag className="w-4 h-4 text-amber-600 shrink-0" />
                  <input
                    type="text"
                    value={sec.tagsCardTitle}
                    onChange={(e) => patchSec({ tagsCardTitle: e.target.value })}
                    className="font-bold text-xs px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-transparent flex-1"
                  />
                </div>
                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sec.tagsCardEnabled}
                    onChange={(e) => patchSec({ tagsCardEnabled: e.target.checked })}
                  />
                  Visible
                </label>
              </div>
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => onChangeTags(tags.filter((t) => t !== tag))}
                      className="text-slate-400 hover:text-rose-600"
                      aria-label={`Remove tag ${tag}`}
                    >
                      ×
                    </button>
                  </span>
                ))}
                {tags.length === 0 && (
                  <span className="text-[11px] text-slate-400">No tags added yet.</span>
                )}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newTagInput}
                  onChange={(e) => setNewTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addTag();
                    }
                  }}
                  placeholder="Add tag (e.g. React Native)"
                  className="flex-1 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                />
                <button
                  type="button"
                  onClick={addTag}
                  className="px-3 py-1.5 rounded bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
            </div>

            {/* Share This Tutorial Editor */}
            <div className="p-3.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-1">
                  <Share2 className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                  <input
                    type="text"
                    value={s.title}
                    onChange={(e) => patchShare({ title: e.target.value })}
                    className="font-bold text-xs px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-transparent flex-1"
                  />
                </div>
                <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={s.enabled}
                    onChange={(e) => patchShare({ enabled: e.target.checked })}
                  />
                  Visible
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {ALL_SHARE_CHANNELS.map((ch) => {
                  const active = s.channels.includes(ch.id);
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => toggleShareChannel(ch.id)}
                      className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                        active
                          ? 'border-[#1D4ED8] bg-blue-50/70 dark:bg-blue-950/40 text-[#0B1F3A] dark:text-white'
                          : 'border-slate-200 dark:border-slate-700 text-slate-500 opacity-70'
                      }`}
                    >
                      <span
                        className="w-5 h-5 rounded-full shrink-0"
                        style={{ backgroundColor: ch.color }}
                      />
                      <span className="truncate">{ch.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: CUSTOM DYNAMIC SEGMENTS */}
        {activeTab === 'custom' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Add any extra custom named sections (e.g. Syllabus, Exam Pattern, Doubt Support, Bonus Downloads, Software Setup) and delete them anytime.
              </p>
              <button
                type="button"
                onClick={addCustomSegment}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#1D4ED8]"
              >
                <Plus className="w-3.5 h-3.5" /> Add New Segment
              </button>
            </div>

            {customSegments.length === 0 && (
              <div className="p-6 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500">
                No custom segments yet. Click <strong>Add New Segment</strong> to create one.
              </div>
            )}

            {customSegments.map((seg, segIdx) => (
              <div
                key={seg.id}
                className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={seg.title}
                    onChange={(e) => updateSegment(segIdx, { title: e.target.value })}
                    placeholder="Segment name"
                    className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold text-xs"
                  />
                  <select
                    value={seg.placement}
                    onChange={(e) =>
                      updateSegment(segIdx, {
                        placement: e.target.value as 'left' | 'right',
                      })
                    }
                    className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11px]"
                  >
                    <option value="left">Left Main Column</option>
                    <option value="right">Right Sidebar</option>
                  </select>
                  <select
                    value={seg.style}
                    onChange={(e) =>
                      updateSegment(segIdx, {
                        style: e.target.value as TutorialCustomSegmentStyle,
                      })
                    }
                    className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11px]"
                  >
                    {CUSTOM_STYLE_OPTIONS.map((st) => (
                      <option key={st.value} value={st.value}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={seg.icon || 'layers'}
                    onChange={(e) =>
                      updateSegment(segIdx, {
                        icon: e.target.value as TutorialCustomSegmentIcon,
                      })
                    }
                    className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11px]"
                  >
                    {CUSTOM_ICON_OPTIONS.map((ic) => (
                      <option key={ic.value} value={ic.value}>
                        {ic.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => updateSegment(segIdx, { enabled: !seg.enabled })}
                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                    title={seg.enabled ? 'Hide segment' : 'Show segment'}
                  >
                    {seg.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeCustomSegments(moveItem(customSegments, segIdx, -1))}
                    disabled={segIdx === 0}
                    className="p-1.5 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                    aria-label="Move segment up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeCustomSegments(moveItem(customSegments, segIdx, 1))}
                    disabled={segIdx === customSegments.length - 1}
                    className="p-1.5 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                    aria-label="Move segment down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeCustomSegments(customSegments.filter((_, i) => i !== segIdx))
                    }
                    className="p-1.5 text-rose-500 hover:text-rose-700"
                    aria-label={`Delete segment ${seg.title}`}
                    title="Delete segment"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {seg.style === 'text' ? (
                  <textarea
                    rows={3}
                    value={seg.body || ''}
                    onChange={(e) => updateSegment(segIdx, { body: e.target.value })}
                    placeholder="Write content for this section..."
                    className="w-full px-2.5 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                ) : (
                  <div className="space-y-2">
                    {(seg.items || []).map((item, itemIdx) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap sm:flex-nowrap items-center gap-2"
                      >
                        {seg.style === 'resources' && (
                          <select
                            value={item.iconType || 'doc'}
                            onChange={(e) =>
                              updateSegmentItem(segIdx, itemIdx, {
                                iconType: e.target.value as TutorialCustomSegmentItem['iconType'],
                              })
                            }
                            className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11px]"
                          >
                            <option value="doc">Blue Doc</option>
                            <option value="tool">Amber Tool</option>
                            <option value="code">Code</option>
                            <option value="link">Link</option>
                            <option value="check">Check</option>
                          </select>
                        )}
                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) =>
                            updateSegmentItem(segIdx, itemIdx, { title: e.target.value })
                          }
                          placeholder="Option / Item title"
                          className="flex-1 min-w-[120px] px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                        />
                        {seg.style === 'resources' && (
                          <>
                            <input
                              type="text"
                              value={item.subtitle || ''}
                              onChange={(e) =>
                                updateSegmentItem(segIdx, itemIdx, { subtitle: e.target.value })
                              }
                              placeholder="Subtitle"
                              className="w-28 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                            />
                            <input
                              type="text"
                              value={item.url || ''}
                              onChange={(e) =>
                                updateSegmentItem(segIdx, itemIdx, { url: e.target.value })
                              }
                              placeholder="URL (optional)"
                              className="w-40 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                            />
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            updateSegment(segIdx, {
                              items: seg.items.filter((_, i) => i !== itemIdx),
                            })
                          }
                          className="p-1 text-slate-400 hover:text-rose-600"
                          aria-label="Delete item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        updateSegment(segIdx, {
                          items: [
                            ...(seg.items || []),
                            {
                              id: makeSimpleId('item'),
                              title: '',
                              subtitle: seg.style === 'resources' ? 'Documentation' : '',
                              url: '',
                              iconType: seg.style === 'resources' ? 'doc' : 'check',
                            },
                          ],
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#1D4ED8] text-[#1D4ED8] text-[11px] font-semibold hover:bg-blue-50 dark:hover:bg-blue-950/40"
                    >
                      <Plus className="w-3 h-3" /> Add Option
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

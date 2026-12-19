import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  GripVertical,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Loader2,
  Monitor,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Smartphone,
  Table2,
  Tablet,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { AdminShell } from '../../components/AdminShell';
import { ShowcaseImageUploader } from '../../components/admin/ShowcaseImageUploader';
import { useAuth } from '../../contexts/AuthContext';
import { useSettings } from '../../contexts/SettingsContext';
import { saveWebsiteSettings, writeAuditLog } from '../../services/firestoreService';
import {
  ASPECT_RATIO_OPTIONS,
  IMAGE_POSITION_OPTIONS,
  SHOWCASE_SECTION_ORDER,
  aspectRatioToCss,
  calculateRecommendedImageSpec,
  computeHeightForAspectRatio,
  formatBytesCompact,
  isSafeCssColor,
  isSafeImageUrl,
  resolveShowcaseConfig,
  syncHeroFieldsFromShowcase,
} from '../../utils/showcaseUtils';
import type {
  ImageFitMode,
  ShowcaseAspectRatio,
  ShowcaseCardItem,
  ShowcaseImageFormat,
  ShowcaseManagerConfig,
  ShowcaseSectionConfig,
} from '../../types/academy';

type ViewportMode = 'desktop' | 'tablet' | 'mobile';
type EditorTab = 'layout' | 'style' | 'cards' | 'sizes';

const ALL_FORMATS: ShowcaseImageFormat[] = ['jpg', 'jpeg', 'png', 'webp'];

export function AdminShowcaseManagerPage() {
  const { firebaseUser } = useAuth();
  const {
    settings,
    refreshSettings,
    previewShowcase,
    setPreviewShowcase,
  } = useSettings();
  const navigate = useNavigate();

  const initialResolved = useMemo(() => {
    const base = resolveShowcaseConfig(settings, previewShowcase);
    // If a persisted draft exists and no active session preview, load draft so Super Admin can resume work
    if (!previewShowcase && base.draftSections && Object.keys(base.draftSections).length > 0) {
      return {
        ...base,
        sections: {
          ...base.sections,
          ...base.draftSections,
        },
      };
    }
    return base;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [draftConfig, setDraftConfig] = useState<ShowcaseManagerConfig>(initialResolved);
  const [selectedSectionId, setSelectedSectionId] = useState<string>('hero_showcase');
  const [activeTab, setActiveTab] = useState<EditorTab>('layout');
  const [viewport, setViewport] = useState<ViewportMode>('desktop');
  const [dragCardIdx, setDragCardIdx] = useState<number | null>(null);
  const [savingDraft, setSavingDraft] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const hasPersistedDraft = Boolean(
    settings.showcaseConfig?.draftSections &&
      Object.keys(settings.showcaseConfig.draftSections).length > 0
  );

  // Sync section list if remote settings arrive while clean
  useEffect(() => {
    if (dirty || previewShowcase) return;
    const base = resolveShowcaseConfig(settings);
    if (base.draftSections && Object.keys(base.draftSections).length > 0) {
      setDraftConfig({
        ...base,
        sections: { ...base.sections, ...base.draftSections },
      });
    } else {
      setDraftConfig(base);
    }
  }, [settings, dirty, previewShowcase]);

  const orderedSectionIds = useMemo(() => {
    const keys = new Set<string>(SHOWCASE_SECTION_ORDER);
    Object.keys(draftConfig.sections || {}).forEach((k) => keys.add(k));
    return Array.from(keys).filter((k) => Boolean(draftConfig.sections[k]));
  }, [draftConfig.sections]);

  const activeSection = draftConfig.sections[selectedSectionId] || draftConfig.sections[orderedSectionIds[0]];
  const activeSpec = useMemo(
    () => (activeSection ? calculateRecommendedImageSpec(activeSection) : null),
    [activeSection]
  );

  const updateSection = (
    sectionId: string,
    updater: (prev: ShowcaseSectionConfig) => ShowcaseSectionConfig
  ) => {
    setDraftConfig((prev) => {
      const current = prev.sections[sectionId];
      if (!current) return prev;
      return {
        ...prev,
        sections: {
          ...prev.sections,
          [sectionId]: updater(current),
        },
      };
    });
    setDirty(true);
    setNotice(null);
  };

  const patchActiveSection = (patch: Partial<ShowcaseSectionConfig>) => {
    if (!activeSection) return;
    updateSection(activeSection.id, (prev) => {
      const next: ShowcaseSectionConfig = { ...prev, ...patch };
      if (
        (patch.cardWidthPx !== undefined || patch.aspectRatio !== undefined) &&
        next.aspectRatio !== 'auto'
      ) {
        next.cardHeightPx = computeHeightForAspectRatio(
          next.cardWidthPx,
          next.aspectRatio,
          next.cardHeightPx
        );
      }
      return next;
    });
  };

  const patchDeviceOverride = (
    device: ViewportMode,
    patch: Record<string, number | string | undefined>
  ) => {
    if (!activeSection) return;
    updateSection(activeSection.id, (prev) => ({
      ...prev,
      [device]: {
        ...(prev[device] || {}),
        ...patch,
      },
    }));
  };

  const addCardToActiveSection = () => {
    if (!activeSection) return;
    const nextOrder = activeSection.cards.length;
    const newCard: ShowcaseCardItem = {
      id: `card_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sectionId: activeSection.id,
      name: `${activeSection.name} Card ${nextOrder + 1}`,
      enabled: true,
      order: nextOrder,
      imageUrl: '',
      imageAlt: '',
      captionBadge: '',
      captionTitle: '',
      description: '',
      linkUrl: '',
      objectPosition: 'center center',
      imageFit: activeSection.imageFit || 'cover',
    };
    patchActiveSection({ cards: [...activeSection.cards, newCard] });
    setActiveTab('cards');
  };

  const updateCard = (cardId: string, patch: Partial<ShowcaseCardItem>) => {
    if (!activeSection) return;
    updateSection(activeSection.id, (prev) => ({
      ...prev,
      cards: prev.cards.map((c) => (c.id === cardId ? { ...c, ...patch } : c)),
    }));
  };

  const removeCard = (cardId: string) => {
    if (!activeSection) return;
    updateSection(activeSection.id, (prev) => ({
      ...prev,
      cards: prev.cards
        .filter((c) => c.id !== cardId)
        .map((c, idx) => ({ ...c, order: idx })),
    }));
  };

  const reorderCards = (fromIdx: number, toIdx: number) => {
    if (!activeSection || fromIdx === toIdx) return;
    if (toIdx < 0 || toIdx >= activeSection.cards.length) return;
    updateSection(activeSection.id, (prev) => {
      const copy = [...prev.cards];
      const [moved] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, moved);
      return {
        ...prev,
        cards: copy.map((c, idx) => ({ ...c, order: idx })),
      };
    });
  };

  const handleToggleFormat = (fmt: ShowcaseImageFormat) => {
    if (!activeSection) return;
    const current = activeSection.allowedFormats || ALL_FORMATS;
    const exists = current.includes(fmt);
    if (exists && current.length <= 1) return; // keep at least 1 format allowed
    const next = exists ? current.filter((f) => f !== fmt) : [...current, fmt];
    patchActiveSection({ allowedFormats: next });
  };

  const handlePreviewOnSite = () => {
    setPreviewShowcase({
      ...draftConfig,
      sections: draftConfig.sections,
    });
    setNotice({
      type: 'success',
      text: 'Live preview activated for your session. Opening homepage preview.',
    });
    navigate('/');
  };

  const handleSaveDraft = async () => {
    if (!firebaseUser) return;
    setSavingDraft(true);
    setNotice(null);
    try {
      const nowIso = new Date().toISOString();
      const publishedSections =
        settings.showcaseConfig?.sections && Object.keys(settings.showcaseConfig.sections).length > 0
          ? settings.showcaseConfig.sections
          : resolveShowcaseConfig(settings).sections;

      const payload: ShowcaseManagerConfig = {
        sections: publishedSections,
        draftSections: draftConfig.sections,
        lastPublishedAt: settings.showcaseConfig?.lastPublishedAt,
        lastDraftAt: nowIso,
      };
      await saveWebsiteSettings({ showcaseConfig: payload });
      await writeAuditLog({
        adminId: firebaseUser.uid,
        adminEmail: firebaseUser.email || '',
        action: 'SAVE_SHOWCASE_DRAFT',
        resourceType: 'websiteSettings',
        resourceId: 'main',
        details: `Saved showcase & image customization draft (${Object.keys(draftConfig.sections).length} sections)`,
      });
      await refreshSettings();
      setDirty(false);
      setNotice({
        type: 'success',
        text: 'Draft saved to Firebase. Public visitors still see the published version until you click Publish Changes.',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save draft.',
      });
    } finally {
      setSavingDraft(false);
    }
  };

  const handlePublish = async () => {
    if (!firebaseUser) return;
    setPublishing(true);
    setNotice(null);
    try {
      const nowIso = new Date().toISOString();
      const publishedSections: Record<string, ShowcaseSectionConfig> = {};
      for (const [key, sec] of Object.entries(draftConfig.sections)) {
        publishedSections[key] = { ...sec, updatedAt: nowIso };
      }

      const heroSection = publishedSections.hero_showcase;
      const syncedHero = heroSection
        ? syncHeroFieldsFromShowcase(heroSection, settings.heroCard, settings.heroBackground)
        : null;

      const nextShowcaseConfig: ShowcaseManagerConfig = {
        sections: publishedSections,
        lastPublishedAt: nowIso,
      };

      await saveWebsiteSettings({
        showcaseConfig: nextShowcaseConfig,
        ...(syncedHero ? syncedHero : {}),
      });
      await writeAuditLog({
        adminId: firebaseUser.uid,
        adminEmail: firebaseUser.email || '',
        action: 'PUBLISH_SHOWCASE_CONFIG',
        resourceType: 'websiteSettings',
        resourceId: 'main',
        details: `Published showcase & image manager settings (${Object.keys(publishedSections).length} sections)`,
      });

      setPreviewShowcase(null);
      await refreshSettings();
      setDraftConfig({ sections: publishedSections, lastPublishedAt: nowIso });
      setDirty(false);
      setNotice({
        type: 'success',
        text: 'Changes published live across the website.',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to publish changes.',
      });
    } finally {
      setPublishing(false);
    }
  };

  const handleResetToSaved = async () => {
    setNotice(null);
    setPreviewShowcase(null);
    await refreshSettings();
    const fresh = resolveShowcaseConfig(settings, null);
    setDraftConfig({
      sections: fresh.sections,
      lastPublishedAt: fresh.lastPublishedAt,
    });
    setDirty(false);
    setNotice({
      type: 'success',
      text: 'Reset to the last published version.',
    });
  };

  // Dynamic size reference rows across all sections and individual cards
  const dynamicSizeRows = useMemo(() => {
    const rows: Array<{
      id: string;
      sectionName: string;
      cardName: string;
      cardSizeLabel: string;
      recommendedLabel: string;
      ratioLabel: string;
      maxMb: number;
      formats: string;
      currentSize: string;
      currentFileSize: string;
      displayMode: string;
    }> = [];

    for (const secId of orderedSectionIds) {
      const sec = draftConfig.sections[secId];
      if (!sec) continue;
      const spec = calculateRecommendedImageSpec(sec);
      const firstCard = sec.cards?.[0];
      const sectionBg = sec.backgroundImageUrl || firstCard?.imageUrl || '';
      rows.push({
        id: sec.id,
        sectionName: sec.name,
        cardName: sec.cards.length > 0 ? 'Section Default' : 'Card / Banner Slot',
        cardSizeLabel: `${spec.cardWidthPx} × ${spec.cardHeightPx} px`,
        recommendedLabel: `${spec.recommendedWidthPx} × ${spec.recommendedHeightPx} px`,
        ratioLabel: spec.aspectRatioLabel,
        maxMb: spec.maxUploadSizeMb,
        formats: spec.supportedFormatsLabel,
        currentSize:
          firstCard?.detectedWidth && firstCard?.detectedHeight
            ? `${firstCard.detectedWidth} × ${firstCard.detectedHeight} px`
            : sectionBg
            ? 'Image set'
            : '—',
        currentFileSize: formatBytesCompact(firstCard?.detectedBytes),
        displayMode: spec.displayMode,
      });

      sec.cards.forEach((card) => {
        const cardSpec = calculateRecommendedImageSpec(sec, card);
        rows.push({
          id: `${sec.id}_${card.id}`,
          sectionName: sec.name,
          cardName: card.name,
          cardSizeLabel: `${cardSpec.cardWidthPx} × ${cardSpec.cardHeightPx} px`,
          recommendedLabel: `${cardSpec.recommendedWidthPx} × ${cardSpec.recommendedHeightPx} px`,
          ratioLabel: cardSpec.aspectRatioLabel,
          maxMb: cardSpec.maxUploadSizeMb,
          formats: cardSpec.supportedFormatsLabel,
          currentSize:
            card.detectedWidth && card.detectedHeight
              ? `${card.detectedWidth} × ${card.detectedHeight} px`
              : card.imageUrl
              ? 'Image set'
              : '—',
          currentFileSize: formatBytesCompact(card.detectedBytes),
          displayMode: cardSpec.displayMode,
        });
      });
    }
    return rows;
  }, [draftConfig.sections, orderedSectionIds]);

  // Preview frame metrics based on selected viewport
  const previewFrameWidth =
    viewport === 'mobile' ? '390px' : viewport === 'tablet' ? '768px' : '100%';
  const previewCols = activeSection
    ? viewport === 'mobile'
      ? activeSection.mobile?.cardsPerRow ?? activeSection.cardsPerRowMobile ?? 1
      : viewport === 'tablet'
      ? activeSection.tablet?.cardsPerRow ?? activeSection.cardsPerRowTablet ?? 2
      : activeSection.cardsPerRowDesktop ?? 3
    : 3;
  const previewGap = activeSection
    ? viewport === 'mobile'
      ? activeSection.mobile?.gapPx ?? Math.min(activeSection.gapPx, 16)
      : viewport === 'tablet'
      ? activeSection.tablet?.gapPx ?? activeSection.gapPx
      : activeSection.gapPx
    : 20;

  return (
    <AdminShell title="Showcase & Image Manager">
      <div className="space-y-6 pb-10">
        {/* Top Control Bar */}
        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <span>Website Design</span>
                <span aria-hidden="true">/</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Showcase &amp; Image Manager
                </span>
                {hasPersistedDraft && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-amber-700 dark:text-amber-400">
                      Unpublished draft
                    </span>
                  </>
                )}
                {settings.showcaseConfig?.lastPublishedAt && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      Last published{' '}
                      {new Date(settings.showcaseConfig.lastPublishedAt).toLocaleDateString()}
                    </span>
                  </>
                )}
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Customize highlighted area dimensions, responsive grids, backgrounds, and showcase card imagery across the site.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Link
                to="/admin/design"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <Palette className="w-3.5 h-3.5" />
                Typography &amp; Colors
              </Link>
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                View Site
              </Link>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* Viewport Switcher */}
            <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-1 w-fit">
              {(
                [
                  { id: 'desktop', label: 'Desktop', icon: Monitor },
                  { id: 'tablet', label: 'Tablet', icon: Tablet },
                  { id: 'mobile', label: 'Mobile', icon: Smartphone },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setViewport(id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    viewport === id
                      ? 'bg-white dark:bg-slate-800 text-[#0B1F3A] dark:text-white border border-slate-200 dark:border-slate-700'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              ))}
            </div>

            {/* Required Actions: Preview, Save Draft, Publish, Reset */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleResetToSaved}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset to Saved
              </button>
              <button
                type="button"
                onClick={handlePreviewOnSite}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-[#1D4ED8]/40 text-[#1D4ED8] dark:text-blue-400 bg-blue-50/70 dark:bg-blue-950/30 hover:bg-blue-100/70 dark:hover:bg-blue-950/50 whitespace-nowrap shrink-0"
              >
                <Eye className="w-3.5 h-3.5" />
                Preview Changes
              </button>
              <button
                type="button"
                disabled={savingDraft || publishing}
                onClick={handleSaveDraft}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {savingDraft ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                {savingDraft ? 'Saving Draft…' : 'Save as Draft'}
              </button>
              <button
                type="button"
                disabled={publishing || savingDraft}
                onClick={handlePublish}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-[#1D4ED8] text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {publishing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <UploadCloud className="w-3.5 h-3.5" />
                )}
                {publishing ? 'Publishing…' : 'Publish Changes'}
              </button>
            </div>
          </div>

          {notice && (
            <div
              className={`rounded-lg px-3.5 py-2.5 text-xs font-medium border flex items-center gap-2 ${
                notice.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                  : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{notice.text}</span>
            </div>
          )}
        </div>

        {/* Workspace Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Rail: Showcase Sections */}
          <aside className="xl:col-span-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Website Sections
              </h2>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {orderedSectionIds.map((secId) => {
                const sec = draftConfig.sections[secId];
                const spec = calculateRecommendedImageSpec(sec);
                const active = secId === activeSection?.id;
                return (
                  <button
                    key={secId}
                    type="button"
                    onClick={() => setSelectedSectionId(secId)}
                    className={`w-full text-left px-4 py-3 flex items-start justify-between gap-2 transition-colors ${
                      active
                        ? 'bg-blue-50/70 dark:bg-blue-950/35 text-[#0B1F3A] dark:text-white'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className={`text-xs truncate ${active ? 'font-bold text-[#1D4ED8] dark:text-blue-400' : 'font-semibold'}`}>
                        {sec.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {spec.recommendedWidthPx}×{spec.recommendedHeightPx} px · {spec.aspectRatioLabel}
                      </p>
                    </div>
                    <span
                      title={sec.enabled ? 'Visible on site' : 'Hidden on site'}
                      className={`mt-0.5 shrink-0 ${
                        sec.enabled
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-400 dark:text-slate-600'
                      }`}
                    >
                      {sec.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Main Inspector */}
          {activeSection && activeSpec && (
            <div className="xl:col-span-9 space-y-6">
              {/* Editor Tabs & Section Summary */}
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <h2 className="text-base font-bold text-slate-900 dark:text-white truncate">
                      {activeSection.name}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {activeSection.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0 text-xs tabular-nums">
                    <div className="text-right">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Recommended (2×)
                      </p>
                      <p className="font-bold text-slate-900 dark:text-white">
                        {activeSpec.recommendedWidthPx} × {activeSpec.recommendedHeightPx} px ·{' '}
                        {activeSpec.aspectRatioLabel}
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-2 cursor-pointer pl-3 border-l border-slate-200 dark:border-slate-700">
                      <input
                        type="checkbox"
                        checked={activeSection.enabled}
                        onChange={(e) => patchActiveSection({ enabled: e.target.checked })}
                        className="rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
                      />
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        Visible
                      </span>
                    </label>
                  </div>
                </div>

                {/* Underline Tab Nav */}
                <div className="px-5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-5 overflow-x-auto">
                  {(
                    [
                      { id: 'layout', label: 'Dimensions & Layout', icon: LayoutGrid },
                      { id: 'style', label: 'Background & Style', icon: Palette },
                      {
                        id: 'cards',
                        label: `Cards & Images (${activeSection.cards.length})`,
                        icon: Layers,
                      },
                      { id: 'sizes', label: 'Image Size Table', icon: Table2 },
                    ] as const
                  ).map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setActiveTab(id)}
                      className={`inline-flex items-center gap-1.5 py-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                        activeTab === id
                          ? 'border-[#1D4ED8] text-[#1D4ED8] dark:text-blue-400'
                          : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {label}
                    </button>
                  ))}
                </div>

                <div className="p-5 space-y-6">
                  {/* TAB 1: Dimensions & Layout */}
                  {activeTab === 'layout' && (
                    <div className="space-y-6">
                      {/* Dynamic Calculation Strip */}
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs tabular-nums">
                        <div>
                          <p className="text-slate-500 dark:text-slate-400">Configured Card</p>
                          <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                            {activeSpec.cardWidthPx} × {activeSpec.cardHeightPx} px
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-500 dark:text-slate-400">Recommended Image (2×)</p>
                          <p className="text-sm font-bold text-[#1D4ED8] dark:text-blue-400 mt-0.5">
                            {activeSpec.recommendedWidthPx} × {activeSpec.recommendedHeightPx} px
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-500 dark:text-slate-400">Aspect Ratio &amp; Format</p>
                          <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                            {activeSpec.aspectRatioLabel} · {activeSpec.recommendedFormat}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-500 dark:text-slate-400">Display Mode &amp; Limit</p>
                          <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 capitalize">
                            {activeSpec.displayMode} · {activeSpec.maxUploadSizeMb} MB
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={activeSection.responsiveAutoSize}
                            onChange={(e) =>
                              patchActiveSection({ responsiveAutoSize: e.target.checked })
                            }
                            className="rounded border-slate-300 text-[#1D4ED8]"
                          />
                          Enable responsive auto-sizing (recommended to prevent overflow)
                        </label>
                      </div>

                      {/* Core Dimensions */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        <NumberField
                          label="Card Width (px)"
                          value={activeSection.cardWidthPx}
                          min={100}
                          max={1600}
                          onChange={(v) => patchActiveSection({ cardWidthPx: v })}
                        />
                        <NumberField
                          label="Card Height (px)"
                          value={activeSection.cardHeightPx}
                          min={80}
                          max={1200}
                          disabled={activeSection.aspectRatio !== 'auto'}
                          onChange={(v) => patchActiveSection({ cardHeightPx: v })}
                        />
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Aspect Ratio
                          </label>
                          <select
                            value={activeSection.aspectRatio}
                            onChange={(e) =>
                              patchActiveSection({
                                aspectRatio: e.target.value as ShowcaseAspectRatio,
                              })
                            }
                            className="w-full px-2.5 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
                          >
                            {ASPECT_RATIO_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Image Display Mode
                          </label>
                          <select
                            value={activeSection.imageFit}
                            onChange={(e) =>
                              patchActiveSection({ imageFit: e.target.value as ImageFitMode })
                            }
                            className="w-full px-2.5 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
                          >
                            <option value="cover">Cover (Fill frame)</option>
                            <option value="contain">Contain (No crop)</option>
                            <option value="auto">Auto (Natural ratio)</option>
                          </select>
                        </div>
                      </div>

                      {/* Min/Max bounds & Image alignment */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        <NumberField
                          label="Min Width (px)"
                          value={activeSection.minWidthPx ?? 0}
                          min={0}
                          max={1600}
                          onChange={(v) => patchActiveSection({ minWidthPx: v || undefined })}
                        />
                        <NumberField
                          label="Max Width (px)"
                          value={activeSection.maxWidthPx ?? 0}
                          min={0}
                          max={2400}
                          onChange={(v) => patchActiveSection({ maxWidthPx: v || undefined })}
                        />
                        <NumberField
                          label="Min Height (px)"
                          value={activeSection.minHeightPx ?? 0}
                          min={0}
                          max={1000}
                          onChange={(v) => patchActiveSection({ minHeightPx: v || undefined })}
                        />
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Image Alignment
                          </label>
                          <select
                            value={activeSection.imagePosition}
                            onChange={(e) => patchActiveSection({ imagePosition: e.target.value })}
                            className="w-full px-2.5 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
                          >
                            {IMAGE_POSITION_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Spacing & Grid Controls */}
                      <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Spacing &amp; Responsive Grid ({viewport})
                        </h3>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                          <NumberField
                            label="Padding X (px)"
                            value={
                              viewport === 'desktop'
                                ? activeSection.paddingX
                                : activeSection[viewport]?.paddingX ?? activeSection.paddingX
                            }
                            min={0}
                            max={120}
                            onChange={(v) =>
                              viewport === 'desktop'
                                ? patchActiveSection({ paddingX: v })
                                : patchDeviceOverride(viewport, { paddingX: v })
                            }
                          />
                          <NumberField
                            label="Padding Y (px)"
                            value={
                              viewport === 'desktop'
                                ? activeSection.paddingY
                                : activeSection[viewport]?.paddingY ?? activeSection.paddingY
                            }
                            min={0}
                            max={160}
                            onChange={(v) =>
                              viewport === 'desktop'
                                ? patchActiveSection({ paddingY: v })
                                : patchDeviceOverride(viewport, { paddingY: v })
                            }
                          />
                          <NumberField
                            label="Margin Top (px)"
                            value={activeSection.marginTop}
                            min={0}
                            max={160}
                            onChange={(v) => patchActiveSection({ marginTop: v })}
                          />
                          <NumberField
                            label="Margin Bottom (px)"
                            value={activeSection.marginBottom}
                            min={0}
                            max={160}
                            onChange={(v) => patchActiveSection({ marginBottom: v })}
                          />
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                          <NumberField
                            label="Cards / Row (Desktop)"
                            value={activeSection.cardsPerRowDesktop}
                            min={1}
                            max={6}
                            onChange={(v) => patchActiveSection({ cardsPerRowDesktop: v })}
                          />
                          <NumberField
                            label="Cards / Row (Tablet)"
                            value={
                              activeSection.tablet?.cardsPerRow ?? activeSection.cardsPerRowTablet
                            }
                            min={1}
                            max={4}
                            onChange={(v) => {
                              patchActiveSection({ cardsPerRowTablet: v });
                              patchDeviceOverride('tablet', { cardsPerRow: v });
                            }}
                          />
                          <NumberField
                            label="Cards / Row (Mobile)"
                            value={
                              activeSection.mobile?.cardsPerRow ?? activeSection.cardsPerRowMobile
                            }
                            min={1}
                            max={2}
                            onChange={(v) => {
                              patchActiveSection({ cardsPerRowMobile: v });
                              patchDeviceOverride('mobile', { cardsPerRow: v });
                            }}
                          />
                          <NumberField
                            label={`Gap Spacing (${viewport})`}
                            value={
                              viewport === 'desktop'
                                ? activeSection.gapPx
                                : activeSection[viewport]?.gapPx ?? activeSection.gapPx
                            }
                            min={0}
                            max={64}
                            onChange={(v) =>
                              viewport === 'desktop'
                                ? patchActiveSection({ gapPx: v })
                                : patchDeviceOverride(viewport, { gapPx: v })
                            }
                          />
                        </div>
                      </div>

                      {/* Upload Rules */}
                      <div className="pt-4 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                        <NumberField
                          label="Max Upload Size (MB)"
                          value={activeSection.maxUploadSizeMb}
                          min={1}
                          max={20}
                          onChange={(v) => patchActiveSection({ maxUploadSizeMb: v })}
                        />
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Supported Upload Formats
                          </label>
                          <div className="flex flex-wrap items-center gap-3 pt-1">
                            {ALL_FORMATS.map((fmt) => (
                              <label
                                key={fmt}
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  checked={(activeSection.allowedFormats || ALL_FORMATS).includes(fmt)}
                                  onChange={() => handleToggleFormat(fmt)}
                                  className="rounded border-slate-300 text-[#1D4ED8]"
                                />
                                {fmt.toUpperCase()}
                              </label>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: Background & Style */}
                  {activeTab === 'style' && (
                    <div className="space-y-6">
                      {/* Border & Radius */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        <NumberField
                          label="Border Radius (px)"
                          value={activeSection.borderRadiusPx}
                          min={0}
                          max={48}
                          onChange={(v) => patchActiveSection({ borderRadiusPx: v })}
                        />
                        <NumberField
                          label="Border Width (px)"
                          value={activeSection.borderWidthPx}
                          min={0}
                          max={8}
                          onChange={(v) => patchActiveSection({ borderWidthPx: v })}
                        />
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Border Style
                          </label>
                          <select
                            value={activeSection.borderStyle}
                            onChange={(e) =>
                              patchActiveSection({
                                borderStyle: e.target.value as 'none' | 'solid' | 'dashed',
                              })
                            }
                            className="w-full px-2.5 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
                          >
                            <option value="none">None</option>
                            <option value="solid">Solid</option>
                            <option value="dashed">Dashed</option>
                          </select>
                        </div>
                        <ColorField
                          label="Border Color"
                          value={activeSection.borderColor}
                          onChange={(v) => patchActiveSection({ borderColor: v })}
                        />
                      </div>

                      {/* Background Type */}
                      <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                              Background Type
                            </label>
                            <select
                              value={activeSection.backgroundType}
                              onChange={(e) =>
                                patchActiveSection({
                                  backgroundType: e.target.value as
                                    | 'none'
                                    | 'solid'
                                    | 'gradient'
                                    | 'image',
                                })
                              }
                              className="w-full px-2.5 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
                            >
                              <option value="none">Theme Default</option>
                              <option value="solid">Solid Color</option>
                              <option value="gradient">Gradient</option>
                              <option value="image">Background Image</option>
                            </select>
                          </div>

                          {(activeSection.backgroundType === 'solid' ||
                            activeSection.backgroundType === 'image') && (
                            <ColorField
                              label="Base Color"
                              value={activeSection.backgroundColor}
                              onChange={(v) => patchActiveSection({ backgroundColor: v })}
                            />
                          )}

                          {activeSection.backgroundType === 'gradient' && (
                            <>
                              <ColorField
                                label="Gradient Start"
                                value={activeSection.gradientFrom}
                                onChange={(v) => patchActiveSection({ gradientFrom: v })}
                              />
                              <ColorField
                                label="Gradient End"
                                value={activeSection.gradientTo}
                                onChange={(v) => patchActiveSection({ gradientTo: v })}
                              />
                            </>
                          )}
                        </div>

                        {activeSection.backgroundType === 'gradient' && (
                          <div className="max-w-xs space-y-1.5">
                            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                              Gradient Direction
                            </label>
                            <select
                              value={activeSection.gradientDirection}
                              onChange={(e) =>
                                patchActiveSection({
                                  gradientDirection: e.target.value as
                                    | 'to-br'
                                    | 'to-r'
                                    | 'to-b'
                                    | 'to-tr',
                                })
                              }
                              className="w-full px-2.5 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
                            >
                              <option value="to-r">Left → Right</option>
                              <option value="to-br">Top-Left → Bottom-Right</option>
                              <option value="to-b">Top → Bottom</option>
                              <option value="to-tr">Bottom-Left → Top-Right</option>
                            </select>
                          </div>
                        )}

                        {activeSection.backgroundType === 'image' && (
                          <div className="space-y-4">
                            <ShowcaseImageUploader
                              label="Section Background Image"
                              value={activeSection.backgroundImageUrl || ''}
                              spec={activeSpec}
                              allowedFormats={activeSection.allowedFormats || ALL_FORMATS}
                              initialFit={activeSection.imageFit}
                              onChange={(res) =>
                                patchActiveSection({ backgroundImageUrl: res.url })
                              }
                            />
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <RangeField
                                label="Background Image Opacity"
                                value={activeSection.backgroundOpacity}
                                onChange={(v) => patchActiveSection({ backgroundOpacity: v })}
                              />
                              <RangeField
                                label="Dark Overlay Strength"
                                value={activeSection.overlayOpacity}
                                onChange={(v) => patchActiveSection({ overlayOpacity: v })}
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Editable Banner Copy for Promotional & CTA Sections */}
                      {(activeSection.id === 'promo_cta' || activeSection.id === 'custom_promo') && (
                        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Banner Content
                          </h3>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <TextField
                              label="Eyebrow Label"
                              value={activeSection.eyebrowText || ''}
                              onChange={(v) => patchActiveSection({ eyebrowText: v })}
                            />
                            <TextField
                              label="Heading"
                              value={activeSection.headingText || ''}
                              onChange={(v) => patchActiveSection({ headingText: v })}
                            />
                            <TextField
                              label="Button Text"
                              value={activeSection.ctaText || ''}
                              onChange={(v) => patchActiveSection({ ctaText: v })}
                            />
                            <TextField
                              label="Button Link"
                              value={activeSection.ctaLink || ''}
                              onChange={(v) => patchActiveSection({ ctaLink: v })}
                            />
                          </div>
                          <TextField
                            label="Subtitle"
                            value={activeSection.subtitleText || ''}
                            onChange={(v) => patchActiveSection({ subtitleText: v })}
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 3: Cards & Images with Drag-and-Drop Reorder */}
                  {activeTab === 'cards' && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          Drag cards to reorder, toggle visibility, override per-card dimensions, or crop and upload images.
                        </p>
                        <button
                          type="button"
                          onClick={addCardToActiveSection}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Add Showcase Card
                        </button>
                      </div>

                      {activeSection.cards.length === 0 ? (
                        <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-2">
                          <ImageIcon className="w-6 h-6 text-slate-400 mx-auto" />
                          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                            No custom cards configured in this section yet
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                            Dynamic sections (like Courses, Bundles, and Tutorials) pull items automatically from your catalog and follow the Dimensions &amp; Layout settings above. You can also add custom showcase cards here.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {activeSection.cards.map((card, idx) => {
                            const cardSpec = calculateRecommendedImageSpec(activeSection, card);
                            return (
                              <div
                                key={card.id}
                                draggable
                                onDragStart={() => setDragCardIdx(idx)}
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={() => {
                                  if (dragCardIdx !== null && dragCardIdx !== idx) {
                                    reorderCards(dragCardIdx, idx);
                                  }
                                  setDragCardIdx(null);
                                }}
                                onDragEnd={() => setDragCardIdx(null)}
                                className={`rounded-lg border p-4 space-y-4 transition-colors ${
                                  dragCardIdx === idx
                                    ? 'border-[#1D4ED8] bg-blue-50/40 dark:bg-blue-950/20'
                                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                                }`}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <GripVertical className="w-4 h-4 text-slate-400 cursor-grab shrink-0" />
                                    <span className="text-xs font-mono text-slate-400 tabular-nums">
                                      #{idx + 1}
                                    </span>
                                    <input
                                      type="text"
                                      value={card.name}
                                      onChange={(e) => updateCard(card.id, { name: e.target.value })}
                                      aria-label="Card name"
                                      className="px-2 py-1 rounded border border-transparent hover:border-slate-300 dark:hover:border-slate-700 focus:border-[#1D4ED8] bg-transparent text-sm font-bold text-slate-900 dark:text-white min-w-[160px]"
                                    />
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 pr-2">
                                      <input
                                        type="checkbox"
                                        checked={card.enabled}
                                        onChange={(e) =>
                                          updateCard(card.id, { enabled: e.target.checked })
                                        }
                                        className="rounded border-slate-300 text-[#1D4ED8]"
                                      />
                                      Enabled
                                    </label>
                                    <button
                                      type="button"
                                      disabled={idx === 0}
                                      onClick={() => reorderCards(idx, idx - 1)}
                                      aria-label="Move card up"
                                      className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 disabled:opacity-35"
                                    >
                                      <ArrowUp className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={idx === activeSection.cards.length - 1}
                                      onClick={() => reorderCards(idx, idx + 1)}
                                      aria-label="Move card down"
                                      className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 disabled:opacity-35"
                                    >
                                      <ArrowDown className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => removeCard(card.id)}
                                      aria-label="Remove card"
                                      className="p-1.5 rounded border border-rose-200 dark:border-rose-900/50 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>

                                <ShowcaseImageUploader
                                  label="Card Image"
                                  value={card.imageUrl}
                                  spec={cardSpec}
                                  allowedFormats={activeSection.allowedFormats || ALL_FORMATS}
                                  initialFit={card.imageFit || activeSection.imageFit}
                                  initialFocalX={card.focalX ?? 50}
                                  initialFocalY={card.focalY ?? 50}
                                  initialZoom={card.cropZoom ?? 1}
                                  detectedWidth={card.detectedWidth}
                                  detectedHeight={card.detectedHeight}
                                  detectedBytes={card.detectedBytes}
                                  detectedFormat={card.detectedFormat}
                                  compact
                                  onChange={(res) =>
                                    updateCard(card.id, {
                                      imageUrl: res.url,
                                      detectedWidth: res.detectedWidth,
                                      detectedHeight: res.detectedHeight,
                                      detectedBytes: res.detectedBytes,
                                      detectedFormat: res.detectedFormat,
                                      imageFit: res.imageFit ?? card.imageFit,
                                      objectPosition: res.objectPosition ?? card.objectPosition,
                                      focalX: res.focalX ?? card.focalX,
                                      focalY: res.focalY ?? card.focalY,
                                      cropZoom: res.cropZoom ?? card.cropZoom,
                                    })
                                  }
                                />

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                  <TextField
                                    label="Caption Badge"
                                    value={card.captionBadge || ''}
                                    onChange={(v) => updateCard(card.id, { captionBadge: v })}
                                  />
                                  <TextField
                                    label="Caption Title"
                                    value={card.captionTitle || ''}
                                    onChange={(v) => updateCard(card.id, { captionTitle: v })}
                                  />
                                  <TextField
                                    label="Alt Text"
                                    value={card.imageAlt || ''}
                                    onChange={(v) => updateCard(card.id, { imageAlt: v })}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 4: Dynamic Showcase Cards Image Size Reference Table */}
                  {activeTab === 'sizes' && (
                    <div className="space-y-3">
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        All recommended image dimensions below are calculated dynamically (2× retina) from each section&apos;s configured card dimensions and aspect ratio.
                      </p>
                      <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            <tr>
                              <th className="py-2.5 px-3 font-semibold">Section / Card</th>
                              <th className="py-2.5 px-3 font-semibold text-right">Card Size</th>
                              <th className="py-2.5 px-3 font-semibold text-right">Recommended (2×)</th>
                              <th className="py-2.5 px-3 font-semibold text-right">Ratio</th>
                              <th className="py-2.5 px-3 font-semibold text-right">Max MB</th>
                              <th className="py-2.5 px-3 font-semibold">Formats</th>
                              <th className="py-2.5 px-3 font-semibold">Current Image</th>
                              <th className="py-2.5 px-3 font-semibold">File Size</th>
                              <th className="py-2.5 px-3 font-semibold">Mode</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                            {dynamicSizeRows.map((row) => (
                              <tr
                                key={row.id}
                                className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                              >
                                <td className="py-2.5 px-3">
                                  <p className="font-semibold text-slate-900 dark:text-white">
                                    {row.sectionName}
                                  </p>
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                    {row.cardName}
                                  </p>
                                </td>
                                <td className="py-2.5 px-3 text-right text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                  {row.cardSizeLabel}
                                </td>
                                <td className="py-2.5 px-3 text-right font-bold text-[#1D4ED8] dark:text-blue-400 whitespace-nowrap">
                                  {row.recommendedLabel}
                                </td>
                                <td className="py-2.5 px-3 text-right text-slate-700 dark:text-slate-200 whitespace-nowrap">
                                  {row.ratioLabel}
                                </td>
                                <td className="py-2.5 px-3 text-right text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                  {row.maxMb} MB
                                </td>
                                <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                  {row.formats}
                                </td>
                                <td className="py-2.5 px-3 text-slate-700 dark:text-slate-200 whitespace-nowrap">
                                  {row.currentSize}
                                </td>
                                <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                  {row.currentFileSize}
                                </td>
                                <td className="py-2.5 px-3 capitalize font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">
                                  {row.displayMode}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Embedded Live Preview Canvas */}
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-100">
                    Live Section Preview ({viewport})
                  </span>
                  <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                    {previewFrameWidth} · {activeSpec.aspectRatioLabel} · {previewCols} col ·{' '}
                    {activeSection.imageFit}
                  </span>
                </div>
                <div className="p-4 sm:p-6 bg-slate-100 dark:bg-slate-950 overflow-x-auto flex justify-center">
                  <SectionPreviewFrame
                    section={activeSection}
                    specRatioCss={aspectRatioToCss(activeSection.aspectRatio)}
                    widthCss={previewFrameWidth}
                    cols={previewCols}
                    gapPx={previewGap}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}

function SectionPreviewFrame({
  section,
  specRatioCss,
  widthCss,
  cols,
  gapPx,
}: {
  section: ShowcaseSectionConfig;
  specRatioCss: string | null;
  widthCss: string;
  cols: number;
  gapPx: number;
}) {
  const safeBgColor = isSafeCssColor(section.backgroundColor) || '#0B1F3A';
  const safeGradFrom = isSafeCssColor(section.gradientFrom) || '#0B1F3A';
  const safeGradTo = isSafeCssColor(section.gradientTo) || '#1D4ED8';
  const safeBgImg = isSafeImageUrl(section.backgroundImageUrl);
  const safeBorderColor = isSafeCssColor(section.borderColor) || '#CBD5E1';

  const bgStyle: React.CSSProperties =
    section.backgroundType === 'solid'
      ? { backgroundColor: safeBgColor }
      : section.backgroundType === 'gradient'
      ? {
          backgroundImage: `linear-gradient(${
            section.gradientDirection === 'to-r'
              ? '90deg'
              : section.gradientDirection === 'to-b'
              ? '180deg'
              : section.gradientDirection === 'to-tr'
              ? '45deg'
              : '135deg'
          }, ${safeGradFrom}, ${safeGradTo})`,
        }
      : section.backgroundType === 'image'
      ? { backgroundColor: safeBgColor }
      : {};

  const enabledCards = section.cards.filter((c) => c.enabled !== false);
  const previewItems =
    enabledCards.length > 0
      ? enabledCards
      : Array.from({ length: Math.min(4, Math.max(1, cols)) }).map((_, idx) => ({
          id: `placeholder-${idx}`,
          name: `${section.name} #${idx + 1}`,
          imageUrl: '',
          captionTitle: `${section.cardWidthPx} × ${section.cardHeightPx} px`,
          objectPosition: section.imagePosition,
          imageFit: section.imageFit,
        }));

  const isDarkSurface =
    section.backgroundType === 'solid' ||
    section.backgroundType === 'gradient' ||
    section.backgroundType === 'image';

  return (
    <div
      className="relative overflow-hidden transition-all duration-200 bg-white dark:bg-slate-900"
      style={{
        width: widthCss,
        maxWidth: '100%',
        padding: `${Math.min(40, section.paddingY)}px ${Math.min(36, section.paddingX)}px`,
        borderRadius: `${section.borderRadiusPx}px`,
        border:
          section.borderStyle !== 'none' && section.borderWidthPx > 0
            ? `${section.borderWidthPx}px ${section.borderStyle} ${safeBorderColor}`
            : '1px solid rgba(148,163,184,0.35)',
        opacity: section.enabled ? 1 : 0.45,
        ...bgStyle,
      }}
    >
      {section.backgroundType === 'image' && safeBgImg && (
        <>
          <img
            src={safeBgImg}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
            style={{
              opacity: Math.max(0, Math.min(100, section.backgroundOpacity)) / 100,
              objectPosition: section.imagePosition,
            }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundColor: safeBgColor,
              opacity: Math.max(0, Math.min(100, section.overlayOpacity)) / 100,
            }}
          />
        </>
      )}

      <div className="relative z-10 space-y-4">
        {(section.id === 'promo_cta' || section.id === 'custom_promo') && (
          <div className={`text-center max-w-xl mx-auto space-y-2 ${isDarkSurface ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
            {section.eyebrowText && (
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                {section.eyebrowText}
              </p>
            )}
            <h3 className="text-xl font-bold font-display">
              {section.headingText || section.name}
            </h3>
            {section.subtitleText && (
              <p className={`text-xs ${isDarkSurface ? 'text-slate-200' : 'text-slate-600 dark:text-slate-300'}`}>
                {section.subtitleText}
              </p>
            )}
          </div>
        )}

        <div
          className="grid"
          style={{
            gridTemplateColumns: `repeat(${Math.max(1, cols)}, minmax(0, 1fr))`,
            gap: `${gapPx}px`,
          }}
        >
          {previewItems.slice(0, 6).map((item) => {
            const fit = item.imageFit || section.imageFit || 'cover';
            return (
              <div
                key={item.id}
                className="overflow-hidden border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800"
                style={{ borderRadius: `${Math.min(28, section.borderRadiusPx)}px` }}
              >
                <div
                  className="relative w-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center overflow-hidden"
                  style={{
                    aspectRatio: fit === 'auto' ? 'auto' : specRatioCss || '4 / 3',
                    minHeight: '96px',
                  }}
                >
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className={`w-full ${
                        fit === 'contain'
                          ? 'h-full object-contain p-2'
                          : fit === 'auto'
                          ? 'h-auto object-scale-down'
                          : 'h-full object-cover'
                      }`}
                      style={{ objectPosition: item.objectPosition || section.imagePosition }}
                    />
                  ) : (
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-300 tabular-nums px-2 text-center">
                      {item.captionTitle || item.name}
                    </span>
                  )}
                </div>
                <div className="p-2.5 text-[11px] font-semibold text-slate-800 dark:text-slate-100 truncate">
                  {item.name}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function NumberField({
  label,
  value,
  min,
  max,
  disabled,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  disabled?: boolean;
  onChange: (val: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">{label}</label>
      <input
        type="number"
        min={min}
        max={max}
        disabled={disabled}
        value={Number.isFinite(value) ? value : 0}
        onChange={(e) => {
          const parsed = Number(e.target.value);
          if (Number.isFinite(parsed)) {
            onChange(Math.max(min, Math.min(max, Math.round(parsed))));
          }
        }}
        className="w-full px-2.5 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 tabular-nums disabled:opacity-55"
      />
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-2.5 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
      />
    </div>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">{label}</label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={isSafeCssColor(value) && value.startsWith('#') ? value.slice(0, 7) : '#0B1F3A'}
          onChange={(e) => onChange(e.target.value)}
          className="w-8 h-8 rounded border border-slate-300 dark:border-slate-700 cursor-pointer shrink-0 bg-transparent p-0"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 min-w-0 px-2 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100"
        />
      </div>
    </div>
  );
}

function RangeField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (val: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <label className="font-semibold text-slate-700 dark:text-slate-300">{label}</label>
        <span className="tabular-nums text-slate-500">{Math.round(value)}%</span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.max(0, Math.min(100, value))}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[#1D4ED8]"
      />
    </div>
  );
}

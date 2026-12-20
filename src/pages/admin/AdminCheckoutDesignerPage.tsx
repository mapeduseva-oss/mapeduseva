import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  BookOpen,
  Check,
  ExternalLink,
  Eye,
  LayoutTemplate,
  Lock,
  Palette,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import { AdminShell } from '../../components/AdminShell';
import { useAuth } from '../../contexts/AuthContext';
import { useSettings } from '../../contexts/SettingsContext';
import { GENERATED_ASSETS } from '../../data/demoSeedData';
import { saveWebsiteSettings, writeAuditLog } from '../../services/firestoreService';
import { uploadCmsImageWithFallback } from '../../services/storageService';
import {
  CHECKOUT_THEME_PRESETS,
  DEFAULT_CHECKOUT_PAGE_CONFIG,
  getCheckoutShadowCss,
  isSafeBgImageUrl,
  resolveCheckoutPageConfig,
  sanitizeHexOrFallback,
} from '../../utils/checkoutDefaults';
import type { CheckoutPageConfig } from '../../types/academy';

type DesignerTab = 'copy' | 'layout' | 'colors' | 'elements';
type PreviewMode = 'cart' | 'billing' | 'empty';

function ColorField({
  label,
  value,
  fallback,
  onChange,
}: {
  label: string;
  value: string;
  fallback: string;
  onChange: (next: string) => void;
}) {
  const safeHex = /^#[0-9a-fA-F]{6}$/.test((value || '').trim()) ? value.trim() : fallback;
  return (
    <div className="space-y-1">
      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
        {label}
      </label>
      <div className="flex items-center gap-1.5">
        <input
          type="color"
          value={safeHex}
          onChange={(e) => onChange(e.target.value)}
          className="w-8 h-8 rounded border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent p-0.5 shrink-0"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 min-w-0 px-2 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
        />
      </div>
    </div>
  );
}

function NumberSliderField({
  label,
  value,
  min,
  max,
  step = 1,
  unit = 'px',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (next: number) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <label className="font-semibold text-slate-600 dark:text-slate-300">{label}</label>
        <span className="font-mono text-slate-500 tabular-nums">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[#1D4ED8] cursor-pointer"
      />
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 cursor-pointer text-xs hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
      <span className="font-medium text-slate-700 dark:text-slate-200">{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="accent-[#1D4ED8] w-4 h-4 shrink-0"
      />
    </label>
  );
}

export function AdminCheckoutDesignerPage() {
  const { firebaseUser } = useAuth();
  const { settings, refreshSettings, setPreviewCheckoutConfig, clearPreview } = useSettings();

  const [activeTab, setActiveTab] = useState<DesignerTab>('copy');
  const [previewMode, setPreviewMode] = useState<PreviewMode>('cart');
  const [draft, setDraft] = useState<Required<CheckoutPageConfig>>(() =>
    resolveCheckoutPageConfig(settings.checkoutPageConfig)
  );
  const [newTrustNote, setNewTrustNote] = useState('');
  const [uploadingBg, setUploadingBg] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const patchDraft = (patch: Partial<CheckoutPageConfig>) => {
    setDraft((prev) => {
      const next = resolveCheckoutPageConfig({ ...prev, ...patch });
      setPreviewCheckoutConfig(next);
      return next;
    });
  };

  const handleApplyPreset = (patch: Partial<CheckoutPageConfig>) => {
    patchDraft(patch);
    setNotice(null);
  };

  const handleReset = () => {
    const fresh = { ...DEFAULT_CHECKOUT_PAGE_CONFIG };
    setDraft(fresh);
    setPreviewCheckoutConfig(fresh);
    setNotice({ type: 'ok', text: 'Draft reset to Classic Gold defaults. Click Save & Publish to apply.' });
  };

  const handleBgUpload = async (file?: File | null) => {
    if (!file) return;
    setUploadingBg(true);
    setNotice(null);
    try {
      const { url } = await uploadCmsImageWithFallback('checkout-bg', file);
      patchDraft({ pageBgImageUrl: url });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to upload background image.',
      });
    } finally {
      setUploadingBg(false);
    }
  };

  const handlePublish = async () => {
    setSaving(true);
    setNotice(null);
    try {
      const cleanConfig = resolveCheckoutPageConfig(draft);
      await saveWebsiteSettings({ checkoutPageConfig: cleanConfig });
      await writeAuditLog({
        adminId: firebaseUser?.uid || '',
        adminEmail: firebaseUser?.email || '',
        action: 'UPDATE_CHECKOUT_PAGE_DESIGN',
        resourceType: 'websiteSettings',
        resourceId: 'main',
        details: `Updated checkout page design (layout: ${cleanConfig.layoutStyle}, title: ${cleanConfig.pageTitle})`,
      });
      clearPreview();
      await refreshSettings();
      setDraft(cleanConfig);
      setNotice({
        type: 'ok',
        text: 'Checkout page design published live to the website.',
      });
    } catch (err) {
      setNotice({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to publish checkout page design.',
      });
    } finally {
      setSaving(false);
    }
  };

  const previewShadow = useMemo(() => getCheckoutShadowCss(draft.cardShadow), [draft.cardShadow]);
  const hasBgImg = isSafeBgImageUrl(draft.pageBgImageUrl);

  return (
    <AdminShell title="Checkout Page Designer">
      <div className="space-y-6">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="space-y-0.5">
            <h2 className="text-sm font-bold text-[#0B1F3A] dark:text-white font-display flex items-center gap-2">
              <LayoutTemplate className="w-4 h-4 text-[#1D4ED8]" />
              Fully Customizable Checkout &amp; Shopping Cart Designer
            </h2>
            <p className="text-xs text-slate-500">
              Adjust layout, headings, button text, colors, card shadows, spacing, visibility toggles, and trust badges.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/checkout"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open Live Checkout
            </Link>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Default
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handlePublish}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-[#1D4ED8] hover:bg-[#1E40AF] text-white disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Publishing...' : 'Save & Publish'}
            </button>
          </div>
        </div>

        {notice && (
          <div
            className={`px-4 py-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
              notice.type === 'ok'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
            }`}
          >
            {notice.type === 'ok' && <Check className="w-4 h-4 shrink-0" />}
            <span>{notice.text}</span>
          </div>
        )}

        {/* Quick Theme Presets */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#0B1F3A] dark:text-white">
            <Sparkles className="w-4 h-4 text-amber-500" />
            Quick Theme Presets
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {CHECKOUT_THEME_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleApplyPreset(preset.patch)}
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-[#1D4ED8] bg-slate-50/70 dark:bg-slate-950/60 text-left flex items-center gap-3 transition-colors cursor-pointer"
              >
                <span
                  className="w-8 h-8 rounded-lg border border-black/10 shrink-0"
                  style={{ backgroundColor: preset.swatch }}
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {preset.label}
                  </p>
                  <p className="text-[11px] text-slate-500 line-clamp-1">{preset.description}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Main Split: Controls + Live Interactive Preview */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Controls Panel */}
          <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            {/* Tabs */}
            <div className="grid grid-cols-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
              {(
                [
                  { id: 'copy', label: 'Copy', icon: Type },
                  { id: 'layout', label: 'Layout', icon: LayoutTemplate },
                  { id: 'colors', label: 'Colors', icon: Palette },
                  { id: 'elements', label: 'Show/Hide', icon: SlidersHorizontal },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-3 px-2 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
                      active
                        ? 'border-[#1D4ED8] text-[#1D4ED8] bg-white dark:bg-slate-900'
                        : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="p-5 space-y-4 max-h-[72vh] overflow-y-auto text-xs">
              {/* TAB 1: COPY & HEADINGS */}
              {activeTab === 'copy' && (
                <div className="space-y-3.5">
                  <div className="space-y-1">
                    <label className="block font-semibold">Cart Page Heading</label>
                    <input
                      type="text"
                      value={draft.pageTitle}
                      onChange={(e) => patchDraft({ pageTitle: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block font-semibold">Optional Subtitle Under Heading</label>
                    <input
                      type="text"
                      value={draft.pageSubtitle}
                      onChange={(e) => patchDraft({ pageSubtitle: e.target.value })}
                      placeholder="Leave blank for clean reference heading"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block font-semibold">Heading Alignment</label>
                      <div className="inline-flex w-full rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden">
                        {(
                          [
                            { id: 'left', icon: AlignLeft },
                            { id: 'center', icon: AlignCenter },
                            { id: 'right', icon: AlignRight },
                          ] as const
                        ).map((a) => {
                          const Icon = a.icon;
                          const active = draft.titleAlignment === a.id;
                          return (
                            <button
                              key={a.id}
                              type="button"
                              onClick={() => patchDraft({ titleAlignment: a.id })}
                              className={`flex-1 py-2 flex items-center justify-center cursor-pointer ${
                                active
                                  ? 'bg-[#1D4ED8] text-white'
                                  : 'bg-white dark:bg-slate-950 text-slate-600'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="block font-semibold">Currency Symbol</label>
                      <input
                        type="text"
                        maxLength={6}
                        value={draft.currencySymbol}
                        onChange={(e) => patchDraft({ currencySymbol: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                  </div>

                  <NumberSliderField
                    label="Heading Font Size"
                    value={draft.titleFontSizePx}
                    min={22}
                    max={52}
                    onChange={(v) => patchDraft({ titleFontSizePx: v })}
                  />

                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block font-semibold">Summary Card Title</label>
                      <input
                        type="text"
                        value={draft.summaryTitle}
                        onChange={(e) => patchDraft({ summaryTitle: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block font-semibold">Subtotal Label</label>
                      <input
                        type="text"
                        value={draft.subtotalLabel}
                        onChange={(e) => patchDraft({ subtotalLabel: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block font-semibold">Discount Label</label>
                      <input
                        type="text"
                        value={draft.discountLabel}
                        onChange={(e) => patchDraft({ discountLabel: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block font-semibold">Total Label</label>
                      <input
                        type="text"
                        value={draft.totalLabel}
                        onChange={(e) => patchDraft({ totalLabel: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block font-semibold">Primary Button Text</label>
                      <input
                        type="text"
                        value={draft.proceedButtonText}
                        onChange={(e) => patchDraft({ proceedButtonText: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block font-semibold">Clear Cart Button Text</label>
                      <input
                        type="text"
                        value={draft.clearCartButtonText}
                        onChange={(e) => patchDraft({ clearCartButtonText: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block font-semibold">Remove Link Text</label>
                      <input
                        type="text"
                        value={draft.removeButtonText}
                        onChange={(e) => patchDraft({ removeButtonText: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block font-semibold">Caption Under Price Box</label>
                      <input
                        type="text"
                        value={draft.fixedFeeCaption}
                        onChange={(e) => patchDraft({ fixedFeeCaption: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                    <p className="font-bold text-slate-700 dark:text-slate-200">
                      Step 2 (Billing &amp; Gateway) Copy
                    </p>
                    <input
                      type="text"
                      value={draft.billingHeaderTitle}
                      onChange={(e) => patchDraft({ billingHeaderTitle: e.target.value })}
                      placeholder="Billing header title"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <textarea
                      rows={2}
                      value={draft.billingHeaderSubtitle}
                      onChange={(e) => patchDraft({ billingHeaderSubtitle: e.target.value })}
                      placeholder="Billing header subtitle"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <input
                      type="text"
                      value={draft.payButtonPrefix}
                      onChange={(e) => patchDraft({ payButtonPrefix: e.target.value })}
                      placeholder="Proceed for Payment"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>

                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                    <p className="font-bold text-slate-700 dark:text-slate-200">Empty Cart Copy</p>
                    <input
                      type="text"
                      value={draft.emptyCartTitle}
                      onChange={(e) => patchDraft({ emptyCartTitle: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <textarea
                      rows={2}
                      value={draft.emptyCartSubtitle}
                      onChange={(e) => patchDraft({ emptyCartSubtitle: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <div className="grid grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={draft.emptyPrimaryCtaText}
                        onChange={(e) => patchDraft({ emptyPrimaryCtaText: e.target.value })}
                        placeholder="Browse Courses"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                      <input
                        type="text"
                        value={draft.emptySecondaryCtaText}
                        onChange={(e) => patchDraft({ emptySecondaryCtaText: e.target.value })}
                        placeholder="Explore Video Tutorials"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: LAYOUT & SPACING */}
              {activeTab === 'layout' && (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="block font-semibold">Cart Column Layout</label>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'two_column', label: 'Items Left / Summary Right' },
                          { id: 'reversed', label: 'Summary Left / Items Right' },
                          { id: 'stacked', label: 'Stacked Vertical' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => patchDraft({ layoutStyle: opt.id })}
                          className={`p-2 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                            draft.layoutStyle === opt.id
                              ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8]'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block font-semibold">Card Shadow</label>
                    <div className="grid grid-cols-4 gap-2">
                      {(['none', 'soft', 'medium', 'strong'] as const).map((sh) => (
                        <button
                          key={sh}
                          type="button"
                          onClick={() => patchDraft({ cardShadow: sh })}
                          className={`py-1.5 rounded-lg border text-[11px] font-semibold capitalize cursor-pointer ${
                            draft.cardShadow === sh
                              ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8]'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {sh}
                        </button>
                      ))}
                    </div>
                  </div>

                  <NumberSliderField
                    label="Container Max Width"
                    value={draft.containerMaxWidthPx}
                    min={800}
                    max={1440}
                    step={8}
                    onChange={(v) => patchDraft({ containerMaxWidthPx: v })}
                  />
                  <NumberSliderField
                    label="Vertical Page Padding"
                    value={draft.pagePaddingY}
                    min={20}
                    max={96}
                    onChange={(v) => patchDraft({ pagePaddingY: v })}
                  />
                  <NumberSliderField
                    label="Gap Between Cards"
                    value={draft.cardGapPx}
                    min={12}
                    max={48}
                    onChange={(v) => patchDraft({ cardGapPx: v })}
                  />
                  <NumberSliderField
                    label="Card Border Radius"
                    value={draft.cardBorderRadiusPx}
                    min={0}
                    max={32}
                    onChange={(v) => patchDraft({ cardBorderRadiusPx: v })}
                  />
                  <NumberSliderField
                    label="Card Inner Padding"
                    value={draft.cardPaddingPx}
                    min={14}
                    max={44}
                    onChange={(v) => patchDraft({ cardPaddingPx: v })}
                  />
                  <NumberSliderField
                    label="Button Border Radius"
                    value={draft.buttonBorderRadiusPx}
                    min={0}
                    max={28}
                    onChange={(v) => patchDraft({ buttonBorderRadiusPx: v })}
                  />

                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3">
                    <p className="font-bold text-slate-700 dark:text-slate-200">
                      Item Thumbnail Dimensions
                    </p>
                    <NumberSliderField
                      label="Thumbnail Width"
                      value={draft.thumbnailWidthPx}
                      min={68}
                      max={200}
                      onChange={(v) => patchDraft({ thumbnailWidthPx: v })}
                    />
                    <NumberSliderField
                      label="Thumbnail Height"
                      value={draft.thumbnailHeightPx}
                      min={48}
                      max={140}
                      onChange={(v) => patchDraft({ thumbnailHeightPx: v })}
                    />
                    <NumberSliderField
                      label="Thumbnail Radius"
                      value={draft.thumbnailRadiusPx}
                      min={0}
                      max={24}
                      onChange={(v) => patchDraft({ thumbnailRadiusPx: v })}
                    />
                  </div>
                </div>
              )}

              {/* TAB 3: COLORS & BACKGROUND */}
              {activeTab === 'colors' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <ColorField
                      label="Page Background"
                      value={draft.pageBgColor}
                      fallback="#F8FAFC"
                      onChange={(v) => patchDraft({ pageBgColor: v })}
                    />
                    <ColorField
                      label="Page Title Color"
                      value={draft.titleColor}
                      fallback="#1F2937"
                      onChange={(v) => patchDraft({ titleColor: v })}
                    />
                    <ColorField
                      label="Items Card BG"
                      value={draft.cardBgColor}
                      fallback="#FFFFFF"
                      onChange={(v) => patchDraft({ cardBgColor: v })}
                    />
                    <ColorField
                      label="Items Card Border"
                      value={draft.cardBorderColor}
                      fallback="#F1F5F9"
                      onChange={(v) => patchDraft({ cardBorderColor: v })}
                    />
                    <ColorField
                      label="Divider Line"
                      value={draft.dividerColor}
                      fallback="#F1F5F9"
                      onChange={(v) => patchDraft({ dividerColor: v })}
                    />
                    <ColorField
                      label="Summary Card BG"
                      value={draft.summaryBgColor}
                      fallback="#FFFFFF"
                      onChange={(v) => patchDraft({ summaryBgColor: v })}
                    />
                    <ColorField
                      label="Summary Border"
                      value={draft.summaryBorderColor}
                      fallback="#F1F5F9"
                      onChange={(v) => patchDraft({ summaryBorderColor: v })}
                    />
                    <ColorField
                      label="Main Text"
                      value={draft.textColor}
                      fallback="#1E293B"
                      onChange={(v) => patchDraft({ textColor: v })}
                    />
                    <ColorField
                      label="Muted / Label Text"
                      value={draft.mutedTextColor}
                      fallback="#64748B"
                      onChange={(v) => patchDraft({ mutedTextColor: v })}
                    />
                    <ColorField
                      label="Price Box BG"
                      value={draft.priceBoxBgColor}
                      fallback="#FFFFFF"
                      onChange={(v) => patchDraft({ priceBoxBgColor: v })}
                    />
                    <ColorField
                      label="Price Box Border"
                      value={draft.priceBoxBorderColor}
                      fallback="#E2E8F0"
                      onChange={(v) => patchDraft({ priceBoxBorderColor: v })}
                    />
                    <ColorField
                      label="Price Text Color"
                      value={draft.priceTextColor}
                      fallback="#1D4ED8"
                      onChange={(v) => patchDraft({ priceTextColor: v })}
                    />
                    <ColorField
                      label="Remove Link Color"
                      value={draft.removeButtonColor}
                      fallback="#F43F5E"
                      onChange={(v) => patchDraft({ removeButtonColor: v })}
                    />
                    <ColorField
                      label="Trust Icon Color"
                      value={draft.trustBadgeColor}
                      fallback="#1D4ED8"
                      onChange={(v) => patchDraft({ trustBadgeColor: v })}
                    />
                    <ColorField
                      label="Primary CTA BG"
                      value={draft.primaryButtonBg}
                      fallback="#CFA82E"
                      onChange={(v) => patchDraft({ primaryButtonBg: v })}
                    />
                    <ColorField
                      label="Primary CTA Text"
                      value={draft.primaryButtonTextColor}
                      fallback="#FFFFFF"
                      onChange={(v) => patchDraft({ primaryButtonTextColor: v })}
                    />
                    <ColorField
                      label="Secondary Border"
                      value={draft.secondaryButtonBorderColor}
                      fallback="#CFA82E"
                      onChange={(v) => patchDraft({ secondaryButtonBorderColor: v })}
                    />
                    <ColorField
                      label="Secondary Text"
                      value={draft.secondaryButtonTextColor}
                      fallback="#B8921F"
                      onChange={(v) => patchDraft({ secondaryButtonTextColor: v })}
                    />
                    <ColorField
                      label="Step 2 Header BG"
                      value={draft.billingHeaderBgColor}
                      fallback="#0B1F3A"
                      onChange={(v) => patchDraft({ billingHeaderBgColor: v })}
                    />
                    <ColorField
                      label="Step 2 Header Text"
                      value={draft.billingHeaderTextColor}
                      fallback="#FFFFFF"
                      onChange={(v) => patchDraft({ billingHeaderTextColor: v })}
                    />
                    <ColorField
                      label="Step 2 Accent"
                      value={draft.billingAccentColor}
                      fallback="#1D4ED8"
                      onChange={(v) => patchDraft({ billingAccentColor: v })}
                    />
                  </div>

                  {/* Background Image Upload */}
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                    <label className="block font-semibold">
                      Optional Checkout Page Background Image
                    </label>
                    <input
                      type="text"
                      value={draft.pageBgImageUrl}
                      onChange={(e) => patchDraft({ pageBgImageUrl: e.target.value })}
                      placeholder="https://... or upload below"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        {uploadingBg ? 'Uploading...' : 'Upload Image'}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="sr-only"
                          onChange={(e) => handleBgUpload(e.target.files?.[0])}
                        />
                      </label>
                      {draft.pageBgImageUrl && (
                        <button
                          type="button"
                          onClick={() => patchDraft({ pageBgImageUrl: '' })}
                          className="text-rose-600 font-semibold hover:underline cursor-pointer"
                        >
                          Clear Image
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: ELEMENTS, BANNER & TRUST NOTES */}
              {activeTab === 'elements' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-2">
                    <ToggleRow
                      label="Show Item Thumbnails"
                      checked={draft.showThumbnails}
                      onChange={(v) => patchDraft({ showThumbnails: v })}
                    />
                    <ToggleRow
                      label="Show Instructor Name"
                      checked={draft.showInstructor}
                      onChange={(v) => patchDraft({ showInstructor: v })}
                    />
                    <ToggleRow
                      label="Show Duration / Level Metadata"
                      checked={draft.showMetadata}
                      onChange={(v) => patchDraft({ showMetadata: v })}
                    />
                    <ToggleRow
                      label="Show Bordered Price Box"
                      checked={draft.showPriceBox}
                      onChange={(v) => patchDraft({ showPriceBox: v })}
                    />
                    <ToggleRow
                      label="Show Caption Under Price"
                      checked={draft.showPriceCaption}
                      onChange={(v) => patchDraft({ showPriceCaption: v })}
                    />
                    <ToggleRow
                      label="Show Remove Item Button"
                      checked={draft.showRemoveButton}
                      onChange={(v) => patchDraft({ showRemoveButton: v })}
                    />
                    <ToggleRow
                      label="Show Clear Cart Button"
                      checked={draft.showClearCartButton}
                      onChange={(v) => patchDraft({ showClearCartButton: v })}
                    />
                    <ToggleRow
                      label="Show Discount Row in Cart Summary"
                      checked={draft.showDiscountRow}
                      onChange={(v) => patchDraft({ showDiscountRow: v })}
                    />
                    <ToggleRow
                      label="Show Promo / Coupon Box in Cart View"
                      checked={draft.showCouponInCart}
                      onChange={(v) => patchDraft({ showCouponInCart: v })}
                    />
                    <ToggleRow
                      label="Show Trust Notes in Cart Summary"
                      checked={draft.showTrustBadgesInCart}
                      onChange={(v) => patchDraft({ showTrustBadgesInCart: v })}
                    />
                    <ToggleRow
                      label="Show Progress Steps (Billing Step)"
                      checked={draft.showProgressSteps}
                      onChange={(v) => patchDraft({ showProgressSteps: v })}
                    />
                    <ToggleRow
                      label="Show Security Lock Badge (Billing Step)"
                      checked={draft.showSecurityBadge}
                      onChange={(v) => patchDraft({ showSecurityBadge: v })}
                    />
                    <ToggleRow
                      label="Show GSTIN Input Option"
                      checked={draft.showGstinOption}
                      onChange={(v) => patchDraft({ showGstinOption: v })}
                    />
                    <ToggleRow
                      label="Show GST Breakdown Lines"
                      checked={draft.showGstBreakdown}
                      onChange={(v) => patchDraft({ showGstBreakdown: v })}
                    />
                    <ToggleRow
                      label="Show List Price Savings"
                      checked={draft.showListSavings}
                      onChange={(v) => patchDraft({ showListSavings: v })}
                    />
                  </div>

                  {/* Announcement Banner */}
                  <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-2.5">
                    <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.bannerEnabled}
                        onChange={(e) => patchDraft({ bannerEnabled: e.target.checked })}
                      />
                      Show Top Announcement Banner
                    </label>
                    {draft.bannerEnabled && (
                      <>
                        <input
                          type="text"
                          value={draft.bannerText}
                          onChange={(e) => patchDraft({ bannerText: e.target.value })}
                          placeholder="e.g. Limited-time offer: Use WELCOME10 for 10% off!"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                        <div className="grid grid-cols-2 gap-2.5">
                          <ColorField
                            label="Banner BG"
                            value={draft.bannerBgColor}
                            fallback="#FEF3C7"
                            onChange={(v) => patchDraft({ bannerBgColor: v })}
                          />
                          <ColorField
                            label="Banner Text"
                            value={draft.bannerTextColor}
                            fallback="#92400E"
                            onChange={(v) => patchDraft({ bannerTextColor: v })}
                          />
                        </div>
                      </>
                    )}
                  </div>

                  {/* Trust Notes */}
                  <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-2.5">
                    <p className="font-bold">Trust / Guarantee Notes (up to 8)</p>
                    <div className="space-y-1.5">
                      {draft.trustNotes.map((note, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={note}
                            onChange={(e) => {
                              const next = [...draft.trustNotes];
                              next[idx] = e.target.value;
                              patchDraft({ trustNotes: next });
                            }}
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              patchDraft({
                                trustNotes: draft.trustNotes.filter((_, i) => i !== idx),
                              })
                            }
                            className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                            aria-label="Delete trust note"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                    {draft.trustNotes.length < 8 && (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newTrustNote}
                          onChange={(e) => setNewTrustNote(e.target.value)}
                          placeholder="Add trust note..."
                          className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const clean = newTrustNote.trim();
                            if (!clean) return;
                            patchDraft({ trustNotes: [...draft.trustNotes, clean] });
                            setNewTrustNote('');
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white font-semibold cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1">
                    <label className="block font-semibold">Optional Footer Disclaimer / Note</label>
                    <textarea
                      rows={2}
                      value={draft.customFooterNote}
                      onChange={(e) => patchDraft({ customFooterNote: e.target.value })}
                      placeholder="Displayed cleanly beneath the checkout cards"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Live Interactive Preview */}
          <div className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden xl:sticky xl:top-20">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#0B1F3A] dark:text-white">
                <Eye className="w-4 h-4 text-[#1D4ED8]" />
                Live Preview
              </div>
              <div className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden bg-white dark:bg-slate-900">
                {(
                  [
                    { id: 'cart', label: 'Cart View' },
                    { id: 'billing', label: 'Step 2 Header' },
                    { id: 'empty', label: 'Empty Cart' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPreviewMode(m.id)}
                    className={`px-3 py-1 text-[11px] font-semibold cursor-pointer ${
                      previewMode === m.id
                        ? 'bg-[#1D4ED8] text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {previewMode === 'billing' ? (
              <div
                className="p-6 space-y-4"
                style={{
                  backgroundColor: sanitizeHexOrFallback(draft.billingHeaderBgColor, '#0B1F3A'),
                  color: sanitizeHexOrFallback(draft.billingHeaderTextColor, '#FFFFFF'),
                }}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold opacity-80">← Back to Shopping Cart</p>
                    <h3 className="text-xl font-bold font-display">
                      {draft.billingHeaderTitle || 'Course Checkout'}
                    </h3>
                    <p className="text-xs opacity-80 max-w-md">
                      {draft.billingHeaderSubtitle}
                    </p>
                  </div>
                  {draft.showSecurityBadge && (
                    <div className="inline-flex items-center gap-1.5 text-[11px] px-3 py-1.5 rounded-lg bg-white/10 border border-white/15">
                      <Lock className="w-3.5 h-3.5 text-emerald-300" />
                      <span>256-Bit Encrypted Checkout</span>
                    </div>
                  )}
                </div>
                {draft.showProgressSteps && (
                  <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-white/15 text-[11px]">
                    {['1. Billing & Gateway', '2. Payment Mode Details', '3. Confirmation'].map(
                      (label, idx) => (
                        <span
                          key={label}
                          className="px-2.5 py-1 rounded-full font-semibold"
                          style={
                            idx === 0
                              ? {
                                  backgroundColor: sanitizeHexOrFallback(
                                    draft.billingAccentColor,
                                    '#1D4ED8'
                                  ),
                                  color: '#FFFFFF',
                                }
                              : { backgroundColor: 'rgba(255,255,255,0.1)' }
                          }
                        >
                          {label}
                        </span>
                      )
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div
                className="relative overflow-hidden"
                style={{
                  backgroundColor: sanitizeHexOrFallback(draft.pageBgColor, '#F8FAFC'),
                  backgroundImage: hasBgImg ? `url("${draft.pageBgImageUrl}")` : undefined,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  paddingTop: `${Math.min(72, Math.max(20, draft.pagePaddingY * 0.65))}px`,
                  paddingBottom: `${Math.min(72, Math.max(20, draft.pagePaddingY * 0.65))}px`,
                  paddingLeft: '20px',
                  paddingRight: '20px',
                }}
              >
                <div className="space-y-5 max-w-full mx-auto">
                  {draft.bannerEnabled && draft.bannerText.trim() && (
                    <div
                      className="px-4 py-2 rounded-lg text-xs font-semibold text-center"
                      style={{
                        backgroundColor: sanitizeHexOrFallback(draft.bannerBgColor, '#FEF3C7'),
                        color: sanitizeHexOrFallback(draft.bannerTextColor, '#92400E'),
                      }}
                    >
                      {draft.bannerText}
                    </div>
                  )}

                  <div style={{ textAlign: draft.titleAlignment }}>
                    <h3
                      className="font-extrabold font-display leading-tight"
                      style={{
                        color: sanitizeHexOrFallback(draft.titleColor, '#1F2937'),
                        fontSize: `${Math.min(40, Math.max(20, draft.titleFontSizePx * 0.85))}px`,
                      }}
                    >
                      {draft.pageTitle || 'Your Shopping Cart'}
                    </h3>
                    {draft.pageSubtitle.trim() && (
                      <p
                        className="text-xs mt-1"
                        style={{ color: sanitizeHexOrFallback(draft.mutedTextColor, '#64748B') }}
                      >
                        {draft.pageSubtitle}
                      </p>
                    )}
                  </div>

                  {previewMode === 'empty' ? (
                    <div
                      className="p-8 text-center border border-dashed space-y-3"
                      style={{
                        backgroundColor: sanitizeHexOrFallback(draft.cardBgColor, '#FFFFFF'),
                        borderColor: sanitizeHexOrFallback(draft.cardBorderColor, '#CBD5E1'),
                        borderRadius: `${draft.cardBorderRadiusPx}px`,
                        boxShadow: previewShadow,
                      }}
                    >
                      <BookOpen
                        className="w-8 h-8 mx-auto"
                        style={{ color: sanitizeHexOrFallback(draft.mutedTextColor, '#64748B') }}
                      />
                      <p
                        className="text-sm font-bold"
                        style={{ color: sanitizeHexOrFallback(draft.textColor, '#1E293B') }}
                      >
                        {draft.emptyCartTitle}
                      </p>
                      <p
                        className="text-[11px] max-w-sm mx-auto"
                        style={{ color: sanitizeHexOrFallback(draft.mutedTextColor, '#64748B') }}
                      >
                        {draft.emptyCartSubtitle}
                      </p>
                      <div className="flex flex-wrap justify-center gap-2 pt-1">
                        <span
                          className="px-4 py-2 text-[11px] font-semibold"
                          style={{
                            backgroundColor: draft.primaryButtonBg,
                            color: draft.primaryButtonTextColor,
                            borderRadius: `${draft.buttonBorderRadiusPx}px`,
                          }}
                        >
                          {draft.emptyPrimaryCtaText}
                        </span>
                        <span
                          className="px-4 py-2 text-[11px] font-semibold border"
                          style={{
                            borderColor: draft.secondaryButtonBorderColor,
                            color: draft.secondaryButtonTextColor,
                            borderRadius: `${draft.buttonBorderRadiusPx}px`,
                          }}
                        >
                          {draft.emptySecondaryCtaText}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div
                      className={
                        draft.layoutStyle === 'stacked'
                          ? 'flex flex-col'
                          : 'grid grid-cols-1 lg:grid-cols-12 items-start'
                      }
                      style={{ gap: `${Math.min(36, draft.cardGapPx * 0.75)}px` }}
                    >
                      {/* Items Card */}
                      <div
                        className={
                          draft.layoutStyle === 'stacked'
                            ? 'w-full'
                            : draft.layoutStyle === 'reversed'
                            ? 'lg:col-span-8 lg:order-2'
                            : 'lg:col-span-8'
                        }
                        style={{
                          backgroundColor: draft.cardBgColor,
                          border: `1px solid ${draft.cardBorderColor}`,
                          borderRadius: `${draft.cardBorderRadiusPx}px`,
                          boxShadow: previewShadow,
                          padding: `${Math.min(32, draft.cardPaddingPx * 0.75)}px`,
                        }}
                      >
                        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3.5">
                          {draft.showThumbnails && (
                            <img
                              src={GENERATED_ASSETS.webEng}
                              alt="Sample course"
                              className="object-cover shrink-0 border border-slate-200"
                              style={{
                                width: `${Math.min(130, draft.thumbnailWidthPx * 0.8)}px`,
                                height: `${Math.min(90, draft.thumbnailHeightPx * 0.8)}px`,
                                borderRadius: `${draft.thumbnailRadiusPx}px`,
                              }}
                            />
                          )}
                          <div className="flex-1 min-w-0">
                            <p
                              className="text-sm font-bold leading-snug line-clamp-2"
                              style={{ color: draft.textColor }}
                            >
                              NEET UG — Complete Medical Entrance Preparation
                            </p>
                            {draft.showInstructor && (
                              <p className="text-[11px] mt-0.5" style={{ color: draft.mutedTextColor }}>
                                Instructor: Dr. Sunita Rao
                              </p>
                            )}
                            {draft.showMetadata && (
                              <p className="text-[10px] mt-1" style={{ color: draft.mutedTextColor }}>
                                48 weeks · Advanced
                              </p>
                            )}
                          </div>
                          {draft.showPriceBox && (
                            <div className="space-y-0.5 shrink-0">
                              <div
                                className="px-2.5 py-1.5 rounded-lg border flex items-center gap-1 tabular-nums text-xs font-bold"
                                style={{
                                  backgroundColor: draft.priceBoxBgColor,
                                  borderColor: draft.priceBoxBorderColor,
                                  color: draft.priceTextColor,
                                }}
                              >
                                <span>{draft.currencySymbol}</span>
                                <span>26000</span>
                              </div>
                              {draft.showPriceCaption && draft.fixedFeeCaption && (
                                <p
                                  className="text-[9px] pl-0.5"
                                  style={{ color: draft.mutedTextColor }}
                                >
                                  {draft.fixedFeeCaption}
                                </p>
                              )}
                            </div>
                          )}
                          {draft.showRemoveButton && (
                            <span
                              className="inline-flex items-center gap-1 text-[11px] font-semibold shrink-0"
                              style={{ color: draft.removeButtonColor }}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              {draft.removeButtonText}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Summary Card */}
                      <div
                        className={
                          draft.layoutStyle === 'stacked'
                            ? 'w-full'
                            : draft.layoutStyle === 'reversed'
                            ? 'lg:col-span-4 lg:order-1'
                            : 'lg:col-span-4'
                        }
                        style={{
                          backgroundColor: draft.summaryBgColor,
                          border: `1px solid ${draft.summaryBorderColor}`,
                          borderRadius: `${draft.cardBorderRadiusPx}px`,
                          boxShadow: previewShadow,
                          padding: `${Math.min(32, draft.cardPaddingPx * 0.75)}px`,
                        }}
                      >
                        <div className="space-y-3">
                          <h4
                            className="text-base font-bold font-display"
                            style={{ color: draft.textColor }}
                          >
                            {draft.summaryTitle}
                          </h4>
                          <div
                            className="pt-2.5 space-y-1.5 text-xs tabular-nums"
                            style={{ borderTop: `1px solid ${draft.dividerColor}` }}
                          >
                            <div className="flex justify-between" style={{ color: draft.mutedTextColor }}>
                              <span>{draft.subtotalLabel}</span>
                              <span style={{ color: draft.textColor }}>{draft.currencySymbol}26000</span>
                            </div>
                            {draft.showDiscountRow && (
                              <div className="flex justify-between" style={{ color: draft.mutedTextColor }}>
                                <span>{draft.discountLabel}</span>
                                <span style={{ color: draft.textColor }}>{draft.currencySymbol}0</span>
                              </div>
                            )}
                          </div>
                          {draft.showCouponInCart && (
                            <div className="flex gap-1.5">
                              <div
                                className="flex-1 flex items-center gap-1 px-2 py-1 rounded border text-[10px]"
                                style={{
                                  borderColor: draft.priceBoxBorderColor,
                                  color: draft.mutedTextColor,
                                }}
                              >
                                <Tag className="w-3 h-3" /> Promo code
                              </div>
                              <span
                                className="px-2 py-1 rounded text-[10px] font-semibold"
                                style={{
                                  backgroundColor: draft.primaryButtonBg,
                                  color: draft.primaryButtonTextColor,
                                }}
                              >
                                Apply
                              </span>
                            </div>
                          )}
                          <div
                            className="pt-2.5 flex justify-between text-sm font-bold tabular-nums"
                            style={{
                              borderTop: `1px solid ${draft.dividerColor}`,
                              color: draft.textColor,
                            }}
                          >
                            <span>{draft.totalLabel}</span>
                            <span>{draft.currencySymbol}26000</span>
                          </div>
                          <div className="space-y-2 pt-1">
                            <div
                              className="w-full py-2 text-center text-xs font-semibold"
                              style={{
                                backgroundColor: draft.primaryButtonBg,
                                color: draft.primaryButtonTextColor,
                                borderRadius: `${draft.buttonBorderRadiusPx}px`,
                              }}
                            >
                              {draft.proceedButtonText}
                            </div>
                            {draft.showClearCartButton && (
                              <div
                                className="w-full py-2 text-center text-xs font-semibold border"
                                style={{
                                  borderColor: draft.secondaryButtonBorderColor,
                                  color: draft.secondaryButtonTextColor,
                                  borderRadius: `${draft.buttonBorderRadiusPx}px`,
                                }}
                              >
                                {draft.clearCartButtonText}
                              </div>
                            )}
                          </div>
                          {draft.showTrustBadgesInCart && draft.trustNotes.length > 0 && (
                            <div
                              className="pt-2.5 space-y-1.5 text-[10px]"
                              style={{
                                borderTop: `1px solid ${draft.dividerColor}`,
                                color: draft.mutedTextColor,
                              }}
                            >
                              {draft.trustNotes.slice(0, 3).map((note, idx) => (
                                <div key={idx} className="flex items-start gap-1.5">
                                  <ShieldCheck
                                    className="w-3 h-3 shrink-0 mt-0.5"
                                    style={{ color: draft.trustBadgeColor }}
                                  />
                                  <span>{note}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {draft.customFooterNote.trim() && (
                    <p
                      className="text-[10px] text-center"
                      style={{ color: draft.mutedTextColor }}
                    >
                      {draft.customFooterNote}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

import React, { useEffect, useMemo, useState } from 'react';
import { Check, Monitor, RotateCcw, Save, Smartphone, Tablet, Type } from 'lucide-react';
import { ALLOWED_DESIGN_FONTS, sanitizeHexColor } from '../DesignStyleInjector';
import { SafeStyleTag } from '../SafeStyleTag';
import { useSettings } from '../../contexts/SettingsContext';
import { saveWebsiteSettings } from '../../services/firestoreService';
import {
  DEFAULT_HEADER_NAV_CONFIG,
  HEADER_NAV_ITEMS,
  resolveHeaderNavConfig,
} from '../../utils/headerAndHeroDefaults';
import type { HeaderNavConfig, HeaderNavItemKey } from '../../types/academy';

const WEIGHT_OPTIONS: Array<{ value: NonNullable<HeaderNavConfig['fontWeight']>; label: string }> = [
  { value: '400', label: 'Regular (400)' },
  { value: '500', label: 'Medium (500)' },
  { value: '600', label: 'SemiBold (600)' },
  { value: '700', label: 'Bold (700)' },
  { value: '800', label: 'ExtraBold (800)' },
];

type BreakpointKey = 'desktop' | 'tablet' | 'mobile';

export function HeaderNavEditor() {
  const { settings, refreshSettings } = useSettings();
  const [config, setConfig] = useState(() => resolveHeaderNavConfig(settings.headerNavConfig));
  const [previewBp, setPreviewBp] = useState<BreakpointKey>('desktop');
  const [activePreviewKey, setActivePreviewKey] = useState<HeaderNavItemKey>('courses');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setConfig(resolveHeaderNavConfig(settings.headerNavConfig));
  }, [settings.headerNavConfig]);

  const setCommonSize = (bp: BreakpointKey, raw: string) => {
    const val = Number(raw);
    if (!Number.isFinite(val)) return;
    setConfig((prev) => ({
      ...prev,
      commonFontSize: {
        ...prev.commonFontSize,
        [bp]: Math.min(32, Math.max(10, Math.round(val))),
      },
    }));
  };

  const setItemSize = (itemKey: HeaderNavItemKey, bp: BreakpointKey, raw: string) => {
    setConfig((prev) => {
      const nextMap = { ...prev.itemFontSizes };
      const current = { ...(nextMap[itemKey] || {}) };
      if (!raw.trim()) {
        delete current[bp];
      } else {
        const val = Number(raw);
        if (Number.isFinite(val)) {
          current[bp] = Math.min(32, Math.max(10, Math.round(val)));
        }
      }
      if (Object.keys(current).length === 0) {
        delete nextMap[itemKey];
      } else {
        nextMap[itemKey] = current;
      }
      return { ...prev, itemFontSizes: nextMap };
    });
  };

  const previewCss = useMemo(() => {
    const baseSize = config.commonFontSize[previewBp];
    const rules: string[] = [
      `#header-nav-live-preview [data-preview-nav-list] { gap: ${config.itemGapPx}px; }`,
      `#header-nav-live-preview [data-preview-nav-link] {
        ${config.fontFamily ? `font-family: "${config.fontFamily}", system-ui, sans-serif;` : ''}
        font-weight: ${config.fontWeight || '500'};
        font-size: ${baseSize}px;
        letter-spacing: ${config.letterSpacingPx}px;
        ${config.color ? `color: ${config.color};` : ''}
      }`,
      ...(config.hoverColor
        ? [`#header-nav-live-preview [data-preview-nav-link]:hover { color: ${config.hoverColor}; }`]
        : []),
      ...(config.activeColor
        ? [`#header-nav-live-preview [data-preview-nav-link][data-active="true"] { color: ${config.activeColor}; border-bottom-color: ${config.activeColor}; }`]
        : []),
    ];
    for (const item of HEADER_NAV_ITEMS) {
      const ov = config.itemFontSizes[item.key]?.[previewBp];
      if (ov) {
        rules.push(
          `#header-nav-live-preview [data-preview-item="${item.key}"] { font-size: ${ov}px; }`
        );
      }
    }
    return rules.join('\n');
  }, [config, previewBp]);

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      await saveWebsiteSettings({
        headerNavConfig: resolveHeaderNavConfig(config),
      });
      await refreshSettings();
      setFeedback({
        type: 'success',
        text: 'Header navigation font & spacing settings saved live across Desktop, Tablet & Mobile.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save navigation styling.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5 text-xs">
      <SafeStyleTag id="header-nav-editor-preview" css={previewCss} />

      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h4 className="text-sm font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
            <Type className="w-4 h-4 text-[#1D4ED8]" />
            Navigation Links Typography &amp; Responsive Sizing
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Customize font family, weight, colors, spacing, and individual or common font sizes for All Courses, Tutorials, Categories, About Us, and Contact Us across Desktop, Tablet &amp; Mobile.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setConfig(resolveHeaderNavConfig(DEFAULT_HEADER_NAV_CONFIG))}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-[11px] font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" /> Reset Nav Defaults
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-[11px] font-semibold hover:bg-[#1D4ED8] disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save Navigation Styles'}
          </button>
        </div>
      </div>

      {/* Live Preview */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-100 dark:bg-slate-950">
        <div className="px-3 py-1.5 bg-slate-200/70 dark:bg-slate-800/70 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Live Navigation Preview ({previewBp})
          </span>
          <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-white/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
            {(
              [
                { key: 'desktop', label: 'Desktop', icon: Monitor },
                { key: 'tablet', label: 'Tablet', icon: Tablet },
                { key: 'mobile', label: 'Mobile', icon: Smartphone },
              ] as const
            ).map((bp) => {
              const Icon = bp.icon;
              return (
                <button
                  key={bp.key}
                  type="button"
                  onClick={() => setPreviewBp(bp.key)}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-semibold cursor-pointer ${
                    previewBp === bp.key
                      ? 'bg-[#0B1F3A] text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  {bp.label}
                </button>
              );
            })}
          </div>
        </div>
        <div id="header-nav-live-preview" className="p-4 flex justify-center overflow-x-auto bg-white dark:bg-slate-900">
          <div
            className={`border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 flex items-center justify-between gap-4 bg-white dark:bg-slate-950 ${
              previewBp === 'mobile'
                ? 'w-full max-w-[360px] flex-col items-start'
                : previewBp === 'tablet'
                ? 'w-full max-w-[680px]'
                : 'w-full'
            }`}
          >
            <div className="flex flex-wrap items-center" data-preview-nav-list="true">
              {HEADER_NAV_ITEMS.map((item) => {
                const active = activePreviewKey === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    data-preview-nav-link="true"
                    data-preview-item={item.key}
                    data-active={active ? 'true' : 'false'}
                    onClick={() => setActivePreviewKey(item.key)}
                    className={`whitespace-nowrap pb-1 border-b-2 transition-colors cursor-pointer ${
                      active
                        ? 'text-[#0B1F3A] dark:text-white border-amber-500'
                        : 'text-slate-600 dark:text-slate-300 border-transparent hover:text-[#0B1F3A] dark:hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            <span className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-[11px] font-semibold text-[#0B1F3A] dark:text-white shrink-0">
              Login
            </span>
          </div>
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

      {/* Global Font, Weight, Colors & Spacing */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <label className="space-y-1">
          <span className="font-semibold text-slate-700 dark:text-slate-300 block">Font Family</span>
          <select
            value={config.fontFamily}
            onChange={(e) => setConfig((p) => ({ ...p, fontFamily: e.target.value }))}
            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          >
            <option value="">Theme Default</option>
            {ALLOWED_DESIGN_FONTS.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1">
          <span className="font-semibold text-slate-700 dark:text-slate-300 block">Font Weight</span>
          <select
            value={config.fontWeight}
            onChange={(e) =>
              setConfig((p) => ({
                ...p,
                fontWeight: (e.target.value || '') as NonNullable<HeaderNavConfig['fontWeight']>,
              }))
            }
            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          >
            {WEIGHT_OPTIONS.map((w) => (
              <option key={w.value} value={w.value}>
                {w.label}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1">
          <span className="flex justify-between font-semibold text-slate-700 dark:text-slate-300">
            <span>Letter Spacing</span>
            <span className="font-mono text-[#1D4ED8]">{config.letterSpacingPx}px</span>
          </span>
          <input
            type="range"
            min={-2}
            max={6}
            step={0.2}
            value={config.letterSpacingPx}
            onChange={(e) =>
              setConfig((p) => ({ ...p, letterSpacingPx: Number(e.target.value) }))
            }
            className="w-full accent-[#1D4ED8] mt-1.5"
          />
        </label>

        <label className="space-y-1">
          <span className="flex justify-between font-semibold text-slate-700 dark:text-slate-300">
            <span>Item Spacing (Gap)</span>
            <span className="font-mono text-[#1D4ED8]">{config.itemGapPx}px</span>
          </span>
          <input
            type="range"
            min={4}
            max={64}
            value={config.itemGapPx}
            onChange={(e) => setConfig((p) => ({ ...p, itemGapPx: Number(e.target.value) }))}
            className="w-full accent-[#1D4ED8] mt-1.5"
          />
        </label>
      </div>

      {/* Colors */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {(
          [
            { key: 'color', label: 'Default Font Color', fallback: '#475569' },
            { key: 'hoverColor', label: 'Hover Color', fallback: '#0B1F3A' },
            { key: 'activeColor', label: 'Active Link Color', fallback: '#1D4ED8' },
          ] as const
        ).map((c) => (
          <div key={c.key} className="space-y-1">
            <span className="font-semibold text-slate-700 dark:text-slate-300 block">{c.label}</span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={sanitizeHexColor(config[c.key]) || c.fallback}
                onChange={(e) => setConfig((p) => ({ ...p, [c.key]: e.target.value }))}
                className="h-8 w-10 rounded border border-slate-300 dark:border-slate-700 cursor-pointer bg-transparent"
              />
              <input
                type="text"
                value={config[c.key]}
                onChange={(e) => setConfig((p) => ({ ...p, [c.key]: e.target.value }))}
                placeholder="Theme Default"
                className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
              {config[c.key] && (
                <button
                  type="button"
                  onClick={() => setConfig((p) => ({ ...p, [c.key]: '' }))}
                  className="px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 text-[10px] cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Common Responsive Font Sizes */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-3">
        <div>
          <h5 className="font-bold text-slate-800 dark:text-slate-100">
            Common Font Size (All 5 Navigation Items)
          </h5>
          <p className="text-[11px] text-slate-500">
            Applied to every link unless overridden below for a specific item.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {(['desktop', 'tablet', 'mobile'] as const).map((bp) => (
            <label key={bp} className="space-y-1">
              <span className="flex justify-between font-semibold capitalize text-slate-700 dark:text-slate-300">
                <span>{bp}</span>
                <span className="font-mono text-[#1D4ED8]">{config.commonFontSize[bp]}px</span>
              </span>
              <input
                type="range"
                min={10}
                max={bp === 'mobile' ? 28 : bp === 'tablet' ? 30 : 32}
                value={config.commonFontSize[bp]}
                onChange={(e) => setCommonSize(bp, e.target.value)}
                className="w-full accent-[#1D4ED8]"
              />
            </label>
          ))}
        </div>
      </div>

      {/* Per-Link Font Size Overrides */}
      <div className="space-y-2.5">
        <div>
          <h5 className="font-bold text-slate-800 dark:text-slate-100">
            Individual Link Font Size Overrides (Optional)
          </h5>
          <p className="text-[11px] text-slate-500">
            Leave blank to inherit the common font size above.
          </p>
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70">
              <tr>
                <th className="py-2.5 px-3 font-semibold">Navigation Link</th>
                <th className="py-2.5 px-3 font-semibold">Desktop (px)</th>
                <th className="py-2.5 px-3 font-semibold">Tablet (px)</th>
                <th className="py-2.5 px-3 font-semibold">Mobile (px)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {HEADER_NAV_ITEMS.map((item) => {
                const ov = config.itemFontSizes[item.key] || {};
                return (
                  <tr key={item.key}>
                    <td className="py-2.5 px-3 font-semibold text-slate-800 dark:text-slate-200">
                      {item.label}
                    </td>
                    {(['desktop', 'tablet', 'mobile'] as const).map((bp) => (
                      <td key={bp} className="py-2 px-3">
                        <input
                          type="number"
                          min={10}
                          max={32}
                          value={ov[bp] ?? ''}
                          placeholder={String(config.commonFontSize[bp])}
                          onChange={(e) => setItemSize(item.key, bp, e.target.value)}
                          className="w-20 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-center"
                        />
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

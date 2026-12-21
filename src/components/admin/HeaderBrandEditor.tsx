import React, { useEffect, useState } from 'react';
import { Check, RotateCcw, Save, SlidersHorizontal } from 'lucide-react';
import { BrandLockup } from '../BrandLockup';
import { useSettings } from '../../contexts/SettingsContext';
import { saveWebsiteSettings } from '../../services/firestoreService';
import {
  DEFAULT_HEADER_BRAND_CONFIG,
  resolveHeaderBrandConfig,
} from '../../utils/headerAndHeroDefaults';
import type { HeaderBrandConfig } from '../../types/academy';

interface HeaderBrandEditorProps {
  logoUrlOverride?: string;
}

export function HeaderBrandEditor({ logoUrlOverride }: HeaderBrandEditorProps) {
  const { settings, refreshSettings } = useSettings();
  const [config, setConfig] = useState<Required<HeaderBrandConfig>>(() =>
    resolveHeaderBrandConfig(settings.headerBrandConfig)
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    setConfig(resolveHeaderBrandConfig(settings.headerBrandConfig));
  }, [settings.headerBrandConfig]);

  const patch = (p: Partial<Required<HeaderBrandConfig>>) =>
    setConfig((prev) => ({ ...prev, ...p }));

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      await saveWebsiteSettings({
        headerBrandConfig: resolveHeaderBrandConfig(config),
      });
      await refreshSettings();
      setFeedback({
        type: 'success',
        text: 'Header & logo size saved live across the site!',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save header sizing.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h4 className="text-sm font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#1D4ED8]" />
            Header &amp; Brand Logo Size Controls
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Adjust the header bar height, logo dimensions, padding, frame, and brand title/subtitle size with live preview.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setConfig({ ...DEFAULT_HEADER_BRAND_CONFIG })}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-[11px] font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" /> Reset Defaults
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-[11px] font-semibold hover:bg-[#1D4ED8] disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save Header Size'}
          </button>
        </div>
      </div>

      {/* Live Header Bar Preview */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-100 dark:bg-slate-950">
        <div className="px-3 py-1 bg-slate-200/70 dark:bg-slate-800/70 text-[10px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
          Live Header Preview
        </div>
        <div
          className="px-4 sm:px-6 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 py-2"
          style={{ minHeight: `${config.headerHeightPx}px` }}
        >
          <BrandLockup
            size="sm"
            customConfig={config}
            logoUrlOverride={logoUrlOverride}
          />
          <div className="hidden md:flex items-center gap-4 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <span>All Courses</span>
            <span>Tutorials</span>
            <span>Categories</span>
            <span>About Us</span>
            <span>Contact Us</span>
          </div>
          <div className="hidden sm:flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-[10px] font-semibold text-slate-700 dark:text-slate-200">
              Login
            </span>
            <span className="px-3 py-1.5 rounded-lg bg-[#0B1F3A] text-white text-[10px] font-semibold">
              Register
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

      {/* Sliders Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <label className="space-y-1">
          <span className="flex justify-between font-semibold text-slate-700 dark:text-slate-300">
            <span>Header Bar Height</span>
            <span className="font-mono text-[#1D4ED8]">{config.headerHeightPx}px</span>
          </span>
          <input
            type="range"
            min={52}
            max={140}
            value={config.headerHeightPx}
            onChange={(e) => patch({ headerHeightPx: Number(e.target.value) })}
            className="w-full accent-[#1D4ED8]"
          />
        </label>

        <label className="space-y-1">
          <span className="flex justify-between font-semibold text-slate-700 dark:text-slate-300">
            <span>Logo Height</span>
            <span className="font-mono text-[#1D4ED8]">{config.logoHeightPx}px</span>
          </span>
          <input
            type="range"
            min={20}
            max={110}
            value={config.logoHeightPx}
            onChange={(e) => patch({ logoHeightPx: Number(e.target.value) })}
            className="w-full accent-[#1D4ED8]"
          />
        </label>

        <label className="space-y-1">
          <span className="flex justify-between font-semibold text-slate-700 dark:text-slate-300">
            <span>Logo Max Width</span>
            <span className="font-mono text-[#1D4ED8]">{config.logoMaxWidthPx}px</span>
          </span>
          <input
            type="range"
            min={40}
            max={340}
            value={config.logoMaxWidthPx}
            onChange={(e) => patch({ logoMaxWidthPx: Number(e.target.value) })}
            className="w-full accent-[#1D4ED8]"
          />
        </label>

        <label className="space-y-1">
          <span className="flex justify-between font-semibold text-slate-700 dark:text-slate-300">
            <span>Title Font Size</span>
            <span className="font-mono text-[#1D4ED8]">{config.titleFontSizePx}px</span>
          </span>
          <input
            type="range"
            min={11}
            max={36}
            value={config.titleFontSizePx}
            onChange={(e) => patch({ titleFontSizePx: Number(e.target.value) })}
            className="w-full accent-[#1D4ED8]"
          />
        </label>

        <label className="space-y-1">
          <span className="flex justify-between font-semibold text-slate-700 dark:text-slate-300">
            <span>Subtitle Font Size</span>
            <span className="font-mono text-[#1D4ED8]">{config.subtitleFontSizePx}px</span>
          </span>
          <input
            type="range"
            min={8}
            max={20}
            value={config.subtitleFontSizePx}
            onChange={(e) => patch({ subtitleFontSizePx: Number(e.target.value) })}
            className="w-full accent-[#1D4ED8]"
          />
        </label>

        <label className="space-y-1">
          <span className="flex justify-between font-semibold text-slate-700 dark:text-slate-300">
            <span>Logo / Text Gap</span>
            <span className="font-mono text-[#1D4ED8]">{config.gapPx}px</span>
          </span>
          <input
            type="range"
            min={4}
            max={28}
            value={config.gapPx}
            onChange={(e) => patch({ gapPx: Number(e.target.value) })}
            className="w-full accent-[#1D4ED8]"
          />
        </label>

        <label className="space-y-1">
          <span className="flex justify-between font-semibold text-slate-700 dark:text-slate-300">
            <span>Logo Box Padding</span>
            <span className="font-mono text-[#1D4ED8]">{config.logoPaddingPx}px</span>
          </span>
          <input
            type="range"
            min={0}
            max={16}
            value={config.logoPaddingPx}
            onChange={(e) => patch({ logoPaddingPx: Number(e.target.value) })}
            className="w-full accent-[#1D4ED8]"
          />
        </label>

        <label className="space-y-1">
          <span className="block font-semibold text-slate-700 dark:text-slate-300">
            Logo Image Fit
          </span>
          <select
            value={config.logoFit}
            onChange={(e) =>
              patch({ logoFit: e.target.value === 'cover' ? 'cover' : 'contain' })
            }
            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          >
            <option value="contain">Contain (Full Logo Visible)</option>
            <option value="cover">Cover (Fill Box)</option>
          </select>
        </label>
      </div>

      <div className="flex flex-wrap gap-5 pt-1 text-[11px] font-semibold">
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={config.showLogoFrame}
            onChange={(e) => patch({ showLogoFrame: e.target.checked })}
          />
          Show White Logo Box Frame
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={config.showBrandText}
            onChange={(e) => patch({ showBrandText: e.target.checked })}
          />
          Show Brand Title &amp; Subtitle Next to Logo
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={config.applyToFooter}
            onChange={(e) => patch({ applyToFooter: e.target.checked })}
          />
          Also Apply Size to Footer Logo
        </label>
      </div>
    </div>
  );
}

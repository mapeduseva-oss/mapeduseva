import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Building2,
  Copy,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Plus,
  Save,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { makeId } from '../../services/firestoreService';
import { uploadCmsImageWithFallback } from '../../services/storageService';
import type { PartnerItem, PartnersSectionConfig } from '../../types/academy';
import { PartnersMarquee, resolvePartnersSectionConfig } from '../PartnersMarquee';

export function PartnersEditor({
  partners,
  onChange,
  sectionConfig,
  onChangeSectionConfig,
  onSaveNow,
  saving = false,
  saveStatus,
  saveError,
  subtitle = 'Customize the segment name, scrolling behavior, and every partner card reflected live in the moving showcase on the Homepage and About Us page.',
}: {
  partners: PartnerItem[];
  onChange: (next: PartnerItem[]) => void;
  sectionConfig?: PartnersSectionConfig;
  onChangeSectionConfig?: (next: PartnersSectionConfig) => void;
  onSaveNow?: () => Promise<void> | void;
  saving?: boolean;
  saveStatus?: string | null;
  saveError?: string | null;
  subtitle?: string;
}) {
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showControls, setShowControls] = useState(true);

  const resolvedConfig = resolvePartnersSectionConfig(sectionConfig);

  const updateConfig = (patch: Partial<PartnersSectionConfig>) => {
    if (!onChangeSectionConfig) return;
    onChangeSectionConfig({ ...resolvedConfig, ...patch });
  };

  const handleUploadLogo = async (partnerId: string, file: File) => {
    setUploadError(null);
    setUploadingId(partnerId);
    try {
      const { url } = await uploadCmsImageWithFallback('public/partners', file, undefined, {
        maxWidth: 640,
        maxHeight: 640,
        maxChars: 120_000,
      });
      onChange(partners.map((p) => (p.id === partnerId ? { ...p, logoUrl: url } : p)));
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to upload partner logo image.'
      );
    } finally {
      setUploadingId(null);
    }
  };

  const movePartner = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= partners.length) return;
    const next = [...partners];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    onChange(next);
  };

  const duplicatePartner = (index: number) => {
    const src = partners[index];
    if (!src) return;
    const clone: PartnerItem = {
      ...src,
      id: makeId('prt'),
      name: src.name ? `${src.name} (Copy)` : '',
    };
    const next = [...partners];
    next.splice(index + 1, 0, clone);
    onChange(next);
  };

  const visibleCount = partners.filter(
    (p) => p.visible !== false && ((p.name || '').trim() || (p.logoUrl || '').trim())
  ).length;

  return (
    <div className="p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-4">
      {/* Header & Top Action Bar */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-0.5">
          <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Building2 className="w-4 h-4 text-[#1D4ED8]" />
            {resolvedConfig.title} — Dynamic Moving Segment Manager
          </h4>
          <p className="text-[11px] text-slate-500 max-w-2xl">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onChangeSectionConfig && (
            <button
              type="button"
              onClick={() => setShowControls((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-semibold text-xs hover:border-[#1D4ED8] transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#1D4ED8]" />
              {showControls ? 'Hide Segment Settings' : 'Segment Settings'}
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              onChange([
                ...partners,
                {
                  id: makeId('prt'),
                  name: '',
                  role: '',
                  website: '',
                  logoUrl: '',
                  visible: true,
                },
              ])
            }
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white font-semibold text-xs hover:bg-[#1E40AF] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add Partner
          </button>
          {onSaveNow && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void onSaveNow()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold text-xs hover:bg-emerald-700 disabled:opacity-50 transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : 'Save Segment Live'}
            </button>
          )}
        </div>
      </div>

      {saveStatus && (
        <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg px-3 py-2">
          {saveStatus}
        </p>
      )}
      {saveError && (
        <p className="text-xs font-semibold text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">
          {saveError}
        </p>
      )}

      {/* Segment Name, Visibility & Scroll Commands */}
      {onChangeSectionConfig && showControls && (
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Segment Label (Eyebrow)
              </label>
              <input
                value={resolvedConfig.eyebrow}
                maxLength={120}
                onChange={(e) => updateConfig({ eyebrow: e.target.value })}
                placeholder="Trusted Collaborations"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Segment Name (Heading)
              </label>
              <input
                value={resolvedConfig.title}
                maxLength={120}
                onChange={(e) => updateConfig({ title: e.target.value })}
                placeholder="Our Partners"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Segment Subtitle (Right Text)
              </label>
              <input
                value={resolvedConfig.subtitle}
                maxLength={300}
                onChange={(e) => updateConfig({ subtitle: e.target.value })}
                placeholder="Academic institutions, training allies & partner organizations"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Scroll Direction
              </label>
              <select
                value={resolvedConfig.direction}
                onChange={(e) =>
                  updateConfig({ direction: e.target.value === 'right' ? 'right' : 'left' })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              >
                <option value="left">Move Right → Left</option>
                <option value="right">Move Left → Right</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Card Style
              </label>
              <select
                value={resolvedConfig.cardStyle}
                onChange={(e) =>
                  updateConfig({
                    cardStyle:
                      e.target.value === 'minimal' || e.target.value === 'compact'
                        ? e.target.value
                        : 'card',
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              >
                <option value="card">Standard Card</option>
                <option value="compact">Compact Card</option>
                <option value="minimal">Minimal / Clean</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Moving Speed ({resolvedConfig.speedSec}s per pass)
              </label>
              <div className="flex items-center gap-2 h-[34px]">
                <span className="text-[10px] text-slate-500">Fast</span>
                <input
                  type="range"
                  min={8}
                  max={75}
                  step={1}
                  value={resolvedConfig.speedSec}
                  onChange={(e) => updateConfig({ speedSec: Number(e.target.value) })}
                  className="flex-1 accent-[#1D4ED8]"
                />
                <span className="text-[10px] text-slate-500">Slow</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={resolvedConfig.enabled}
                onChange={(e) => updateConfig({ enabled: e.target.checked })}
              />
              Show Segment Publicly
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={resolvedConfig.showOnAboutPage}
                onChange={(e) => updateConfig({ showOnAboutPage: e.target.checked })}
              />
              Show on About Us Page
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={resolvedConfig.autoScroll}
                onChange={(e) => updateConfig({ autoScroll: e.target.checked })}
              />
              Enable Moving Marquee
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={resolvedConfig.pauseOnHover}
                onChange={(e) => updateConfig({ pauseOnHover: e.target.checked })}
              />
              Pause on Hover
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={resolvedConfig.repeatToFill}
                onChange={(e) => updateConfig({ repeatToFill: e.target.checked })}
              />
              Repeat Cards to Fill Row
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={resolvedConfig.showLogo}
                onChange={(e) => updateConfig({ showLogo: e.target.checked })}
              />
              Show Logos
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={resolvedConfig.showRole}
                onChange={(e) => updateConfig({ showRole: e.target.checked })}
              />
              Show Category
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={resolvedConfig.showWebsiteLink}
                onChange={(e) => updateConfig({ showWebsiteLink: e.target.checked })}
              />
              Show Website Link
            </label>
          </div>
        </div>
      )}

      {/* Live Preview */}
      {visibleCount > 0 && (
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-200/80 dark:border-slate-800 pb-2.5">
            <div>
              {resolvedConfig.eyebrow && (
                <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                  {resolvedConfig.eyebrow}
                </p>
              )}
              <p className="text-base font-bold text-[#0B1F3A] dark:text-white font-display">
                {resolvedConfig.title}
              </p>
            </div>
            {resolvedConfig.subtitle && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {resolvedConfig.subtitle}
              </p>
            )}
          </div>
          <PartnersMarquee partners={partners} config={resolvedConfig} />
          <p className="text-[10px] text-slate-500">
            Live preview ({visibleCount} active partner{visibleCount === 1 ? '' : 's'}).
            {!resolvedConfig.repeatToFill && visibleCount < 4
              ? ' Showing unique partner cards without duplicates. Enable "Repeat Cards to Fill Row" above if you want a full-width continuous loop.'
              : ''}
          </p>
        </div>
      )}

      {uploadError && (
        <p className="text-xs font-semibold text-red-600 dark:text-red-400">{uploadError}</p>
      )}

      {/* Partner Items List */}
      {partners.length === 0 ? (
        <p className="text-slate-500 text-center py-5 border border-dashed border-slate-300 dark:border-slate-700 rounded-lg text-xs">
          No partners added yet. Click &ldquo;Add Partner&rdquo; to add partner names and upload logos.
        </p>
      ) : (
        <div className="space-y-3">
          {partners.map((partner, idx) => {
            const isHidden = partner.visible === false;
            return (
              <div
                key={partner.id}
                className={`p-3.5 rounded-xl border transition-opacity ${
                  isHidden
                    ? 'border-dashed border-slate-300 dark:border-slate-700 bg-slate-100/70 dark:bg-slate-900/50 opacity-75'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                } space-y-3`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    #{idx + 1} {partner.name?.trim() || 'Untitled Partner'}
                    {isHidden ? ' (Hidden)' : ''}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => movePartner(idx, -1)}
                      title="Move up"
                      aria-label={`Move ${partner.name || 'partner'} up`}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-[#1D4ED8] disabled:opacity-35"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === partners.length - 1}
                      onClick={() => movePartner(idx, 1)}
                      title="Move down"
                      aria-label={`Move ${partner.name || 'partner'} down`}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-[#1D4ED8] disabled:opacity-35"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicatePartner(idx)}
                      title="Duplicate partner"
                      aria-label={`Duplicate ${partner.name || 'partner'}`}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-[#1D4ED8]"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChange(
                          partners.map((p) =>
                            p.id === partner.id ? { ...p, visible: isHidden } : p
                          )
                        )
                      }
                      title={isHidden ? 'Show partner' : 'Hide partner'}
                      aria-label={`${isHidden ? 'Show' : 'Hide'} ${partner.name || 'partner'}`}
                      className={`p-1.5 rounded-lg border ${
                        isHidden
                          ? 'border-amber-300 text-amber-600 bg-amber-50 dark:bg-amber-950/30'
                          : 'border-slate-200 dark:border-slate-700 text-emerald-600'
                      }`}
                    >
                      {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => onChange(partners.filter((p) => p.id !== partner.id))}
                      title="Delete partner"
                      aria-label={`Remove ${partner.name || 'partner'}`}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-red-600 hover:border-red-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                  {/* Partner Logo Thumbnail + Upload */}
                  <div className="md:col-span-4 flex items-center gap-3">
                    <div className="relative w-12 h-12 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 flex items-center justify-center shrink-0 overflow-hidden">
                      {partner.logoUrl ? (
                        <img
                          src={partner.logoUrl}
                          alt={partner.name || 'Partner logo'}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain p-1 bg-white"
                        />
                      ) : (
                        <ImageIcon className="w-5 h-5 text-slate-400" />
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-[#1D4ED8] cursor-pointer text-[11px] font-semibold">
                        <Upload className="w-3 h-3 text-[#1D4ED8]" />
                        {uploadingId === partner.id
                          ? 'Uploading...'
                          : partner.logoUrl
                          ? 'Change Logo'
                          : 'Upload Logo'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          disabled={uploadingId === partner.id}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUploadLogo(partner.id, f);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      {partner.logoUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            onChange(
                              partners.map((p) =>
                                p.id === partner.id ? { ...p, logoUrl: '' } : p
                              )
                            )
                          }
                          aria-label={`Remove logo for ${partner.name || 'partner'}`}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-600"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Partner Name */}
                  <div className="md:col-span-3">
                    <input
                      value={partner.name}
                      onChange={(e) =>
                        onChange(
                          partners.map((p) =>
                            p.id === partner.id ? { ...p, name: e.target.value } : p
                          )
                        )
                      }
                      placeholder="Partner Name"
                      aria-label="Partner Name"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    />
                  </div>

                  {/* Role / Category */}
                  <div className="md:col-span-2">
                    <input
                      value={partner.role || ''}
                      onChange={(e) =>
                        onChange(
                          partners.map((p) =>
                            p.id === partner.id ? { ...p, role: e.target.value } : p
                          )
                        )
                      }
                      placeholder="Category (optional)"
                      aria-label="Partner Category"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    />
                  </div>

                  {/* Website */}
                  <div className="md:col-span-3">
                    <input
                      value={partner.website || ''}
                      onChange={(e) =>
                        onChange(
                          partners.map((p) =>
                            p.id === partner.id ? { ...p, website: e.target.value } : p
                          )
                        )
                      }
                      placeholder="https://partner.com"
                      aria-label="Partner Website URL"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    />
                  </div>
                </div>

                {/* Optional Direct Image URL input */}
                <div>
                  <input
                    value={partner.logoUrl || ''}
                    onChange={(e) =>
                      onChange(
                        partners.map((p) =>
                          p.id === partner.id ? { ...p, logoUrl: e.target.value } : p
                        )
                      )
                    }
                    placeholder="Or paste Partner Logo Image URL (https://...)"
                    aria-label="Partner Logo Image URL"
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-[11px] text-slate-600 dark:text-slate-300"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">
                    Recommended: 400 × 200 px (2:1 wide) or 300 × 300 px (1:1 square) · Transparent PNG, SVG, or WEBP up to 20 MB
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

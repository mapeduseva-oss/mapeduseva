import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Image as ImageIcon,
  Layers,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { uploadCmsImageWithFallback } from '../../services/storageService';
import {
  ABOUT_FEATURE_ICON_OPTIONS,
  getDefaultAboutSections,
  makeAboutRowId,
} from '../../utils/aboutSectionsDefaults';
import type {
  AboutFeatureIconKey,
  AboutPricingPlan,
  AboutSectionsConfig,
} from '../../types/academy';

interface AboutSectionsEditorProps {
  value: ReturnType<typeof getDefaultAboutSections>;
  onChange: (next: ReturnType<typeof getDefaultAboutSections>) => void;
  siteName?: string;
}

const RECOMMENDED_SPOTLIGHT_SIZE: Record<string, string> = {
  '1/1': '1200 × 1200 px (1:1 Square)',
  '4/3': '1200 × 900 px (4:3 Landscape)',
  '3/4': '900 × 1200 px (3:4 Portrait)',
  '16/10': '1280 × 800 px (16:10 Wide)',
};

export function AboutSectionsEditor({
  value,
  onChange,
  siteName,
}: AboutSectionsEditorProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const spot = value.platformSpotlight;
  const price = value.pricingSection;
  const team = value.teamSection;

  const patchSpot = (p: Partial<typeof spot>) =>
    onChange({ ...value, platformSpotlight: { ...spot, ...p } });
  const patchPrice = (p: Partial<typeof price>) =>
    onChange({ ...value, pricingSection: { ...price, ...p } });
  const patchTeam = (p: Partial<typeof team>) =>
    onChange({ ...value, teamSection: { ...team, ...p } });

  const handleUploadSpotlightImage = async (file: File) => {
    setUploading(true);
    setUploadError(null);
    try {
      const { url } = await uploadCmsImageWithFallback('cms/about', file);
      patchSpot({ imageUrl: url });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to upload image.');
    } finally {
      setUploading(false);
    }
  };

  const handleResetDefaults = () => {
    onChange(getDefaultAboutSections({ siteName: siteName || "Professional's Academy" }));
  };

  const updatePlan = (idx: number, patch: Partial<AboutPricingPlan>) => {
    const nextPlans = price.plans.map((pl, i) => (i === idx ? { ...pl, ...patch } : pl));
    patchPrice({ plans: nextPlans });
  };

  const movePlan = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= price.plans.length) return;
    const next = [...price.plans];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    patchPrice({ plans: next });
  };

  const addPlan = () => {
    if (price.plans.length >= 6) return;
    patchPrice({
      plans: [
        ...price.plans,
        {
          id: makeAboutRowId('plan'),
          name: 'New Plan',
          monthlyPrice: 9999,
          yearlyPrice: Math.round(9999 * 12 * (1 - (price.yearlyDiscountPercent || 0) / 100)),
          monthlySuffix: '/Per Month',
          yearlySuffix: '/Per Year',
          recommended: false,
          badgeText: '',
          features: ['Feature one', 'Feature two'],
          ctaText: 'Choose Plan',
          ctaUrl: '/courses',
        },
      ],
    });
  };

  return (
    <div className="space-y-6 pt-4 border-t border-slate-200 dark:border-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold font-display text-slate-900 dark:text-white flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#2F4AA0]" />
            Dynamic About Us Showcase Sections
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Manage the Platform Spotlight, Pricing Plans, and Meet Our Team header/card styling dynamically.
          </p>
        </div>
        <button
          type="button"
          onClick={handleResetDefaults}
          className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-[11px] font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          Reset Section Defaults
        </button>
      </div>

      {/* 1. PLATFORM SPOTLIGHT */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-[#2F4AA0]" />
            <span className="font-bold text-slate-900 dark:text-white">
              1. Platform Spotlight (Split Image &amp; Features)
            </span>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={spot.enabled}
              onChange={(e) => patchSpot({ enabled: e.target.checked })}
              className="rounded"
            />
            Show on About Us
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold mb-1">Heading</label>
            <input
              value={spot.heading}
              onChange={(e) => patchSpot({ heading: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Accent Subheading</label>
            <input
              value={spot.subheading}
              onChange={(e) => patchSpot({ subheading: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
        </div>

        <div>
          <label className="block font-semibold mb-1">
            Description Paragraphs{' '}
            <span className="font-normal text-slate-500">(separate paragraphs with a blank line)</span>
          </label>
          <textarea
            rows={4}
            value={spot.body}
            onChange={(e) => patchSpot({ body: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
          <div className="md:col-span-3">
            {spot.imageUrl ? (
              <img
                src={spot.imageUrl}
                alt={spot.imageAlt || 'Spotlight preview'}
                referrerPolicy="no-referrer"
                className="w-full aspect-square rounded-xl object-cover border border-slate-200 dark:border-slate-700"
              />
            ) : (
              <div className="w-full aspect-square rounded-xl border border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center text-[11px] text-slate-400">
                No image
              </div>
            )}
          </div>
          <div className="md:col-span-9 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={spot.imageUrl}
                onChange={(e) => patchSpot({ imageUrl: e.target.value })}
                placeholder="Image URL or upload"
                className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <label className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer hover:bg-slate-100 inline-flex items-center gap-1.5 font-semibold shrink-0">
                <Upload className="w-3.5 h-3.5" />
                {uploading ? 'Uploading...' : 'Upload Image'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadSpotlightImage(f);
                  }}
                />
              </label>
            </div>
            <p className="text-[10px] text-slate-500">
              Recommended upload size: {RECOMMENDED_SPOTLIGHT_SIZE[spot.imageAspectRatio] || '1200 × 1200 px'} · JPG, PNG, WEBP
            </p>
            {uploadError && <p className="text-[11px] text-red-600 font-semibold">{uploadError}</p>}

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">Side</label>
                <select
                  value={spot.imagePosition}
                  onChange={(e) =>
                    patchSpot({ imagePosition: e.target.value === 'right' ? 'right' : 'left' })
                  }
                  className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="left">Left</option>
                  <option value="right">Right</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">Aspect</label>
                <select
                  value={spot.imageAspectRatio}
                  onChange={(e) =>
                    patchSpot({
                      imageAspectRatio: e.target.value as typeof spot.imageAspectRatio,
                    })
                  }
                  className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="1/1">1:1 Square</option>
                  <option value="4/3">4:3 Landscape</option>
                  <option value="3/4">3:4 Portrait</option>
                  <option value="16/10">16:10 Wide</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">Fit</label>
                <select
                  value={spot.imageFit}
                  onChange={(e) =>
                    patchSpot({ imageFit: e.target.value === 'contain' ? 'contain' : 'cover' })
                  }
                  className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="cover">Cover</option>
                  <option value="contain">Contain</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">Radius (px)</label>
                <input
                  type="number"
                  min={0}
                  max={48}
                  value={spot.imageRadiusPx}
                  onChange={(e) => patchSpot({ imageRadiusPx: Number(e.target.value) || 0 })}
                  className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">Accent</label>
                <input
                  type="color"
                  value={spot.accentColor}
                  onChange={(e) => patchSpot({ accentColor: e.target.value })}
                  className="w-full h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-white cursor-pointer"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                value={spot.imageAlt}
                onChange={(e) => patchSpot({ imageAlt: e.target.value })}
                placeholder="Image alt text"
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                value={spot.ctaText}
                onChange={(e) => patchSpot({ ctaText: e.target.value })}
                placeholder="Button label (e.g. Explore Courses)"
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                value={spot.ctaUrl}
                onChange={(e) => patchSpot({ ctaUrl: e.target.value })}
                placeholder="Button link (e.g. /courses)"
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>
        </div>

        {/* Spotlight Feature Pills */}
        <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <label className="font-semibold">Feature Pill Badges ({spot.features.length}/8)</label>
            <button
              type="button"
              disabled={spot.features.length >= 8}
              onClick={() =>
                patchSpot({
                  features: [
                    ...spot.features,
                    { id: makeAboutRowId('feat'), label: 'New Feature', icon: 'check' },
                  ],
                })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1D4ED8] text-white font-semibold disabled:opacity-40 cursor-pointer"
            >
              <Plus className="w-3 h-3" /> Add Badge
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {spot.features.map((feat, idx) => (
              <div key={feat.id} className="flex items-center gap-1.5">
                <select
                  value={feat.icon || 'book'}
                  onChange={(e) =>
                    patchSpot({
                      features: spot.features.map((f, i) =>
                        i === idx ? { ...f, icon: e.target.value as AboutFeatureIconKey } : f
                      ),
                    })
                  }
                  className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11px]"
                >
                  {ABOUT_FEATURE_ICON_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <input
                  value={feat.label}
                  onChange={(e) =>
                    patchSpot({
                      features: spot.features.map((f, i) =>
                        i === idx ? { ...f, label: e.target.value } : f
                      ),
                    })
                  }
                  placeholder="Badge label"
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <button
                  type="button"
                  onClick={() =>
                    patchSpot({ features: spot.features.filter((_, i) => i !== idx) })
                  }
                  aria-label="Remove feature badge"
                  className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. PRICING PLANS SECTION */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#2F4AA0]" />
            <span className="font-bold text-slate-900 dark:text-white">
              2. Pricing Plans Section (Monthly / Yearly Toggle)
            </span>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={price.enabled}
              onChange={(e) => patchPrice({ enabled: e.target.checked })}
              className="rounded"
            />
            Show on About Us
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2">
            <label className="block font-semibold mb-1">Section Heading</label>
            <input
              value={price.heading}
              onChange={(e) => patchPrice({ heading: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Accent Color</label>
            <input
              type="color"
              value={price.accentColor}
              onChange={(e) => patchPrice({ accentColor: e.target.value })}
              className="w-full h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white cursor-pointer"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer pb-2">
            <input
              type="checkbox"
              checked={price.showBillingToggle}
              onChange={(e) => patchPrice({ showBillingToggle: e.target.checked })}
              className="rounded"
            />
            Show Billing Toggle
          </label>
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">Monthly Label</label>
            <input
              value={price.monthlyLabel}
              onChange={(e) => patchPrice({ monthlyLabel: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">Yearly Label</label>
            <input
              value={price.yearlyLabel}
              onChange={(e) => patchPrice({ yearlyLabel: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">Auto Yearly Discount (%)</label>
            <input
              type="number"
              min={0}
              max={90}
              value={price.yearlyDiscountPercent}
              onChange={(e) =>
                patchPrice({ yearlyDiscountPercent: Number(e.target.value) || 0 })
              }
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <label className="font-semibold">Plans ({price.plans.length}/6)</label>
            <button
              type="button"
              disabled={price.plans.length >= 6}
              onClick={addPlan}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1D4ED8] text-white font-semibold disabled:opacity-40 cursor-pointer"
            >
              <Plus className="w-3 h-3" /> Add Plan
            </button>
          </div>

          <div className="space-y-3">
            {price.plans.map((plan, idx) => (
              <div
                key={plan.id}
                className={`p-3.5 rounded-xl border bg-white dark:bg-slate-900 space-y-2.5 ${
                  plan.recommended
                    ? 'border-[#2F4AA0] ring-1 ring-[#2F4AA0]/20'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    #{idx + 1} · {plan.name || 'Plan'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <label className="inline-flex items-center gap-1 text-[11px] font-semibold mr-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(plan.recommended)}
                        onChange={(e) =>
                          updatePlan(idx, {
                            recommended: e.target.checked,
                            badgeText: e.target.checked
                              ? plan.badgeText || 'Recommended'
                              : '',
                          })
                        }
                        className="rounded"
                      />
                      Recommended
                    </label>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => movePlan(idx, -1)}
                      className="p-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-35 cursor-pointer"
                      aria-label="Move plan up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === price.plans.length - 1}
                      onClick={() => movePlan(idx, 1)}
                      className="p-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-35 cursor-pointer"
                      aria-label="Move plan down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        patchPrice({ plans: price.plans.filter((_, i) => i !== idx) })
                      }
                      className="p-1 rounded border border-red-200 dark:border-red-900/60 text-red-600 cursor-pointer"
                      aria-label="Remove plan"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Plan Name</label>
                    <input
                      value={plan.name}
                      onChange={(e) => updatePlan(idx, { name: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Monthly Price (₹)</label>
                    <input
                      type="number"
                      min={0}
                      value={plan.monthlyPrice}
                      onChange={(e) => {
                        const mp = Number(e.target.value) || 0;
                        updatePlan(idx, {
                          monthlyPrice: mp,
                          yearlyPrice: Math.round(
                            mp * 12 * (1 - (price.yearlyDiscountPercent || 0) / 100)
                          ),
                        });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Yearly Price (₹)</label>
                    <input
                      type="number"
                      min={0}
                      value={plan.yearlyPrice ?? 0}
                      onChange={(e) =>
                        updatePlan(idx, { yearlyPrice: Number(e.target.value) || 0 })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Badge Text</label>
                    <input
                      value={plan.badgeText || ''}
                      onChange={(e) => updatePlan(idx, { badgeText: e.target.value })}
                      placeholder="Recommended"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                      Included Features (one per line)
                    </label>
                    <textarea
                      rows={3}
                      value={(plan.features || []).join('\n')}
                      onChange={(e) =>
                        updatePlan(idx, {
                          features: e.target.value.split('\n'),
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Monthly Suffix</label>
                        <input
                          value={plan.monthlySuffix || '/Per Month'}
                          onChange={(e) => updatePlan(idx, { monthlySuffix: e.target.value })}
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Yearly Suffix</label>
                        <input
                          value={plan.yearlySuffix || '/Per Year'}
                          onChange={(e) => updatePlan(idx, { yearlySuffix: e.target.value })}
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Button Label</label>
                        <input
                          value={plan.ctaText}
                          onChange={(e) => updatePlan(idx, { ctaText: e.target.value })}
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Button Link</label>
                        <input
                          value={plan.ctaUrl}
                          onChange={(e) => updatePlan(idx, { ctaUrl: e.target.value })}
                          placeholder="/courses"
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. MEET OUR TEAM SECTION SETTINGS */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#2F4AA0]" />
            <span className="font-bold text-slate-900 dark:text-white">
              3. Meet Our Team Section Header &amp; Card Layout
            </span>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={team.enabled}
              onChange={(e) => patchTeam({ enabled: e.target.checked })}
              className="rounded"
            />
            Show on About Us
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div className="lg:col-span-2">
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">Heading</label>
            <input
              value={team.heading}
              onChange={(e) => patchTeam({ heading: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">Subtitle</label>
            <input
              value={team.subtitle}
              onChange={(e) => patchTeam({ subtitle: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">Columns</label>
            <select
              value={team.columns}
              onChange={(e) => patchTeam({ columns: Number(e.target.value) as 2 | 3 | 4 })}
              className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value={2}>2 Columns</option>
              <option value={3}>3 Columns</option>
              <option value={4}>4 Columns</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">Photo Ratio</label>
            <select
              value={team.imageAspectRatio}
              onChange={(e) =>
                patchTeam({
                  imageAspectRatio: e.target.value as typeof team.imageAspectRatio,
                })
              }
              className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="4/3">4:3 Card Top</option>
              <option value="1/1">1:1 Square</option>
              <option value="4/5">4:5 Portrait</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">Photo Fit</label>
            <select
              value={team.imageFit}
              onChange={(e) =>
                patchTeam({ imageFit: e.target.value === 'contain' ? 'contain' : 'cover' })
              }
              className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="cover">Cover (Full Frame)</option>
              <option value="contain">Contain (No Crop)</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">Accent Color</label>
            <input
              type="color"
              value={team.accentColor}
              onChange={(e) => patchTeam({ accentColor: e.target.value })}
              className="w-full h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-white cursor-pointer"
            />
          </div>
        </div>
        <p className="text-[10px] text-slate-500">
          Add or edit individual team members, photos, LinkedIn, Twitter/X, and Email links in the Leadership &amp; Faculty list below.
        </p>
      </div>
    </div>
  );
}

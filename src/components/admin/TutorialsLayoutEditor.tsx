import React, { useState } from 'react';
import { Image as ImageIcon, Layout, Mail, RotateCcw, Upload, X } from 'lucide-react';
import { uploadCmsImageWithFallback } from '../../services/storageService';
import {
  getDefaultTutorialsPageLayout,
  isSafeBgImageUrl,
} from '../../utils/documentSectionsDefaults';
import type { TutorialsPageLayoutConfig } from '../../types/academy';

interface TutorialsLayoutEditorProps {
  value: Required<TutorialsPageLayoutConfig>;
  onChange: (next: Required<TutorialsPageLayoutConfig>) => void;
  siteName?: string;
}

export function TutorialsLayoutEditor({
  value,
  onChange,
  siteName,
}: TutorialsLayoutEditorProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const patch = (p: Partial<Required<TutorialsPageLayoutConfig>>) =>
    onChange({ ...value, ...p });

  const handleUploadHeroBg = async (file: File) => {
    setUploading(true);
    setUploadError(null);
    try {
      const { url } = await uploadCmsImageWithFallback('cms/tutorials', file);
      patch({ heroBgImageUrl: url });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to upload background image.');
    } finally {
      setUploading(false);
    }
  };

  const hasHeroBg = isSafeBgImageUrl(value.heroBgImageUrl);
  const overlayAlpha = Math.min(0.95, Math.max(0, value.heroOverlayOpacity / 100));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h4 className="text-sm font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
            <Layout className="w-4 h-4 text-[#1D4ED8]" />
            Tutorials Page Design, Hero &amp; Newsletter Customization
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Customize the hero banner, normal page background color, filter bar, grid columns, and bottom newsletter band on the public Tutorials page.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChange(getDefaultTutorialsPageLayout({ siteName }))}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-[11px] font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" /> Reset Design Defaults
        </button>
      </div>

      {/* Hero Banner Live Mini Preview */}
      <div
        className={`relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 text-white px-6 py-7 ${
          value.heroTextAlign === 'center' ? 'text-center' : 'text-left'
        }`}
        style={{ backgroundColor: value.heroBgColor || '#0B1F3A' }}
      >
        {hasHeroBg && (
          <img
            src={value.heroBgImageUrl}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        {hasHeroBg && (
          <div
            className="absolute inset-0"
            style={{ backgroundColor: `rgba(11, 31, 58, ${overlayAlpha})` }}
          />
        )}
        <div className="relative space-y-1">
          <span className="inline-block text-[10px] font-semibold uppercase tracking-wider text-amber-300">
            Hero Preview
          </span>
          <h5 className="text-lg font-extrabold font-display tracking-tight">
            {value.heroHeading || 'Tutor Material & Video Tutorials'}
          </h5>
          {value.heroSubtitle && (
            <p
              className={`text-xs text-slate-200 max-w-xl ${
                value.heroTextAlign === 'center' ? 'mx-auto' : ''
              }`}
            >
              {value.heroSubtitle}
            </p>
          )}
        </div>
      </div>

      {/* Hero Banner Controls */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-3 text-xs">
        <p className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
          <ImageIcon className="w-3.5 h-3.5 text-[#1D4ED8]" />
          Hero Banner
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
              Hero Heading
            </label>
            <input
              value={value.heroHeading}
              onChange={(e) => patch({ heroHeading: e.target.value })}
              placeholder="Tutor Material & Video Tutorials"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                Hero Alignment
              </label>
              <select
                value={value.heroTextAlign}
                onChange={(e) =>
                  patch({ heroTextAlign: e.target.value === 'center' ? 'center' : 'left' })
                }
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="left">Left</option>
                <option value="center">Center</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                Hero Solid / Base Color
              </label>
              <input
                type="color"
                value={value.heroBgColor || '#0B1F3A'}
                onChange={(e) => patch({ heroBgColor: e.target.value })}
                className="w-full h-[34px] rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
              />
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
              Hero Subtitle
            </label>
            <input
              value={value.heroSubtitle}
              onChange={(e) => patch({ heroSubtitle: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div className="md:col-span-2 flex flex-wrap items-center gap-2">
            <input
              value={value.heroBgImageUrl}
              onChange={(e) => patch({ heroBgImageUrl: e.target.value })}
              placeholder="Optional hero background image URL (Recommended: 1600 × 500 px)"
              className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            {value.heroBgImageUrl && (
              <button
                type="button"
                onClick={() => patch({ heroBgImageUrl: '' })}
                className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 inline-flex items-center gap-1 font-semibold cursor-pointer"
                title="Clear hero image"
              >
                <X className="w-3.5 h-3.5" /> Clear
              </button>
            )}
            <label className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 cursor-pointer inline-flex items-center gap-1.5 font-semibold shrink-0">
              <Upload className="w-3.5 h-3.5" />
              {uploading ? 'Uploading...' : 'Upload Hero BG'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                disabled={uploading}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) handleUploadHeroBg(f);
                }}
              />
            </label>
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
              Image Overlay Opacity ({value.heroOverlayOpacity}%)
            </label>
            <input
              type="range"
              min={0}
              max={95}
              value={value.heroOverlayOpacity}
              onChange={(e) => patch({ heroOverlayOpacity: Number(e.target.value) })}
              className="w-full accent-[#1D4ED8] mt-1"
            />
          </div>

          <div className="flex items-end pb-1">
            <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={value.heroShowBrandLockup}
                onChange={(e) => patch({ heroShowBrandLockup: e.target.checked })}
              />
              Show Academy Name &amp; Parent Unit in Hero
            </label>
          </div>

          {uploadError && (
            <p className="md:col-span-2 text-red-600 font-semibold">{uploadError}</p>
          )}
        </div>
      </div>

      {/* Page Design, Normal Background & Grid Controls */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-3 text-xs">
        <p className="font-bold text-slate-800 dark:text-slate-200">
          Page Background, Filter Bar &amp; Card Grid
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
              Page Background ({value.pageBgColor ? value.pageBgColor : 'Normal'})
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="color"
                value={value.pageBgColor || '#FFFFFF'}
                onChange={(e) => patch({ pageBgColor: e.target.value })}
                className="w-10 h-8 rounded border border-slate-300 dark:border-slate-700 cursor-pointer shrink-0"
              />
              <button
                type="button"
                onClick={() => patch({ pageBgColor: '' })}
                className={`flex-1 px-2 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                  !value.pageBgColor
                    ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 hover:bg-slate-100'
                }`}
              >
                Normal Color
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
              Filter Bar BG ({value.filterBarBgColor ? value.filterBarBgColor : 'Normal'})
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="color"
                value={value.filterBarBgColor || '#F8FAFC'}
                onChange={(e) => patch({ filterBarBgColor: e.target.value })}
                className="w-10 h-8 rounded border border-slate-300 dark:border-slate-700 cursor-pointer shrink-0"
              />
              <button
                type="button"
                onClick={() => patch({ filterBarBgColor: '' })}
                className={`flex-1 px-2 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                  !value.filterBarBgColor
                    ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 hover:bg-slate-100'
                }`}
              >
                Normal
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
              Accent Color (Active Category)
            </label>
            <input
              type="color"
              value={value.accentColor || '#1D4ED8'}
              onChange={(e) => patch({ accentColor: e.target.value })}
              className="w-full h-8 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
            />
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
              Tutorial Grid Columns
            </label>
            <select
              value={value.gridColumns}
              onChange={(e) =>
                patch({ gridColumns: Number(e.target.value) as 2 | 3 | 4 })
              }
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value={2}>2 Columns</option>
              <option value={3}>3 Columns</option>
              <option value={4}>4 Columns</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
              Search Placeholder
            </label>
            <input
              value={value.searchPlaceholder}
              onChange={(e) => patch({ searchPlaceholder: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
              Empty Results Message
            </label>
            <input
              value={value.emptyStateText}
              onChange={(e) => patch({ emptyStateText: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-5 text-[11px] font-semibold pt-1">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={value.showCategoryFilters}
              onChange={(e) => patch({ showCategoryFilters: e.target.checked })}
            />
            Show Category Filter Buttons
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={value.showSearchBar}
              onChange={(e) => patch({ showSearchBar: e.target.checked })}
            />
            Show Search Bar
          </label>
        </div>
      </div>

      {/* Newsletter Band Controls */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5 text-[#1D4ED8]" />
            Bottom Newsletter Subscription Band
          </p>
          <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={value.showNewsletter}
              onChange={(e) => patch({ showNewsletter: e.target.checked })}
            />
            Show Newsletter Section
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">Heading</label>
            <input
              value={value.newsletterHeading}
              onChange={(e) => patch({ newsletterHeading: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">Subtitle</label>
            <input
              value={value.newsletterSubtitle}
              onChange={(e) => patch({ newsletterSubtitle: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
              Button Text
            </label>
            <input
              value={value.newsletterButtonText}
              onChange={(e) => patch({ newsletterButtonText: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                Band BG
              </label>
              <input
                type="color"
                value={value.newsletterBgColor}
                onChange={(e) => patch({ newsletterBgColor: e.target.value })}
                className="w-full h-8 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                Button BG
              </label>
              <input
                type="color"
                value={value.newsletterButtonColor}
                onChange={(e) => patch({ newsletterButtonColor: e.target.value })}
                className="w-full h-8 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
              />
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
              Email Input Placeholder
            </label>
            <input
              value={value.newsletterPlaceholder}
              onChange={(e) => patch({ newsletterPlaceholder: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
              Privacy Consent Text
            </label>
            <input
              value={value.newsletterConsentText}
              onChange={(e) => patch({ newsletterConsentText: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

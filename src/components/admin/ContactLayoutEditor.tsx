import React, { useState } from 'react';
import { Image as ImageIcon, Mail, MessageSquare, RotateCcw, Upload } from 'lucide-react';
import { uploadCmsImageWithFallback } from '../../services/storageService';
import {
  COUNTRY_OPTIONS,
  getDefaultContactPageLayout,
} from '../../utils/documentSectionsDefaults';
import type { ContactPageLayoutConfig } from '../../types/academy';

interface ContactLayoutEditorProps {
  value: Required<ContactPageLayoutConfig>;
  onChange: (next: Required<ContactPageLayoutConfig>) => void;
  siteName?: string;
}

export function ContactLayoutEditor({
  value,
  onChange,
  siteName,
}: ContactLayoutEditorProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const patch = (p: Partial<Required<ContactPageLayoutConfig>>) =>
    onChange({ ...value, ...p });

  const handleUploadHeroBg = async (file: File) => {
    setUploading(true);
    setUploadError(null);
    try {
      const { url } = await uploadCmsImageWithFallback('cms/contact', file);
      patch({ heroBgImageUrl: url });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to upload background image.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4 pt-3 border-t border-slate-200 dark:border-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold font-display text-slate-900 dark:text-white flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#3B51A3]" />
            Contact Page Design, Hero &amp; Newsletter Customization
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Customize the hero banner image, contact cards, form labels, country dropdown, map toggle, and newsletter band.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChange(getDefaultContactPageLayout({ siteName }))}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-[11px] font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" /> Reset Design Defaults
        </button>
      </div>

      {/* Hero Banner Settings */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-3 text-xs">
        <p className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
          <ImageIcon className="w-3.5 h-3.5 text-[#3B51A3]" />
          Hero Banner
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">Hero Heading</label>
            <input
              value={value.heroHeading}
              onChange={(e) => patch({ heroHeading: e.target.value })}
              placeholder="Contact Us"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
              Dark Overlay Opacity ({value.heroOverlayOpacity}%)
            </label>
            <input
              type="range"
              min={0}
              max={95}
              value={value.heroOverlayOpacity}
              onChange={(e) => patch({ heroOverlayOpacity: Number(e.target.value) })}
              className="w-full accent-[#3B51A3] mt-2"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">Hero Subtitle</label>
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
              placeholder="Hero background image URL or upload (Recommended: 1600 × 500 px)"
              className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <label className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 cursor-pointer inline-flex items-center gap-1.5 font-semibold shrink-0">
              <Upload className="w-3.5 h-3.5" />
              {uploading ? 'Uploading...' : 'Upload Hero BG'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) handleUploadHeroBg(f);
                }}
              />
            </label>
          </div>
          {uploadError && (
            <p className="md:col-span-2 text-red-600 font-semibold">{uploadError}</p>
          )}
        </div>
      </div>

      {/* Contact Cards & Form Settings */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-3 text-xs">
        <p className="font-bold text-slate-800 dark:text-slate-200">
          Help Card &amp; Contact Form Labels
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">Left Card Title</label>
            <input
              value={value.helpCardTitle}
              onChange={(e) => patch({ helpCardTitle: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">Form Card Title</label>
            <input
              value={value.formCardTitle}
              onChange={(e) => patch({ formCardTitle: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">Submit Button Text</label>
            <input
              value={value.submitButtonText}
              onChange={(e) => patch({ submitButtonText: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">Default Country</label>
            <select
              value={value.defaultCountry}
              onChange={(e) => patch({ defaultCountry: e.target.value })}
              className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              {COUNTRY_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">Accent Color</label>
            <input
              type="color"
              value={value.accentColor}
              onChange={(e) => patch({ accentColor: e.target.value })}
              className="w-full h-8 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-4 text-[11px] font-semibold pt-1">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={value.showSocialIcons}
              onChange={(e) => patch({ showSocialIcons: e.target.checked })}
            />
            Show Social Icons
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={value.showCountryField}
              onChange={(e) => patch({ showCountryField: e.target.checked })}
            />
            Show Country Dropdown
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={value.showSubjectField}
              onChange={(e) => patch({ showSubjectField: e.target.checked })}
            />
            Show Subject Field
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={value.showWhatsappButton}
              onChange={(e) => patch({ showWhatsappButton: e.target.checked })}
            />
            Show WhatsApp Button
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={value.showOfficeHours}
              onChange={(e) => patch({ showOfficeHours: e.target.checked })}
            />
            Show Office Hours
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={value.showMap}
              onChange={(e) => patch({ showMap: e.target.checked })}
            />
            Show Campus Map
          </label>
        </div>
      </div>

      {/* Newsletter Band */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5 text-[#3B51A3]" />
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
            <label className="block text-[10px] font-semibold text-slate-500 mb-1">Button Text</label>
            <input
              value={value.newsletterButtonText}
              onChange={(e) => patch({ newsletterButtonText: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">Band BG</label>
              <input
                type="color"
                value={value.newsletterBgColor}
                onChange={(e) => patch({ newsletterBgColor: e.target.value })}
                className="w-full h-8 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">Button BG</label>
              <input
                type="color"
                value={value.newsletterButtonColor}
                onChange={(e) => patch({ newsletterButtonColor: e.target.value })}
                className="w-full h-8 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

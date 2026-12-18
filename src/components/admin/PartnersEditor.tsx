import React, { useState } from 'react';
import { Building2, Image as ImageIcon, Plus, Trash2, Upload, X } from 'lucide-react';
import { makeId } from '../../services/firestoreService';
import { uploadCmsImageWithFallback } from '../../services/storageService';
import type { PartnerItem } from '../../types/academy';

export function PartnersEditor({
  partners,
  onChange,
  subtitle = 'Add partner names, upload partner logos, categories, and website links displayed in the continuously scrolling Our Partners showcase on the Homepage and About Us page.',
}: {
  partners: PartnerItem[];
  onChange: (next: PartnerItem[]) => void;
  subtitle?: string;
}) {
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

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

  return (
    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Building2 className="w-4 h-4 text-[#1D4ED8]" />
            Our Partners (Logo Image, Name &amp; Links)
          </h4>
          <p className="text-[11px] text-slate-500">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() =>
            onChange([
              ...partners,
              { id: makeId('prt'), name: '', role: '', website: '', logoUrl: '' },
            ])
          }
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white font-semibold text-xs hover:bg-[#1E40AF] transition-colors"
        >
          <Plus className="w-3.5 h-3.5" /> Add Partner
        </button>
      </div>

      {uploadError && (
        <p className="text-xs font-semibold text-red-600 dark:text-red-400">{uploadError}</p>
      )}

      {partners.length === 0 ? (
        <p className="text-slate-500 text-center py-4 border border-dashed border-slate-300 dark:border-slate-700 rounded-lg text-xs">
          No partners added yet. Click &ldquo;Add Partner&rdquo; to add partner names and upload logos.
        </p>
      ) : (
        <div className="space-y-3">
          {partners.map((partner) => (
            <div
              key={partner.id}
              className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3"
            >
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

                {/* Website + Remove */}
                <div className="md:col-span-3 flex items-center gap-2">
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
                    className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => onChange(partners.filter((p) => p.id !== partner.id))}
                    aria-label={`Remove ${partner.name || 'partner'}`}
                    className="p-2 text-slate-400 hover:text-red-600 shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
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
          ))}
        </div>
      )}
    </div>
  );
}

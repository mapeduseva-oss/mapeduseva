import React, { useState } from 'react';
import { Award, Plus, Trash2, Upload, User, X } from 'lucide-react';
import { makeId } from '../../services/firestoreService';
import { uploadCmsImageWithFallback } from '../../services/storageService';
import type { TestimonialItem } from '../../types/academy';

export function LearnerOutcomesEditor({
  outcomes,
  onChange,
  subtitle = 'Add learner outcome stories, upload student photos, and manage reviews displayed in the Learner Outcomes section on the Homepage.',
}: {
  outcomes: TestimonialItem[];
  onChange: (next: TestimonialItem[]) => void;
  subtitle?: string;
}) {
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleUploadPhoto = async (outcomeId: string, file: File) => {
    setUploadError(null);
    setUploadingId(outcomeId);
    try {
      const { url } = await uploadCmsImageWithFallback(
        'public/learner-outcomes',
        file,
        undefined,
        { maxWidth: 640, maxHeight: 640, maxChars: 120_000 }
      );
      onChange(
        outcomes.map((item) => (item.id === outcomeId ? { ...item, photoUrl: url } : item))
      );
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to upload learner photo.'
      );
    } finally {
      setUploadingId(null);
    }
  };

  const updateItem = (id: string, patch: Partial<TestimonialItem>) => {
    onChange(outcomes.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  return (
    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Award className="w-4 h-4 text-[#1D4ED8]" />
            Learner Outcomes (Testimonials &amp; Student Photos)
          </h4>
          <p className="text-[11px] text-slate-500">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() =>
            onChange([
              ...outcomes,
              {
                id: makeId('out'),
                name: '',
                role: '',
                organization: '',
                courseTitle: '',
                quote: '',
                photoUrl: '',
                isDemo: false,
              },
            ])
          }
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white font-semibold text-xs hover:bg-[#1E40AF] transition-colors"
        >
          <Plus className="w-3.5 h-3.5" /> Add Learner Outcome
        </button>
      </div>

      {uploadError && (
        <p className="text-xs font-semibold text-red-600 dark:text-red-400">{uploadError}</p>
      )}

      {outcomes.length === 0 ? (
        <p className="text-slate-500 text-center py-4 border border-dashed border-slate-300 dark:border-slate-700 rounded-lg text-xs">
          No learner outcomes added yet. Click &ldquo;Add Learner Outcome&rdquo; to publish student success stories with photos.
        </p>
      ) : (
        <div className="space-y-3">
          {outcomes.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden shrink-0">
                    {item.photoUrl ? (
                      <img
                        src={item.photoUrl}
                        alt={item.name || 'Learner portrait'}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-5 h-5 text-slate-400" />
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-[#1D4ED8] cursor-pointer text-[11px] font-semibold">
                      <Upload className="w-3 h-3 text-[#1D4ED8]" />
                      {uploadingId === item.id
                        ? 'Uploading...'
                        : item.photoUrl
                        ? 'Change Photo'
                        : 'Upload Photo'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploadingId === item.id}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleUploadPhoto(item.id, f);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {item.photoUrl && (
                      <button
                        type="button"
                        onClick={() => updateItem(item.id, { photoUrl: '' })}
                        aria-label={`Remove photo for ${item.name || 'learner'}`}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(item.isDemo)}
                      onChange={(e) => updateItem(item.id, { isDemo: e.target.checked })}
                    />
                    Sample Label
                  </label>
                  <button
                    type="button"
                    onClick={() => onChange(outcomes.filter((o) => o.id !== item.id))}
                    aria-label={`Remove ${item.name || 'learner outcome'}`}
                    className="p-1.5 text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Learner Name</label>
                  <input
                    value={item.name}
                    maxLength={120}
                    onChange={(e) => updateItem(item.id, { name: e.target.value })}
                    placeholder="e.g. Priya Sharma"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Role / Achievement</label>
                  <input
                    value={item.role}
                    maxLength={120}
                    onChange={(e) => updateItem(item.id, { role: e.target.value })}
                    placeholder="e.g. Software Engineer / SBI PO Selected"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Organization / Batch</label>
                  <input
                    value={item.organization}
                    maxLength={160}
                    onChange={(e) => updateItem(item.id, { organization: e.target.value })}
                    placeholder="e.g. FinTech Systems / Banking Cohort 2026"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Course / Program Completed</label>
                  <input
                    value={item.courseTitle || ''}
                    maxLength={180}
                    onChange={(e) => updateItem(item.id, { courseTitle: e.target.value })}
                    placeholder="e.g. Full-Stack Web Engineering"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block font-semibold mb-1">Photo URL (optional direct URL)</label>
                  <input
                    value={item.photoUrl || ''}
                    maxLength={400000}
                    onChange={(e) => updateItem(item.id, { photoUrl: e.target.value })}
                    placeholder="Uploaded automatically above, or paste https://... image URL"
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-[11px] text-slate-600 dark:text-slate-300"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">
                    Recommended: 300 × 300 px (1:1 square headshot, cropped circular) · PNG, JPG, WEBP up to 20 MB
                  </p>
                </div>
                <div className="md:col-span-2">
                  <label className="block font-semibold mb-1">Outcome / Quote</label>
                  <textarea
                    rows={3}
                    value={item.quote}
                    maxLength={1000}
                    onChange={(e) => updateItem(item.id, { quote: e.target.value })}
                    placeholder="Share how the academy program helped the learner achieve their career or exam goal..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

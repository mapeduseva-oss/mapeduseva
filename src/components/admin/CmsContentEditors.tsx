import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Building2,
  ChevronDown,
  Copy,
  Eye,
  EyeOff,
  HelpCircle,
  LifeBuoy,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { makeId } from '../../services/firestoreService';
import { uploadCmsImageWithFallback } from '../../services/storageService';
import { DEFAULT_WEBSITE_SETTINGS } from '../../data/demoSeedData';
import type {
  CorporateGrievanceCardConfig,
  CourseFaq,
  NeedAssistanceCardConfig,
  TeamMemberItem,
} from '../../types/academy';

interface LeadershipFacultyEditorProps {
  members: TeamMemberItem[];
  onChange: (members: TeamMemberItem[]) => void;
  previewAspectRatio?: '1/1' | '4/3' | '4/5';
  defaultFit?: 'cover' | 'contain';
}

function getPreviewAspectClass(ratio?: '1/1' | '4/3' | '4/5'): string {
  switch (ratio) {
    case '1/1':
      return 'aspect-square';
    case '4/5':
      return 'aspect-[4/5]';
    case '4/3':
    default:
      return 'aspect-[4/3]';
  }
}

export function LeadershipFacultyEditor({
  members,
  onChange,
  previewAspectRatio = '4/3',
  defaultFit = 'cover',
}: LeadershipFacultyEditorProps) {
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const handleAdd = () => {
    onChange([
      ...members,
      {
        id: makeId('team'),
        name: '',
        role: '',
        bio: '',
        photo: '',
        photoFit: defaultFit,
        photoPosX: 50,
        photoPosY: 15,
        photoZoom: 1,
        photoBgColor: '#F1F5F9',
        hidden: false,
      },
    ]);
  };

  const handleDuplicate = (idx: number) => {
    const src = members[idx];
    if (!src) return;
    const copy: TeamMemberItem = {
      ...src,
      id: makeId('team'),
      name: src.name ? `${src.name} (Copy)` : '',
    };
    const next = [...members];
    next.splice(idx + 1, 0, copy);
    onChange(next);
  };

  const handleUpdate = (idx: number, patch: Partial<TeamMemberItem>) => {
    onChange(members.map((m, i) => (i === idx ? { ...m, ...patch } : m)));
  };

  const handleRemove = (idx: number) => {
    onChange(members.filter((_, i) => i !== idx));
  };

  const handleMove = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= members.length) return;
    const next = [...members];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    onChange(next);
  };

  const handleUploadPhoto = async (idx: number, file: File) => {
    const rowId = members[idx]?.id || String(idx);
    setUploadingId(rowId);
    setUploadError(null);
    setUploadNotice(null);
    try {
      const { url, storageMode } = await uploadCmsImageWithFallback('cms/team', file, undefined, {
        maxWidth: 720,
        maxHeight: 720,
        maxChars: 95_000,
      });
      handleUpdate(idx, {
        photo: url,
        photoPosX: members[idx]?.photoPosX ?? 50,
        photoPosY: members[idx]?.photoPosY ?? 15,
        photoZoom: members[idx]?.photoZoom ?? 1,
      });
      setUploadNotice(
        storageMode === 'inline'
          ? 'Photo optimized and ready. Click Save below to publish changes.'
          : 'Photo uploaded. Click Save below to publish changes.'
      );
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to upload member photo.');
    } finally {
      setUploadingId(null);
    }
  };

  const resetFraming = (idx: number) => {
    handleUpdate(idx, {
      photoFit: defaultFit,
      photoPosX: 50,
      photoPosY: 15,
      photoZoom: 1,
      photoBgColor: '#F1F5F9',
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <Users className="w-4 h-4 text-[#1D4ED8]" />
            Team Members / Leadership &amp; Faculty ({members.length})
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Add unlimited team members, upload photos, and adjust crop/position/zoom with live card preview.
          </p>
        </div>
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-[#1E40AF] transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Add Team Member
        </button>
      </div>

      {uploadError && (
        <p className="text-xs text-red-600 dark:text-red-400 font-semibold">{uploadError}</p>
      )}
      {uploadNotice && (
        <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">{uploadNotice}</p>
      )}

      {members.length === 0 ? (
        <div className="p-6 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2 bg-slate-50/50 dark:bg-slate-950/40">
          <p className="text-slate-500">No team members listed yet.</p>
          <button
            type="button"
            onClick={handleAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add First Team Member
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {members.map((member, idx) => {
            const initials =
              (member.name || 'L')
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((p) => p.charAt(0).toUpperCase())
                .join('') || 'L';
            const rowKey = member.id || `team_${idx}`;
            const fit = member.photoFit || defaultFit;
            const posX = typeof member.photoPosX === 'number' ? member.photoPosX : 50;
            const posY = typeof member.photoPosY === 'number' ? member.photoPosY : 15;
            const zoom = typeof member.photoZoom === 'number' ? member.photoZoom : 1;
            const bgColor = member.photoBgColor || '#F1F5F9';

            return (
              <div
                key={rowKey}
                className={`p-4 rounded-xl border space-y-3 ${
                  member.hidden
                    ? 'border-dashed border-slate-300 dark:border-slate-700 bg-slate-100/60 dark:bg-slate-900/40 opacity-75'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/80 dark:border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-[#0B1F3A] text-amber-300 text-[11px] font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {member.name.trim() || 'New Team Member'}
                    </span>
                    {member.hidden && (
                      <span className="px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                        Hidden
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleUpdate(idx, { hidden: !member.hidden })}
                      title={member.hidden ? 'Show on About Us' : 'Hide from About Us'}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {member.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicate(idx)}
                      title="Duplicate member"
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(idx, -1)}
                      disabled={idx === 0}
                      title="Move up"
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(idx, 1)}
                      disabled={idx === members.length - 1}
                      title="Move down"
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(idx)}
                      aria-label="Remove team member"
                      className="p-1.5 rounded-lg border border-red-200 dark:border-red-900/60 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  {/* Live Card Photo Preview */}
                  <div className="lg:col-span-3 space-y-2">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      Live Photo Preview ({previewAspectRatio.replace('/', ':')})
                    </p>
                    <div
                      className={`w-full max-w-[240px] ${getPreviewAspectClass(previewAspectRatio)} rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-xs`}
                      style={{ backgroundColor: bgColor }}
                    >
                      {member.photo ? (
                        <img
                          src={member.photo}
                          alt={member.name || 'Team member preview'}
                          referrerPolicy="no-referrer"
                          className="w-full h-full transition-transform duration-150"
                          style={{
                            objectFit: fit,
                            objectPosition: `${posX}% ${posY}%`,
                            transform: `scale(${zoom})`,
                            transformOrigin: `${posX}% ${posY}%`,
                          }}
                        />
                      ) : (
                        <div className="w-full h-full bg-[#0B1F3A] text-amber-300 text-2xl font-bold flex items-center justify-center">
                          {initials}
                        </div>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-500">
                      Tip: For close-up portraits, switch Fit to <b>Contain</b> or drag Vertical Position.
                    </p>
                  </div>

                  {/* Member Details + Photo Framing Controls */}
                  <div className="lg:col-span-9 space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Full Name
                        </label>
                        <input
                          placeholder="e.g. Mr. Laxhmi Kant Singh"
                          value={member.name}
                          onChange={(e) => handleUpdate(idx, { name: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Role / Designation
                        </label>
                        <input
                          placeholder="e.g. Administrator Head"
                          value={member.role}
                          onChange={(e) => handleUpdate(idx, { role: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                    </div>

                    {/* Photo URL + Upload + Remove */}
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Member Photo (Recommended: 800 × 600 px for 4:3 or 800 × 800 px for 1:1)
                      </label>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <input
                          placeholder="Paste image HTTPS URL or click Upload"
                          value={member.photo || ''}
                          onChange={(e) => handleUpdate(idx, { photo: e.target.value })}
                          className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                        <label className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0 inline-flex items-center gap-1.5 font-semibold">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{uploadingId === rowKey ? 'Uploading...' : 'Upload'}</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              e.target.value = '';
                              if (f) handleUploadPhoto(idx, f);
                            }}
                          />
                        </label>
                        {member.photo && (
                          <button
                            type="button"
                            onClick={() => handleUpdate(idx, { photo: '' })}
                            title="Remove photo"
                            className="px-2.5 py-2 rounded-lg border border-red-200 dark:border-red-900/60 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 shrink-0 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Image Framing Controls */}
                    {member.photo && (
                      <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                            Photo Framing &amp; Position
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdate(idx, { photoFit: 'contain', photoZoom: 1, photoPosX: 50, photoPosY: 50 })
                              }
                              className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                                fit === 'contain'
                                  ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                                  : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              Full Photo (No Crop)
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdate(idx, { photoFit: 'cover', photoPosX: 50, photoPosY: 15, photoZoom: 1 })
                              }
                              className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer ${
                                fit === 'cover'
                                  ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                                  : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              Fill Frame (Cover)
                            </button>
                            <button
                              type="button"
                              onClick={() => resetFraming(idx)}
                              title="Reset framing"
                              className="p-1 rounded border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-center">
                          <div>
                            <div className="flex justify-between text-[10px] font-semibold text-slate-500 mb-1">
                              <span>Horizontal</span>
                              <span>{posX}%</span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={posX}
                              onChange={(e) =>
                                handleUpdate(idx, { photoPosX: Number(e.target.value) })
                              }
                              className="w-full accent-[#1D4ED8]"
                            />
                          </div>
                          <div>
                            <div className="flex justify-between text-[10px] font-semibold text-slate-500 mb-1">
                              <span>Vertical (Face)</span>
                              <span>{posY}%</span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={posY}
                              onChange={(e) =>
                                handleUpdate(idx, { photoPosY: Number(e.target.value) })
                              }
                              className="w-full accent-[#1D4ED8]"
                            />
                          </div>
                          <div>
                            <div className="flex justify-between text-[10px] font-semibold text-slate-500 mb-1">
                              <span>Zoom</span>
                              <span>{Math.round(zoom * 100)}%</span>
                            </div>
                            <input
                              type="range"
                              min={0.8}
                              max={2}
                              step={0.05}
                              value={zoom}
                              onChange={(e) =>
                                handleUpdate(idx, { photoZoom: Number(e.target.value) })
                              }
                              className="w-full accent-[#1D4ED8]"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                              Frame BG Color
                            </label>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="color"
                                value={bgColor}
                                onChange={(e) =>
                                  handleUpdate(idx, { photoBgColor: e.target.value })
                                }
                                className="w-8 h-7 rounded border border-slate-300 dark:border-slate-700 cursor-pointer shrink-0"
                              />
                              <input
                                type="text"
                                value={bgColor}
                                onChange={(e) =>
                                  handleUpdate(idx, { photoBgColor: e.target.value })
                                }
                                className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[10px] font-mono"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Biography / Leadership Profile
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Short leadership or faculty bio..."
                        value={member.bio}
                        onChange={(e) => handleUpdate(idx, { bio: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          LinkedIn URL (optional)
                        </label>
                        <input
                          type="url"
                          placeholder="https://linkedin.com/in/..."
                          value={member.linkedinUrl || ''}
                          onChange={(e) => handleUpdate(idx, { linkedinUrl: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Twitter / X URL (optional)
                        </label>
                        <input
                          type="url"
                          placeholder="https://x.com/..."
                          value={member.twitterUrl || ''}
                          onChange={(e) => handleUpdate(idx, { twitterUrl: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Contact Email (optional)
                        </label>
                        <input
                          type="email"
                          placeholder="leader@example.com"
                          value={member.email || ''}
                          onChange={(e) => handleUpdate(idx, { email: e.target.value })}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          <button
            type="button"
            onClick={handleAdd}
            className="w-full py-2.5 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 text-xs font-semibold text-[#1D4ED8] hover:border-[#1D4ED8] hover:bg-blue-50/50 dark:hover:bg-blue-950/20 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Another Team Member
          </button>
        </div>
      )}
    </div>
  );
}

interface FaqManagerEditorProps {
  headline: string;
  subtitle: string;
  faqs: CourseFaq[];
  onChangeHeadline: (v: string) => void;
  onChangeSubtitle: (v: string) => void;
  onChangeFaqs: (faqs: CourseFaq[]) => void;
}

export function FaqManagerEditor({
  headline,
  subtitle,
  faqs,
  onChangeHeadline,
  onChangeSubtitle,
  onChangeFaqs,
}: FaqManagerEditorProps) {
  const handleAdd = () => {
    onChangeFaqs([...faqs, { question: '', answer: '' }]);
  };

  const handleUpdate = (idx: number, patch: Partial<CourseFaq>) => {
    onChangeFaqs(faqs.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  const handleRemove = (idx: number) => {
    onChangeFaqs(faqs.filter((_, i) => i !== idx));
  };

  const handleMove = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= faqs.length) return;
    const next = [...faqs];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    onChangeFaqs(next);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <HelpCircle className="w-4 h-4 text-[#1D4ED8]" />
            FAQ Manager ({faqs.length})
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Configure the public FAQ page heading, subtitle, and question/answer list.
          </p>
        </div>
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-[#1E40AF] cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Add FAQ
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
            FAQ Page Headline
          </label>
          <input
            value={headline}
            onChange={(e) => onChangeHeadline(e.target.value)}
            placeholder="Frequently Asked Questions"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
            FAQ Subtitle
          </label>
          <input
            value={subtitle}
            onChange={(e) => onChangeSubtitle(e.target.value)}
            placeholder="Answers to common questions about courses and enrollment."
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
        </div>
      </div>

      {faqs.length === 0 ? (
        <div className="p-6 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2">
          <p className="text-slate-500">No FAQs added yet.</p>
          <button
            type="button"
            onClick={handleAdd}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add First FAQ
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {faqs.map((faq, idx) => (
            <div
              key={idx}
              className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase">
                  FAQ #{idx + 1}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMove(idx, -1)}
                    className="p-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === faqs.length - 1}
                    onClick={() => handleMove(idx, 1)}
                    className="p-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(idx)}
                    className="p-1 rounded border border-red-200 dark:border-red-900/60 text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <input
                value={faq.question}
                onChange={(e) => handleUpdate(idx, { question: e.target.value })}
                placeholder="Question..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
              />
              <textarea
                rows={3}
                value={faq.answer}
                onChange={(e) => handleUpdate(idx, { answer: e.target.value })}
                placeholder="Answer..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface PolicySupportCardsEditorProps {
  corporateCard: CorporateGrievanceCardConfig;
  onChangeCorporateCard: (next: CorporateGrievanceCardConfig) => void;
  assistanceCard: NeedAssistanceCardConfig;
  onChangeAssistanceCard: (next: NeedAssistanceCardConfig) => void;
}

export function PolicySupportCardsEditor({
  corporateCard,
  onChangeCorporateCard,
  assistanceCard,
  onChangeAssistanceCard,
}: PolicySupportCardsEditorProps) {
  const [open, setOpen] = useState(false);
  const defaultCorp = DEFAULT_WEBSITE_SETTINGS.corporateContactCard!;
  const defaultAssist = DEFAULT_WEBSITE_SETTINGS.needAssistanceCard!;

  const patchCorp = (p: Partial<CorporateGrievanceCardConfig>) =>
    onChangeCorporateCard({ ...corporateCard, ...p });
  const patchAssist = (p: Partial<NeedAssistanceCardConfig>) =>
    onChangeAssistanceCard({ ...assistanceCard, ...p });

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-2 px-4 py-3 text-left font-bold text-slate-900 dark:text-white hover:bg-slate-100/80 dark:hover:bg-slate-900/60 cursor-pointer"
      >
        <span className="inline-flex items-center gap-2 text-xs">
          <Building2 className="w-4 h-4 text-[#1D4ED8]" />
          Policy Contact &amp; &ldquo;Need Assistance?&rdquo; Cards
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="p-4 pt-2 border-t border-slate-200 dark:border-slate-800 space-y-5">
          {/* Corporate & Grievance Card */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-[#1D4ED8]" />
                Corporate &amp; Grievance Contact Card
              </span>
              <button
                type="button"
                onClick={() => onChangeCorporateCard({ ...defaultCorp })}
                className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 hover:text-[#1D4ED8] cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" /> Reset
              </button>
            </div>

            <div className="flex flex-wrap gap-3 text-[11px]">
              <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={corporateCard.enabled}
                  onChange={(e) => patchCorp({ enabled: e.target.checked })}
                />
                Enabled
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={corporateCard.showOnPrivacy}
                  onChange={(e) => patchCorp({ showOnPrivacy: e.target.checked })}
                />
                Privacy
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={corporateCard.showOnTerms}
                  onChange={(e) => patchCorp({ showOnTerms: e.target.checked })}
                />
                Terms
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={corporateCard.showOnRefund}
                  onChange={(e) => patchCorp({ showOnRefund: e.target.checked })}
                />
                Refund
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={corporateCard.showOnAgreements}
                  onChange={(e) => patchCorp({ showOnAgreements: e.target.checked })}
                />
                Agreements
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
              <input
                value={corporateCard.cardTitle}
                onChange={(e) => patchCorp({ cardTitle: e.target.value })}
                placeholder="Card title"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                value={corporateCard.organizationName}
                onChange={(e) => patchCorp({ organizationName: e.target.value })}
                placeholder="Organization name"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                value={corporateCard.organizationSubtext}
                onChange={(e) => patchCorp({ organizationSubtext: e.target.value })}
                placeholder="Organization subtext"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                value={corporateCard.supportEmail}
                onChange={(e) => patchCorp({ supportEmail: e.target.value })}
                placeholder="Support email"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                value={corporateCard.supportPhone}
                onChange={(e) => patchCorp({ supportPhone: e.target.value })}
                placeholder="Support phone"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                value={corporateCard.supportHours}
                onChange={(e) => patchCorp({ supportHours: e.target.value })}
                placeholder="Support hours"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                value={corporateCard.officeAddress}
                onChange={(e) => patchCorp({ officeAddress: e.target.value })}
                placeholder="Office address"
                className="md:col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                value={corporateCard.extraNote || ''}
                onChange={(e) => patchCorp({ extraNote: e.target.value })}
                placeholder="Extra note (optional)"
                className="md:col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          {/* Need Assistance Card */}
          <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <LifeBuoy className="w-3.5 h-3.5 text-[#1D4ED8]" />
                Need Assistance Card
              </span>
              <button
                type="button"
                onClick={() => onChangeAssistanceCard({ ...defaultAssist })}
                className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 hover:text-[#1D4ED8] cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" /> Reset
              </button>
            </div>

            <div className="flex flex-wrap gap-3 text-[11px]">
              <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={assistanceCard.enabled}
                  onChange={(e) => patchAssist({ enabled: e.target.checked })}
                />
                Enabled
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={assistanceCard.showOnPrivacy}
                  onChange={(e) => patchAssist({ showOnPrivacy: e.target.checked })}
                />
                Privacy
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={assistanceCard.showOnTerms}
                  onChange={(e) => patchAssist({ showOnTerms: e.target.checked })}
                />
                Terms
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={assistanceCard.showOnRefund}
                  onChange={(e) => patchAssist({ showOnRefund: e.target.checked })}
                />
                Refund
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={assistanceCard.showOnAgreements}
                  onChange={(e) => patchAssist({ showOnAgreements: e.target.checked })}
                />
                Agreements
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
              <input
                value={assistanceCard.title}
                onChange={(e) => patchAssist({ title: e.target.value })}
                placeholder="Title"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                value={assistanceCard.email}
                onChange={(e) => patchAssist({ email: e.target.value })}
                placeholder="Email"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                value={assistanceCard.phone}
                onChange={(e) => patchAssist({ phone: e.target.value })}
                placeholder="Phone"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                value={assistanceCard.ctaLabel || ''}
                onChange={(e) => patchAssist({ ctaLabel: e.target.value })}
                placeholder="CTA label (optional)"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                value={assistanceCard.ctaUrl || ''}
                onChange={(e) => patchAssist({ ctaUrl: e.target.value })}
                placeholder="CTA URL (optional)"
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <textarea
                rows={2}
                value={assistanceCard.description}
                onChange={(e) => patchAssist({ description: e.target.value })}
                placeholder="Description"
                className="md:col-span-2 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


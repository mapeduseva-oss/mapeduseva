import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Building2,
  ChevronDown,
  Clock,
  HelpCircle,
  LifeBuoy,
  Mail,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  Users,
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
}

export function LeadershipFacultyEditor({ members, onChange }: LeadershipFacultyEditorProps) {
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleAdd = () => {
    onChange([
      ...members,
      { id: makeId('team'), name: '', role: '', bio: '', photo: '' },
    ]);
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
    try {
      const { url } = await uploadCmsImageWithFallback('cms/team', file);
      handleUpdate(idx, { photo: url });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to upload member photo.');
    } finally {
      setUploadingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <Users className="w-4 h-4 text-[#1D4ED8]" />
            Academic Leadership &amp; Faculty ({members.length})
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Add, edit, reorder, or remove leaders, management, and faculty displayed on the About Us page.
          </p>
        </div>
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white font-semibold hover:bg-[#1E40AF] transition-colors"
        >
          <Plus className="w-3.5 h-3.5" /> Add Leader / Faculty
        </button>
      </div>

      {uploadError && (
        <p className="text-xs text-red-600 dark:text-red-400 font-semibold">{uploadError}</p>
      )}

      {members.length === 0 ? (
        <div className="p-6 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2 bg-slate-50/50 dark:bg-slate-950/40">
          <p className="text-slate-500">No Academic Leadership or Faculty members listed yet.</p>
          <button
            type="button"
            onClick={handleAdd}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white font-semibold"
          >
            <Plus className="w-3.5 h-3.5" /> Add First Leader / Member
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {members.map((member, idx) => {
            const initials =
              (member.name || 'L')
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((p) => p.charAt(0).toUpperCase())
                .join('') || 'L';
            const rowKey = member.id || `team_${idx}`;
            return (
              <div
                key={rowKey}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    {member.photo ? (
                      <img
                        src={member.photo}
                        alt={member.name || 'Leader'}
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-full object-cover border border-amber-400/50 shrink-0"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-[#0B1F3A] text-amber-300 text-xs font-bold flex items-center justify-center shrink-0">
                        {initials}
                      </div>
                    )}
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      #{idx + 1} · {member.name.trim() || 'New Leader / Management Member'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleMove(idx, -1)}
                      disabled={idx === 0}
                      title="Move up"
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-35"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(idx, 1)}
                      disabled={idx === members.length - 1}
                      title="Move down"
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-35"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(idx)}
                      aria-label="Remove leader or faculty member"
                      className="p-1.5 rounded-lg border border-red-200 dark:border-red-900/60 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Full Name
                    </label>
                    <input
                      placeholder="e.g. Dr. Arvind Raghavan"
                      value={member.name}
                      onChange={(e) => handleUpdate(idx, { name: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Role / Management Designation
                    </label>
                    <input
                      placeholder="e.g. Chairman & Academic Director"
                      value={member.role}
                      onChange={(e) => handleUpdate(idx, { role: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Photo URL or Upload
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        placeholder="https://... or upload"
                        value={member.photo || ''}
                        onChange={(e) => handleUpdate(idx, { photo: e.target.value })}
                        className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                      <label className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer hover:bg-slate-50 shrink-0 inline-flex items-center gap-1">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingId === rowKey ? '...' : 'Upload'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUploadPhoto(idx, f);
                          }}
                        />
                      </label>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1">
                      Recommended: 400 × 400 px (1:1 square, circular crop) · PNG, JPG, WEBP up to 20 MB
                    </p>
                  </div>
                </div>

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
              </div>
            );
          })}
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
  const [previewOpen, setPreviewOpen] = useState(false);

  const handleAdd = () => {
    onChangeFaqs([...faqs, { question: '', answer: '' }]);
  };

  const handleUpdate = (idx: number, patch: Partial<CourseFaq>) => {
    onChangeFaqs(faqs.map((f, i) => (i === idx ? { ...f, ...patch } : f)));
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
            Dynamic FAQ Items ({faqs.length})
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Add, edit, reorder, or delete Questions &amp; Answers displayed on the public /faq page.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onChangeHeadline(DEFAULT_WEBSITE_SETTINGS.faqHeadline || 'Frequently Asked Questions');
              onChangeSubtitle(
                DEFAULT_WEBSITE_SETTINGS.faqSubtitle ||
                  'Answers regarding enrollments, certificates, payments, and learning access.'
              );
              onChangeFaqs(DEFAULT_WEBSITE_SETTINGS.faqs.map((f) => ({ ...f })));
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold hover:bg-slate-50"
          >
            <RefreshCw className="w-3 h-3" />
            Load Defaults
          </button>
          <button
            type="button"
            onClick={() => setPreviewOpen((p) => !p)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold hover:bg-slate-50"
          >
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${previewOpen ? 'rotate-180' : ''}`} />
            {previewOpen ? 'Hide Preview' : 'Preview FAQs'}
          </button>
          <button
            type="button"
            onClick={handleAdd}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white font-semibold hover:bg-[#1E40AF]"
          >
            <Plus className="w-3.5 h-3.5" /> Add FAQ
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block font-semibold mb-1">FAQ Page Headline</label>
          <input
            type="text"
            maxLength={200}
            value={headline}
            onChange={(e) => onChangeHeadline(e.target.value)}
            placeholder="Frequently Asked Questions"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
        </div>
        <div>
          <label className="block font-semibold mb-1">FAQ Page Subtitle</label>
          <input
            type="text"
            maxLength={500}
            value={subtitle}
            onChange={(e) => onChangeSubtitle(e.target.value)}
            placeholder="Answers regarding enrollments, certificates, payments, and learning access."
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
        </div>
      </div>

      {faqs.length === 0 ? (
        <div className="p-6 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2">
          <p className="text-slate-500">No FAQs added yet. Click &quot;Add FAQ&quot; to create one.</p>
          <button
            type="button"
            onClick={handleAdd}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white font-semibold"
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
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  FAQ #{idx + 1}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleMove(idx, -1)}
                    disabled={idx === 0}
                    title="Move up"
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-35"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMove(idx, 1)}
                    disabled={idx === faqs.length - 1}
                    title="Move down"
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-35"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(idx)}
                    aria-label="Remove FAQ"
                    className="p-1.5 rounded-lg border border-red-200 dark:border-red-900/60 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Question
                </label>
                <input
                  type="text"
                  maxLength={400}
                  value={faq.question}
                  onChange={(e) => handleUpdate(idx, { question: e.target.value })}
                  placeholder="Enter question..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Answer
                </label>
                <textarea
                  rows={3}
                  maxLength={4000}
                  value={faq.answer}
                  onChange={(e) => handleUpdate(idx, { answer: e.target.value })}
                  placeholder="Enter detailed answer..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {previewOpen && faqs.length > 0 && (
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Live FAQ Preview
          </p>
          {faqs
            .filter((f) => f.question.trim() || f.answer.trim())
            .map((f, i) => (
              <div key={i} className="p-3 rounded-lg border border-slate-100 dark:border-slate-800">
                <p className="font-bold text-[#0B1F3A] dark:text-white">{f.question}</p>
                <p className="text-slate-600 dark:text-slate-300 mt-1">{f.answer}</p>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}

interface PolicySupportCardsEditorProps {
  corporateCard: CorporateGrievanceCardConfig;
  onChangeCorporateCard: (card: CorporateGrievanceCardConfig) => void;
  assistanceCard: NeedAssistanceCardConfig;
  onChangeAssistanceCard: (card: NeedAssistanceCardConfig) => void;
}

export function PolicySupportCardsEditor({
  corporateCard,
  onChangeCorporateCard,
  assistanceCard,
  onChangeAssistanceCard,
}: PolicySupportCardsEditorProps) {
  const updateCorp = (patch: Partial<CorporateGrievanceCardConfig>) =>
    onChangeCorporateCard({ ...corporateCard, ...patch });

  const updateAssist = (patch: Partial<NeedAssistanceCardConfig>) =>
    onChangeAssistanceCard({ ...assistanceCard, ...patch });

  return (
    <div className="space-y-6 pt-5 border-t border-slate-200 dark:border-slate-800">
      {/* 1. Official Corporate & Grievance Contact Details Card */}
      <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-[#1D4ED8]" />
              Official Corporate &amp; Grievance Contact Details Card
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Customize every label, contact detail, and visibility across Privacy Policy, Terms &amp; Conditions, Refund &amp; Returns Policy, and Agreements.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={corporateCard.enabled}
              onChange={(e) => updateCorp({ enabled: e.target.checked })}
            />
            Show Card
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800">
          <span className="text-slate-400 uppercase tracking-wider">Display On:</span>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={corporateCard.showOnPrivacy}
              onChange={(e) => updateCorp({ showOnPrivacy: e.target.checked })}
            />
            Privacy Policy
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={corporateCard.showOnTerms}
              onChange={(e) => updateCorp({ showOnTerms: e.target.checked })}
            />
            Terms &amp; Conditions
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={corporateCard.showOnRefund}
              onChange={(e) => updateCorp({ showOnRefund: e.target.checked })}
            />
            Refund &amp; Returns Policy
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={corporateCard.showOnAgreements}
              onChange={(e) => updateCorp({ showOnAgreements: e.target.checked })}
            />
            Agreements
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <div className="md:col-span-2 lg:col-span-3">
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Section Card Heading
            </label>
            <input
              type="text"
              value={corporateCard.cardTitle}
              onChange={(e) => updateCorp({ cardTitle: e.target.value })}
              placeholder="Official Corporate & Grievance Contact Details"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Organization Label
            </label>
            <input
              type="text"
              value={corporateCard.organizationLabel}
              onChange={(e) => updateCorp({ organizationLabel: e.target.value })}
              placeholder="Organization"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Organization Name
            </label>
            <input
              type="text"
              value={corporateCard.organizationName}
              onChange={(e) => updateCorp({ organizationName: e.target.value })}
              placeholder="M.A.P. Enterprises"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Organization Subtext
            </label>
            <input
              type="text"
              value={corporateCard.organizationSubtext}
              onChange={(e) => updateCorp({ organizationSubtext: e.target.value })}
              placeholder="A Unit of M.A.P. Enterprises"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Support Desk Label
            </label>
            <input
              type="text"
              value={corporateCard.supportDeskLabel}
              onChange={(e) => updateCorp({ supportDeskLabel: e.target.value })}
              placeholder="Support Desk"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Support / Grievance Email
            </label>
            <input
              type="text"
              value={corporateCard.supportEmail}
              onChange={(e) => updateCorp({ supportEmail: e.target.value })}
              placeholder="admissions@professionalsacademy.edu.in"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Support / Grievance Phone
            </label>
            <input
              type="text"
              value={corporateCard.supportPhone}
              onChange={(e) => updateCorp({ supportPhone: e.target.value })}
              placeholder="+91 80 4120 8900"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Office Address Label
            </label>
            <input
              type="text"
              value={corporateCard.addressLabel}
              onChange={(e) => updateCorp({ addressLabel: e.target.value })}
              placeholder="Registered Office Address"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Registered Office Address
            </label>
            <input
              type="text"
              value={corporateCard.officeAddress}
              onChange={(e) => updateCorp({ officeAddress: e.target.value })}
              placeholder="42 Academic Plaza, Indiranagar 100 Feet Road, Bengaluru, Karnataka 560038"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Support Hours Label
            </label>
            <input
              type="text"
              value={corporateCard.hoursLabel}
              onChange={(e) => updateCorp({ hoursLabel: e.target.value })}
              placeholder="Support Hours"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Support Hours Value
            </label>
            <input
              type="text"
              value={corporateCard.supportHours}
              onChange={(e) => updateCorp({ supportHours: e.target.value })}
              placeholder="Monday – Saturday, 9:00 AM – 7:00 PM IST"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Additional Grievance Officer Note (Optional)
            </label>
            <input
              type="text"
              value={corporateCard.extraNote || ''}
              onChange={(e) => updateCorp({ extraNote: e.target.value })}
              placeholder="e.g. Grievance Officer: ..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
        </div>

        {/* Visual Preview of Corporate & Grievance Card */}
        {corporateCard.enabled && (
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0B1F3A] dark:text-white font-display">
              <Building2 className="w-4 h-4 text-[#1D4ED8]" />
              {corporateCard.cardTitle || 'Official Corporate & Grievance Contact Details'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600 dark:text-slate-300">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {corporateCard.organizationLabel || 'Organization'}
                </p>
                <p className="font-semibold text-slate-900 dark:text-white">
                  {corporateCard.organizationName}
                </p>
                {corporateCard.organizationSubtext && (
                  <p className="text-[11px] text-slate-500">{corporateCard.organizationSubtext}</p>
                )}
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {corporateCard.supportDeskLabel || 'Support Desk'}
                </p>
                {corporateCard.supportEmail && (
                  <p className="flex items-center gap-1.5">
                    <Mail className="w-3 h-3 text-[#1D4ED8]" /> {corporateCard.supportEmail}
                  </p>
                )}
                {corporateCard.supportPhone && (
                  <p className="flex items-center gap-1.5">
                    <Phone className="w-3 h-3 text-[#1D4ED8]" /> {corporateCard.supportPhone}
                  </p>
                )}
              </div>
              {corporateCard.officeAddress && (
                <div className="sm:col-span-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    {corporateCard.addressLabel || 'Registered Office Address'}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <MapPin className="w-3 h-3 text-[#1D4ED8]" /> {corporateCard.officeAddress}
                  </p>
                </div>
              )}
              {corporateCard.supportHours && (
                <div className="sm:col-span-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    {corporateCard.hoursLabel || 'Support Hours'}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Clock className="w-3 h-3 text-[#1D4ED8]" /> {corporateCard.supportHours}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 2. Need Assistance Sidebar Card */}
      <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <LifeBuoy className="w-4 h-4 text-[#1D4ED8]" />
              &quot;Need Assistance?&quot; Sidebar Widget
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Customize the Need Assistance card displayed in the sidebar of policy and agreement pages.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={assistanceCard.enabled}
              onChange={(e) => updateAssist({ enabled: e.target.checked })}
            />
            Show Need Assistance Card
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800">
          <span className="text-slate-400 uppercase tracking-wider">Display On:</span>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={assistanceCard.showOnPrivacy}
              onChange={(e) => updateAssist({ showOnPrivacy: e.target.checked })}
            />
            Privacy Policy
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={assistanceCard.showOnTerms}
              onChange={(e) => updateAssist({ showOnTerms: e.target.checked })}
            />
            Terms &amp; Conditions
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={assistanceCard.showOnRefund}
              onChange={(e) => updateAssist({ showOnRefund: e.target.checked })}
            />
            Refund &amp; Returns Policy
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={assistanceCard.showOnAgreements}
              onChange={(e) => updateAssist({ showOnAgreements: e.target.checked })}
            />
            Agreements
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Box Title
            </label>
            <input
              type="text"
              value={assistanceCard.title}
              onChange={(e) => updateAssist({ title: e.target.value })}
              placeholder="Need Assistance?"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Support Email
            </label>
            <input
              type="text"
              value={assistanceCard.email}
              onChange={(e) => updateAssist({ email: e.target.value })}
              placeholder="admissions@professionalsacademy.edu.in"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Assistance Description
            </label>
            <textarea
              rows={2}
              value={assistanceCard.description}
              onChange={(e) => updateAssist({ description: e.target.value })}
              placeholder="Reach our official support desk for any policy, billing, or privacy clarification."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Support Phone
            </label>
            <input
              type="text"
              value={assistanceCard.phone}
              onChange={(e) => updateAssist({ phone: e.target.value })}
              placeholder="+91 80 4120 8900"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Button Text (Optional)
              </label>
              <input
                type="text"
                value={assistanceCard.ctaLabel || ''}
                onChange={(e) => updateAssist({ ctaLabel: e.target.value })}
                placeholder="Contact Support Desk"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Button Link
              </label>
              <input
                type="text"
                value={assistanceCard.ctaUrl || ''}
                onChange={(e) => updateAssist({ ctaUrl: e.target.value })}
                placeholder="/contact"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

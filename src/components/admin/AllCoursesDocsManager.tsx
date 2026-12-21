import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Eye,
  FileCheck2,
  FileText,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSettings } from '../../contexts/SettingsContext';
import { DEFAULT_WEBSITE_SETTINGS } from '../../data/demoSeedData';
import {
  logUserActivity,
  makeId,
  saveWebsiteSettings,
  writeAuditLog,
} from '../../services/firestoreService';
import { uploadDocumentOrMediaWithFallback } from '../../services/storageService';
import { sanitizeSafeDocHref } from '../../utils/safeUrl';
import type { CourseDocumentItem } from '../../types/academy';

export function AllCoursesDocsManager({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const { firebaseUser } = useAuth();
  const { settings, refreshSettings } = useSettings();

  const [expanded, setExpanded] = useState(defaultOpen);
  const [agreementTitle, setAgreementTitle] = useState(
    settings.courseAgreementTitle ||
      DEFAULT_WEBSITE_SETTINGS.courseAgreementTitle ||
      'Student Enrollment & Course Learning Agreement'
  );
  const [agreementUrl, setAgreementUrl] = useState(settings.courseAgreementUrl || '');
  const [agreementBody, setAgreementBody] = useState(
    settings.courseAgreementBody || DEFAULT_WEBSITE_SETTINGS.courseAgreementBody || ''
  );
  const [docs, setDocs] = useState<CourseDocumentItem[]>(settings.allCoursesDocuments || []);

  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showAgreementPreview, setShowAgreementPreview] = useState(true);
  const [showDocsPreview, setShowDocsPreview] = useState(true);

  useEffect(() => {
    setAgreementTitle(
      settings.courseAgreementTitle ||
        DEFAULT_WEBSITE_SETTINGS.courseAgreementTitle ||
        'Student Enrollment & Course Learning Agreement'
    );
    setAgreementUrl(settings.courseAgreementUrl || '');
    setAgreementBody(
      settings.courseAgreementBody || DEFAULT_WEBSITE_SETTINGS.courseAgreementBody || ''
    );
    setDocs(settings.allCoursesDocuments || []);
  }, [settings]);

  const handleAddDoc = () => {
    setDocs((prev) => [
      ...prev,
      {
        id: makeId('cdoc'),
        title: '',
        description: '',
        docType: 'pdf',
        fileUrl: '',
        fileType: 'PDF',
        accessType: 'public',
        enabled: true,
      },
    ]);
    setExpanded(true);
  };

  const handleUploadAgreementPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingKey('agreement');
    setErrorMsg(null);
    try {
      const { url } = await uploadDocumentOrMediaWithFallback('courses/agreements', file);
      setAgreementUrl(url);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to upload Agreement PDF.');
    } finally {
      setUploadingKey(null);
      e.target.value = '';
    }
  };

  const handleUploadDocFile = async (
    id: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingKey(id);
    setErrorMsg(null);
    try {
      const { url } = await uploadDocumentOrMediaWithFallback('courses/shared-materials', file);
      const ext = file.name.split('.').pop()?.toUpperCase() || 'PDF';
      setDocs((prev) =>
        prev.map((d) =>
          d.id === id
            ? {
                ...d,
                fileUrl: url,
                fileType: ext,
                title: d.title || file.name.replace(/\.[^/.]+$/, ''),
              }
            : d
        )
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to upload document.');
    } finally {
      setUploadingKey(null);
      e.target.value = '';
    }
  };

  const handleSaveAll = async () => {
    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const cleanedDocs: CourseDocumentItem[] = docs
        .filter((d) => d.title.trim() && d.fileUrl.trim())
        .slice(0, 30)
        .map((d) => ({
          id: d.id || makeId('cdoc'),
          title: d.title.trim().slice(0, 180),
          description: (d.description || '').trim().slice(0, 600),
          docType: d.docType || 'pdf',
          fileUrl: d.fileUrl.trim().slice(0, 400000),
          fileType: (d.fileType || 'PDF').trim().slice(0, 40),
          accessType: d.accessType === 'enrolled' ? 'enrolled' : 'public',
          enabled: d.enabled !== false,
        }));

      await saveWebsiteSettings({
        siteName: settings.siteName || DEFAULT_WEBSITE_SETTINGS.siteName,
        tagline: settings.tagline || DEFAULT_WEBSITE_SETTINGS.tagline,
        courseAgreementTitle: agreementTitle.trim().slice(0, 180),
        courseAgreementUrl: agreementUrl.trim().slice(0, 400000),
        courseAgreementBody: agreementBody.trim().slice(0, 12000),
        allCoursesDocuments: cleanedDocs,
      });

      if (firebaseUser) {
        void writeAuditLog({
          adminId: firebaseUser.uid,
          adminEmail: firebaseUser.email || '',
          action: 'Updated All-Courses Agreement & Study PDFs',
          resourceType: 'websiteSettings',
          resourceId: 'main',
          details: `${cleanedDocs.length} shared document(s) saved`,
        });
        void logUserActivity({
          action: 'Updated All-Courses Agreement & PDFs',
          category: 'admin',
          userId: firebaseUser.uid,
          userEmail: firebaseUser.email || '',
          resourceType: 'websiteSettings',
          resourceId: 'main',
        });
      }

      await refreshSettings();
      setStatusMsg('Saved Agreement Copy and All-Courses PDFs / Study Materials.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save documents.');
    } finally {
      setSaving(false);
    }
  };

  const activeDocsCount = docs.filter((d) => d.enabled && d.title.trim() && d.fileUrl.trim()).length;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
      <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/80 dark:bg-slate-950/60">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <FileCheck2 className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#0B1F3A] dark:text-white font-display">
              All-Courses Agreement Copy &amp; Course PDF / Study Materials
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Displayed across the Course Marketplace (/courses) and all individual Course Pages (/courses/:slug) ·{' '}
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                {activeDocsCount} active shared document(s)
              </span>
              {agreementUrl || agreementBody.trim() ? ' · Agreement Copy Active' : ''}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0B1F3A] dark:text-white hover:border-[#1D4ED8] transition-colors shrink-0"
        >
          {expanded ? 'Hide Manager' : 'Manage Agreement & PDFs'}
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {expanded && (
        <div className="p-5 border-t border-slate-200 dark:border-slate-800 space-y-6 text-xs">
          {statusMsg && (
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}
          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 font-semibold">
              {errorMsg}
            </div>
          )}

          {/* Global Agreement Copy Section */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold text-[#0B1F3A] dark:text-white uppercase tracking-wider">
                  Master Agreement Copy (Applied to All Courses)
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Attach an Agreement PDF and/or edit the readable Course Enrollment Agreement shown on every course page &amp; /agreements.
                </p>
              </div>
              {sanitizeSafeDocHref(agreementUrl) && (
                <a
                  href={sanitizeSafeDocHref(agreementUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] hover:underline"
                >
                  Open Current PDF
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Agreement Title</label>
                <input
                  value={agreementTitle}
                  onChange={(e) => setAgreementTitle(e.target.value)}
                  maxLength={180}
                  placeholder="Student Enrollment & Course Learning Agreement"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Agreement Copy PDF URL</label>
                <div className="flex gap-2">
                  <input
                    value={agreementUrl}
                    onChange={(e) => setAgreementUrl(e.target.value)}
                    maxLength={400000}
                    placeholder="https://.../agreement.pdf or upload"
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <label className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer inline-flex items-center gap-1.5 hover:border-[#1D4ED8]">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingKey === 'agreement' ? '...' : 'Upload PDF'}</span>
                    <input
                      type="file"
                      accept=".pdf,application/pdf,.doc,.docx"
                      className="hidden"
                      onChange={handleUploadAgreementPdf}
                    />
                  </label>
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block font-semibold mb-1">
                  Agreement Copy Text (Readable Modal &amp; /agreements Page)
                </label>
                <textarea
                  rows={5}
                  value={agreementBody}
                  onChange={(e) => setAgreementBody(e.target.value)}
                  maxLength={12000}
                  placeholder="Enter the enrollment agreement clauses using numbered headings (1. Clause Title)..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 leading-relaxed"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <button
                type="button"
                onClick={() => setShowAgreementPreview((v) => !v)}
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#1D4ED8] hover:underline"
              >
                <Eye className="w-3.5 h-3.5" />
                {showAgreementPreview ? 'Hide Agreement Live Preview' : 'Show Agreement Live Preview'}
              </button>
              {showAgreementPreview && (
                <div className="p-3.5 rounded-xl border border-amber-200/80 dark:border-amber-900/50 bg-white dark:bg-slate-900 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <FileCheck2 className="w-4 h-4 text-amber-600 shrink-0" />
                      <span className="font-bold text-slate-900 dark:text-white">
                        {agreementTitle.trim() || 'Student Enrollment & Course Learning Agreement'}
                      </span>
                    </div>
                    {sanitizeSafeDocHref(agreementUrl) && (
                      <a
                        href={sanitizeSafeDocHref(agreementUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-400/40"
                      >
                        <Download className="w-3 h-3" />
                        Agreement PDF
                      </a>
                    )}
                  </div>
                  {agreementBody.trim() ? (
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 whitespace-pre-line line-clamp-4 leading-relaxed">
                      {agreementBody}
                    </p>
                  ) : (
                    <p className="text-[11px] text-slate-400 italic">
                      Add agreement clauses above to preview how students will read them.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* All-Courses PDFs & Shared Study Materials */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold text-[#0B1F3A] dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  All-Courses PDFs &amp; Shared Study Materials ({docs.length})
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Add handbooks, syllabus PDFs, supplementary agreements, or study notes shown across all courses.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddDoc}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white font-semibold hover:bg-[#1E40AF]"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Document / PDF
              </button>
            </div>

            {docs.length === 0 ? (
              <div className="p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-slate-500">
                No shared PDFs or study materials added yet. Click &ldquo;Add Document / PDF&rdquo; to attach files across all courses.
              </div>
            ) : (
              <div className="space-y-3">
                {docs.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {item.title || 'New Shared Course Document'}
                      </span>
                      <div className="flex items-center gap-3">
                        <label className="inline-flex items-center gap-1.5 font-medium cursor-pointer">
                          <input
                            type="checkbox"
                            checked={item.enabled !== false}
                            onChange={(e) =>
                              setDocs((prev) =>
                                prev.map((d) =>
                                  d.id === item.id ? { ...d, enabled: e.target.checked } : d
                                )
                              )
                            }
                          />
                          Visible on Course Pages
                        </label>
                        <button
                          type="button"
                          onClick={() => setDocs((prev) => prev.filter((d) => d.id !== item.id))}
                          aria-label="Remove document"
                          className="p-1 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                      <div className="md:col-span-2">
                        <label className="block font-semibold mb-1">Document Title *</label>
                        <input
                          value={item.title}
                          onChange={(e) =>
                            setDocs((prev) =>
                              prev.map((d) =>
                                d.id === item.id ? { ...d, title: e.target.value } : d
                              )
                            )
                          }
                          maxLength={180}
                          placeholder="e.g. Academic Code of Conduct & Syllabus Handbook PDF"
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold mb-1">Document Type</label>
                        <select
                          value={item.docType}
                          onChange={(e) =>
                            setDocs((prev) =>
                              prev.map((d) =>
                                d.id === item.id
                                  ? {
                                      ...d,
                                      docType: e.target.value as CourseDocumentItem['docType'],
                                    }
                                  : d
                              )
                            )
                          }
                          className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          <option value="agreement">Agreement Copy</option>
                          <option value="pdf">Course PDF / Brochure</option>
                          <option value="study_material">Study Material</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-semibold mb-1">Who Can Access</label>
                        <select
                          value={item.accessType}
                          onChange={(e) =>
                            setDocs((prev) =>
                              prev.map((d) =>
                                d.id === item.id
                                  ? {
                                      ...d,
                                      accessType: e.target.value as CourseDocumentItem['accessType'],
                                    }
                                  : d
                              )
                            )
                          }
                          className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        >
                          <option value="public">All Course Visitors (Public)</option>
                          <option value="enrolled">Enrolled Students Only</option>
                        </select>
                      </div>

                      <div className="md:col-span-3">
                        <label className="block font-semibold mb-1">File URL / PDF *</label>
                        <div className="flex gap-2">
                          <input
                            value={item.fileUrl}
                            onChange={(e) =>
                              setDocs((prev) =>
                                prev.map((d) =>
                                  d.id === item.id ? { ...d, fileUrl: e.target.value } : d
                                )
                              )
                            }
                            maxLength={400000}
                            placeholder="https://... or upload PDF / DOC"
                            className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                          <label className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer inline-flex items-center gap-1.5 hover:border-[#1D4ED8]">
                            <Upload className="w-3.5 h-3.5" />
                            <span>{uploadingKey === item.id ? '...' : 'Upload File'}</span>
                            <input
                              type="file"
                              accept=".pdf,application/pdf,.doc,.docx,.ppt,.pptx,.zip"
                              className="hidden"
                              onChange={(e) => handleUploadDocFile(item.id, e)}
                            />
                          </label>
                        </div>
                      </div>

                      <div>
                        <label className="block font-semibold mb-1">Format Label</label>
                        <input
                          value={item.fileType || 'PDF'}
                          onChange={(e) =>
                            setDocs((prev) =>
                              prev.map((d) =>
                                d.id === item.id ? { ...d, fileType: e.target.value } : d
                              )
                            )
                          }
                          maxLength={40}
                          placeholder="PDF"
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>

                      <div className="md:col-span-4">
                        <label className="block font-semibold mb-1">Short Description (optional)</label>
                        <input
                          value={item.description || ''}
                          onChange={(e) =>
                            setDocs((prev) =>
                              prev.map((d) =>
                                d.id === item.id ? { ...d, description: e.target.value } : d
                              )
                            )
                          }
                          maxLength={600}
                          placeholder="Brief summary shown to students before downloading..."
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {docs.length > 0 && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <button
                  type="button"
                  onClick={() => setShowDocsPreview((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#1D4ED8] hover:underline"
                >
                  <Eye className="w-3.5 h-3.5" />
                  {showDocsPreview ? 'Hide Student Cards Live Preview' : 'Show Student Cards Live Preview'}
                </button>
                {showDocsPreview && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {docs.filter((d) => d.enabled !== false).length === 0 ? (
                      <p className="text-[11px] text-slate-400 italic">
                        No visible documents enabled right now.
                      </p>
                    ) : (
                      docs
                        .filter((d) => d.enabled !== false)
                        .map((item) => (
                          <div
                            key={`prev-${item.id}`}
                            className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-start justify-between gap-2.5"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-1.5">
                                <FileText className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                                <p className="font-semibold text-slate-900 dark:text-white truncate">
                                  {item.title.trim() || 'Untitled Document'}
                                </p>
                              </div>
                              {item.description && (
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                                  {item.description}
                                </p>
                              )}
                              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">
                                {(item.fileType || 'PDF').toUpperCase()} ·{' '}
                                {item.accessType === 'enrolled' ? 'Enrolled Only' : 'Public Download'}
                              </p>
                            </div>
                            {sanitizeSafeDocHref(item.fileUrl) && (
                              <a
                                href={sanitizeSafeDocHref(item.fileUrl)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="shrink-0 p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[#1D4ED8] hover:bg-blue-50 dark:hover:bg-blue-950/30"
                                title="Open file"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>
                        ))
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveAll}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] disabled:opacity-50 transition-colors"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Agreement & All-Courses PDFs'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

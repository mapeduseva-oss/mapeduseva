import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useSettings } from '../contexts/SettingsContext';
import { DEFAULT_WEBSITE_SETTINGS } from '../data/demoSeedData';
import { parsePolicySections } from '../pages/public/InfoPages';
import { sanitizeSafeDocHref } from '../utils/safeUrl';
import type { Course, CourseDocumentItem, StudyMaterial } from '../types/academy';

interface CourseDocumentsSectionProps {
  course?: Course;
  studyMaterials?: StudyMaterial[];
  hasAnyEnrollment?: boolean;
  isCourseEnrolled?: boolean;
}

export function CourseDocumentsSection({
  course,
  studyMaterials = [],
  hasAnyEnrollment = false,
  isCourseEnrolled = false,
}: CourseDocumentsSectionProps) {
  const { settings } = useSettings();
  const [agreementModalOpen, setAgreementModalOpen] = useState(false);

  const agreementTitle =
    (course?.agreementTitle || '').trim() ||
    (settings.courseAgreementTitle || '').trim() ||
    DEFAULT_WEBSITE_SETTINGS.courseAgreementTitle ||
    'Student Enrollment & Course Learning Agreement';

  const agreementUrl = sanitizeSafeDocHref(
    (course?.agreementUrl || '').trim() || (settings.courseAgreementUrl || '').trim()
  );
  const safeBrochureUrl = sanitizeSafeDocHref(course?.brochureUrl);

  const agreementBody =
    (settings.courseAgreementBody || '').trim() ||
    DEFAULT_WEBSITE_SETTINGS.courseAgreementBody ||
    '';

  const sharedDocuments = useMemo(() => {
    const list: CourseDocumentItem[] = (settings.allCoursesDocuments || []).filter(
      (d) => d.enabled !== false && d.title.trim() && d.fileUrl.trim()
    );
    return list;
  }, [settings.allCoursesDocuments]);

  const matchingStudyMaterials = useMemo(() => {
    return studyMaterials.filter((m) => {
      if (!m.published) return false;
      if (!course) return !m.courseId;
      return !m.courseId || m.courseId === course.courseId;
    });
  }, [studyMaterials, course]);

  const parsedAgreementSections = useMemo(
    () => parsePolicySections(agreementBody, agreementTitle),
    [agreementBody, agreementTitle]
  );

  const canAccessEnrolledDocs = course ? Boolean(isCourseEnrolled) : Boolean(hasAnyEnrollment);

  const hasContent =
    Boolean(agreementUrl) ||
    Boolean(agreementBody) ||
    Boolean(safeBrochureUrl) ||
    sharedDocuments.length > 0 ||
    matchingStudyMaterials.length > 0;

  if (!hasContent) return null;

  return (
    <>
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-900/60 p-6 sm:p-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800 pb-4">
          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
              <FileCheck2 className="w-3.5 h-3.5" />
              Course Documentation &amp; Downloads
            </p>
            <h2 className="text-xl font-bold text-[#0B1F3A] dark:text-white font-display">
              {course
                ? 'Enrollment Agreement, Syllabus & Study PDFs'
                : 'Course Agreement Copy & Shared Study PDFs'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              {course
                ? 'Official course agreement, downloadable PDFs, and companion study materials applicable to this program.'
                : 'Official enrollment agreement copy and shared handbooks/study PDFs provided across all courses.'}
            </p>
          </div>
          <Link
            to="/agreements"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
          >
            View Full Agreements Page
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Agreement Copy + Course Brochure Featured Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-5 rounded-xl border border-amber-300/60 dark:border-amber-700/40 bg-white dark:bg-slate-900 shadow-xs flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[11px] font-bold uppercase tracking-wider">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Official Agreement Copy
                </span>
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {course?.agreementUrl ? 'Course Specific + Standard' : 'All Courses'}
                </span>
              </div>
              <h3 className="text-base font-bold text-[#0B1F3A] dark:text-white font-display">
                {agreementTitle}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                Covers enrollment eligibility, course completion, refund guidelines, intellectual property, and academic conduct.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {agreementBody && (
                <button
                  type="button"
                  onClick={() => setAgreementModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Read Agreement
                </button>
              )}
              {agreementUrl && (
                <a
                  href={agreementUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-amber-400 text-[#0B1F3A] hover:bg-amber-300 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Agreement PDF
                </a>
              )}
            </div>
          </div>

          {safeBrochureUrl && (
            <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-[#1D4ED8] dark:text-blue-300 text-[11px] font-bold uppercase tracking-wider">
                    <BookOpen className="w-3.5 h-3.5" />
                    Course Syllabus PDF
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Public Brochure
                  </span>
                </div>
                <h3 className="text-base font-bold text-[#0B1F3A] dark:text-white font-display">
                  {course?.title} — Official Syllabus &amp; Brochure
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Download the detailed module breakdown, faculty overview, schedule, and assessment outline for this program.
                </p>
              </div>
              <div>
                <a
                  href={safeBrochureUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF] transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Syllabus PDF
                </a>
              </div>
            </div>
          )}
        </div>

        {/* All-Courses PDFs & Study Materials Grid */}
        {(sharedDocuments.length > 0 || matchingStudyMaterials.length > 0) && (
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Course PDFs &amp; Study Material Handouts (
              {sharedDocuments.length + matchingStudyMaterials.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {sharedDocuments.map((item) => {
                const locked = item.accessType === 'enrolled' && !canAccessEnrolledDocs;
                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-blue-400">
                          {item.docType === 'agreement'
                            ? 'Agreement'
                            : item.docType === 'study_material'
                            ? 'Study Material'
                            : 'Course PDF'}{' '}
                          · {item.fileType || 'PDF'}
                        </span>
                        <span
                          className={`font-semibold ${
                            item.accessType === 'enrolled'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {item.accessType === 'enrolled' ? 'Enrolled Only' : 'All Visitors'}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-[#0B1F3A] dark:text-white leading-snug">
                        {item.title}
                      </h4>
                      {item.description && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                          {item.description}
                        </p>
                      )}
                    </div>

                    {locked ? (
                      <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-400 pt-1">
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        Complete course enrollment to unlock download
                      </div>
                    ) : sanitizeSafeDocHref(item.fileUrl) ? (
                      <a
                        href={sanitizeSafeDocHref(item.fileUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-[#0B1F3A] dark:text-white hover:bg-[#0B1F3A] hover:text-white dark:hover:bg-[#1D4ED8] transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download {item.fileType || 'PDF'}
                      </a>
                    ) : null}
                  </div>
                );
              })}

              {matchingStudyMaterials.map((mat) => {
                const locked = mat.accessType === 'enrolled' && !canAccessEnrolledDocs;
                return (
                  <div
                    key={mat.materialId}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-blue-400">
                          Study Material · {mat.fileType || 'PDF'}
                        </span>
                        <span className="font-semibold text-slate-500 dark:text-slate-400 truncate max-w-[130px]">
                          {mat.courseId && course ? course.title : 'All Courses'}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-[#0B1F3A] dark:text-white leading-snug">
                        {mat.title}
                      </h4>
                      {mat.description && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                          {mat.description}
                        </p>
                      )}
                    </div>

                    {locked ? (
                      <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-400 pt-1">
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        Enrolled students only
                      </div>
                    ) : sanitizeSafeDocHref(mat.fileURL) ? (
                      <a
                        href={sanitizeSafeDocHref(mat.fileURL)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-[#0B1F3A] dark:text-white hover:bg-[#0B1F3A] hover:text-white dark:hover:bg-[#1D4ED8] transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download {mat.fileType || 'PDF'}
                      </a>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Agreement Copy Reader Modal */}
      {agreementModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="course-agreement-modal-title"
          onClick={() => setAgreementModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1F3A]/70 backdrop-blur-sm overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl my-auto rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 bg-[#0B1F3A] text-white flex items-center justify-between gap-4 border-b border-amber-500/30">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  Official Course Agreement Copy
                </p>
                <h3
                  id="course-agreement-modal-title"
                  className="text-base sm:text-lg font-bold font-display truncate"
                >
                  {agreementTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAgreementModalOpen(false)}
                aria-label="Close agreement modal"
                className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 max-h-[68vh] overflow-y-auto space-y-5">
              {parsedAgreementSections.map((sec) => (
                <div key={sec.id} className="space-y-2">
                  <h4 className="text-sm sm:text-base font-bold text-[#0B1F3A] dark:text-white font-display">
                    {sec.heading}
                  </h4>
                  <div className="space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {sec.blocks.map((block, bIdx) =>
                      block.type === 'paragraph' ? (
                        <p key={bIdx}>{block.text}</p>
                      ) : (
                        <ul key={bIdx} className="space-y-1.5 pl-1">
                          {block.items.map((item, iIdx) => (
                            <li key={iIdx} className="flex items-start gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0 mt-0.5" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      )
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="px-6 py-4 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <Link
                to="/agreements"
                onClick={() => setAgreementModalOpen(false)}
                className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline"
              >
                Open Dedicated Agreements Page →
              </Link>
              <div className="flex items-center gap-2.5">
                {agreementUrl && (
                  <a
                    href={agreementUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-amber-400 text-[#0B1F3A] hover:bg-amber-300 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download PDF
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setAgreementModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

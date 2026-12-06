import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Download,
  FileText,
  Lock,
  PlayCircle,
  Video,
} from 'lucide-react';
import { StudentShell } from '../../components/StudentShell';
import { useAuth } from '../../contexts/AuthContext';
import { useSettings } from '../../contexts/SettingsContext';
import {
  getCourseById,
  getCourseChapters,
  getCourseLessons,
  getProtectedLessonContent,
  getSingleEnrollment,
  getStudentCertificates,
  getStudentLessonProgress,
  issueCertificate,
  markLessonProgress,
} from '../../services/firestoreService';
import { generateCertificatePdf } from '../../services/pdfService';
import type {
  Certificate,
  Chapter,
  Course,
  Enrollment,
  Lesson,
  LessonContent,
  LessonProgress,
} from '../../types/academy';

function getEmbedUrl(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes('youtube.com') && u.searchParams.get('v')) {
      return `https://www.youtube.com/embed/${u.searchParams.get('v')}`;
    }
    if (u.hostname === 'youtu.be') {
      return `https://www.youtube.com/embed/${u.pathname.slice(1)}`;
    }
    if (u.hostname.includes('vimeo.com')) {
      const id = u.pathname.split('/').filter(Boolean).pop();
      return id ? `https://player.vimeo.com/video/${id}` : null;
    }
    return null;
  } catch {
    return null;
  }
}

export function StudentLearningPlayerPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const { firebaseUser, profile, isStaff } = useAuth();
  const { settings } = useSettings();

  const [course, setCourse] = useState<Course | null>(null);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [progressRows, setProgressRows] = useState<LessonProgress[]>([]);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [lessonContent, setLessonContent] = useState<LessonContent | null>(null);
  const [existingCert, setExistingCert] = useState<Certificate | null>(null);
  const [loading, setLoading] = useState(true);
  const [contentLoading, setContentLoading] = useState(false);
  const [claimingCert, setClaimingCert] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!courseId || !firebaseUser) return;
    let mounted = true;
    (async () => {
      setLoading(true);
      try {
        const [crs, enr, chaps, less, prog, certs] = await Promise.all([
          getCourseById(courseId),
          getSingleEnrollment(firebaseUser.uid, courseId),
          getCourseChapters(courseId),
          getCourseLessons(courseId, isStaff),
          getStudentLessonProgress(firebaseUser.uid, courseId),
          getStudentCertificates(firebaseUser.uid),
        ]);
        if (!mounted) return;
        setCourse(crs);
        setEnrollment(enr);
        setChapters(chaps);
        setLessons(less);
        setProgressRows(prog);
        setExistingCert(certs.find((c) => c.courseId === courseId) || null);

        if (less.length > 0) {
          const initial =
            (enr?.lastLessonId && less.find((l) => l.lessonId === enr.lastLessonId)) || less[0];
          setActiveLesson(initial);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [courseId, firebaseUser, isStaff]);

  useEffect(() => {
    if (!activeLesson) {
      setLessonContent(null);
      return;
    }
    let mounted = true;
    setContentLoading(true);
    getProtectedLessonContent(activeLesson.lessonId)
      .then((c) => {
        if (mounted) setLessonContent(c);
      })
      .catch(() => {
        if (mounted) setLessonContent(null);
      })
      .finally(() => {
        if (mounted) setContentLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [activeLesson]);

  const completedSet = useMemo(
    () => new Set(progressRows.filter((p) => p.completed).map((p) => p.lessonId)),
    [progressRows]
  );

  const activeIndex = activeLesson
    ? lessons.findIndex((l) => l.lessonId === activeLesson.lessonId)
    : -1;

  const progressPercent = useMemo(() => {
    if (lessons.length === 0) return enrollment?.progress || 0;
    return Math.min(100, Math.round((completedSet.size / lessons.length) * 100));
  }, [lessons.length, completedSet.size, enrollment?.progress]);

  const minCertPct = settings.certificateSettings?.minCompletionPercent ?? 80;
  const canClaimCert =
    Boolean(course?.certificateEnabled) &&
    Boolean(
      enrollment &&
        enrollment.paymentStatus === 'paid' &&
        (enrollment.enrollmentStatus === 'active' || enrollment.enrollmentStatus === 'completed')
    ) &&
    (lessons.length === 0 || progressPercent >= minCertPct);

  const handleToggleComplete = async () => {
    if (!firebaseUser || !courseId || !activeLesson || !enrollment) return;
    const isCompleted = completedSet.has(activeLesson.lessonId);
    const nextCompleted = !isCompleted;
    const nextCount = nextCompleted
      ? completedSet.size + 1
      : Math.max(0, completedSet.size - 1);

    const newPct = await markLessonProgress({
      studentId: firebaseUser.uid,
      courseId,
      lessonId: activeLesson.lessonId,
      completed: nextCompleted,
      totalLessonsCount: lessons.length,
      completedLessonsCountAfterToggle: nextCount,
    });

    setProgressRows((prev) => {
      const filtered = prev.filter((p) => p.lessonId !== activeLesson.lessonId);
      return [
        ...filtered,
        {
          progressId: `${firebaseUser.uid}_${activeLesson.lessonId}`,
          studentId: firebaseUser.uid,
          courseId,
          lessonId: activeLesson.lessonId,
          completed: nextCompleted,
          completedAt: new Date(),
        },
      ];
    });
    setEnrollment((prev) => (prev ? { ...prev, progress: newPct } : prev));
  };

  const handleClaimCertificate = async () => {
    if (!firebaseUser || !course) return;
    setClaimingCert(true);
    setStatusMsg(null);
    try {
      const cert = await issueCertificate({
        studentId: firebaseUser.uid,
        studentName: profile?.fullName || firebaseUser.displayName || 'Learner',
        courseId: course.courseId,
        courseTitle: course.title,
      });
      setExistingCert(cert);
      setStatusMsg('Certificate issued! You can download your PDF below.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Unable to issue certificate.');
    } finally {
      setClaimingCert(false);
    }
  };

  const hasAccess =
    isStaff ||
    Boolean(
      enrollment &&
        enrollment.paymentStatus === 'paid' &&
        (enrollment.enrollmentStatus === 'active' || enrollment.enrollmentStatus === 'completed')
    );

  if (loading) {
    return (
      <StudentShell title="Course Player">
        <div className="py-20 text-center text-sm text-slate-500">Loading course classroom...</div>
      </StudentShell>
    );
  }

  if (!course) {
    return (
      <StudentShell title="Course Not Found">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            This course could not be found.
          </p>
          <Link to="/student/my-courses" className="text-sm font-semibold text-[#1D4ED8]">
            Return to My Courses
          </Link>
        </div>
      </StudentShell>
    );
  }

  if (!hasAccess) {
    return (
      <StudentShell title={course.title}>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-4">
          <Lock className="w-10 h-10 text-amber-600 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Complete Payment Required
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
            Complete your course payment to unlock the full curriculum, video lectures, notes, and certification.
          </p>
          <Link
            to={`/courses/${course.slug}`}
            className="inline-flex px-5 py-2.5 rounded-lg text-sm font-semibold bg-[#0B1F3A] text-white"
          >
            Complete Payment &amp; Enroll
          </Link>
        </div>
      </StudentShell>
    );
  }

  const embedSrc = lessonContent?.videoURL ? getEmbedUrl(lessonContent.videoURL) : null;

  return (
    <StudentShell title={course.title}>
      <div className="space-y-6">
        {/* Progress & Certificate Bar */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex-1 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300">
              <span>
                Completed {completedSet.size} of {lessons.length} lessons
              </span>
              <span className="font-mono font-bold tabular-nums">{progressPercent}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-[#1D4ED8] rounded-full transition-all"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {course.certificateEnabled && (
            <div className="shrink-0">
              {existingCert ? (
                <button
                  type="button"
                  onClick={() =>
                    generateCertificatePdf(
                      existingCert,
                      settings.certificateSettings?.signerName,
                      settings.certificateSettings?.signerTitle
                    )
                  }
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
                >
                  <Award className="w-4 h-4" />
                  Download Certificate PDF
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!canClaimCert || claimingCert}
                  onClick={handleClaimCertificate}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Award className="w-4 h-4" />
                  {claimingCert
                    ? 'Issuing...'
                    : canClaimCert
                    ? 'Claim Certificate'
                    : `Reach ${minCertPct}% for Certificate`}
                </button>
              )}
            </div>
          )}
        </div>

        {statusMsg && (
          <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-medium text-emerald-800 dark:text-emerald-200">
            {statusMsg}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Lesson Player */}
          <div className="lg:col-span-2 space-y-5">
            {lessons.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-2">
                <Video className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Curriculum Lessons Coming Soon
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Your instructor is finalizing chapters for this course. Check Study Materials or Assignments in the sidebar.
                </p>
              </div>
            ) : (
              <>
                <div className="bg-slate-950 rounded-xl overflow-hidden border border-slate-800 aspect-video flex items-center justify-center">
                  {contentLoading ? (
                    <div className="text-xs text-slate-300">Loading lesson media...</div>
                  ) : embedSrc ? (
                    <iframe
                      src={embedSrc}
                      title={activeLesson?.title || 'Lesson Video'}
                      className="w-full h-full"
                      allowFullScreen
                    />
                  ) : lessonContent?.videoURL ? (
                    <video
                      key={lessonContent.videoURL}
                      src={lessonContent.videoURL}
                      controls
                      className="w-full h-full"
                    />
                  ) : (
                    <div className="text-center p-6 space-y-2">
                      <PlayCircle className="w-10 h-10 text-slate-500 mx-auto" />
                      <p className="text-sm font-medium text-slate-200">
                        {activeLesson?.title}
                      </p>
                      <p className="text-xs text-slate-400">
                        Reading &amp; notes-based lesson — review the summary and study notes below.
                      </p>
                    </div>
                  )}
                </div>

                {activeLesson && (
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Duration: {activeLesson.duration}
                        </p>
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white font-display mt-0.5">
                          {activeLesson.title}
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={handleToggleComplete}
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors shrink-0 ${
                          completedSet.has(activeLesson.lessonId)
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-[#0B1F3A] text-white hover:bg-[#1D4ED8]'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        {completedSet.has(activeLesson.lessonId)
                          ? 'Completed'
                          : 'Mark as Complete'}
                      </button>
                    </div>

                    <p className="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                      {lessonContent?.description || 'No additional lesson notes provided.'}
                    </p>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                      {lessonContent?.notesURL ? (
                        <a
                          href={lessonContent.notesURL}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          <Download className="w-4 h-4 text-[#1D4ED8]" />
                          Download Lesson Notes
                        </a>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                          <FileText className="w-4 h-4" />
                          No attachment for this lesson
                        </span>
                      )}

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={activeIndex <= 0}
                          onClick={() => setActiveLesson(lessons[activeIndex - 1])}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                        >
                          <ChevronLeft className="w-4 h-4" />
                          Previous
                        </button>
                        <button
                          type="button"
                          disabled={activeIndex < 0 || activeIndex >= lessons.length - 1}
                          onClick={() => setActiveLesson(lessons[activeIndex + 1])}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold bg-[#1D4ED8] text-white disabled:opacity-40"
                        >
                          Next
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Curriculum Sidebar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4 h-fit max-h-[75vh] overflow-y-auto">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white px-2">
              Course Syllabus
            </h3>
            {chapters.length === 0 && lessons.length > 0 ? (
              <div className="space-y-1">
                {lessons.map((l) => {
                  const isDone = completedSet.has(l.lessonId);
                  const isCurrent = activeLesson?.lessonId === l.lessonId;
                  return (
                    <button
                      key={l.lessonId}
                      type="button"
                      onClick={() => setActiveLesson(l)}
                      className={`w-full text-left px-3 py-2.5 rounded-lg text-xs flex items-start gap-2.5 transition-colors ${
                        isCurrent
                          ? 'bg-[#0B1F3A] text-white'
                          : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-4 h-4 shrink-0 mt-0.5 opacity-60" />
                      )}
                      <span className="flex-1">
                        <span className="font-semibold block">{l.title}</span>
                        <span className="text-[11px] opacity-75">{l.duration}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              chapters.map((chap, idx) => {
                const chapLessons = lessons.filter((l) => l.chapterId === chap.chapterId);
                return (
                  <div key={chap.chapterId} className="space-y-1.5">
                    <p className="px-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                      {idx + 1}. {chap.title}
                    </p>
                    <div className="space-y-1">
                      {chapLessons.map((l) => {
                        const isDone = completedSet.has(l.lessonId);
                        const isCurrent = activeLesson?.lessonId === l.lessonId;
                        return (
                          <button
                            key={l.lessonId}
                            type="button"
                            onClick={() => setActiveLesson(l)}
                            className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-start gap-2.5 transition-colors ${
                              isCurrent
                                ? 'bg-[#0B1F3A] text-white'
                                : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {isDone ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                            ) : (
                              <Circle className="w-4 h-4 shrink-0 mt-0.5 opacity-60" />
                            )}
                            <span className="flex-1">
                              <span className="font-medium block">{l.title}</span>
                              <span className="text-[11px] opacity-75">{l.duration}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </StudentShell>
  );
}

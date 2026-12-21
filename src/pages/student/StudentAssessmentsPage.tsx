import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Send,
  Timer,
} from 'lucide-react';
import { StudentShell } from '../../components/StudentShell';
import { useAuth } from '../../contexts/AuthContext';
import {
  createSubmission,
  getAssignmentsForCourses,
  getEnrolledStudyMaterials,
  getPublicStudyMaterials,
  getStudentEnrollments,
  getStudentSubmissions,
  makeId,
} from '../../services/firestoreService';
import { uploadDocumentOrMediaWithFallback } from '../../services/storageService';
import { sanitizeSafeDocHref } from '../../utils/safeUrl';
import type { Assignment, StudyMaterial, Submission } from '../../types/academy';

export function StudentStudyMaterialsPage() {
  const { firebaseUser } = useAuth();
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [filterType, setFilterType] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firebaseUser) return;
    (async () => {
      try {
        const enrolls = await getStudentEnrollments(firebaseUser.uid);
        const courseIds = enrolls
          .filter((e) => e.enrollmentStatus !== 'suspended')
          .map((e) => e.courseId);
        const [pub, enr] = await Promise.all([
          getPublicStudyMaterials(),
          getEnrolledStudyMaterials(courseIds),
        ]);
        const merged = new Map<string, StudyMaterial>();
        [...pub, ...enr].forEach((m) => merged.set(m.materialId, m));
        setMaterials(Array.from(merged.values()));
      } finally {
        setLoading(false);
      }
    })();
  }, [firebaseUser]);

  const types = ['All', 'Study Notes', 'PDF Document', 'Video Tutorial', 'Practice Material', 'Worksheet', 'Sample Paper'];
  const visible =
    filterType === 'All' ? materials : materials.filter((m) => m.materialType === filterType);

  return (
    <StudentShell title="My Study Materials">
      <div className="space-y-6">
        <div className="flex flex-wrap gap-2">
          {types.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilterType(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                filterType === t
                  ? 'bg-[#0B1F3A] text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm text-slate-500">Loading study materials...</div>
        ) : visible.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-2">
            <FileText className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm text-slate-600 dark:text-slate-300">
              No study materials match this filter yet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {visible.map((m) => (
              <div
                key={m.materialId}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400">
                    {m.materialType} · {m.accessType === 'free' ? 'Open Access' : 'Enrolled'}
                  </p>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {m.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {m.description}
                  </p>
                </div>

                {!sanitizeSafeDocHref(m.fileURL) ? (
                  <span className="text-xs text-slate-400">Resource link unavailable</span>
                ) : m.downloadable ? (
                  <a
                    href={sanitizeSafeDocHref(m.fileURL)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Open / Download ({m.fileType})
                  </a>
                ) : (
                  <a
                    href={sanitizeSafeDocHref(m.fileURL)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    View Online
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </StudentShell>
  );
}

export function StudentAssignmentsPage() {
  const { firebaseUser, profile } = useAuth();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const [enrolls, subs] = await Promise.all([
        getStudentEnrollments(firebaseUser.uid),
        getStudentSubmissions(firebaseUser.uid),
      ]);
      const courseIds = enrolls
        .filter((e) => e.enrollmentStatus !== 'suspended')
        .map((e) => e.courseId);
      const assigns = await getAssignmentsForCourses(courseIds);
      setAssignments(assigns.filter((a) => a.type === 'assignment'));
      setSubmissions(subs);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [firebaseUser]);

  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !firebaseUser) return;
    setUploading(true);
    setUploadError(null);
    try {
      const { url } = await uploadDocumentOrMediaWithFallback(
        `users/${firebaseUser.uid}/submissions`,
        file
      );
      setFileUrl(url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to upload submission file.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (assign: Assignment) => {
    if (!firebaseUser) return;
    setSubmitting(true);
    try {
      await createSubmission({
        submissionId: makeId('sub'),
        assignmentId: assign.assignmentId,
        courseId: assign.courseId,
        studentId: firebaseUser.uid,
        studentName: profile?.fullName || firebaseUser.displayName || 'Learner',
        fileURL: fileUrl.trim(),
        notes: notes.trim(),
        status: 'submitted',
      });
      setActiveId(null);
      setNotes('');
      setFileUrl('');
      await loadData();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <StudentShell title="Course Assignments">
      {loading ? (
        <div className="py-16 text-center text-sm text-slate-500">Loading assignments...</div>
      ) : assignments.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-2">
          <ClipboardList className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm text-slate-600 dark:text-slate-300">
            No assignments are currently published for your enrolled courses.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {assignments.map((a) => {
            const sub = submissions.find((s) => s.assignmentId === a.assignmentId);
            const isExpanded = activeId === a.assignmentId;
            return (
              <div
                key={a.assignmentId}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#1D4ED8] dark:text-blue-400">
                      {a.courseTitle || a.courseId} · Total {a.totalMarks} Marks
                    </p>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                      {a.title}
                    </h3>
                    {a.description && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                        {a.description}
                      </p>
                    )}
                  </div>
                  {sub ? (
                    <div className="text-right shrink-0">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 capitalize">
                        <CheckCircle2 className="w-4 h-4" />
                        {sub.status}
                        {typeof sub.marks === 'number' ? ` (${sub.marks}/${a.totalMarks})` : ''}
                      </span>
                      {sub.feedback && (
                        <p className="text-xs text-slate-500 mt-1">Feedback: {sub.feedback}</p>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveId(isExpanded ? null : a.assignmentId)}
                      className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] shrink-0"
                    >
                      {isExpanded ? 'Cancel' : 'Submit Assignment'}
                    </button>
                  )}
                </div>

                {isExpanded && !sub && (
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Upload Assignment File (PDF / Doc) or Paste Link
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          placeholder="https://... or upload file"
                          value={fileUrl}
                          onChange={(e) => setFileUrl(e.target.value)}
                          className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                        />
                        <label className="px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 cursor-pointer text-center">
                          {uploading ? 'Uploading...' : 'Upload File'}
                          <input type="file" className="hidden" onChange={handleFileUpload} />
                        </label>
                      </div>
                      {uploadError && (
                        <p className="text-[11px] font-semibold text-red-600 dark:text-red-400 mt-1">
                          {uploadError}
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Submission Notes
                      </label>
                      <textarea
                        rows={3}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Add remarks or solution summary..."
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={submitting || (!fileUrl.trim() && !notes.trim())}
                      onClick={() => handleSubmit(a)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#1D4ED8] text-white disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {submitting ? 'Submitting...' : 'Confirm Submission'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </StudentShell>
  );
}

export function StudentMockTestsPage() {
  const { firebaseUser, profile } = useAuth();
  const [tests, setTests] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [activeTest, setActiveTest] = useState<Assignment | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const [enrolls, subs] = await Promise.all([
        getStudentEnrollments(firebaseUser.uid),
        getStudentSubmissions(firebaseUser.uid),
      ]);
      const courseIds = enrolls
        .filter((e) => e.enrollmentStatus !== 'suspended')
        .map((e) => e.courseId);
      const assigns = await getAssignmentsForCourses(courseIds);
      setTests(assigns.filter((a) => a.type === 'mock_test'));
      setSubmissions(subs);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [firebaseUser]);

  useEffect(() => {
    if (!activeTest || secondsLeft <= 0) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [activeTest, secondsLeft]);

  const startTest = (test: Assignment) => {
    setActiveTest(test);
    setAnswers({});
    setSecondsLeft((test.durationMinutes || 30) * 60);
  };

  const handleFinishTest = async () => {
    if (!firebaseUser || !activeTest) return;
    setSubmitting(true);
    try {
      const questions = activeTest.questions || [];
      let earned = 0;
      const answerArray = questions.map((q, idx) => {
        const chosen = answers[idx] ?? -1;
        if (chosen === q.correctIndex) earned += q.marks || 1;
        return chosen;
      });
      const status = earned >= activeTest.passingMarks ? 'passed' : 'failed';

      await createSubmission({
        submissionId: makeId('sub'),
        assignmentId: activeTest.assignmentId,
        courseId: activeTest.courseId,
        studentId: firebaseUser.uid,
        studentName: profile?.fullName || firebaseUser.displayName || 'Learner',
        answers: answerArray,
        marks: earned,
        status,
      });
      setActiveTest(null);
      await loadData();
    } finally {
      setSubmitting(false);
    }
  };

  const formatClock = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <StudentShell title="Online Mock Tests">
      {activeTest ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {activeTest.title}
              </h2>
              <p className="text-xs text-slate-500">
                Total Marks: {activeTest.totalMarks} · Passing: {activeTest.passingMarks}
              </p>
            </div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-sm font-mono font-bold tabular-nums">
              <Clock className="w-4 h-4" />
              {formatClock(secondsLeft)}
            </div>
          </div>

          <div className="space-y-6">
            {(activeTest.questions || []).map((q, qIdx) => (
              <div key={q.id || qIdx} className="space-y-3">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Q{qIdx + 1}. {q.question}{' '}
                  <span className="text-xs font-normal text-slate-500">({q.marks} Marks)</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt, optIdx) => {
                    const selected = answers[qIdx] === optIdx;
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))}
                        className={`text-left px-4 py-2.5 rounded-lg border text-xs font-medium transition-colors ${
                          selected
                            ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                            : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setActiveTest(null)}
              className="px-4 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700"
            >
              Exit Test
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleFinishTest}
              className="px-5 py-2.5 rounded-lg text-xs font-semibold bg-[#1D4ED8] text-white hover:bg-blue-700"
            >
              {submitting ? 'Submitting...' : 'Submit Mock Test'}
            </button>
          </div>
        </div>
      ) : loading ? (
        <div className="py-16 text-center text-sm text-slate-500">Loading mock tests...</div>
      ) : tests.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-2">
          <Timer className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm text-slate-600 dark:text-slate-300">
            No mock tests are currently available for your enrolled courses.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {tests.map((t) => {
            const sub = submissions.find((s) => s.assignmentId === t.assignmentId);
            return (
              <div
                key={t.assignmentId}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <p className="text-xs font-medium text-[#1D4ED8] dark:text-blue-400">
                    {t.courseTitle || t.courseId} · {t.durationMinutes || 30} mins
                  </p>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1">
                    {t.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    {(t.questions || []).length} Questions · {t.totalMarks} Marks (Pass: {t.passingMarks})
                  </p>
                </div>

                {sub ? (
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 flex items-center justify-between text-xs">
                    <span className="font-semibold capitalize">Result: {sub.status}</span>
                    <span className="font-mono font-bold tabular-nums">
                      Score: {sub.marks ?? 0} / {t.totalMarks}
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={(t.questions || []).length === 0}
                    onClick={() => startTest(t)}
                    className="w-full py-2.5 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] disabled:opacity-50"
                  >
                    {(t.questions || []).length === 0 ? 'Questions Pending' : 'Start Mock Test'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </StudentShell>
  );
}

import React, { useEffect, useState } from 'react';
import { Award, Download, Plus, Trash2, Upload } from 'lucide-react';
import { AdminShell } from '../../components/AdminShell';
import { useSettings } from '../../contexts/SettingsContext';
import {
  deleteAssignment,
  deleteReview,
  deleteStudyMaterial,
  getAllAssignments,
  getAllCategories,
  getAllCertificates,
  getAllCourses,
  getAllReviews,
  getAllStudyMaterials,
  getAllSubmissions,
  getAllUsers,
  gradeSubmission,
  issueCertificate,
  makeId,
  updateCertificateStatus,
  upsertAssignment,
  upsertStudyMaterial,
} from '../../services/firestoreService';
import { uploadDocumentOrMediaWithFallback } from '../../services/storageService';
import { sanitizeSafeDocHref } from '../../utils/safeUrl';
import { generateCertificatePdf } from '../../services/pdfService';
import type {
  Assignment,
  Category,
  Certificate,
  Course,
  McqQuestion,
  Review,
  StudyMaterial,
  Submission,
  UserProfile,
} from '../../types/academy';

export function AdminStudyMaterialsPage() {
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [materialType, setMaterialType] = useState<StudyMaterial['materialType']>('Study Notes');
  const [fileURL, setFileURL] = useState('');
  const [fileType, setFileType] = useState('PDF');
  const [accessType, setAccessType] = useState<'free' | 'enrolled'>('free');
  const [downloadable, setDownloadable] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const load = async () => {
    const [m, cat, crs] = await Promise.all([
      getAllStudyMaterials(),
      getAllCategories(),
      getAllCourses(),
    ]);
    setMaterials(m);
    setCategories(cat);
    setCourses(crs);
    if (cat.length > 0 && !categoryId) setCategoryId(cat[0].categoryId);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await upsertStudyMaterial(
      {
        materialId: makeId('mat'),
        title: title.trim(),
        description: description.trim(),
        categoryId: categoryId || 'general',
        courseId: courseId || '',
        materialType,
        fileURL: fileURL.trim(),
        fileType: fileType.trim() || 'PDF',
        accessType,
        downloadable,
        published: true,
      },
      true
    );
    setTitle('');
    setDescription('');
    setFileURL('');
    await load();
  };

  return (
    <AdminShell title="Manage Study Materials">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleSave}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 h-fit text-xs"
        >
          <h3 className="text-sm font-bold font-display">Publish Learning Material</h3>
          <div>
            <label className="block font-semibold mb-1">Title</label>
            <input
              required
              minLength={2}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Description</label>
            <textarea
              required
              minLength={2}
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold mb-1">Material Type</label>
              <select
                value={materialType}
                onChange={(e) => setMaterialType(e.target.value as StudyMaterial['materialType'])}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="Study Notes">Study Notes</option>
                <option value="PDF Document">PDF Document</option>
                <option value="Video Tutorial">Video Tutorial</option>
                <option value="Practice Material">Practice Material</option>
                <option value="Worksheet">Worksheet</option>
                <option value="Sample Paper">Sample Paper</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Access</label>
              <select
                value={accessType}
                onChange={(e) => setAccessType(e.target.value as 'free' | 'enrolled')}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="free">Free Public</option>
                <option value="enrolled">Enrolled Students</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold mb-1">Category</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {categories.map((c) => (
                  <option key={c.categoryId} value={c.categoryId}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Linked Course (optional)</label>
              <select
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="">All Courses (Shown on Course Pages)</option>
                {courses.map((c) => (
                  <option key={c.courseId} value={c.courseId}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Resource File URL</label>
            <div className="flex gap-2">
              <input
                required
                value={fileURL}
                onChange={(e) => setFileURL(e.target.value)}
                placeholder="https://... or upload"
                className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <label className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer flex items-center">
                {uploading ? '...' : <Upload className="w-3.5 h-3.5" />}
                <input
                  type="file"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    setUploading(true);
                    setUploadError(null);
                    try {
                      const { url } = await uploadDocumentOrMediaWithFallback(
                        'public/study-materials',
                        f
                      );
                      setFileURL(url);
                      setFileType(f.name.split('.').pop()?.toUpperCase() || 'FILE');
                    } catch (err) {
                      setUploadError(
                        err instanceof Error ? err.message : 'Unable to upload material file.'
                      );
                    } finally {
                      setUploading(false);
                      e.target.value = '';
                    }
                  }}
                />
              </label>
            </div>
            {uploadError && (
              <p className="text-[11px] font-semibold text-red-600 dark:text-red-400 mt-1">
                {uploadError}
              </p>
            )}
          </div>
          <label className="flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={downloadable}
              onChange={(e) => setDownloadable(e.target.checked)}
            />
            Allow Direct Download
          </label>
          <button type="submit" className="w-full py-2 rounded-lg font-semibold bg-[#0B1F3A] text-white">
            Publish Material
          </button>
        </form>

        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70">
              <tr>
                <th className="py-3 px-4 font-semibold">Title</th>
                <th className="py-3 px-4 font-semibold">Type</th>
                <th className="py-3 px-4 font-semibold">Access</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {materials.map((m) => (
                <tr key={m.materialId}>
                  <td className="py-3 px-4 font-semibold">{m.title}</td>
                  <td className="py-3 px-4">{m.materialType}</td>
                  <td className="py-3 px-4 capitalize">{m.accessType}</td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteStudyMaterial(m.materialId);
                        await load();
                      }}
                      className="text-red-600 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}

export function AdminAssignmentsAndExamsPage({ mode }: { mode: 'assignments' | 'examinations' }) {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);

  const [courseId, setCourseId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [totalMarks, setTotalMarks] = useState(50);
  const [passingMarks, setPassingMarks] = useState(20);
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [questions, setQuestions] = useState<McqQuestion[]>([]);
  const [qText, setQText] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctIdx, setCorrectIdx] = useState(0);

  const [gradeMap, setGradeMap] = useState<Record<string, { marks: number; feedback: string }>>({});

  const load = async () => {
    const [a, s, c] = await Promise.all([
      getAllAssignments(),
      getAllSubmissions(),
      getAllCourses(),
    ]);
    setAssignments(a.filter((x) => x.type === (mode === 'examinations' ? 'mock_test' : 'assignment')));
    setSubmissions(s);
    setCourses(c);
    if (c.length > 0 && !courseId) setCourseId(c[0].courseId);
  };

  useEffect(() => {
    load();
  }, [mode]);

  const addQuestion = () => {
    if (!qText.trim() || !optA.trim() || !optB.trim()) return;
    setQuestions((prev) => [
      ...prev,
      {
        id: makeId('q'),
        question: qText.trim(),
        options: [optA.trim(), optB.trim(), optC.trim(), optD.trim()].filter(Boolean),
        correctIndex: correctIdx,
        marks: 5,
      },
    ]);
    setQText('');
    setOptA('');
    setOptB('');
    setOptC('');
    setOptD('');
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const crs = courses.find((c) => c.courseId === courseId);
    if (!crs) return;
    await upsertAssignment(
      {
        assignmentId: makeId('asg'),
        courseId: crs.courseId,
        courseTitle: crs.title,
        title: title.trim(),
        description: description.trim(),
        type: mode === 'examinations' ? 'mock_test' : 'assignment',
        durationMinutes: mode === 'examinations' ? Number(durationMinutes) : 0,
        totalMarks: Number(totalMarks),
        passingMarks: Number(passingMarks),
        questions: mode === 'examinations' ? questions : [],
        published: true,
      },
      true
    );
    setTitle('');
    setDescription('');
    setQuestions([]);
    await load();
  };

  const handleGrade = async (sub: Submission, assign?: Assignment) => {
    const g = gradeMap[sub.submissionId];
    if (!g) return;
    const passed = assign ? g.marks >= assign.passingMarks : true;
    await gradeSubmission(sub.submissionId, Number(g.marks), g.feedback, passed ? 'passed' : 'graded');
    await load();
  };

  const relevantIds = new Set(assignments.map((a) => a.assignmentId));
  const relevantSubs = submissions.filter((s) => relevantIds.has(s.assignmentId));

  return (
    <AdminShell title={mode === 'examinations' ? 'Mock Tests & Examinations' : 'Course Assignments'}>
      <div className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleCreate}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 h-fit text-xs"
          >
            <h3 className="text-sm font-bold font-display">
              {mode === 'examinations' ? 'Create Mock Test' : 'Create Assignment'}
            </h3>
            <div>
              <label className="block font-semibold mb-1">Course</label>
              <select
                required
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {courses.map((c) => (
                  <option key={c.courseId} value={c.courseId}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Title</label>
              <input
                required
                minLength={2}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Instructions</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block font-semibold mb-1">Total Marks</label>
                <input
                  type="number"
                  min={1}
                  value={totalMarks}
                  onChange={(e) => setTotalMarks(Number(e.target.value))}
                  className="w-full px-2 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Pass Marks</label>
                <input
                  type="number"
                  min={0}
                  value={passingMarks}
                  onChange={(e) => setPassingMarks(Number(e.target.value))}
                  className="w-full px-2 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              {mode === 'examinations' && (
                <div>
                  <label className="block font-semibold mb-1">Mins</label>
                  <input
                    type="number"
                    min={5}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="w-full px-2 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              )}
            </div>

            {mode === 'examinations' && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <p className="font-bold">MCQ Builder ({questions.length} added)</p>
                <input
                  placeholder="Question prompt..."
                  value={qText}
                  onChange={(e) => setQText(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    placeholder="Option 1"
                    value={optA}
                    onChange={(e) => setOptA(e.target.value)}
                    className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <input
                    placeholder="Option 2"
                    value={optB}
                    onChange={(e) => setOptB(e.target.value)}
                    className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <input
                    placeholder="Option 3"
                    value={optC}
                    onChange={(e) => setOptC(e.target.value)}
                    className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <input
                    placeholder="Option 4"
                    value={optD}
                    onChange={(e) => setOptD(e.target.value)}
                    className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <select
                    value={correctIdx}
                    onChange={(e) => setCorrectIdx(Number(e.target.value))}
                    className="px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value={0}>Correct: Option 1</option>
                    <option value={1}>Correct: Option 2</option>
                    <option value={2}>Correct: Option 3</option>
                    <option value={3}>Correct: Option 4</option>
                  </select>
                  <button
                    type="button"
                    onClick={addQuestion}
                    className="px-3 py-1.5 rounded bg-slate-800 text-white font-semibold"
                  >
                    + Add Question
                  </button>
                </div>
              </div>
            )}

            <button type="submit" className="w-full py-2 rounded-lg font-semibold bg-[#0B1F3A] text-white">
              Publish {mode === 'examinations' ? 'Mock Test' : 'Assignment'}
            </button>
          </form>

          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Title</th>
                    <th className="py-3 px-4 font-semibold">Course</th>
                    <th className="py-3 px-4 font-semibold">Marks</th>
                    <th className="py-3 px-4 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {assignments.map((a) => (
                    <tr key={a.assignmentId}>
                      <td className="py-3 px-4 font-semibold">{a.title}</td>
                      <td className="py-3 px-4">{a.courseTitle || a.courseId}</td>
                      <td className="py-3 px-4 tabular-nums">
                        {a.totalMarks} (Pass {a.passingMarks})
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteAssignment(a.assignmentId);
                            await load();
                          }}
                          className="text-red-600 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-bold font-display">
                Student Submissions ({relevantSubs.length})
              </h3>
              {relevantSubs.length === 0 ? (
                <p className="text-xs text-slate-500">No submissions received yet.</p>
              ) : (
                <div className="space-y-3 text-xs">
                  {relevantSubs.map((sub) => {
                    const asg = assignments.find((a) => a.assignmentId === sub.assignmentId);
                    const g = gradeMap[sub.submissionId] || {
                      marks: sub.marks ?? 0,
                      feedback: sub.feedback || '',
                    };
                    return (
                      <div
                        key={sub.submissionId}
                        className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2"
                      >
                        <div className="flex justify-between">
                          <span className="font-semibold">
                            {sub.studentName} — {asg?.title || sub.assignmentId}
                          </span>
                          <span className="capitalize font-mono">{sub.status}</span>
                        </div>
                        {sub.notes && <p className="text-slate-600 dark:text-slate-300">{sub.notes}</p>}
                        {sanitizeSafeDocHref(sub.fileURL) && (
                          <a
                            href={sanitizeSafeDocHref(sub.fileURL)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#1D4ED8] underline block"
                          >
                            View Attached Submission File
                          </a>
                        )}
                        <div className="flex flex-wrap gap-2 pt-1">
                          <input
                            type="number"
                            placeholder="Marks"
                            value={g.marks}
                            onChange={(e) =>
                              setGradeMap((p) => ({
                                ...p,
                                [sub.submissionId]: { ...g, marks: Number(e.target.value) },
                              }))
                            }
                            className="w-24 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                          <input
                            placeholder="Feedback..."
                            value={g.feedback}
                            onChange={(e) =>
                              setGradeMap((p) => ({
                                ...p,
                                [sub.submissionId]: { ...g, feedback: e.target.value },
                              }))
                            }
                            className="flex-1 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                          <button
                            type="button"
                            onClick={() => handleGrade(sub, asg)}
                            className="px-3 py-1.5 rounded bg-[#1D4ED8] text-white font-semibold"
                          >
                            Save Grade
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

export function AdminCertificatesPage() {
  const { settings } = useSettings();
  const [certs, setCerts] = useState<Certificate[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [studentId, setStudentId] = useState('');
  const [courseId, setCourseId] = useState('');

  const load = async () => {
    const [c, u, crs] = await Promise.all([
      getAllCertificates(),
      getAllUsers(),
      getAllCourses(),
    ]);
    setCerts(c);
    setUsers(u);
    setCourses(crs);
  };

  useEffect(() => {
    load();
  }, []);

  const handleIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    const u = users.find((x) => x.uid === studentId);
    const c = courses.find((x) => x.courseId === courseId);
    if (!u || !c) return;
    await issueCertificate({
      studentId: u.uid,
      studentName: u.fullName,
      courseId: c.courseId,
      courseTitle: c.title,
    });
    await load();
  };

  return (
    <AdminShell title="Certificate Authority">
      <div className="space-y-6">
        <form
          onSubmit={handleIssue}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap items-end gap-3 text-xs"
        >
          <div className="flex-1 min-w-[200px]">
            <label className="block font-semibold mb-1">Student</label>
            <select
              required
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="">Select student...</option>
              {users.map((u) => (
                <option key={u.uid} value={u.uid}>
                  {u.fullName} ({u.email})
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block font-semibold mb-1">Course</label>
            <select
              required
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="">Select course...</option>
              {courses.map((c) => (
                <option key={c.courseId} value={c.courseId}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg font-semibold bg-[#0B1F3A] text-white"
          >
            <Plus className="w-3.5 h-3.5" />
            Issue Certificate
          </button>
        </form>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70">
              <tr>
                <th className="py-3 px-4 font-semibold">Cert #</th>
                <th className="py-3 px-4 font-semibold">Student</th>
                <th className="py-3 px-4 font-semibold">Course</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {certs.map((c) => (
                <tr key={c.certificateId}>
                  <td className="py-3 px-4 font-mono font-semibold flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-amber-500" />
                    {c.certificateNumber}
                  </td>
                  <td className="py-3 px-4">{c.studentName}</td>
                  <td className="py-3 px-4">{c.courseTitle}</td>
                  <td className="py-3 px-4 capitalize font-semibold">{c.status}</td>
                  <td className="py-3 px-4 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() =>
                        generateCertificatePdf(
                          c,
                          settings.certificateSettings?.signerName,
                          settings.certificateSettings?.signerTitle
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700"
                    >
                      <Download className="w-3 h-3" />
                      PDF
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await updateCertificateStatus(
                          c.certificateId,
                          c.status === 'issued' ? 'revoked' : 'issued'
                        );
                        await load();
                      }}
                      className="text-[#1D4ED8] font-semibold"
                    >
                      {c.status === 'issued' ? 'Revoke' : 'Reissue'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}

export function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);

  const load = async () => setReviews(await getAllReviews());
  useEffect(() => {
    load();
  }, []);

  return (
    <AdminShell title="Course Reviews Moderation">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800/70">
            <tr>
              <th className="py-3 px-4 font-semibold">Student</th>
              <th className="py-3 px-4 font-semibold">Course ID</th>
              <th className="py-3 px-4 font-semibold">Rating</th>
              <th className="py-3 px-4 font-semibold">Comment</th>
              <th className="py-3 px-4 font-semibold text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {reviews.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-slate-500">
                  No student reviews yet.
                </td>
              </tr>
            ) : (
              reviews.map((r) => (
                <tr key={r.reviewId}>
                  <td className="py-3 px-4 font-semibold">{r.studentName}</td>
                  <td className="py-3 px-4 font-mono">{r.courseId}</td>
                  <td className="py-3 px-4 font-bold">{r.rating} / 5</td>
                  <td className="py-3 px-4">{r.comment}</td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteReview(r.reviewId);
                        await load();
                      }}
                      className="text-red-600 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}

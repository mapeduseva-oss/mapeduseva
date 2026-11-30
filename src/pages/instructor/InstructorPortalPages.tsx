import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock,
  IndianRupee,
  LayoutDashboard,
  Send,
  User,
  Users,
  XCircle,
} from 'lucide-react';
import { DashboardLayout, SidebarLink } from '../../components/DashboardLayout';
import { useAuth } from '../../contexts/AuthContext';
import {
  createInstructorPayout,
  getAllAssignments,
  getAllCourses,
  getAllEnrollments,
  getAllInstructors,
  getAllSubmissions,
  getInstructorCourses,
  getMyInstructorPayouts,
  gradeSubmission,
  makeId,
  upsertInstructor,
} from '../../services/firestoreService';
import { formatINR } from '../../services/paymentService';
import {
  computeInstructorEstimatedEarningsFromEnrollments,
  resolveDefaultAccountDetails,
} from '../../services/payoutService';
import type {
  Assignment,
  Course,
  Enrollment,
  Instructor,
  InstructorPayout,
  PayoutStatus,
  Submission,
} from '../../types/academy';

function InstructorShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const links: SidebarLink[] = [
    { to: '/instructor/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/instructor/courses', label: 'My Courses', icon: BookOpen },
    { to: '/instructor/students', label: 'Enrolled Students', icon: Users },
    { to: '/instructor/assignments', label: 'Submissions & Grading', icon: ClipboardList },
    { to: '/instructor/payouts', label: 'Earnings & Payouts', icon: IndianRupee },
    { to: '/instructor/profile', label: 'Instructor Profile', icon: User },
  ];

  return (
    <DashboardLayout title={title} portalLabel="Instructor Portal" links={links}>
      {children}
    </DashboardLayout>
  );
}

export function InstructorDashboardPage() {
  const { firebaseUser, isAdmin } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);

  useEffect(() => {
    if (!firebaseUser) return;
    (async () => {
      const [crs, enrs, subs] = await Promise.all([
        isAdmin ? getAllCourses() : getInstructorCourses(firebaseUser.uid),
        getAllEnrollments(),
        getAllSubmissions(),
      ]);
      setCourses(crs);
      const ids = new Set(crs.map((c) => c.courseId));
      setEnrollments(enrs.filter((e) => ids.has(e.courseId)));
      setSubmissions(subs.filter((s) => ids.has(s.courseId)));
    })();
  }, [firebaseUser, isAdmin]);

  return (
    <InstructorShell title="Instructor Dashboard">
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <p className="text-xs text-slate-500">Assigned Courses</p>
            <p className="text-2xl font-bold text-[#0B1F3A] dark:text-white mt-2 tabular-nums">
              {courses.length}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <p className="text-xs text-slate-500">Enrolled Students</p>
            <p className="text-2xl font-bold text-[#0B1F3A] dark:text-white mt-2 tabular-nums">
              {enrollments.length}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <p className="text-xs text-slate-500">Pending Grading</p>
            <p className="text-2xl font-bold text-[#0B1F3A] dark:text-white mt-2 tabular-nums">
              {submissions.filter((s) => s.status === 'submitted').length}
            </p>
          </div>
        </div>
      </div>
    </InstructorShell>
  );
}

export function InstructorCoursesPage() {
  const { firebaseUser, isAdmin } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);

  useEffect(() => {
    if (!firebaseUser) return;
    (isAdmin ? getAllCourses() : getInstructorCourses(firebaseUser.uid)).then(setCourses);
  }, [firebaseUser, isAdmin]);

  return (
    <InstructorShell title="My Assigned Courses">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800/70">
            <tr>
              <th className="py-3 px-4 font-semibold">Title</th>
              <th className="py-3 px-4 font-semibold">Category</th>
              <th className="py-3 px-4 font-semibold">Level</th>
              <th className="py-3 px-4 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {courses.map((c) => (
              <tr key={c.courseId}>
                <td className="py-3 px-4 font-semibold">{c.title}</td>
                <td className="py-3 px-4">{c.categoryName || c.categoryId}</td>
                <td className="py-3 px-4">{c.level}</td>
                <td className="py-3 px-4">{c.published ? 'Published' : 'Draft'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </InstructorShell>
  );
}

export function InstructorStudentsPage() {
  const { firebaseUser, isAdmin } = useAuth();
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);

  useEffect(() => {
    if (!firebaseUser) return;
    (async () => {
      const [crs, enrs] = await Promise.all([
        isAdmin ? getAllCourses() : getInstructorCourses(firebaseUser.uid),
        getAllEnrollments(),
      ]);
      const ids = new Set(crs.map((c) => c.courseId));
      setEnrollments(enrs.filter((e) => ids.has(e.courseId)));
    })();
  }, [firebaseUser, isAdmin]);

  return (
    <InstructorShell title="My Enrolled Students">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800/70">
            <tr>
              <th className="py-3 px-4 font-semibold">Student</th>
              <th className="py-3 px-4 font-semibold">Course</th>
              <th className="py-3 px-4 font-semibold">Progress</th>
              <th className="py-3 px-4 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {enrollments.map((e) => (
              <tr key={e.enrollmentId}>
                <td className="py-3 px-4 font-semibold">{e.studentName || e.studentId}</td>
                <td className="py-3 px-4">{e.courseTitle || e.courseId}</td>
                <td className="py-3 px-4 font-mono tabular-nums">{e.progress}%</td>
                <td className="py-3 px-4 capitalize">{e.enrollmentStatus}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </InstructorShell>
  );
}

export function InstructorAssignmentsPage() {
  const { firebaseUser, isAdmin } = useAuth();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [gradeMap, setGradeMap] = useState<Record<string, { marks: number; feedback: string }>>({});

  const load = async () => {
    if (!firebaseUser) return;
    const [crs, assigns, subs] = await Promise.all([
      isAdmin ? getAllCourses() : getInstructorCourses(firebaseUser.uid),
      getAllAssignments(),
      getAllSubmissions(),
    ]);
    const ids = new Set(crs.map((c) => c.courseId));
    setAssignments(assigns.filter((a) => ids.has(a.courseId)));
    setSubmissions(subs.filter((s) => ids.has(s.courseId)));
  };

  useEffect(() => {
    load();
  }, [firebaseUser, isAdmin]);

  return (
    <InstructorShell title="Assignment Submissions &amp; Grading">
      <div className="space-y-4">
        {submissions.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-sm text-slate-500">
            No student submissions found for your courses.
          </div>
        ) : (
          submissions.map((sub) => {
            const asg = assignments.find((a) => a.assignmentId === sub.assignmentId);
            const g = gradeMap[sub.submissionId] || {
              marks: sub.marks ?? 0,
              feedback: sub.feedback || '',
            };
            return (
              <div
                key={sub.submissionId}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2 text-xs"
              >
                <div className="flex justify-between">
                  <span className="font-bold">
                    {sub.studentName} — {asg?.title || sub.assignmentId}
                  </span>
                  <span className="capitalize font-mono">{sub.status}</span>
                </div>
                {sub.notes && <p className="text-slate-600 dark:text-slate-300">{sub.notes}</p>}
                <div className="flex flex-wrap gap-2 pt-2">
                  <input
                    type="number"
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
                    onClick={async () => {
                      const passed = asg ? g.marks >= asg.passingMarks : true;
                      await gradeSubmission(
                        sub.submissionId,
                        Number(g.marks),
                        g.feedback,
                        passed ? 'passed' : 'graded'
                      );
                      await load();
                    }}
                    className="px-3 py-1.5 rounded bg-[#0B1F3A] text-white font-semibold"
                  >
                    Grade
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </InstructorShell>
  );
}

export function InstructorProfilePage() {
  const { firebaseUser } = useAuth();
  const [record, setRecord] = useState<Instructor | null>(null);
  const [qualification, setQualification] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [biography, setBiography] = useState('');
  const [payoutAccountName, setPayoutAccountName] = useState('');
  const [payoutUpiId, setPayoutUpiId] = useState('');
  const [payoutBankDetails, setPayoutBankDetails] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!firebaseUser) return;
    getAllInstructors().then((list) => {
      const match = list.find((i) => i.uid === firebaseUser.uid);
      if (match) {
        setRecord(match);
        setQualification(match.qualification);
        setSpecialization(match.specialization || '');
        setBiography(match.biography);
        setPayoutAccountName(match.payoutAccountName || '');
        setPayoutUpiId(match.payoutUpiId || '');
        setPayoutBankDetails(match.payoutBankDetails || '');
      }
    });
  }, [firebaseUser]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!record) return;
    const { createdAt: _c, updatedAt: _u, ...rest } = record;
    await upsertInstructor(
      {
        ...rest,
        qualification: qualification.trim(),
        specialization: specialization.trim(),
        biography: biography.trim(),
        payoutAccountName: payoutAccountName.trim(),
        payoutUpiId: payoutUpiId.trim(),
        payoutBankDetails: payoutBankDetails.trim(),
      },
      false
    );
    setSaved(true);
  };

  return (
    <InstructorShell title="Instructor Profile">
      {!record ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-xs text-slate-500">
          Your Firebase UID is not yet linked to a faculty profile in Admin -&gt; Instructors.
        </div>
      ) : (
        <form
          onSubmit={handleSave}
          className="max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 text-xs"
        >
          <div className="flex items-center justify-between">
            <p className="font-bold text-sm">{record.name}</p>
            <span className="text-xs font-semibold text-[#1D4ED8] tabular-nums">
              Commission Rate: {record.commissionRate ?? 70}%
            </span>
          </div>
          <div>
            <label className="block font-semibold mb-1">Qualification</label>
            <input
              required
              value={qualification}
              onChange={(e) => setQualification(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Specialization</label>
            <input
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Biography</label>
            <textarea
              rows={4}
              required
              value={biography}
              onChange={(e) => setBiography(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <p className="font-semibold text-slate-700 dark:text-slate-200">
              Payout Account Preferences
            </p>
            <div>
              <label className="block font-semibold mb-1">Account Holder Name</label>
              <input
                value={payoutAccountName}
                onChange={(e) => setPayoutAccountName(e.target.value)}
                placeholder="Beneficiary name"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">UPI ID</label>
              <input
                value={payoutUpiId}
                onChange={(e) => setPayoutUpiId(e.target.value)}
                placeholder="e.g. name@okaxis"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Bank Account Details</label>
              <input
                value={payoutBankDetails}
                onChange={(e) => setPayoutBankDetails(e.target.value)}
                placeholder="Bank Name · Account No · IFSC"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>
          {saved && <p className="text-emerald-600 font-semibold">Instructor profile updated.</p>}
          <button type="submit" className="px-4 py-2 rounded-lg font-semibold bg-[#0B1F3A] text-white">
            Save Faculty Bio &amp; Payout Details
          </button>
        </form>
      )}
    </InstructorShell>
  );
}

function InstructorPayoutStatusBadge({ status }: { status: PayoutStatus }) {
  if (status === 'paid') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        Paid
      </span>
    );
  }
  if (status === 'approved') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        Approved
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 dark:text-red-400 whitespace-nowrap">
        <XCircle className="w-3.5 h-3.5 shrink-0" />
        Rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400 whitespace-nowrap">
      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
      Requested
    </span>
  );
}

export function InstructorPayoutsPage() {
  const { firebaseUser } = useAuth();
  const [instructor, setInstructor] = useState<Instructor | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [payouts, setPayouts] = useState<InstructorPayout[]>([]);
  const [loading, setLoading] = useState(true);

  const [amount, setAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<InstructorPayout['paymentMethod']>('upi');
  const [accountDetails, setAccountDetails] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const loadData = async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const [instList, crs, enrs, myPayouts] = await Promise.all([
        getAllInstructors(),
        getInstructorCourses(firebaseUser.uid).catch(() => getAllCourses()),
        getAllEnrollments().catch(() => []),
        getMyInstructorPayouts(firebaseUser.uid).catch(() => []),
      ]);
      const matched = instList.find((i) => i.uid === firebaseUser.uid) || null;
      setInstructor(matched);
      setCourses(crs);
      setEnrollments(enrs);
      setPayouts(myPayouts);
      if (matched) {
        const def = resolveDefaultAccountDetails(matched);
        setPaymentMethod(def.method);
        setAccountDetails(def.details);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [firebaseUser]);

  const summary = useMemo(() => {
    if (!instructor) return null;
    return computeInstructorEstimatedEarningsFromEnrollments({
      instructor,
      courses,
      enrollments,
      payouts,
    });
  }, [instructor, courses, enrollments, payouts]);

  useEffect(() => {
    if (summary && amount === 0 && summary.availableBalance > 0) {
      setAmount(summary.availableBalance);
    }
  }, [summary]);

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmittedNotice(null);
    if (!firebaseUser || !instructor || !summary) return;

    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Please enter a valid payout amount greater than ₹0.');
      return;
    }
    if (amount > summary.availableBalance) {
      setError(
        `Requested amount exceeds your available commission balance (${formatINR(
          summary.availableBalance
        )}).`
      );
      return;
    }
    if (accountDetails.trim().length < 2) {
      setError('Please enter valid UPI ID or bank transfer details.');
      return;
    }

    setSubmitting(true);
    try {
      const payoutId = makeId('payo');
      await createInstructorPayout(
        {
          payoutId,
          instructorId: instructor.instructorId,
          instructorUid: firebaseUser.uid,
          instructorName: instructor.name,
          requestedByUid: firebaseUser.uid,
          requestedByRole: 'instructor',
          amount: Math.round(amount),
          grossRevenueSnapshot: summary.grossRevenue,
          commissionRateSnapshot: summary.commissionRate,
          paymentMethod,
          accountDetails: accountDetails.trim(),
          notes: notes.trim(),
          status: 'requested',
        },
        false
      );
      setNotes('');
      setAmount(0);
      setSubmittedNotice(`Payout request ${payoutId} submitted to Admin for review.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit payout request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <InstructorShell title="Earnings &amp; Payouts">
      {loading ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-xs text-slate-500">
          Loading instructor commission earnings...
        </div>
      ) : !instructor || !summary ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-xs text-slate-500">
          Your Firebase UID is not yet linked to a faculty profile in Admin -&gt; Instructors. Ask an administrator to link your UID to view commission earnings and request payouts.
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <p className="text-xs text-slate-500">Commission Rate</p>
              <p className="text-2xl font-bold text-[#0B1F3A] dark:text-white mt-1.5">
                {summary.commissionRate}%
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <p className="text-xs text-slate-500">Est. Course Sales ({summary.paidSalesCount})</p>
              <p className="text-2xl font-bold text-[#0B1F3A] dark:text-white mt-1.5">
                {formatINR(summary.grossRevenue)}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <p className="text-xs text-slate-500">Earned Commission</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1.5">
                {formatINR(summary.totalEarned)}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <p className="text-xs text-slate-500">Available for Payout</p>
              <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 mt-1.5">
                {formatINR(summary.availableBalance)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form
              onSubmit={handleRequestSubmit}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 h-fit text-xs"
            >
              <h3 className="text-sm font-bold font-display text-[#0B1F3A] dark:text-white flex items-center gap-2">
                <Send className="w-4 h-4 text-[#1D4ED8]" />
                Request Commission Payout
              </h3>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold">Amount (INR) *</label>
                  {summary.availableBalance > 0 && (
                    <button
                      type="button"
                      onClick={() => setAmount(summary.availableBalance)}
                      className="text-[11px] font-semibold text-[#1D4ED8] hover:underline"
                    >
                      Use Max ({formatINR(summary.availableBalance)})
                    </button>
                  )}
                </div>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, summary.availableBalance)}
                  required
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums font-semibold"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Payout Method *</label>
                <select
                  value={paymentMethod}
                  onChange={(e) =>
                    setPaymentMethod(e.target.value as InstructorPayout['paymentMethod'])
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="upi">UPI Transfer</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="neft_imps">NEFT / IMPS</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">UPI ID / Bank Account Details *</label>
                <input
                  required
                  minLength={2}
                  maxLength={300}
                  value={accountDetails}
                  onChange={(e) => setAccountDetails(e.target.value)}
                  placeholder="Enter your UPI ID or A/C + IFSC"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Notes (optional)</label>
                <input
                  maxLength={500}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Settlement period or remarks"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              {error && <p className="text-red-600 font-semibold">{error}</p>}
              {submittedNotice && (
                <p className="text-emerald-600 font-semibold">{submittedNotice}</p>
              )}
              <button
                type="submit"
                disabled={submitting || summary.availableBalance <= 0}
                className="w-full py-2.5 rounded-lg font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] disabled:opacity-50 whitespace-nowrap transition-colors"
              >
                {submitting ? 'Submitting...' : 'Submit Payout Request'}
              </button>
            </form>

            <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#0B1F3A] dark:text-white font-display">
                  Payout Request History
                </h3>
                <span className="text-xs text-slate-500 tabular-nums">
                  Disbursed: {formatINR(summary.totalPaid)} · On Hold: {formatINR(summary.pendingHold)}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Request ID</th>
                      <th className="py-3 px-4 font-semibold">Amount</th>
                      <th className="py-3 px-4 font-semibold">Account Details</th>
                      <th className="py-3 px-4 font-semibold">Status &amp; Reference</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {payouts.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-10 text-center text-slate-500">
                          No payout requests submitted yet.
                        </td>
                      </tr>
                    ) : (
                      payouts.map((p) => (
                        <tr key={p.payoutId}>
                          <td className="py-3 px-4 font-mono font-semibold">{p.payoutId}</td>
                          <td className="py-3 px-4 font-bold tabular-nums">{formatINR(p.amount)}</td>
                          <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                            {p.accountDetails}
                          </td>
                          <td className="py-3 px-4">
                            <InstructorPayoutStatusBadge status={p.status} />
                            {p.transactionRef && (
                              <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                                UTR: {p.transactionRef}
                              </div>
                            )}
                            {p.adminRemarks && (
                              <div className="text-[11px] text-slate-500 mt-0.5">
                                {p.adminRemarks}
                              </div>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </InstructorShell>
  );
}

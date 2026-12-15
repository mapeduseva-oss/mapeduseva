import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock,
  MailCheck,
  Receipt,
} from 'lucide-react';
import { StudentShell } from '../../components/StudentShell';
import { useAuth } from '../../contexts/AuthContext';
import {
  getAssignmentsForCourses,
  getStudentCertificates,
  getStudentEnrollments,
  getStudentOrders,
  getStudentSubmissions,
} from '../../services/firestoreService';
import { resendVerificationEmail } from '../../services/firebaseAuth';
import { formatINR } from '../../services/paymentService';
import { formatCompactNumber } from '../../utils/numberFormat';
import type { Assignment, Certificate, Enrollment, Order, Submission } from '../../types/academy';

export function StudentDashboardPage() {
  const { firebaseUser, profile, refreshProfile } = useAuth();
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [verifyNotice, setVerifyNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!firebaseUser) return;
    let active = true;
    (async () => {
      try {
        const [enrolls, ords, certs, subs] = await Promise.all([
          getStudentEnrollments(firebaseUser.uid),
          getStudentOrders(firebaseUser.uid),
          getStudentCertificates(firebaseUser.uid),
          getStudentSubmissions(firebaseUser.uid),
        ]);
        if (!active) return;
        const paidEnrolls = enrolls.filter(
          (e) =>
            e.paymentStatus === 'paid' &&
            (e.enrollmentStatus === 'active' || e.enrollmentStatus === 'completed')
        );
        setEnrollments(paidEnrolls);
        setOrders(ords);
        setCertificates(certs);
        setSubmissions(subs);

        const activeCourseIds = paidEnrolls.map((e) => e.courseId);
        if (activeCourseIds.length > 0) {
          const assigns = await getAssignmentsForCourses(activeCourseIds);
          if (active) setAssignments(assigns);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [firebaseUser]);

  const handleResendVerification = async () => {
    try {
      await resendVerificationEmail();
      setVerifyNotice('Verification email dispatched. Check your inbox, then click Refresh Status.');
    } catch (err) {
      setVerifyNotice(err instanceof Error ? err.message : 'Unable to send verification email.');
    }
  };

  const completedCourses = enrollments.filter(
    (e) => e.progress >= 100 || e.enrollmentStatus === 'completed'
  ).length;
  const avgProgress =
    enrollments.length > 0
      ? Math.round(enrollments.reduce((sum, e) => sum + (e.progress || 0), 0) / enrollments.length)
      : 0;
  const submittedIds = new Set(submissions.map((s) => s.assignmentId));
  const pendingAssessments = assignments.filter((a) => !submittedIds.has(a.assignmentId));

  return (
    <StudentShell title="Student Overview">
      <div className="space-y-6">
        {firebaseUser && !firebaseUser.emailVerified && (
          <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <MailCheck className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-semibold text-amber-950 dark:text-amber-200">
                  Verify your email address
                </p>
                <p className="text-amber-800 dark:text-amber-300 text-xs mt-0.5">
                  Confirm {firebaseUser.email} to secure your certificates and billing receipts.
                </p>
                {verifyNotice && (
                  <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300 mt-1">
                    {verifyNotice}
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleResendVerification}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 text-white hover:bg-amber-700"
              >
                Resend Email
              </button>
              <button
                type="button"
                onClick={refreshProfile}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200"
              >
                Refresh Status
              </button>
            </div>
          </div>
        )}

        {/* Welcome Header */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <Link to="/student/profile" title="View or update profile picture" className="shrink-0">
              {profile?.photoURL || firebaseUser?.photoURL ? (
                <img
                  src={profile?.photoURL || firebaseUser?.photoURL || ''}
                  alt={profile?.fullName || firebaseUser?.displayName || 'Learner'}
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 rounded-full object-cover border-2 border-slate-200 dark:border-slate-700"
                />
              ) : (
                <div className="w-14 h-14 rounded-full bg-[#0B1F3A] text-white flex items-center justify-center text-base font-bold border-2 border-slate-200 dark:border-slate-700">
                  {(profile?.fullName || firebaseUser?.email || 'U').slice(0, 2).toUpperCase()}
                </div>
              )}
            </Link>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-blue-400">
                Welcome back
              </p>
              <h2 className="text-2xl font-bold text-[#0B1F3A] dark:text-white font-display mt-0.5 truncate">
                {profile?.fullName || firebaseUser?.displayName || 'Learner'}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                Continue your structured modules, practice mock tests, and track verified credentials.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0 self-start md:self-auto">
            <Link
              to="/student/profile"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#1D4ED8] transition-colors"
            >
              Profile Photo
            </Link>
            <Link
              to="/courses"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] transition-colors"
            >
              Explore Catalog
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs font-medium">
              <span>Enrolled Courses</span>
              <BookOpen className="w-4 h-4 text-[#1D4ED8]" />
            </div>
            <p className="text-2xl font-bold text-[#0B1F3A] dark:text-white mt-2 tabular-nums">
              {loading ? '—' : formatCompactNumber(enrollments.length)}
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-medium">
              <span>Completed Courses</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-bold text-[#0B1F3A] dark:text-white mt-2 tabular-nums">
              {loading ? '—' : formatCompactNumber(completedCourses)}
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-medium">
              <span>Overall Progress</span>
              <Clock className="w-4 h-4 text-amber-500" />
            </div>
            <p className="text-2xl font-bold text-[#0B1F3A] dark:text-white mt-2 tabular-nums">
              {loading ? '—' : `${avgProgress}%`}
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-medium">
              <span>Certificates Earned</span>
              <Award className="w-4 h-4 text-amber-500" />
            </div>
            <p className="text-2xl font-bold text-[#0B1F3A] dark:text-white mt-2 tabular-nums">
              {loading ? '—' : formatCompactNumber(certificates.filter((c) => c.status === 'issued').length)}
            </p>
          </div>
        </div>

        {/* Active Learning & Pending Assessments */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white font-display">
                Continue Learning
              </h3>
              <Link
                to="/student/my-courses"
                className="text-xs font-semibold text-[#1D4ED8] hover:underline"
              >
                View All
              </Link>
            </div>

            {loading ? (
              <div className="h-32 flex items-center justify-center text-sm text-slate-500">
                Loading courses...
              </div>
            ) : enrollments.length === 0 ? (
              <div className="text-center py-8 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg space-y-3">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  You have not enrolled in any course yet.
                </p>
                <Link
                  to="/courses"
                  className="inline-flex px-4 py-2 rounded-lg text-xs font-semibold bg-[#1D4ED8] text-white"
                >
                  Browse Courses
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {enrollments.slice(0, 4).map((enr) => (
                  <div
                    key={enr.enrollmentId}
                    className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0 flex-1 space-y-2">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {enr.courseTitle || enr.courseId}
                      </p>
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-[#1D4ED8] rounded-full transition-all"
                            style={{ width: `${enr.progress || 0}%` }}
                          />
                        </div>
                        <span className="text-xs font-mono font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                          {enr.progress || 0}%
                        </span>
                      </div>
                    </div>
                    <Link
                      to={`/student/learning/${enr.courseId}`}
                      className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] transition-colors shrink-0 text-center"
                    >
                      Resume
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-6">
            {/* Pending Assignments */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 dark:text-white font-display flex items-center gap-2">
                  <ClipboardList className="w-4 h-4 text-[#1D4ED8]" />
                  Upcoming Tasks
                </h3>
                <Link
                  to="/student/assignments"
                  className="text-xs font-semibold text-[#1D4ED8] hover:underline"
                >
                  Open
                </Link>
              </div>
              {pendingAssessments.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No pending assignments or mock tests.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {pendingAssessments.slice(0, 4).map((task) => (
                    <li
                      key={task.assignmentId}
                      className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800"
                    >
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {task.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {task.type === 'mock_test' ? 'Mock Test' : 'Assignment'} · {task.totalMarks} Marks
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Recent Orders */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 dark:text-white font-display flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-[#1D4ED8]" />
                  Recent Orders
                </h3>
                <Link
                  to="/student/my-orders"
                  className="text-xs font-semibold text-[#1D4ED8] hover:underline"
                >
                  History
                </Link>
              </div>
              {orders.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">No orders placed yet.</p>
              ) : (
                <ul className="space-y-2.5">
                  {orders.slice(0, 3).map((ord) => (
                    <li
                      key={ord.orderId}
                      className="flex items-center justify-between text-xs border-b border-slate-100 dark:border-slate-800 pb-2 last:border-none last:pb-0"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="font-mono font-medium text-slate-800 dark:text-slate-200 truncate">
                          {ord.orderId}
                        </p>
                        <p className="text-[11px] text-slate-500 capitalize">
                          {ord.paymentStatus}
                        </p>
                      </div>
                      <span className="font-semibold tabular-nums text-slate-900 dark:text-white">
                        {formatINR(ord.totalAmount)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </StudentShell>
  );
}

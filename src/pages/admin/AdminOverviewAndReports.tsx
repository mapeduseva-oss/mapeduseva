import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BookOpen,
  CreditCard,
  Download,
  GraduationCap,
  IndianRupee,
  RefreshCw,
  Save,
  UserCheck,
  Users,
} from 'lucide-react';
import { AdminShell } from '../../components/AdminShell';
import { formatCompactNumber } from '../../utils/numberFormat';
import {
  getAllCourses,
  getAllEnrollments,
  getAllInstructors,
  getAllOrders,
  getAllPayments,
  getAllUsers,
  getPublicStats,
  syncPublicStats,
} from '../../services/firestoreService';
import { formatINR } from '../../services/paymentService';
import type { Course, Enrollment, Instructor, Order, Payment, UserProfile } from '../../types/academy';

function toJsDate(ts: any): Date | null {
  if (!ts) return null;
  if (typeof ts.toDate === 'function') return ts.toDate();
  const d = new Date(ts);
  return isNaN(d.getTime()) ? null : d;
}

export function AdminOverviewPage() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncingStats, setSyncingStats] = useState(false);
  const [statCourses, setStatCourses] = useState(0);
  const [statStudents, setStatStudents] = useState(0);
  const [statInstructors, setStatInstructors] = useState(0);
  const [statEnrollments, setStatEnrollments] = useState(0);
  const [statsMsg, setStatsMsg] = useState<string | null>(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [u, inst, crs, ords, pays, enrs, pubStats] = await Promise.all([
        getAllUsers(),
        getAllInstructors(),
        getAllCourses(),
        getAllOrders(),
        getAllPayments(),
        getAllEnrollments(),
        getPublicStats().catch(() => null),
      ]);
      setUsers(u);
      setInstructors(inst);
      setCourses(crs);
      setOrders(ords);
      setPayments(pays);
      setEnrollments(enrs);

      const liveCrs = crs.filter((c) => c.published).length;
      const liveStu = u.filter((usr) => usr.role === 'student').length;
      const liveInst = inst.filter((i) => i.status === 'active').length;
      const liveEnr = enrs.filter((e) => e.enrollmentStatus !== 'suspended').length;

      setStatCourses(pubStats ? pubStats.totalCourses : liveCrs);
      setStatStudents(pubStats ? pubStats.registeredStudents : liveStu);
      setStatInstructors(pubStats ? pubStats.expertInstructors : liveInst);
      setStatEnrollments(pubStats ? pubStats.successfulEnrollments : liveEnr);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const students = users.filter((u) => u.role === 'student');
  const activeStudents = students.filter((u) => u.status === 'active');
  const publishedCourses = courses.filter((c) => c.published);
  const paidOrders = orders.filter((o) => o.paymentStatus === 'paid');
  const pendingOrders = orders.filter((o) => o.paymentStatus === 'pending');
  const totalRevenue = paidOrders.reduce((s, o) => s + (o.totalAmount || 0), 0);

  const now = new Date();
  const monthlyRevenue = paidOrders
    .filter((o) => {
      const d = toJsDate(o.createdAt);
      return d && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    })
    .reduce((s, o) => s + (o.totalAmount || 0), 0);

  const completedEnrollments = enrollments.filter(
    (e) => e.progress >= 100 || e.enrollmentStatus === 'completed'
  ).length;

  const monthlyChartData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const buckets: Record<string, { month: string; revenue: number; enrollments: number }> = {};
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      buckets[key] = { month: months[d.getMonth()], revenue: 0, enrollments: 0 };
    }
    paidOrders.forEach((o) => {
      const d = toJsDate(o.createdAt);
      if (!d) return;
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      if (buckets[key]) buckets[key].revenue += o.totalAmount || 0;
    });
    enrollments.forEach((e) => {
      const d = toJsDate(e.enrolledAt);
      if (!d) return;
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      if (buckets[key]) buckets[key].enrollments += 1;
    });
    return Object.values(buckets);
  }, [paidOrders, enrollments]);

  const paymentBreakdown = useMemo(() => {
    const counts = { paid: 0, pending: 0, failed: 0, refunded: 0 };
    payments.forEach((p) => {
      counts[p.status] = (counts[p.status] || 0) + 1;
    });
    return [
      { name: 'Paid', value: counts.paid, color: '#059669' },
      { name: 'Pending', value: counts.pending, color: '#D97706' },
      { name: 'Failed', value: counts.failed, color: '#DC2626' },
      { name: 'Refunded', value: counts.refunded, color: '#64748B' },
    ].filter((x) => x.value > 0);
  }, [payments]);

  const handleSaveCustomStats = async (e: React.FormEvent) => {
    e.preventDefault();
    setSyncingStats(true);
    setStatsMsg(null);
    try {
      const next = {
        totalCourses: Math.max(0, Math.floor(Number(statCourses) || 0)),
        registeredStudents: Math.max(0, Math.floor(Number(statStudents) || 0)),
        expertInstructors: Math.max(0, Math.floor(Number(statInstructors) || 0)),
        successfulEnrollments: Math.max(0, Math.floor(Number(statEnrollments) || 0)),
      };
      await syncPublicStats(next);
      setStatCourses(next.totalCourses);
      setStatStudents(next.registeredStudents);
      setStatInstructors(next.expertInstructors);
      setStatEnrollments(next.successfulEnrollments);
      setStatsMsg('Homepage impact counters updated.');
    } finally {
      setSyncingStats(false);
    }
  };

  const handleSyncPublicStats = async () => {
    setSyncingStats(true);
    setStatsMsg(null);
    try {
      const liveCounts = {
        totalCourses: publishedCourses.length,
        registeredStudents: students.length,
        expertInstructors: instructors.filter((i) => i.status === 'active').length,
        successfulEnrollments: enrollments.filter((e) => e.enrollmentStatus !== 'suspended').length,
      };
      await syncPublicStats(liveCounts);
      setStatCourses(liveCounts.totalCourses);
      setStatStudents(liveCounts.registeredStudents);
      setStatInstructors(liveCounts.expertInstructors);
      setStatEnrollments(liveCounts.successfulEnrollments);
      setStatsMsg('Homepage counters reset to live database counts.');
    } finally {
      setSyncingStats(false);
    }
  };

  return (
    <AdminShell title="Admin Dashboard Overview">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#0B1F3A] dark:text-white font-display">
              Live Academy Operations
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Real-time figures computed directly from Firestore collections.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSyncPublicStats}
              disabled={syncingStats}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingStats ? 'animate-spin' : ''}`} />
              Sync Live DB Counts
            </button>
            <Link
              to="/admin/cms"
              className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8]"
            >
              Manage CMS &amp; Partners
            </Link>
          </div>
        </div>

        {/* KPI Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Students (Active / Total)</span>
              <Users className="w-4 h-4 text-[#1D4ED8]" />
            </div>
            <p className="text-2xl font-bold text-[#0B1F3A] dark:text-white mt-2 tabular-nums">
              {loading ? '—' : `${formatCompactNumber(activeStudents.length)} / ${formatCompactNumber(students.length)}`}
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Courses (Published / Draft)</span>
              <BookOpen className="w-4 h-4 text-[#1D4ED8]" />
            </div>
            <p className="text-2xl font-bold text-[#0B1F3A] dark:text-white mt-2 tabular-nums">
              {loading ? '—' : `${formatCompactNumber(publishedCourses.length)} / ${formatCompactNumber(courses.length - publishedCourses.length)}`}
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Total Revenue / This Month</span>
              <IndianRupee className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-bold text-[#0B1F3A] dark:text-white mt-2 tabular-nums">
              {loading ? '—' : formatINR(totalRevenue)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
              This month: {formatINR(monthlyRevenue)}
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Enrollments / Completed</span>
              <UserCheck className="w-4 h-4 text-amber-500" />
            </div>
            <p className="text-2xl font-bold text-[#0B1F3A] dark:text-white mt-2 tabular-nums">
              {loading ? '—' : `${formatCompactNumber(enrollments.length)} / ${formatCompactNumber(completedEnrollments)}`}
            </p>
            <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
              Pending orders: {formatCompactNumber(pendingOrders.length)} · Instructors: {formatCompactNumber(instructors.length)}
            </p>
          </div>
        </div>

        {/* Editable Public Homepage Impact Counters */}
        <form
          onSubmit={handleSaveCustomStats}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 text-xs"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white font-display">
                Public Homepage Impact Counters
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Set any custom numbers for the 4 stats shown on the public Homepage hero strip, or reset them to live database counts.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleSyncPublicStats}
                disabled={syncingStats}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncingStats ? 'animate-spin' : ''}`} />
                Reset to Live DB Counts
              </button>
              <button
                type="submit"
                disabled={syncingStats}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF] disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                Save Counters
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Total Courses
              </label>
              <input
                type="number"
                min={0}
                required
                value={statCourses}
                onChange={(e) => setStatCourses(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums font-semibold"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Registered Students
              </label>
              <input
                type="number"
                min={0}
                required
                value={statStudents}
                onChange={(e) => setStatStudents(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums font-semibold"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Expert Instructors
              </label>
              <input
                type="number"
                min={0}
                required
                value={statInstructors}
                onChange={(e) => setStatInstructors(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums font-semibold"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Successful Enrollments
              </label>
              <input
                type="number"
                min={0}
                required
                value={statEnrollments}
                onChange={(e) => setStatEnrollments(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums font-semibold"
              />
            </div>
          </div>

          {statsMsg && <p className="text-emerald-600 font-semibold">{statsMsg}</p>}
        </form>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white font-display">
              Monthly Revenue &amp; Enrollment Activity (Last 6 Months)
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="revenue" name="Revenue (INR)" fill="#0B1F3A" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white font-display">
              Payment Status Breakdown
            </h3>
            {paymentBreakdown.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-xs text-slate-500">
                No payment records yet.
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={paymentBreakdown}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                    >
                      {paymentBreakdown.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* Recent Students & Recent Transactions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white font-display flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-[#1D4ED8]" />
                Recent Student Registrations
              </h3>
              <Link to="/admin/students" className="text-xs font-semibold text-[#1D4ED8]">
                Manage All
              </Link>
            </div>
            {students.length === 0 ? (
              <p className="text-xs text-slate-500">No students registered yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {students.slice(0, 5).map((st) => (
                  <div key={st.uid} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 dark:text-white truncate">
                        {st.fullName}
                      </p>
                      <p className="text-slate-500 truncate">{st.email}</p>
                    </div>
                    <span className="capitalize font-medium text-emerald-600">{st.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white font-display flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#1D4ED8]" />
                Recent Course Transactions
              </h3>
              <Link to="/admin/orders" className="text-xs font-semibold text-[#1D4ED8]">
                View Orders
              </Link>
            </div>
            {orders.length === 0 ? (
              <p className="text-xs text-slate-500">No orders recorded yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {orders.slice(0, 5).map((o) => (
                  <div key={o.orderId} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 dark:text-white truncate">
                        {o.studentName}
                      </p>
                      <p className="font-mono text-slate-500 truncate">{o.orderId}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-bold tabular-nums">{formatINR(o.totalAmount)}</p>
                      <p className="capitalize text-[11px] text-slate-500">{o.paymentStatus}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

export function AdminReportsPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  useEffect(() => {
    Promise.all([getAllOrders(), getAllCourses(), getAllEnrollments(), getAllInstructors()]).then(
      ([o, c, e, i]) => {
        setOrders(o);
        setCourses(c);
        setEnrollments(e);
        setInstructors(i);
      }
    );
  }, []);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const d = toJsDate(o.createdAt);
      if (!d) return true;
      if (fromDate && d < new Date(fromDate)) return false;
      if (toDate && d > new Date(`${toDate}T23:59:59`)) return false;
      return true;
    });
  }, [orders, fromDate, toDate]);

  const coursePerformance = useMemo(() => {
    const revMap: Record<string, number> = {};
    const salesMap: Record<string, number> = {};
    filteredOrders
      .filter((o) => o.paymentStatus === 'paid')
      .forEach((o) => {
        o.items.forEach((item) => {
          salesMap[item.courseId] = (salesMap[item.courseId] || 0) + 1;
          revMap[item.courseId] = (revMap[item.courseId] || 0) + (item.discountedPrice || 0);
        });
      });

    return courses.map((c) => ({
      courseId: c.courseId,
      title: c.title,
      instructor: c.instructorName || '—',
      sales: salesMap[c.courseId] || 0,
      enrollments: enrollments.filter((e) => e.courseId === c.courseId).length,
      revenue: revMap[c.courseId] || 0,
    }));
  }, [courses, filteredOrders, enrollments]);

  const exportCsv = () => {
    const header = 'Course Title,Instructor,Paid Sales,Total Enrollments,Revenue INR\n';
    const rows = coursePerformance
      .map(
        (r) =>
          `"${(r.title || '').replace(/"/g, '""')}","${(r.instructor || '').replace(/"/g, '""')}",${r.sales},${r.enrollments},${r.revenue}`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'professionals-academy-course-report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminShell title="Analytics &amp; Revenue Reports">
      <div className="space-y-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">From Date</label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">To Date</label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8]"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV Report
          </button>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Course Sales &amp; Instructor Performance ({instructors.length} Instructors)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70">
                <tr>
                  <th className="py-3 px-4 font-semibold">Course</th>
                  <th className="py-3 px-4 font-semibold">Instructor</th>
                  <th className="py-3 px-4 font-semibold text-right">Paid Sales</th>
                  <th className="py-3 px-4 font-semibold text-right">Enrollments</th>
                  <th className="py-3 px-4 font-semibold text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {coursePerformance.map((row) => (
                  <tr key={row.courseId}>
                    <td className="py-3 px-4 font-medium">{row.title}</td>
                    <td className="py-3 px-4 text-slate-500">{row.instructor}</td>
                    <td className="py-3 px-4 text-right tabular-nums">{formatCompactNumber(row.sales)}</td>
                    <td className="py-3 px-4 text-right tabular-nums">{formatCompactNumber(row.enrollments)}</td>
                    <td className="py-3 px-4 text-right font-semibold tabular-nums">
                      {formatINR(row.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

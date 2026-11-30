import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Download, Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import { AdminShell } from '../../components/AdminShell';
import { useAuth } from '../../contexts/AuthContext';
import {
  adminCreateOrActivateEnrollment,
  deleteCoupon,
  getAllCoupons,
  getAllCourses,
  getAllEnrollments,
  getAllOrders,
  getAllPayments,
  getAllUsers,
  makeId,
  updateOrderAndApproveEnrollments,
  upsertCoupon,
  writeAuditLog,
} from '../../services/firestoreService';
import { formatINR } from '../../services/paymentService';
import type {
  Coupon,
  Course,
  Enrollment,
  Order,
  Payment,
  UserProfile,
} from '../../types/academy';

export function AdminEnrollmentsPage() {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [studentId, setStudentId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<'free' | 'paid'>('paid');

  const load = async () => {
    const [e, u, c] = await Promise.all([getAllEnrollments(), getAllUsers(), getAllCourses()]);
    setEnrollments(e);
    setUsers(u);
    setCourses(c);
  };

  useEffect(() => {
    load();
  }, []);

  const handleManualGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    const user = users.find((u) => u.uid === studentId);
    const course = courses.find((c) => c.courseId === courseId);
    if (!user || !course) return;
    await adminCreateOrActivateEnrollment({
      studentId: user.uid,
      studentName: user.fullName,
      courseId: course.courseId,
      courseTitle: course.title,
      orderId: `manual_${Date.now()}`,
      paymentStatus,
    });
    setStudentId('');
    setCourseId('');
    await load();
  };

  return (
    <AdminShell title="Manage Enrollments">
      <div className="space-y-6">
        <form
          onSubmit={handleManualGrant}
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
              <option value="">Select user...</option>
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
          <div>
            <label className="block font-semibold mb-1">Grant Type</label>
            <select
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value as 'free' | 'paid')}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="paid">Paid / Verified</option>
              <option value="free">Complimentary / Free</option>
            </select>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg font-semibold bg-[#0B1F3A] text-white"
          >
            <Plus className="w-3.5 h-3.5" />
            Enroll Student
          </button>
        </form>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70">
                <tr>
                  <th className="py-3 px-4 font-semibold">Student</th>
                  <th className="py-3 px-4 font-semibold">Course</th>
                  <th className="py-3 px-4 font-semibold">Progress</th>
                  <th className="py-3 px-4 font-semibold">Payment</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {enrollments.map((enr) => (
                  <tr key={enr.enrollmentId}>
                    <td className="py-3 px-4 font-semibold">{enr.studentName || enr.studentId}</td>
                    <td className="py-3 px-4">{enr.courseTitle || enr.courseId}</td>
                    <td className="py-3 px-4 font-mono tabular-nums">{enr.progress}%</td>
                    <td className="py-3 px-4 capitalize">{enr.paymentStatus}</td>
                    <td className="py-3 px-4 capitalize">{enr.enrollmentStatus}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          await adminCreateOrActivateEnrollment({
                            studentId: enr.studentId,
                            studentName: enr.studentName || 'Student',
                            courseId: enr.courseId,
                            courseTitle: enr.courseTitle || enr.courseId,
                            orderId: enr.orderId,
                            paymentStatus:
                              enr.enrollmentStatus === 'suspended' ? 'paid' : 'refunded',
                          });
                          await load();
                        }}
                        className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 font-semibold"
                      >
                        {enr.enrollmentStatus === 'suspended' ? 'Activate' : 'Suspend'}
                      </button>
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

export function AdminOrdersAndPaymentsPage({ mode }: { mode: 'orders' | 'payments' }) {
  const { firebaseUser } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [statusFilter, setStatusFilter] = useState('all');

  const load = async () => {
    const [o, p] = await Promise.all([getAllOrders(), getAllPayments()]);
    setOrders(o);
    setPayments(p);
  };

  useEffect(() => {
    load();
  }, []);

  const handleStatusChange = async (
    order: Order,
    paymentStatus: Order['paymentStatus'],
    orderStatus: Order['orderStatus']
  ) => {
    await updateOrderAndApproveEnrollments(order, paymentStatus, orderStatus);
    if (firebaseUser) {
      await writeAuditLog({
        adminId: firebaseUser.uid,
        adminEmail: firebaseUser.email || '',
        action: `Order ${paymentStatus.toUpperCase()}`,
        resourceType: 'order',
        resourceId: order.orderId,
        details: `${order.studentEmail} (${formatINR(order.totalAmount)})`,
      });
    }
    await load();
  };

  const exportCsv = () => {
    const header = 'Order ID,Student,Email,Total INR,Payment Status,Order Status\n';
    const body = orders
      .map(
        (o) =>
          `${o.orderId},"${o.studentName}","${o.studentEmail}",${o.totalAmount},${o.paymentStatus},${o.orderStatus}`
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'orders-payments.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredOrders =
    statusFilter === 'all' ? orders : orders.filter((o) => o.paymentStatus === statusFilter);
  const filteredPayments =
    statusFilter === 'all' ? payments : payments.filter((p) => p.status === statusFilter);

  return (
    <AdminShell title={mode === 'orders' ? 'Orders & Enrollments' : 'Payment Transactions'}>
      <div className="space-y-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
          >
            <option value="all">All Statuses</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending Verification</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>

          <div className="flex items-center gap-2">
            <Link
              to="/admin/payment-gateways"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 text-[#0B1F3A] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#1D4ED8]" />
              Configure Gateways
            </Link>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        {mode === 'orders' ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Order</th>
                    <th className="py-3 px-4 font-semibold">Student</th>
                    <th className="py-3 px-4 font-semibold">Courses</th>
                    <th className="py-3 px-4 font-semibold">Amount</th>
                    <th className="py-3 px-4 font-semibold">Payment</th>
                    <th className="py-3 px-4 font-semibold text-right">Admin Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredOrders.map((o) => (
                    <tr key={o.orderId}>
                      <td className="py-3 px-4 font-mono">{o.orderId}</td>
                      <td className="py-3 px-4">
                        <p className="font-semibold">{o.studentName}</p>
                        <p className="text-slate-500">{o.studentEmail}</p>
                      </td>
                      <td className="py-3 px-4">{o.items.map((i) => i.title).join(', ')}</td>
                      <td className="py-3 px-4 font-bold tabular-nums">{formatINR(o.totalAmount)}</td>
                      <td className="py-3 px-4 capitalize font-semibold">{o.paymentStatus}</td>
                      <td className="py-3 px-4 text-right space-x-2">
                        {o.paymentStatus === 'pending' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(o, 'paid', 'completed')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Approve &amp; Enroll
                          </button>
                        )}
                        {o.paymentStatus === 'paid' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(o, 'refunded', 'refunded')}
                            className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 font-semibold"
                          >
                            Mark Refunded
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Payment ID</th>
                    <th className="py-3 px-4 font-semibold">Order ID</th>
                    <th className="py-3 px-4 font-semibold">Student</th>
                    <th className="py-3 px-4 font-semibold">Gateway</th>
                    <th className="py-3 px-4 font-semibold">Reference</th>
                    <th className="py-3 px-4 font-semibold">Amount</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredPayments.map((p) => (
                    <tr key={p.paymentId}>
                      <td className="py-3 px-4 font-mono">{p.paymentId}</td>
                      <td className="py-3 px-4 font-mono">{p.orderId}</td>
                      <td className="py-3 px-4">{p.studentName || p.studentId}</td>
                      <td className="py-3 px-4">
                        <p className="capitalize font-semibold">{(p.gateway || 'razorpay').replace(/_/g, ' ')}</p>
                        {p.paymentMethod && (
                          <p className="text-[11px] text-slate-500">{p.paymentMethod}</p>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500">
                        {p.gatewayTransactionId || p.gatewayOrderId || '—'}
                      </td>
                      <td className="py-3 px-4 font-semibold tabular-nums">{formatINR(p.amount)}</td>
                      <td className="py-3 px-4 capitalize font-semibold">{p.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}

export function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState(15);
  const [minPurchaseAmount, setMinPurchaseAmount] = useState(500);
  const [usageLimit, setUsageLimit] = useState(100);
  const [expiryDate, setExpiryDate] = useState('');

  const load = async () => setCoupons(await getAllCoupons());
  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const couponId = makeId('cpn');
    await upsertCoupon(
      {
        couponId,
        code: code.trim().toUpperCase(),
        discountType,
        discountValue: Number(discountValue),
        minPurchaseAmount: Number(minPurchaseAmount),
        usageLimit: Number(usageLimit),
        usedCount: 0,
        expiryDate,
        status: 'active',
      },
      true
    );
    setCode('');
    await load();
  };

  return (
    <AdminShell title="Discount Coupons">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleSave}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 h-fit text-xs"
        >
          <h3 className="text-sm font-bold font-display">Create Promo Coupon</h3>
          <div>
            <label className="block font-semibold mb-1">Coupon Code</label>
            <input
              required
              minLength={3}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="ACADEMY20"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono uppercase"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Type</label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as 'percentage' | 'fixed')}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Flat INR</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Value</label>
              <input
                type="number"
                min={1}
                value={discountValue}
                onChange={(e) => setDiscountValue(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Min Cart (INR)</label>
              <input
                type="number"
                min={0}
                value={minPurchaseAmount}
                onChange={(e) => setMinPurchaseAmount(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Usage Limit</label>
              <input
                type="number"
                min={1}
                value={usageLimit}
                onChange={(e) => setUsageLimit(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Expiry Date (optional)</label>
            <input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <button type="submit" className="w-full py-2 rounded-lg font-semibold bg-[#0B1F3A] text-white">
            Create Coupon
          </button>
        </form>

        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70">
              <tr>
                <th className="py-3 px-4 font-semibold">Code</th>
                <th className="py-3 px-4 font-semibold">Discount</th>
                <th className="py-3 px-4 font-semibold">Min Purchase</th>
                <th className="py-3 px-4 font-semibold">Usage</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {coupons.map((cpn) => (
                <tr key={cpn.couponId}>
                  <td className="py-3 px-4 font-mono font-bold">{cpn.code}</td>
                  <td className="py-3 px-4 tabular-nums">
                    {cpn.discountType === 'percentage'
                      ? `${cpn.discountValue}%`
                      : formatINR(cpn.discountValue)}
                  </td>
                  <td className="py-3 px-4 tabular-nums">{formatINR(cpn.minPurchaseAmount)}</td>
                  <td className="py-3 px-4 tabular-nums">
                    {cpn.usedCount}/{cpn.usageLimit}
                  </td>
                  <td className="py-3 px-4 capitalize">{cpn.status}</td>
                  <td className="py-3 px-4 text-right space-x-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await upsertCoupon(
                          {
                            ...cpn,
                            status: cpn.status === 'active' ? 'inactive' : 'active',
                          },
                          false
                        );
                        await load();
                      }}
                      className="text-[#1D4ED8] font-semibold"
                    >
                      Toggle
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteCoupon(cpn.couponId);
                        await load();
                      }}
                      className="text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5 inline" />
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

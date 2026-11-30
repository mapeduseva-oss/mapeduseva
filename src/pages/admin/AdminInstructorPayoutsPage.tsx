import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  IndianRupee,
  Percent,
  Plus,
  Search,
  Send,
  Settings2,
  X,
  XCircle,
} from 'lucide-react';
import { AdminShell } from '../../components/AdminShell';
import { useAuth } from '../../contexts/AuthContext';
import {
  createInstructorPayout,
  getAllBundles,
  getAllCourses,
  getAllInstructorPayouts,
  getAllInstructors,
  getAllOrders,
  makeId,
  sendNotification,
  updateInstructorPayoutStatus,
  upsertInstructor,
  writeAuditLog,
} from '../../services/firestoreService';
import { formatINR } from '../../services/paymentService';
import {
  computeInstructorEarningsLedger,
  InstructorEarningsSummary,
  resolveDefaultAccountDetails,
} from '../../services/payoutService';
import type {
  Course,
  CourseBundle,
  Instructor,
  InstructorPayout,
  Order,
  PayoutStatus,
} from '../../types/academy';

const METHOD_LABELS: Record<InstructorPayout['paymentMethod'], string> = {
  upi: 'UPI Transfer',
  bank_transfer: 'Bank Transfer (IMPS/RTGS)',
  neft_imps: 'NEFT / IMPS',
  cheque: 'Cheque / DD',
};

function formatDate(ts: any): string {
  if (!ts) return '—';
  const date = typeof ts?.toDate === 'function' ? ts.toDate() : new Date(ts);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function PayoutStatusBadge({ status }: { status: PayoutStatus }) {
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

export function AdminInstructorPayoutsPage() {
  const { firebaseUser } = useAuth();
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [bundles, setBundles] = useState<CourseBundle[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [payouts, setPayouts] = useState<InstructorPayout[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<'requests' | 'ledger'>('requests');
  const [statusFilter, setStatusFilter] = useState<'all' | PayoutStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Request / Record Payout Modal
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [selectedInstructorId, setSelectedInstructorId] = useState('');
  const [requestAmount, setRequestAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<InstructorPayout['paymentMethod']>('upi');
  const [accountDetails, setAccountDetails] = useState('');
  const [requestNotes, setRequestNotes] = useState('');
  const [allowAdvance, setAllowAdvance] = useState(false);
  const [settleNow, setSettleNow] = useState(false);
  const [immediateRef, setImmediateRef] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Review / Settle Payout Modal
  const [reviewTarget, setReviewTarget] = useState<{
    payout: InstructorPayout;
    action: 'paid' | 'rejected';
  } | null>(null);
  const [reviewTxRef, setReviewTxRef] = useState('');
  const [reviewRemarks, setReviewRemarks] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSaving, setReviewSaving] = useState(false);

  // Edit Commission / Payout Profile Modal
  const [configTarget, setConfigTarget] = useState<Instructor | null>(null);
  const [configRate, setConfigRate] = useState(70);
  const [configAccountName, setConfigAccountName] = useState('');
  const [configUpiId, setConfigUpiId] = useState('');
  const [configBankDetails, setConfigBankDetails] = useState('');
  const [configSaving, setConfigSaving] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [insts, crs, bnds, ords, pyts] = await Promise.all([
        getAllInstructors(),
        getAllCourses(),
        getAllBundles().catch(() => []),
        getAllOrders(),
        getAllInstructorPayouts().catch(() => []),
      ]);
      setInstructors(insts);
      setCourses(crs);
      setBundles(bnds);
      setOrders(ords);
      setPayouts(pyts);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const ledger = useMemo(
    () =>
      computeInstructorEarningsLedger({
        instructors,
        courses,
        bundles,
        orders,
        payouts,
      }),
    [instructors, courses, bundles, orders, payouts]
  );

  const totals = useMemo(() => {
    const totalEarned = ledger.reduce((s, r) => s + r.totalEarned, 0);
    const availableBalance = ledger.reduce((s, r) => s + r.availableBalance, 0);
    const pendingRequests = payouts.filter(
      (p) => p.status === 'requested' || p.status === 'approved'
    );
    const paidPayouts = payouts.filter((p) => p.status === 'paid');
    return {
      totalEarned,
      availableBalance,
      pendingAmount: pendingRequests.reduce((s, p) => s + p.amount, 0),
      pendingCount: pendingRequests.length,
      paidAmount: paidPayouts.reduce((s, p) => s + p.amount, 0),
      paidCount: paidPayouts.length,
    };
  }, [ledger, payouts]);

  const filteredPayouts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return payouts.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.instructorName.toLowerCase().includes(q) ||
        p.payoutId.toLowerCase().includes(q) ||
        (p.transactionRef || '').toLowerCase().includes(q) ||
        p.accountDetails.toLowerCase().includes(q)
      );
    });
  }, [payouts, statusFilter, searchQuery]);

  const filteredLedger = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ledger;
    return ledger.filter(
      (row) =>
        row.instructor.name.toLowerCase().includes(q) ||
        (row.instructor.specialization || '').toLowerCase().includes(q)
    );
  }, [ledger, searchQuery]);

  const selectedLedgerRow: InstructorEarningsSummary | undefined = useMemo(
    () => ledger.find((r) => r.instructor.instructorId === selectedInstructorId),
    [ledger, selectedInstructorId]
  );

  const openRequestModalFor = (instId?: string) => {
    const targetRow =
      ledger.find((r) => r.instructor.instructorId === instId) ||
      ledger.find((r) => r.availableBalance > 0) ||
      ledger[0];

    if (targetRow) {
      const def = resolveDefaultAccountDetails(targetRow.instructor);
      setSelectedInstructorId(targetRow.instructor.instructorId);
      setRequestAmount(targetRow.availableBalance > 0 ? targetRow.availableBalance : 0);
      setPaymentMethod(def.method);
      setAccountDetails(def.details);
    } else {
      setSelectedInstructorId('');
      setRequestAmount(0);
      setPaymentMethod('upi');
      setAccountDetails('');
    }
    setRequestNotes('');
    setAllowAdvance(false);
    setSettleNow(false);
    setImmediateRef('');
    setFormError(null);
    setShowRequestModal(true);
  };

  const handleSelectInstructorInModal = (instId: string) => {
    setSelectedInstructorId(instId);
    const row = ledger.find((r) => r.instructor.instructorId === instId);
    if (row) {
      const def = resolveDefaultAccountDetails(row.instructor);
      setRequestAmount(row.availableBalance > 0 ? row.availableBalance : 0);
      setPaymentMethod(def.method);
      setAccountDetails(def.details);
    }
  };

  const handleCreatePayout = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!firebaseUser) return;
    if (!selectedLedgerRow) {
      setFormError('Please select an instructor.');
      return;
    }
    if (!Number.isFinite(requestAmount) || requestAmount <= 0) {
      setFormError('Payout amount must be greater than ₹0.');
      return;
    }
    if (!allowAdvance && requestAmount > selectedLedgerRow.availableBalance) {
      setFormError(
        `Amount exceeds available commission balance (${formatINR(
          selectedLedgerRow.availableBalance
        )}). Enable Manual / Advance Payout if recording an advance.`
      );
      return;
    }
    if (accountDetails.trim().length < 2) {
      setFormError('Please provide payout destination account or UPI details.');
      return;
    }
    if (settleNow && immediateRef.trim().length < 2) {
      setFormError('Transaction reference / UTR is required when settling immediately.');
      return;
    }

    setSubmitting(true);
    try {
      const payoutId = makeId('payo');
      const { instructor, grossRevenue, commissionRate } = selectedLedgerRow;

      await createInstructorPayout(
        {
          payoutId,
          instructorId: instructor.instructorId,
          instructorUid: instructor.uid || '',
          instructorName: instructor.name,
          requestedByUid: firebaseUser.uid,
          requestedByRole: 'admin',
          amount: Math.round(requestAmount),
          grossRevenueSnapshot: grossRevenue,
          commissionRateSnapshot: commissionRate,
          paymentMethod,
          accountDetails: accountDetails.trim(),
          notes: requestNotes.trim(),
          status: settleNow ? 'paid' : 'requested',
          transactionRef: settleNow ? immediateRef.trim() : undefined,
        },
        settleNow
      );

      await writeAuditLog({
        adminId: firebaseUser.uid,
        adminEmail: firebaseUser.email || '',
        action: settleNow ? 'Settled Instructor Payout' : 'Created Instructor Payout Request',
        resourceType: 'instructorPayout',
        resourceId: payoutId,
        details: `${instructor.name} · ${formatINR(Math.round(requestAmount))}`,
      });

      if (instructor.uid) {
        await sendNotification({
          notificationId: makeId('ntf'),
          userId: instructor.uid,
          title: settleNow ? 'Instructor Payout Settled' : 'Payout Request Logged',
          message: settleNow
            ? `A payout of ${formatINR(Math.round(requestAmount))} has been disbursed (Ref: ${immediateRef.trim()}).`
            : `A payout request of ${formatINR(Math.round(requestAmount))} has been initiated for your account.`,
          type: 'payment',
          read: false,
        }).catch(() => {});
      }

      setShowRequestModal(false);
      await loadAll();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to create payout request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApproveRequest = async (payout: InstructorPayout) => {
    if (!firebaseUser) return;
    await updateInstructorPayoutStatus(payout.payoutId, {
      status: 'approved',
      adminRemarks: 'Approved by Admin for settlement',
    });
    await writeAuditLog({
      adminId: firebaseUser.uid,
      adminEmail: firebaseUser.email || '',
      action: 'Approved Instructor Payout',
      resourceType: 'instructorPayout',
      resourceId: payout.payoutId,
      details: `${payout.instructorName} · ${formatINR(payout.amount)}`,
    });
    if (payout.instructorUid) {
      await sendNotification({
        notificationId: makeId('ntf'),
        userId: payout.instructorUid,
        title: 'Payout Request Approved',
        message: `Your payout request for ${formatINR(payout.amount)} has been approved and queued for transfer.`,
        type: 'payment',
        read: false,
      }).catch(() => {});
    }
    await loadAll();
  };

  const handleConfirmReviewAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget || !firebaseUser) return;
    setReviewError(null);

    if (reviewTarget.action === 'paid' && reviewTxRef.trim().length < 2) {
      setReviewError('Please enter a valid UTR / bank transaction reference.');
      return;
    }
    if (reviewTarget.action === 'rejected' && reviewRemarks.trim().length < 3) {
      setReviewError('Please provide a reason for rejecting this payout request.');
      return;
    }

    setReviewSaving(true);
    try {
      const { payout, action } = reviewTarget;
      await updateInstructorPayoutStatus(payout.payoutId, {
        status: action,
        transactionRef: action === 'paid' ? reviewTxRef.trim() : undefined,
        adminRemarks: reviewRemarks.trim() || undefined,
      });

      await writeAuditLog({
        adminId: firebaseUser.uid,
        adminEmail: firebaseUser.email || '',
        action: action === 'paid' ? 'Paid Instructor Payout' : 'Rejected Instructor Payout',
        resourceType: 'instructorPayout',
        resourceId: payout.payoutId,
        details: `${payout.instructorName} · ${formatINR(payout.amount)}${
          action === 'paid' ? ` · Ref: ${reviewTxRef.trim()}` : ''
        }`,
      });

      if (payout.instructorUid) {
        await sendNotification({
          notificationId: makeId('ntf'),
          userId: payout.instructorUid,
          title: action === 'paid' ? 'Payout Disbursed' : 'Payout Request Rejected',
          message:
            action === 'paid'
              ? `${formatINR(payout.amount)} has been paid via ${METHOD_LABELS[payout.paymentMethod]} (Ref: ${reviewTxRef.trim()}).`
              : `Your payout request for ${formatINR(payout.amount)} was rejected: ${reviewRemarks.trim()}`,
          type: 'payment',
          read: false,
        }).catch(() => {});
      }

      setReviewTarget(null);
      setReviewTxRef('');
      setReviewRemarks('');
      await loadAll();
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Unable to update payout status.');
    } finally {
      setReviewSaving(false);
    }
  };

  const openConfigModal = (inst: Instructor) => {
    setConfigTarget(inst);
    setConfigRate(inst.commissionRate ?? 70);
    setConfigAccountName(inst.payoutAccountName || inst.name);
    setConfigUpiId(inst.payoutUpiId || '');
    setConfigBankDetails(inst.payoutBankDetails || '');
  };

  const handleSaveCommissionConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configTarget || !firebaseUser) return;
    setConfigSaving(true);
    try {
      const { createdAt: _c, updatedAt: _u, ...rest } = configTarget;
      await upsertInstructor(
        {
          ...rest,
          commissionRate: Math.min(100, Math.max(0, Number(configRate))),
          payoutAccountName: configAccountName.trim().slice(0, 120),
          payoutUpiId: configUpiId.trim().slice(0, 120),
          payoutBankDetails: configBankDetails.trim().slice(0, 300),
        },
        false
      );
      await writeAuditLog({
        adminId: firebaseUser.uid,
        adminEmail: firebaseUser.email || '',
        action: 'Updated Instructor Commission Settings',
        resourceType: 'instructor',
        resourceId: configTarget.instructorId,
        details: `${configTarget.name} · Rate: ${configRate}%`,
      });
      setConfigTarget(null);
      await loadAll();
    } finally {
      setConfigSaving(false);
    }
  };

  const exportPayoutsCsv = () => {
    const header =
      'Payout ID,Instructor,Commission Rate %,Gross Revenue INR,Requested Amount INR,Method,Account Details,Status,Transaction Ref,Requested Date\n';
    const body = payouts
      .map(
        (p) =>
          `${p.payoutId},"${p.instructorName}",${p.commissionRateSnapshot},${p.grossRevenueSnapshot},${p.amount},${p.paymentMethod},"${p.accountDetails.replace(/"/g, '""')}",${p.status},"${p.transactionRef || ''}","${formatDate(p.createdAt)}"`
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'instructor-payouts-ledger.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminShell title="Instructor Payouts">
      <div className="space-y-6">
        {/* Top Metrics Strip (Single-Elevation SaaS Style) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Total Instructor Commission Earned</p>
            <p className="text-2xl font-bold text-[#0B1F3A] dark:text-white mt-1.5">
              {formatINR(totals.totalEarned)}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">Available Payable Balance</p>
            <p className="text-2xl font-bold text-[#1D4ED8] dark:text-blue-400 mt-1.5">
              {formatINR(totals.availableBalance)}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              Pending Requests ({totals.pendingCount})
            </p>
            <p className="text-2xl font-bold text-amber-700 dark:text-amber-400 mt-1.5">
              {formatINR(totals.pendingAmount)}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">
              Total Disbursed ({totals.paidCount})
            </p>
            <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 mt-1.5">
              {formatINR(totals.paidAmount)}
            </p>
          </div>
        </div>

        {/* Workspace Controls Bar */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setActiveTab('requests')}
                className={`px-3 py-1.5 rounded-md font-semibold whitespace-nowrap transition-colors ${
                  activeTab === 'requests'
                    ? 'bg-white dark:bg-slate-950 text-[#0B1F3A] dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Payout Requests ({payouts.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('ledger')}
                className={`px-3 py-1.5 rounded-md font-semibold whitespace-nowrap transition-colors ${
                  activeTab === 'ledger'
                    ? 'bg-white dark:bg-slate-950 text-[#0B1F3A] dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Commission Ledger ({instructors.length})
              </button>
            </div>

            {activeTab === 'requests' && (
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | PayoutStatus)}
                aria-label="Filter payout status"
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              >
                <option value="all">All Statuses</option>
                <option value="requested">Requested</option>
                <option value="approved">Approved</option>
                <option value="paid">Paid</option>
                <option value="rejected">Rejected</option>
              </select>
            )}

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search instructor, ID, or UTR..."
                className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={exportPayoutsCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => openRequestModalFor()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] whitespace-nowrap transition-colors"
            >
              <Plus className="w-4 h-4" />
              Request Payout
            </button>
          </div>
        </div>

        {/* Content Views */}
        {loading ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-xs text-slate-500">
            Calculating commission ledger and loading payout requests...
          </div>
        ) : activeTab === 'requests' ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Payout ID &amp; Date</th>
                    <th className="py-3 px-4 font-semibold">Instructor</th>
                    <th className="py-3 px-4 font-semibold">Commission Snapshot</th>
                    <th className="py-3 px-4 font-semibold">Amount</th>
                    <th className="py-3 px-4 font-semibold">Method &amp; Account</th>
                    <th className="py-3 px-4 font-semibold">Status &amp; Ref</th>
                    <th className="py-3 px-4 font-semibold text-right">Workflow Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredPayouts.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-500 space-y-2">
                        <p>No instructor payout requests match the selected view.</p>
                        <button
                          type="button"
                          onClick={() => openRequestModalFor()}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Create First Payout Request
                        </button>
                      </td>
                    </tr>
                  ) : (
                    filteredPayouts.map((p) => (
                      <tr
                        key={p.payoutId}
                        className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <div className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                            {p.payoutId}
                          </div>
                          <div className="text-[11px] text-slate-500 tabular-nums">
                            {formatDate(p.createdAt)} · via {p.requestedByRole}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                          {p.instructorName}
                        </td>
                        <td className="py-3 px-4 tabular-nums text-slate-600 dark:text-slate-300">
                          {p.commissionRateSnapshot}% of {formatINR(p.grossRevenueSnapshot)}
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900 dark:text-white tabular-nums">
                          {formatINR(p.amount)}
                        </td>
                        <td className="py-3 px-4 max-w-xs">
                          <div className="font-medium">{METHOD_LABELS[p.paymentMethod]}</div>
                          <div className="text-[11px] text-slate-500 truncate" title={p.accountDetails}>
                            {p.accountDetails}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <PayoutStatusBadge status={p.status} />
                          {p.transactionRef && (
                            <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                              UTR: {p.transactionRef}
                            </div>
                          )}
                          {p.adminRemarks && (
                            <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                              {p.adminRemarks}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                          {p.status === 'requested' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleApproveRequest(p)}
                                className="px-2.5 py-1.5 rounded-lg bg-[#1D4ED8] text-white font-semibold hover:bg-[#1E40AF]"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setReviewTarget({ payout: p, action: 'paid' });
                                  setReviewTxRef('');
                                  setReviewRemarks('');
                                  setReviewError(null);
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700"
                              >
                                Mark Paid
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setReviewTarget({ payout: p, action: 'rejected' });
                                  setReviewTxRef('');
                                  setReviewRemarks('');
                                  setReviewError(null);
                                }}
                                className="px-2.5 py-1.5 rounded-lg border border-red-200 dark:border-red-900 text-red-600 font-semibold hover:bg-red-50 dark:hover:bg-red-950/30"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {p.status === 'approved' && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setReviewTarget({ payout: p, action: 'paid' });
                                  setReviewTxRef('');
                                  setReviewRemarks('');
                                  setReviewError(null);
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700"
                              >
                                Mark Paid
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setReviewTarget({ payout: p, action: 'rejected' });
                                  setReviewTxRef('');
                                  setReviewRemarks('');
                                  setReviewError(null);
                                }}
                                className="px-2.5 py-1.5 rounded-lg border border-red-200 dark:border-red-900 text-red-600 font-semibold hover:bg-red-50 dark:hover:bg-red-950/30"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {p.status === 'paid' && (
                            <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                              Settled {formatDate(p.paidAt || p.updatedAt)}
                            </span>
                          )}
                          {p.status === 'rejected' && (
                            <span className="text-[11px] font-medium text-slate-400">Closed</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Instructor</th>
                    <th className="py-3 px-4 font-semibold text-right">Courses / Sales</th>
                    <th className="py-3 px-4 font-semibold text-right">Gross Revenue</th>
                    <th className="py-3 px-4 font-semibold text-right">Rate</th>
                    <th className="py-3 px-4 font-semibold text-right">Earned</th>
                    <th className="py-3 px-4 font-semibold text-right">Paid + Hold</th>
                    <th className="py-3 px-4 font-semibold text-right">Available</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                  {filteredLedger.map((row) => (
                    <tr
                      key={row.instructor.instructorId}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {row.instructor.name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {row.instructor.payoutUpiId
                            ? `UPI: ${row.instructor.payoutUpiId}`
                            : row.instructor.payoutBankDetails
                            ? row.instructor.payoutBankDetails
                            : 'No payout account saved'}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {row.coursesCount} courses · {row.paidSalesCount} sales
                      </td>
                      <td className="py-3 px-4 text-right font-medium">
                        {formatINR(row.grossRevenue)}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-[#1D4ED8] dark:text-blue-400">
                        {row.commissionRate}%
                      </td>
                      <td className="py-3 px-4 text-right font-semibold">
                        {formatINR(row.totalEarned)}
                      </td>
                      <td className="py-3 px-4 text-right text-slate-500">
                        {formatINR(row.totalPaid)} / {formatINR(row.pendingHold)}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-emerald-700 dark:text-emerald-400">
                        {formatINR(row.availableBalance)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => openConfigModal(row.instructor)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          <Settings2 className="w-3.5 h-3.5" />
                          Rate
                        </button>
                        <button
                          type="button"
                          onClick={() => openRequestModalFor(row.instructor.instructorId)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0B1F3A] text-white font-semibold hover:bg-[#1D4ED8]"
                        >
                          <Send className="w-3.5 h-3.5" />
                          Request Payout
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Request Payout Modal */}
      {showRequestModal && (
        <div
          onClick={() => setShowRequestModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreatePayout}
            className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xl text-xs"
          >
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0B1F3A] dark:text-white font-display flex items-center gap-2">
                <IndianRupee className="w-4 h-4 text-[#1D4ED8]" />
                Request / Record Instructor Payout
              </h3>
              <button
                type="button"
                onClick={() => setShowRequestModal(false)}
                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block font-semibold mb-1">Select Instructor *</label>
                <select
                  required
                  value={selectedInstructorId}
                  onChange={(e) => handleSelectInstructorInModal(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {ledger.map((row) => (
                    <option key={row.instructor.instructorId} value={row.instructor.instructorId}>
                      {row.instructor.name} — Available: {formatINR(row.availableBalance)} ({row.commissionRate}%)
                    </option>
                  ))}
                </select>
              </div>

              {selectedLedgerRow && (
                <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 tabular-nums">
                  <div>
                    <p className="text-[11px] text-slate-500">Gross Revenue</p>
                    <p className="font-bold">{formatINR(selectedLedgerRow.grossRevenue)}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">
                      Earned ({selectedLedgerRow.commissionRate}%)
                    </p>
                    <p className="font-bold">{formatINR(selectedLedgerRow.totalEarned)}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Available</p>
                    <p className="font-bold text-emerald-700 dark:text-emerald-400">
                      {formatINR(selectedLedgerRow.availableBalance)}
                    </p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-semibold">Payout Amount (INR) *</label>
                    {selectedLedgerRow && selectedLedgerRow.availableBalance > 0 && (
                      <button
                        type="button"
                        onClick={() => setRequestAmount(selectedLedgerRow.availableBalance)}
                        className="text-[11px] font-semibold text-[#1D4ED8] hover:underline"
                      >
                        Use Max
                      </button>
                    )}
                  </div>
                  <input
                    type="number"
                    min={1}
                    required
                    value={requestAmount}
                    onChange={(e) => setRequestAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums font-semibold"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Disbursement Method *</label>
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
                    <option value="cheque">Cheque / DD</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Destination Account / UPI Details *</label>
                <input
                  required
                  minLength={2}
                  maxLength={300}
                  value={accountDetails}
                  onChange={(e) => setAccountDetails(e.target.value)}
                  placeholder="UPI ID or Bank Name / A/C No / IFSC"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Payout Notes (Optional)</label>
                <input
                  maxLength={1000}
                  value={requestNotes}
                  onChange={(e) => setRequestNotes(e.target.value)}
                  placeholder="e.g. Monthly November batch settlement"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowAdvance}
                    onChange={(e) => setAllowAdvance(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Allow manual / advance payout exceeding current order balance
                </label>

                <label className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settleNow}
                    onChange={(e) => setSettleNow(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Mark as Paid immediately with transaction reference
                </label>

                {settleNow && (
                  <input
                    required
                    minLength={2}
                    maxLength={120}
                    value={immediateRef}
                    onChange={(e) => setImmediateRef(e.target.value)}
                    placeholder="Enter UTR / Bank Transfer Reference ID *"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                )}
              </div>

              {formError && <p className="text-red-600 font-semibold">{formError}</p>}
            </div>

            <div className="px-6 py-4 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowRequestModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-lg bg-[#0B1F3A] text-white font-semibold hover:bg-[#1D4ED8] disabled:opacity-50"
              >
                {submitting
                  ? 'Saving...'
                  : settleNow
                  ? 'Confirm & Mark Paid'
                  : 'Submit Payout Request'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Mark Paid / Reject Modal */}
      {reviewTarget && (
        <div
          onClick={() => setReviewTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleConfirmReviewAction}
            className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xl text-xs"
          >
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0B1F3A] dark:text-white font-display">
                {reviewTarget.action === 'paid'
                  ? 'Settle & Mark Payout as Paid'
                  : 'Reject Payout Request'}
              </h3>
              <button type="button" onClick={() => setReviewTarget(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-1">
                <p className="font-bold text-slate-900 dark:text-white">
                  {reviewTarget.payout.instructorName}
                </p>
                <p className="text-base font-extrabold text-[#0B1F3A] dark:text-white tabular-nums">
                  {formatINR(reviewTarget.payout.amount)}
                </p>
                <p className="text-[11px] text-slate-500">
                  {METHOD_LABELS[reviewTarget.payout.paymentMethod]} ·{' '}
                  {reviewTarget.payout.accountDetails}
                </p>
              </div>

              {reviewTarget.action === 'paid' && (
                <div>
                  <label className="block font-semibold mb-1">
                    Transaction Reference / UTR Number *
                  </label>
                  <input
                    required
                    minLength={2}
                    maxLength={120}
                    value={reviewTxRef}
                    onChange={(e) => setReviewTxRef(e.target.value)}
                    placeholder="e.g. UTR429910039482 / RZP_PO_912"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                </div>
              )}

              <div>
                <label className="block font-semibold mb-1">
                  {reviewTarget.action === 'rejected' ? 'Rejection Reason *' : 'Admin Remarks (Optional)'}
                </label>
                <textarea
                  rows={2}
                  required={reviewTarget.action === 'rejected'}
                  maxLength={1000}
                  value={reviewRemarks}
                  onChange={(e) => setReviewRemarks(e.target.value)}
                  placeholder={
                    reviewTarget.action === 'rejected'
                      ? 'Explain why this request cannot be processed (e.g. invalid IFSC)...'
                      : 'Optional settlement note for audit log'
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              {reviewError && <p className="text-red-600 font-semibold">{reviewError}</p>}
            </div>

            <div className="px-6 py-4 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={reviewSaving}
                className={`px-4 py-2 rounded-lg text-white font-semibold disabled:opacity-50 ${
                  reviewTarget.action === 'paid'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                {reviewSaving
                  ? 'Updating...'
                  : reviewTarget.action === 'paid'
                  ? 'Confirm Payment'
                  : 'Confirm Rejection'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Commission Rate & Payout Account Config Modal */}
      {configTarget && (
        <div
          onClick={() => setConfigTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveCommissionConfig}
            className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xl text-xs"
          >
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0B1F3A] dark:text-white font-display flex items-center gap-2">
                <Percent className="w-4 h-4 text-[#1D4ED8]" />
                Commission &amp; Payout Settings: {configTarget.name}
              </h3>
              <button type="button" onClick={() => setConfigTarget(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block font-semibold mb-1">
                  Instructor Commission Share (%) — Academy keeps {Math.max(0, 100 - configRate)}%
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  required
                  value={configRate}
                  onChange={(e) => setConfigRate(Math.min(100, Math.max(0, Number(e.target.value))))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Beneficiary / Account Holder Name</label>
                <input
                  maxLength={120}
                  value={configAccountName}
                  onChange={(e) => setConfigAccountName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">UPI ID (Optional)</label>
                <input
                  maxLength={120}
                  value={configUpiId}
                  onChange={(e) => setConfigUpiId(e.target.value)}
                  placeholder="name@upi"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Bank Account Details (Optional)</label>
                <textarea
                  rows={2}
                  maxLength={300}
                  value={configBankDetails}
                  onChange={(e) => setConfigBankDetails(e.target.value)}
                  placeholder="Bank Name · A/C Number · IFSC Code"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfigTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={configSaving}
                className="px-4 py-2 rounded-lg bg-[#0B1F3A] text-white font-semibold hover:bg-[#1D4ED8] disabled:opacity-50"
              >
                {configSaving ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}

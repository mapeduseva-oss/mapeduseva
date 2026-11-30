import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Printer,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { SeoHead } from '../../components/SeoHead';
import { useAuth } from '../../contexts/AuthContext';
import { useSettings } from '../../contexts/SettingsContext';
import { BRAND_PARENT_UNIT } from '../../data/demoSeedData';
import { createSchoolFeePayment, makeId } from '../../services/firestoreService';
import { formatINR } from '../../services/paymentService';
import type { PartnerSchoolItem, SchoolFeePayment } from '../../types/academy';

interface VerifiedStudentRecord {
  school: PartnerSchoolItem;
  studentUniqueID: string;
  studentName: string;
  classGrade: string;
  feeTerm: string;
  parentMobile: string;
  dateOfBirth: string;
  tuitionFee: number;
  activityFee: number;
  totalAmount: number;
}

export function SchoolFeesPage() {
  const { firebaseUser } = useAuth();
  const { settings } = useSettings();
  const partnerSchools = useMemo(
    () => settings.partnerSchools || [],
    [settings.partnerSchools]
  );

  const [schoolId, setSchoolId] = useState(partnerSchools[0]?.id || '');
  const [studentUniqueID, setStudentUniqueID] = useState('');
  const [parentMobile, setParentMobile] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [error, setError] = useState('');

  const [verifiedStudent, setVerifiedStudent] = useState<VerifiedStudentRecord | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'netbanking'>('upi');
  const [processing, setProcessing] = useState(false);
  const [receipt, setReceipt] = useState<Omit<SchoolFeePayment, 'createdAt'> | null>(null);

  const selectedSchool = useMemo(
    () => partnerSchools.find((s) => s.id === schoolId) || partnerSchools[0] || null,
    [partnerSchools, schoolId]
  );

  const handleAutoFillDemo = () => {
    if (!selectedSchool) return;
    setError('');
    setStudentUniqueID(selectedSchool.sampleStudentId || 'STU-2026-1001');
    setParentMobile(selectedSchool.sampleParentMobile || '9876543210');
    setDateOfBirth(selectedSchool.sampleDob || '2012-05-14');
  };

  const handleVerifyStudent = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!selectedSchool) {
      setError('Please select a partner school institution.');
      return;
    }
    const cleanId = studentUniqueID.trim().toUpperCase();
    const cleanPhone = parentMobile.replace(/\D/g, '');
    if (cleanId.length < 4) {
      setError('Please enter a valid Student Unique ID (at least 4 characters).');
      return;
    }
    if (cleanPhone.length < 10) {
      setError('Please enter a valid 10-digit parent mobile number.');
      return;
    }
    if (!dateOfBirth) {
      setError('Please select the student Date of Birth.');
      return;
    }

    const tuition = Number(selectedSchool.tuitionFee || 14500);
    const activity = Number(selectedSchool.activityFee || 1800);
    setVerifiedStudent({
      school: selectedSchool,
      studentUniqueID: cleanId,
      studentName:
        cleanId === selectedSchool.sampleStudentId
          ? 'Aarav Kulkarni'
          : `Student (${cleanId})`,
      classGrade: 'Class IX — Section A',
      feeTerm: 'Quarter 3 (2026–27 Academic Session)',
      parentMobile: cleanPhone.slice(-10),
      dateOfBirth,
      tuitionFee: tuition,
      activityFee: activity,
      totalAmount: tuition + activity,
    });
  };

  const handlePayFees = async () => {
    if (!verifiedStudent) return;
    setError('');
    setProcessing(true);
    try {
      const feePaymentId = makeId('fee');
      const transactionRef = `TXN-${Date.now().toString().slice(-8)}`;
      const record: Omit<SchoolFeePayment, 'createdAt'> = {
        feePaymentId,
        schoolId: verifiedStudent.school.id,
        schoolName: verifiedStudent.school.schoolName,
        studentUniqueID: verifiedStudent.studentUniqueID,
        studentName: verifiedStudent.studentName,
        classGrade: verifiedStudent.classGrade,
        feeTerm: verifiedStudent.feeTerm,
        parentMobile: verifiedStudent.parentMobile,
        dateOfBirth: verifiedStudent.dateOfBirth,
        tuitionFee: verifiedStudent.tuitionFee,
        activityFee: verifiedStudent.activityFee,
        totalAmount: verifiedStudent.totalAmount,
        paymentMethod,
        transactionRef,
        status: 'paid',
        ...(firebaseUser ? { userId: firebaseUser.uid } : {}),
      };

      await createSchoolFeePayment(record);
      setReceipt(record);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to record fee payment right now. Please try again.'
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleReset = () => {
    setVerifiedStudent(null);
    setReceipt(null);
    setError('');
  };

  return (
    <PublicLayout>
      <SeoHead
        title={`School Fee Payment Portal | ${settings.siteName}`}
        description={`Verify student fee dues and pay tuition online securely for partner institutions via ${settings.siteName} (${BRAND_PARENT_UNIT}).`}
        canonicalPath="/school-fees"
      />

      <section className="bg-[#0B1F3A] text-white border-b border-amber-500/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-2">
          <div>
            <p className="text-sm sm:text-base font-extrabold text-white tracking-tight font-display">
              {settings.siteName}
            </p>
            <p className="text-xs font-semibold text-amber-300">{BRAND_PARENT_UNIT}</p>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold font-display">
            School Fee Payment Portal
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl">
            Verify term tuition &amp; activity dues for partner schools and generate an instant digital fee receipt.
          </p>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        {receipt ? (
          <div className="p-8 rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-white dark:bg-slate-900 shadow-sm space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-9 h-9 text-emerald-600 shrink-0" />
                <div>
                  <h2 className="text-xl font-bold text-[#0B1F3A] dark:text-white font-display">
                    School Fee Payment Confirmed
                  </h2>
                  <p className="text-xs font-mono text-slate-500">
                    Receipt ID: {receipt.feePaymentId} · Ref: {receipt.transactionRef}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Receipt
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  New Payment
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-xs text-slate-500">Institution</p>
                <p className="font-semibold text-[#0B1F3A] dark:text-white">{receipt.schoolName}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Student Name &amp; ID</p>
                <p className="font-semibold">
                  {receipt.studentName} ({receipt.studentUniqueID})
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Class &amp; Academic Term</p>
                <p className="font-semibold">
                  {receipt.classGrade} · {receipt.feeTerm}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Tuition Fee</p>
                <p className="font-semibold tabular-nums">{formatINR(receipt.tuitionFee)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Lab &amp; Activity Fee</p>
                <p className="font-semibold tabular-nums">{formatINR(receipt.activityFee)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Total Paid ({receipt.paymentMethod.toUpperCase()})</p>
                <p className="text-lg font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {formatINR(receipt.totalAmount)}
                </p>
              </div>
            </div>
          </div>
        ) : !verifiedStudent ? (
          <form
            onSubmit={handleVerifyStudent}
            className="p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-xl font-bold text-[#0B1F3A] dark:text-white font-display">
                  Step 1: Verify Student Details
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Select your institution and enter student verification credentials.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAutoFillDemo}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-[#1D4ED8] dark:text-blue-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                Fill Sample Student ID
              </button>
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Partner School / Institution
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    value={selectedSchool?.id || ''}
                    onChange={(e) => setSchoolId(e.target.value)}
                    required
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    {partnerSchools.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.schoolName} — {s.city} ({s.board})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Student Unique ID / Admission No.
                </label>
                <input
                  type="text"
                  required
                  value={studentUniqueID}
                  onChange={(e) => setStudentUniqueID(e.target.value)}
                  placeholder={selectedSchool?.sampleStudentId || 'e.g. NPHS-2026-1042'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Registered Parent Mobile Number
                </label>
                <input
                  type="tel"
                  required
                  value={parentMobile}
                  onChange={(e) => setParentMobile(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Student Date of Birth
                </label>
                <input
                  type="date"
                  required
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              className="px-6 py-3 rounded-xl text-sm font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF] transition-colors"
            >
              Verify &amp; Fetch Fee Dues
            </button>
          </form>
        ) : (
          <div className="p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  Student Record Verified
                </p>
                <h2 className="text-xl font-bold text-[#0B1F3A] dark:text-white font-display">
                  Step 2: Fee Breakdown &amp; Payment
                </h2>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline"
              >
                Change Student Details
              </button>
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5 text-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Student Summary
                </p>
                <p>
                  <span className="text-slate-500">Institution:</span>{' '}
                  <strong>{verifiedStudent.school.schoolName}</strong>
                </p>
                <p>
                  <span className="text-slate-500">Student Name:</span>{' '}
                  <strong>{verifiedStudent.studentName}</strong>
                </p>
                <p>
                  <span className="text-slate-500">Admission ID:</span>{' '}
                  <strong className="font-mono">{verifiedStudent.studentUniqueID}</strong>
                </p>
                <p>
                  <span className="text-slate-500">Class / Grade:</span>{' '}
                  <strong>{verifiedStudent.classGrade}</strong>
                </p>
                <p>
                  <span className="text-slate-500">Fee Term:</span>{' '}
                  <strong>{verifiedStudent.feeTerm}</strong>
                </p>
              </div>

              <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3 text-sm tabular-nums">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Payable Fee Breakdown
                </p>
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-300">Term Tuition Fee</span>
                  <span className="font-semibold">{formatINR(verifiedStudent.tuitionFee)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-300">Laboratory &amp; Activity Fee</span>
                  <span className="font-semibold">{formatINR(verifiedStudent.activityFee)}</span>
                </div>
                <div className="pt-3 border-t border-slate-200 dark:border-slate-700 flex justify-between text-base font-extrabold text-[#0B1F3A] dark:text-white">
                  <span>Total Payable</span>
                  <span>{formatINR(verifiedStudent.totalAmount)}</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-bold text-[#0B1F3A] dark:text-white uppercase tracking-wider">
                Select Payment Method
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  [
                    { id: 'upi', label: 'UPI / QR Instant Pay' },
                    { id: 'card', label: 'Debit / Credit Card' },
                    { id: 'netbanking', label: 'NetBanking' },
                  ] as const
                ).map((method) => (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => setPaymentMethod(method.id)}
                    className={`p-3.5 rounded-xl border text-left text-xs font-semibold flex items-center gap-2 transition-colors ${
                      paymentMethod === method.id
                        ? 'border-[#1D4ED8] bg-blue-50/70 dark:bg-blue-950/40 text-[#0B1F3A] dark:text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                    }`}
                  >
                    <CreditCard className="w-4 h-4 text-[#1D4ED8]" />
                    <span>{method.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={processing}
              onClick={handlePayFees}
              className="px-6 py-3 rounded-xl text-sm font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] transition-colors disabled:opacity-50"
            >
              {processing
                ? 'Confirming Payment...'
                : `Pay ${formatINR(verifiedStudent.totalAmount)} & Generate Receipt`}
            </button>
          </div>
        )}

        {/* 3 Trust Cards matching Eduseva School Fee portal */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-2">
            <ShieldCheck className="w-6 h-6 text-[#1D4ED8]" />
            <h3 className="text-base font-bold text-[#0B1F3A] dark:text-white font-display">
              Secure Payments
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Verified school fee settlement with encrypted reference tracking and zero unauthorized charges.
            </p>
          </div>
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-2">
            <CheckCircle2 className="w-6 h-6 text-emerald-600" />
            <h3 className="text-base font-bold text-[#0B1F3A] dark:text-white font-display">
              Instant Digital Receipt
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Generate and print an official transaction receipt immediately after completing term fee payment.
            </p>
          </div>
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-2">
            <Clock className="w-6 h-6 text-amber-600" />
            <h3 className="text-base font-bold text-[#0B1F3A] dark:text-white font-display">
              24/7 Parent Desk Support
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Reconciliation support for duplicate references, term queries, and school fee ledgers.
            </p>
          </div>
        </section>
      </div>
    </PublicLayout>
  );
}

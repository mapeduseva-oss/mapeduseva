import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Bell,
  Check,
  Copy,
  CreditCard,
  Download,
  LifeBuoy,
  Receipt,
  Send,
  User as UserIcon,
} from 'lucide-react';
import { StudentShell } from '../../components/StudentShell';
import { useAuth } from '../../contexts/AuthContext';
import { useSettings } from '../../contexts/SettingsContext';
import {
  createSupportTicket,
  getStudentCertificates,
  getStudentOrders,
  getStudentPayments,
  getStudentSupportTickets,
  makeId,
  markNotificationRead,
  subscribeUserNotifications,
  updateSupportTicket,
} from '../../services/firestoreService';
import { updateOwnProfile } from '../../services/firebaseAuth';
import { uploadCmsImageWithFallback } from '../../services/storageService';
import { generateCertificatePdf, generateInvoicePdf } from '../../services/pdfService';
import { formatINR } from '../../services/paymentService';
import type {
  Certificate,
  NotificationItem,
  Order,
  Payment,
  SupportTicket,
} from '../../types/academy';

export function StudentCertificatesPage() {
  const { firebaseUser } = useAuth();
  const { settings } = useSettings();
  const [certs, setCerts] = useState<Certificate[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firebaseUser) return;
    getStudentCertificates(firebaseUser.uid)
      .then(setCerts)
      .finally(() => setLoading(false));
  }, [firebaseUser]);

  const copyVerify = (url: string, id: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <StudentShell title="My Certificates">
      {loading ? (
        <div className="py-16 text-center text-sm text-slate-500">Loading certificates...</div>
      ) : certs.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center space-y-3">
          <Award className="w-10 h-10 text-amber-500 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">No Certificates Yet</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Complete course lessons inside your learning player to unlock and download verified PDF certificates.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {certs.map((c) => (
            <div
              key={c.certificateId}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-mono text-slate-500">{c.certificateNumber}</p>
                  <h3 className="text-lg font-bold text-[#0B1F3A] dark:text-white mt-1">
                    {c.courseTitle}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Recipient: {c.studentName} · Status:{' '}
                    <span className={c.status === 'issued' ? 'text-emerald-600 font-semibold' : 'text-red-600 font-semibold'}>
                      {c.status.toUpperCase()}
                    </span>
                  </p>
                </div>
                <Award className="w-7 h-7 text-amber-500 shrink-0" />
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2">
                {c.status === 'issued' && (
                  <button
                    type="button"
                    onClick={() =>
                      generateCertificatePdf(
                        c,
                        settings.certificateSettings?.signerName,
                        settings.certificateSettings?.signerTitle
                      )
                    }
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download PDF
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => copyVerify(c.verificationURL, c.certificateId)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700"
                >
                  {copiedId === c.certificateId ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedId === c.certificateId ? 'Copied URL' : 'Copy Verify Link'}
                </button>
                <Link
                  to={`/verify-certificate/${c.certificateId}`}
                  className="text-xs font-semibold text-[#1D4ED8] hover:underline px-2"
                >
                  Verify Page
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </StudentShell>
  );
}

export function StudentOrdersPage() {
  const { firebaseUser } = useAuth();
  const { settings } = useSettings();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firebaseUser) return;
    getStudentOrders(firebaseUser.uid)
      .then(setOrders)
      .finally(() => setLoading(false));
  }, [firebaseUser]);

  return (
    <StudentShell title="My Orders & Invoices">
      {loading ? (
        <div className="py-16 text-center text-sm text-slate-500">Loading orders...</div>
      ) : orders.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-2">
          <Receipt className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm text-slate-600 dark:text-slate-300">No orders found.</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-3 px-4 font-semibold">Order ID</th>
                  <th className="py-3 px-4 font-semibold">Courses</th>
                  <th className="py-3 px-4 font-semibold">Amount</th>
                  <th className="py-3 px-4 font-semibold">Payment</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {orders.map((ord) => (
                  <tr key={ord.orderId}>
                    <td className="py-3 px-4 font-mono font-medium">{ord.orderId}</td>
                    <td className="py-3 px-4">
                      {ord.items.map((i) => i.title).join(', ')}
                    </td>
                    <td className="py-3 px-4 font-semibold tabular-nums">
                      {formatINR(ord.totalAmount)}
                    </td>
                    <td className="py-3 px-4 capitalize">{ord.paymentStatus}</td>
                    <td className="py-3 px-4 capitalize">{ord.orderStatus}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => generateInvoicePdf(ord, settings.siteName, settings)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <Download className="w-3.5 h-3.5" />
                        PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </StudentShell>
  );
}

export function StudentPaymentsPage() {
  const { firebaseUser } = useAuth();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!firebaseUser) return;
    getStudentPayments(firebaseUser.uid)
      .then(setPayments)
      .finally(() => setLoading(false));
  }, [firebaseUser]);

  return (
    <StudentShell title="Payment History">
      {loading ? (
        <div className="py-16 text-center text-sm text-slate-500">Loading payment records...</div>
      ) : payments.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-2">
          <CreditCard className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm text-slate-600 dark:text-slate-300">No payment transactions recorded yet.</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="py-3 px-4 font-semibold">Payment ID</th>
                  <th className="py-3 px-4 font-semibold">Order ID</th>
                  <th className="py-3 px-4 font-semibold">Gateway</th>
                  <th className="py-3 px-4 font-semibold">Transaction Ref</th>
                  <th className="py-3 px-4 font-semibold">Amount</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {payments.map((p) => (
                  <tr key={p.paymentId}>
                    <td className="py-3 px-4 font-mono">{p.paymentId}</td>
                    <td className="py-3 px-4 font-mono">{p.orderId}</td>
                    <td className="py-3 px-4 capitalize">{(p.gateway || 'razorpay').replace(/_/g, ' ')}</td>
                    <td className="py-3 px-4 font-mono text-slate-500">
                      {p.gatewayTransactionId || '—'}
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
    </StudentShell>
  );
}

export function StudentNotificationsPage() {
  const { firebaseUser } = useAuth();
  const [items, setItems] = useState<NotificationItem[]>([]);

  useEffect(() => {
    if (!firebaseUser) return;
    return subscribeUserNotifications(firebaseUser.uid, setItems);
  }, [firebaseUser]);

  return (
    <StudentShell title="Notifications">
      {items.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-2">
          <Bell className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm text-slate-600 dark:text-slate-300">
            You have no notifications right now.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n.notificationId}
              className={`bg-white dark:bg-slate-900 border rounded-xl p-4 flex items-start justify-between gap-4 ${
                n.read
                  ? 'border-slate-200 dark:border-slate-800'
                  : 'border-[#1D4ED8]/50 bg-blue-50/30 dark:bg-blue-950/20'
              }`}
            >
              <div>
                <p className="text-xs font-semibold uppercase text-[#1D4ED8] dark:text-blue-400">
                  {n.type}
                </p>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                  {n.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{n.message}</p>
              </div>
              {!n.read && (
                <button
                  type="button"
                  onClick={() => markNotificationRead(n.notificationId)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 shrink-0"
                >
                  Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </StudentShell>
  );
}

export function StudentProfilePage() {
  const { firebaseUser, profile, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [mobile, setMobile] = useState(profile?.mobile || '');
  const [photoURL, setPhotoURL] = useState(profile?.photoURL || '');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName || '');
      setMobile(profile.mobile || '');
      setPhotoURL(profile.photoURL || '');
    }
  }, [profile]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !firebaseUser) return;
    setUploading(true);
    setMessage(null);
    try {
      const { url } = await uploadCmsImageWithFallback(
        `users/${firebaseUser.uid}/avatar`,
        file,
        undefined,
        { maxWidth: 512, maxHeight: 512, maxChars: 120_000 }
      );
      setPhotoURL(url);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to upload profile photo.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || fullName.trim().length < 2) return;
    setSaving(true);
    setMessage(null);
    try {
      await updateOwnProfile(firebaseUser.uid, {
        fullName: fullName.trim(),
        mobile: mobile.trim(),
        photoURL: photoURL.trim(),
      });
      await refreshProfile();
      setMessage('Profile updated successfully.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <StudentShell title="My Profile">
      <div className="max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
        <div className="flex items-center gap-4">
          {photoURL ? (
            <img
              src={photoURL}
              alt={fullName}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-full object-cover border border-slate-200 dark:border-slate-700"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-[#0B1F3A] text-white flex items-center justify-center">
              <UserIcon className="w-7 h-7" />
            </div>
          )}
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              {profile?.fullName || firebaseUser?.displayName}
            </p>
            <p className="text-xs text-slate-500">{firebaseUser?.email}</p>
            <label className="inline-block mt-2 px-3 py-1 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 cursor-pointer">
              {uploading ? 'Uploading...' : 'Change Photo'}
              <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
            </label>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Mobile Number
            </label>
            <input
              type="tel"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>

          {message && (
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">{message}</p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </StudentShell>
  );
}

export function StudentSupportPage() {
  const { firebaseUser, profile } = useAuth();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const loadTickets = async () => {
    if (!firebaseUser) return;
    const rows = await getStudentSupportTickets(firebaseUser.uid);
    setTickets(rows);
  };

  useEffect(() => {
    loadTickets();
  }, [firebaseUser]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || subject.trim().length < 3 || message.trim().length < 5) return;
    setSubmitting(true);
    try {
      await createSupportTicket({
        ticketId: makeId('tkt'),
        studentId: firebaseUser.uid,
        studentName: profile?.fullName || firebaseUser.displayName || 'Learner',
        subject: subject.trim(),
        message: message.trim(),
        status: 'open',
        replies: [],
      });
      setSubject('');
      setMessage('');
      await loadTickets();
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = async (ticket: SupportTicket) => {
    const text = (replyMap[ticket.ticketId] || '').trim();
    if (!text || !firebaseUser) return;
    const nextReplies = [
      ...(ticket.replies || []),
      {
        senderId: firebaseUser.uid,
        senderName: profile?.fullName || 'Learner',
        senderRole: 'student' as const,
        message: text,
        createdAt: new Date().toISOString(),
      },
    ];
    await updateSupportTicket(ticket.ticketId, { replies: nextReplies });
    setReplyMap((prev) => ({ ...prev, [ticket.ticketId]: '' }));
    await loadTickets();
  };

  return (
    <StudentShell title="Support Tickets">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 h-fit">
          <h2 className="text-base font-bold text-slate-900 dark:text-white font-display flex items-center gap-2 mb-4">
            <LifeBuoy className="w-4 h-4 text-[#1D4ED8]" />
            Raise a Support Ticket
          </h2>
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Subject</label>
              <input
                type="text"
                required
                minLength={3}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Course video access or billing inquiry"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Details</label>
              <textarea
                rows={4}
                required
                minLength={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe your question in detail..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8]"
            >
              {submitting ? 'Creating Ticket...' : 'Submit Ticket'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 space-y-4">
          {tickets.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-sm text-slate-500">
              No support tickets raised yet.
            </div>
          ) : (
            tickets.map((t) => (
              <div
                key={t.ticketId}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{t.subject}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{t.message}</p>
                  </div>
                  <span className="text-xs font-semibold uppercase text-[#1D4ED8] shrink-0">
                    {(t.status || 'open').replace(/_/g, ' ')}
                  </span>
                </div>

                {(t.replies || []).length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    {(t.replies || []).map((r, i) => (
                      <div
                        key={i}
                        className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-xs"
                      >
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {r.senderName} ({r.senderRole})
                        </p>
                        <p className="text-slate-600 dark:text-slate-300 mt-0.5">{r.message}</p>
                      </div>
                    ))}
                  </div>
                )}

                {t.status !== 'closed' && (
                  <div className="flex gap-2 pt-2">
                    <input
                      type="text"
                      placeholder="Write a follow-up reply..."
                      value={replyMap[t.ticketId] || ''}
                      onChange={(e) =>
                        setReplyMap((prev) => ({ ...prev, [t.ticketId]: e.target.value }))
                      }
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleReply(t)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold bg-[#1D4ED8] text-white"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Send
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </StudentShell>
  );
}

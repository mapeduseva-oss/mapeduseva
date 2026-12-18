import React, { useEffect, useState } from 'react';
import { Download, Edit2, Plus, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { AdminShell } from '../../components/AdminShell';
import { useAuth } from '../../contexts/AuthContext';
import {
  adminUpdateUser,
  assignStaffRole,
  deleteInstructor,
  getAllActivityLogs,
  getAllAdmins,
  getAllEmailLogs,
  getAllEnrollments,
  getAllInstructors,
  getAllOrders,
  getAllUsers,
  getAuditLogs,
  makeId,
  revokeStaffRole,
  upsertInstructor,
  writeAuditLog,
} from '../../services/firestoreService';
import { uploadCmsImageWithFallback } from '../../services/storageService';
import { formatINR } from '../../services/paymentService';
import type {
  ActivityLogItem,
  AdminUser,
  AuditLog,
  EmailLogItem,
  Enrollment,
  Instructor,
  Order,
  UserProfile,
} from '../../types/academy';

export function AdminStudentsPage() {
  const { firebaseUser } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [notes, setNotes] = useState('');

  const load = async () => {
    const [u, e, o] = await Promise.all([getAllUsers(), getAllEnrollments(), getAllOrders()]);
    setUsers(u.filter((x) => x.role === 'student'));
    setEnrollments(e);
    setOrders(o);
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = users.filter((u) => {
    const matchesSearch =
      !search ||
      u.fullName.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || u.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleToggleStatus = async (u: UserProfile) => {
    const next = u.status === 'active' ? 'inactive' : 'active';
    await adminUpdateUser(u.uid, { status: next });
    if (firebaseUser) {
      await writeAuditLog({
        adminId: firebaseUser.uid,
        adminEmail: firebaseUser.email || '',
        action: `Set Student ${next}`,
        resourceType: 'user',
        resourceId: u.uid,
        details: u.email,
      });
    }
    await load();
  };

  const handleSaveNotes = async () => {
    if (!selectedUser) return;
    await adminUpdateUser(selectedUser.uid, { adminNotes: notes });
    setSelectedUser(null);
    await load();
  };

  const exportCsv = () => {
    const header = 'Full Name,Email,Mobile,Status,Verified\n';
    const body = filtered
      .map(
        (u) =>
          `"${u.fullName}","${u.email}","${u.mobile || ''}",${u.status},${u.emailVerified}`
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'students.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminShell title="Manage Students">
      <div className="space-y-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <input
              type="text"
              placeholder="Search student name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs w-full sm:w-64"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>

        {selectedUser && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">
                Student Profile: {selectedUser.fullName} ({selectedUser.email})
              </h3>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="text-xs text-slate-500"
              >
                Close
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <p className="font-semibold mb-1">Enrollments</p>
                <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                  {enrollments
                    .filter((e) => e.studentId === selectedUser.uid)
                    .map((e) => (
                      <li key={e.enrollmentId}>
                        {e.courseTitle || e.courseId} — {e.progress}% ({e.enrollmentStatus})
                      </li>
                    ))}
                </ul>
              </div>
              <div>
                <p className="font-semibold mb-1">Orders</p>
                <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                  {orders
                    .filter((o) => o.studentId === selectedUser.uid)
                    .map((o) => (
                      <li key={o.orderId}>
                        {o.orderId}: {formatINR(o.totalAmount)} ({o.paymentStatus})
                      </li>
                    ))}
                </ul>
              </div>
            </div>
            <div className="flex gap-2">
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Internal admin notes..."
                className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              />
              <button
                type="button"
                onClick={handleSaveNotes}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#1D4ED8] text-white"
              >
                Save Notes
              </button>
            </div>
          </div>
        )}

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70">
                <tr>
                  <th className="py-3 px-4 font-semibold">Student</th>
                  <th className="py-3 px-4 font-semibold">Mobile</th>
                  <th className="py-3 px-4 font-semibold">Enrollments</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((u) => (
                  <tr key={u.uid}>
                    <td className="py-3 px-4">
                      <p className="font-semibold">{u.fullName}</p>
                      <p className="text-slate-500">{u.email}</p>
                    </td>
                    <td className="py-3 px-4">{u.mobile || '—'}</td>
                    <td className="py-3 px-4 tabular-nums">
                      {enrollments.filter((e) => e.studentId === u.uid).length}
                    </td>
                    <td className="py-3 px-4 capitalize">{u.status}</td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedUser(u);
                          setNotes(u.adminNotes || '');
                        }}
                        className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 font-semibold"
                      >
                        Inspect
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(u)}
                        className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 font-semibold"
                      >
                        {u.status === 'active' ? 'Deactivate' : 'Activate'}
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

export function AdminInstructorsPage() {
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [editing, setEditing] = useState<Instructor | null>(null);
  const [name, setName] = useState('');
  const [uid, setUid] = useState('');
  const [photo, setPhoto] = useState('');
  const [qualification, setQualification] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [biography, setBiography] = useState('');
  const [commissionRate, setCommissionRate] = useState<number>(70);
  const [payoutAccountName, setPayoutAccountName] = useState('');
  const [payoutUpiId, setPayoutUpiId] = useState('');
  const [payoutBankDetails, setPayoutBankDetails] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const load = async () => setInstructors(await getAllInstructors());
  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const instructorId = editing ? editing.instructorId : makeId('inst');
    await upsertInstructor(
      {
        instructorId,
        uid: uid.trim(),
        name: name.trim(),
        photo: photo.trim(),
        qualification: qualification.trim(),
        specialization: specialization.trim(),
        biography: biography.trim(),
        commissionRate: Math.min(100, Math.max(0, Number(commissionRate) || 0)),
        payoutAccountName: payoutAccountName.trim(),
        payoutUpiId: payoutUpiId.trim(),
        payoutBankDetails: payoutBankDetails.trim(),
        status,
        isDemo: editing?.isDemo ?? false,
      },
      !editing
    );
    setEditing(null);
    setName('');
    setUid('');
    setPhoto('');
    setQualification('');
    setSpecialization('');
    setBiography('');
    setCommissionRate(70);
    setPayoutAccountName('');
    setPayoutUpiId('');
    setPayoutBankDetails('');
    await load();
  };

  return (
    <AdminShell title="Manage Instructors">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleSave}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 h-fit text-xs"
        >
          <h3 className="text-sm font-bold font-display">
            {editing ? 'Edit Instructor' : 'Add Instructor'}
          </h3>
          <div>
            <label className="block font-semibold mb-1">Full Name</label>
            <input
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Linked Firebase UID (optional)</label>
            <input
              value={uid}
              onChange={(e) => setUid(e.target.value)}
              placeholder="UID if instructor has portal login"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Qualification</label>
            <input
              required
              minLength={2}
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
            <label className="block font-semibold mb-1">Photo URL</label>
            <div className="flex gap-2">
              <input
                value={photo}
                onChange={(e) => setPhoto(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <label className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer flex items-center">
                <Upload className="w-3.5 h-3.5" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      setUploadError(null);
                      try {
                        const { url } = await uploadCmsImageWithFallback(
                          'public/instructors',
                          f,
                          undefined,
                          { maxWidth: 640, maxHeight: 640, maxChars: 120_000 }
                        );
                        setPhoto(url);
                      } catch (err) {
                        setUploadError(
                          err instanceof Error ? err.message : 'Unable to upload instructor photo.'
                        );
                      } finally {
                        e.target.value = '';
                      }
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
            <p className="text-[11px] text-slate-500 mt-1">
              Recommended: 400 × 400 px (1:1 square portrait) · PNG, JPG, WEBP up to 20 MB
            </p>
          </div>
          <div>
            <label className="block font-semibold mb-1">Biography</label>
            <textarea
              required
              minLength={2}
              rows={3}
              value={biography}
              onChange={(e) => setBiography(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Commission Share (%)</label>
            <input
              type="number"
              min={0}
              max={100}
              required
              value={commissionRate}
              onChange={(e) => setCommissionRate(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Payout Account Holder (optional)</label>
            <input
              value={payoutAccountName}
              onChange={(e) => setPayoutAccountName(e.target.value)}
              placeholder="Beneficiary name"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Payout UPI ID (optional)</label>
            <input
              value={payoutUpiId}
              onChange={(e) => setPayoutUpiId(e.target.value)}
              placeholder="e.g. mentor@okicici"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Bank Details (optional)</label>
            <input
              value={payoutBankDetails}
              onChange={(e) => setPayoutBankDetails(e.target.value)}
              placeholder="Bank Name · A/C No · IFSC"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as 'active' | 'inactive')}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <div className="flex gap-2">
            {editing && (
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setName('');
                  setUid('');
                  setPhoto('');
                  setQualification('');
                  setSpecialization('');
                  setBiography('');
                  setCommissionRate(70);
                  setPayoutAccountName('');
                  setPayoutUpiId('');
                  setPayoutBankDetails('');
                }}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              className="flex-1 py-2 rounded-lg font-semibold bg-[#0B1F3A] text-white"
            >
              {editing ? 'Update Instructor' : 'Add Instructor'}
            </button>
          </div>
        </form>

        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70">
              <tr>
                <th className="py-3 px-4 font-semibold">Instructor</th>
                <th className="py-3 px-4 font-semibold">Qualification</th>
                <th className="py-3 px-4 font-semibold text-right">Commission</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {instructors.map((inst) => (
                <tr key={inst.instructorId}>
                  <td className="py-3 px-4">
                    <p className="font-semibold">{inst.name}</p>
                    <p className="text-slate-500">{inst.specialization || '—'}</p>
                  </td>
                  <td className="py-3 px-4">{inst.qualification}</td>
                  <td className="py-3 px-4 text-right font-semibold tabular-nums">
                    {inst.commissionRate ?? 70}%
                  </td>
                  <td className="py-3 px-4 capitalize">{inst.status}</td>
                  <td className="py-3 px-4 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(inst);
                        setName(inst.name);
                        setUid(inst.uid || '');
                        setPhoto(inst.photo || '');
                        setQualification(inst.qualification);
                        setSpecialization(inst.specialization || '');
                        setBiography(inst.biography);
                        setCommissionRate(inst.commissionRate ?? 70);
                        setPayoutAccountName(inst.payoutAccountName || '');
                        setPayoutUpiId(inst.payoutUpiId || '');
                        setPayoutBankDetails(inst.payoutBankDetails || '');
                        setStatus(inst.status);
                      }}
                      className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteInstructor(inst.instructorId);
                        await load();
                      }}
                      className="p-1.5 rounded text-red-600"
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

export function AdminRolesPage() {
  const { isSuperAdmin, firebaseUser } = useAuth();
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [selectedUid, setSelectedUid] = useState('');
  const [role, setRole] = useState<AdminUser['role']>('course_manager');
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    const [a, u] = await Promise.all([getAllAdmins(), getAllUsers()]);
    setAdmins(a);
    setUsers(u);
  };

  useEffect(() => {
    load();
  }, []);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const target = users.find((u) => u.uid === selectedUid);
    if (!target) return;
    try {
      await assignStaffRole({
        uid: target.uid,
        email: target.email,
        fullName: target.fullName,
        role,
        status: 'active',
      });
      if (firebaseUser) {
        await writeAuditLog({
          adminId: firebaseUser.uid,
          adminEmail: firebaseUser.email || '',
          action: `Assigned Staff Role (${role})`,
          resourceType: 'admin',
          resourceId: target.uid,
          details: target.email,
        });
      }
      setSelectedUid('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Only Super Admin can assign staff roles.');
    }
  };

  return (
    <AdminShell title="Role-Based Access Control (RBAC)">
      <div className="space-y-6">
        {!isSuperAdmin && (
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200">
            Super Admin permissions are required to grant or revoke administrative roles.
          </div>
        )}

        {isSuperAdmin && (
          <form
            onSubmit={handleAssign}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap items-end gap-3 text-xs"
          >
            <div className="flex-1 min-w-[220px]">
              <label className="block font-semibold mb-1">Select Registered User</label>
              <select
                required
                value={selectedUid}
                onChange={(e) => setSelectedUid(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="">Choose user account...</option>
                {users.map((u) => (
                  <option key={u.uid} value={u.uid}>
                    {u.fullName} ({u.email}) — {u.role}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Staff Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as AdminUser['role'])}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="course_manager">Course Manager</option>
                <option value="instructor">Instructor</option>
                <option value="support_staff">Support Staff</option>
                <option value="admin">Admin</option>
                <option value="super_admin">Super Admin</option>
              </select>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg font-semibold bg-[#0B1F3A] text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              Grant Staff Role
            </button>
            {error && <p className="w-full text-red-600 font-semibold">{error}</p>}
          </form>
        )}

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70">
              <tr>
                <th className="py-3 px-4 font-semibold">Staff Member</th>
                <th className="py-3 px-4 font-semibold">Role</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {admins.map((a) => (
                <tr key={a.uid}>
                  <td className="py-3 px-4">
                    <p className="font-semibold flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#1D4ED8]" />
                      {a.fullName}
                    </p>
                    <p className="text-slate-500">{a.email}</p>
                  </td>
                  <td className="py-3 px-4 capitalize font-mono">{(a.role || 'admin').replace(/_/g, ' ')}</td>
                  <td className="py-3 px-4 capitalize">{a.status}</td>
                  <td className="py-3 px-4 text-right">
                    {isSuperAdmin && a.uid !== firebaseUser?.uid && (
                      <button
                        type="button"
                        onClick={async () => {
                          await revokeStaffRole(a.uid);
                          await load();
                        }}
                        className="text-red-600 font-semibold"
                      >
                        Revoke
                      </button>
                    )}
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

export function AdminAuditLogsPage() {
  const [tab, setTab] = useState<'activity' | 'email' | 'audit'>('activity');
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLogItem[]>([]);
  const [emailLogs, setEmailLogs] = useState<EmailLogItem[]>([]);

  useEffect(() => {
    Promise.all([
      getAuditLogs().catch(() => []),
      getAllActivityLogs().catch(() => []),
      getAllEmailLogs().catch(() => []),
    ]).then(([a, act, eml]) => {
      setLogs(a);
      setActivityLogs(act);
      setEmailLogs(eml);
    });
  }, []);

  return (
    <AdminShell title="Security, Activity &amp; Welcome Email Logs">
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('activity')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'activity'
                ? 'bg-[#0B1F3A] text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            Platform Activity Logs ({activityLogs.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('email')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'email'
                ? 'bg-[#0B1F3A] text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            Welcome &amp; Email Logs ({emailLogs.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('audit')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'audit'
                ? 'bg-[#0B1F3A] text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            Admin Audit Logs ({logs.length})
          </button>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            {tab === 'activity' && (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70">
                  <tr>
                    <th className="py-3 px-4 font-semibold">User</th>
                    <th className="py-3 px-4 font-semibold">Category</th>
                    <th className="py-3 px-4 font-semibold">Action</th>
                    <th className="py-3 px-4 font-semibold">Resource</th>
                    <th className="py-3 px-4 font-semibold">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {activityLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-500">
                        No platform activity recorded yet. Sign-ins, enrollments, tutorial views, and payments appear here automatically.
                      </td>
                    </tr>
                  ) : (
                    activityLogs.map((item) => (
                      <tr key={item.logId}>
                        <td className="py-3 px-4">
                          <p className="font-semibold">{item.userName || 'Learner'}</p>
                          <p className="text-[11px] text-slate-500 font-mono">
                            {item.userEmail || item.userId}
                          </p>
                        </td>
                        <td className="py-3 px-4 uppercase font-mono text-[11px] text-[#1D4ED8] dark:text-blue-400">
                          {item.category}
                        </td>
                        <td className="py-3 px-4 font-semibold">{item.action}</td>
                        <td className="py-3 px-4 font-mono text-slate-500">
                          {item.resourceType ? `${item.resourceType}:${item.resourceId}` : '—'}
                        </td>
                        <td className="py-3 px-4 text-slate-500">{item.details || '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}

            {tab === 'email' && (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Recipient</th>
                    <th className="py-3 px-4 font-semibold">From</th>
                    <th className="py-3 px-4 font-semibold">Type</th>
                    <th className="py-3 px-4 font-semibold">Subject</th>
                    <th className="py-3 px-4 font-semibold">Status &amp; Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {emailLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-500">
                        No welcome or password reset email logs recorded yet.
                      </td>
                    </tr>
                  ) : (
                    emailLogs.map((e) => (
                      <tr key={e.emailId}>
                        <td className="py-3 px-4">
                          <p className="font-semibold">{e.recipientName || 'Learner'}</p>
                          <p className="text-[11px] text-slate-500 font-mono">{e.recipientEmail}</p>
                        </td>
                        <td className="py-3 px-4 font-mono">{e.fromEmail}</td>
                        <td className="py-3 px-4 capitalize font-mono">{e.type.replace('_', ' ')}</td>
                        <td className="py-3 px-4">{e.subject}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`font-semibold capitalize ${
                              e.status === 'sent'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : e.status === 'queued'
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-red-600'
                            }`}
                          >
                            {e.status}
                          </span>
                          {e.errorMessage && (
                            <p className="text-[11px] text-slate-500 mt-0.5">{e.errorMessage}</p>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}

            {tab === 'audit' && (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Admin</th>
                    <th className="py-3 px-4 font-semibold">Action</th>
                    <th className="py-3 px-4 font-semibold">Resource</th>
                    <th className="py-3 px-4 font-semibold">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {logs.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-500">
                        No administrative actions logged yet.
                      </td>
                    </tr>
                  ) : (
                    logs.map((l) => (
                      <tr key={l.logId}>
                        <td className="py-3 px-4 font-mono">{l.adminEmail}</td>
                        <td className="py-3 px-4 font-semibold">{l.action}</td>
                        <td className="py-3 px-4 font-mono">
                          {l.resourceType}:{l.resourceId}
                        </td>
                        <td className="py-3 px-4 text-slate-500">{l.details || '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

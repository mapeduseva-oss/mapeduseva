import React from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { logoutUser } from '../services/firebaseAuth';
import type { UserRole } from '../types/academy';
import { BrandLockup } from './BrandLockup';
import { EmailVerificationGate } from './EmailVerificationGate';

function AuthLoadingScreen() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="flex flex-col items-center gap-3 text-slate-500 dark:text-slate-400">
        <div className="w-8 h-8 border-2 border-[#1D4ED8] border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium">Verifying account session...</p>
      </div>
    </div>
  );
}

export function ProtectedStudentRoute({ children }: { children: React.ReactNode }) {
  const { firebaseUser, profile, role, isEmailVerified, authReady } = useAuth();
  const location = useLocation();

  if (!authReady) return <AuthLoadingScreen />;
  if (!firebaseUser) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  if (profile?.status === 'inactive') {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-6">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-center space-y-3">
          <ShieldAlert className="w-8 h-8 text-red-600 mx-auto" />
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Account Deactivated
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Your account access has been paused by an administrator. Contact support for assistance.
          </p>
        </div>
      </div>
    );
  }
  if (role === 'student' && !isEmailVerified) {
    return (
      <div className="min-h-[75vh] academy-hero-surface academy-grid-pattern flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-2xl border border-slate-200 dark:border-slate-800 rounded-2xl p-7 shadow-xl space-y-5">
          <BrandLockup size="sm" />
          <EmailVerificationGate email={firebaseUser.email} />
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-center">
            <Link to="/" className="text-xs text-[#1D4ED8] hover:underline">
              Return to Homepage
            </Link>
          </div>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}

const ADMIN_ALLOWED_ROLES: UserRole[] = [
  'super_admin',
  'admin',
  'course_manager',
  'support_staff',
  'instructor',
];

export function ProtectedAdminRoute({
  children,
  allowedRoles = ADMIN_ALLOWED_ROLES,
}: {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}) {
  const { firebaseUser, role, authReady } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (!authReady) return <AuthLoadingScreen />;
  if (!firebaseUser) {
    return <Navigate to="/admin/login" state={{ from: location.pathname }} replace />;
  }
  if (!allowedRoles.includes(role)) {
    const handleSwitch = async () => {
      await logoutUser();
      navigate('/admin/login', { state: { from: location.pathname }, replace: true });
    };

    return (
      <div className="min-h-[70vh] flex items-center justify-center px-6 bg-slate-50 dark:bg-slate-950">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-amber-600 mx-auto" />
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Administrative Access Required
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            This area is restricted to authorized Professional&apos;s Academy staff. Your current role is{' '}
            <span className="font-mono font-medium">{role}</span>.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleSwitch}
              className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium rounded-lg bg-[#0B1F3A] text-white hover:bg-[#14335E] transition-colors"
            >
              Switch to Admin Account
            </button>
            <Link
              to="/"
              className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}

export function ProtectedInstructorRoute({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedAdminRoute allowedRoles={['super_admin', 'admin', 'instructor']}>
      {children}
    </ProtectedAdminRoute>
  );
}

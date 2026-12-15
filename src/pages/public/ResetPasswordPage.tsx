import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, KeyRound, MailCheck, ShieldAlert } from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { BrandLockup } from '../../components/BrandLockup';
import { SeoHead } from '../../components/SeoHead';
import { useAuth } from '../../contexts/AuthContext';
import {
  applyEmailActionCode,
  confirmPasswordResetWithCode,
  formatAuthErrorMessage,
  requestPasswordReset,
  verifyPasswordResetActionCode,
} from '../../services/firebaseAuth';

export function ResetPasswordPage() {
  const { firebaseUser, refreshProfile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Inspect both HashRouter query (?...) and top-level window.location.search (?mode=resetPassword&oobCode=...)
  const mergedParams = new URLSearchParams(
    typeof window !== 'undefined' && window.location.search ? window.location.search : location.search
  );
  if (!mergedParams.get('oobCode') && location.search) {
    const hashParams = new URLSearchParams(location.search);
    hashParams.forEach((value, key) => {
      if (!mergedParams.get(key)) mergedParams.set(key, value);
    });
  }

  const mode = mergedParams.get('mode') || 'resetPassword';
  const oobCode = mergedParams.get('oobCode') || '';

  const [checkingCode, setCheckingCode] = useState(Boolean(oobCode));
  const [accountEmail, setAccountEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [completed, setCompleted] = useState(false);

  // Fallback request-link state when visiting /reset-password directly without oobCode
  const [requestEmail, setRequestEmail] = useState('');
  const [requestSent, setRequestSent] = useState(false);

  useEffect(() => {
    if (!oobCode) {
      setCheckingCode(false);
      return;
    }

    let cancelled = false;
    setCheckingCode(true);
    setError('');

    if (mode === 'verifyEmail') {
      applyEmailActionCode(oobCode)
        .then(async () => {
          await refreshProfile().catch(() => false);
          if (!cancelled) setCompleted(true);
        })
        .catch((err) => {
          if (!cancelled) setError(formatAuthErrorMessage(err));
        })
        .finally(() => {
          if (!cancelled) setCheckingCode(false);
        });
    } else {
      verifyPasswordResetActionCode(oobCode)
        .then((email) => {
          if (!cancelled) setAccountEmail(email);
        })
        .catch((err) => {
          if (!cancelled) setError(formatAuthErrorMessage(err));
        })
        .finally(() => {
          if (!cancelled) setCheckingCode(false);
        });
    }

    return () => {
      cancelled = true;
    };
  }, [mode, oobCode, refreshProfile]);

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await confirmPasswordResetWithCode(oobCode, newPassword);
      setCompleted(true);
    } catch (err) {
      setError(formatAuthErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setRequestSent(false);
    setSubmitting(true);
    try {
      await requestPasswordReset(requestEmail);
      setRequestSent(true);
    } catch (err) {
      setError(formatAuthErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <SeoHead
        title="Reset Password | Professional's Academy"
        description="Securely reset your Professional's Academy account password or verify your email address."
        noIndex
      />
      <div className="academy-hero-surface academy-grid-pattern py-16 px-4">
        <div className="max-w-md mx-auto p-7 sm:p-8 rounded-2xl border border-white/60 dark:border-slate-700/70 bg-white/85 dark:bg-slate-900/85 backdrop-blur-2xl shadow-xl space-y-5">
          <BrandLockup size="sm" />

          {checkingCode ? (
            <div className="py-8 text-center space-y-3">
              <div className="w-8 h-8 border-2 border-[#1D4ED8] border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Verifying your secure password reset link...
              </p>
            </div>
          ) : completed ? (
            <div className="space-y-4 text-center py-4">
              {mode === 'verifyEmail' ? (
                <MailCheck className="w-10 h-10 text-emerald-600 mx-auto" />
              ) : (
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              )}
              <h1 className="text-2xl font-bold text-[#0B1F3A] dark:text-white font-display">
                {mode === 'verifyEmail' ? 'Email Verified' : 'Password Updated'}
              </h1>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {mode === 'verifyEmail'
                  ? 'Your email address has been verified successfully.'
                  : `Your password for ${accountEmail || 'your account'} has been updated. You can now sign in with your new password.`}
              </p>
              <button
                type="button"
                onClick={() =>
                  navigate(mode === 'verifyEmail' && firebaseUser ? '/student/dashboard' : '/login', {
                    replace: true,
                  })
                }
                className="w-full py-2.5 px-4 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] transition-colors"
              >
                {mode === 'verifyEmail' && firebaseUser
                  ? 'Continue to Student Dashboard'
                  : 'Continue to Sign In'}
              </button>
            </div>
          ) : oobCode && accountEmail ? (
            <>
              <div className="space-y-1.5">
                <h1 className="text-2xl font-bold text-[#0B1F3A] dark:text-white font-display flex items-center gap-2">
                  <KeyRound className="w-5 h-5 text-[#1D4ED8]" />
                  Set New Password
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Creating a new password for <strong className="text-[#0B1F3A] dark:text-slate-200">{accountEmail}</strong>
                </p>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
                  {error}
                </div>
              )}

              <form onSubmit={handleConfirmReset} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    New Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] transition-colors disabled:opacity-50"
                >
                  {submitting ? 'Updating Password...' : 'Update Password'}
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <h1 className="text-2xl font-bold text-[#0B1F3A] dark:text-white font-display">
                  {oobCode ? 'Link Invalid or Expired' : 'Reset Your Password'}
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {oobCode
                    ? 'Request a fresh password reset email below to receive a new verification link.'
                    : 'Enter your registered email address and we will send you a secure password reset email.'}
                </p>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {requestSent && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-xs text-emerald-700 dark:text-emerald-300">
                  Password reset link dispatched. Check your inbox (and spam folder) and follow the link to set your new password.
                </div>
              )}

              <form onSubmit={handleRequestLink} className="space-y-4">
                <input
                  type="email"
                  required
                  value={requestEmail}
                  onChange={(e) => setRequestEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-950/80 text-sm"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] transition-colors disabled:opacity-50"
                >
                  {submitting ? 'Sending...' : 'Send Reset Link'}
                </button>
              </form>

              <Link to="/login" className="block text-center text-xs text-[#1D4ED8] hover:underline">
                Back to Sign In
              </Link>
            </>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}

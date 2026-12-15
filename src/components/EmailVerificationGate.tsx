import React, { useState } from 'react';
import { LogOut, MailCheck, RefreshCw, Send } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  formatAuthErrorMessage,
  logoutUser,
  resendVerificationEmail,
} from '../services/firebaseAuth';

interface EmailVerificationGateProps {
  email?: string | null;
  onVerified?: () => void;
  onSignOut?: () => void;
  title?: string;
  subtitle?: string;
}

export function EmailVerificationGate({
  email,
  onVerified,
  onSignOut,
  title = 'Verify Your Email Address',
  subtitle,
}: EmailVerificationGateProps) {
  const { firebaseUser, refreshProfile } = useAuth();
  const [sending, setSending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const displayEmail = email || firebaseUser?.email || 'your registered email';

  const handleResend = async () => {
    setError(null);
    setNotice(null);
    setSending(true);
    try {
      await resendVerificationEmail();
      setNotice(
        `Verification link sent to ${displayEmail}. Please check your inbox and spam/junk folder, click the link, then click "I've Verified — Continue".`
      );
    } catch (err) {
      setError(formatAuthErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const handleCheckVerified = async () => {
    setError(null);
    setNotice(null);
    setChecking(true);
    try {
      const verified = await refreshProfile();
      if (verified) {
        onVerified?.();
      } else {
        setError(
          'Your email is not marked verified yet. Please click the verification link in your inbox and try again.'
        );
      }
    } catch (err) {
      setError(formatAuthErrorMessage(err));
    } finally {
      setChecking(false);
    }
  };

  const handleSignOut = async () => {
    await logoutUser();
    onSignOut?.();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
          <MailCheck className="w-5 h-5" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-[#0B1F3A] dark:text-white font-display">
            {title}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {subtitle || (
              <>
                Email verification is mandatory for student access. We sent a verification link to{' '}
                <strong className="text-[#0B1F3A] dark:text-white">{displayEmail}</strong>. Confirm your email before accessing the student portal, checkout, or enrolled materials.
              </>
            )}
          </p>
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200">
          {notice}
        </div>
      )}

      {error && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="space-y-2.5">
        <button
          type="button"
          disabled={checking}
          onClick={handleCheckVerified}
          className="w-full py-2.5 px-4 rounded-xl bg-[#0B1F3A] text-white text-xs sm:text-sm font-semibold hover:bg-[#1D4ED8] transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2"
        >
          <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
          {checking ? 'Checking Verification Status...' : "I've Verified — Continue"}
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            disabled={sending}
            onClick={handleResend}
            className="py-2 px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            {sending ? 'Sending...' : 'Resend Verification Email'}
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="py-2 px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-red-600 hover:border-red-300 inline-flex items-center justify-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out / Switch
          </button>
        </div>
      </div>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, KeyRound, ShieldCheck, UserPlus, X } from 'lucide-react';
import { useAuthModal, type AuthModalMode } from '../contexts/AuthModalContext';
import {
  formatAuthErrorMessage,
  loginWithEmail,
  loginWithGoogle,
  logoutUser,
  registerWithEmail,
  requestPasswordReset,
} from '../services/firebaseAuth';
import { BrandLockup } from './BrandLockup';

const STAFF_ROLES = ['super_admin', 'admin', 'course_manager', 'support_staff', 'instructor'];

export function AuthModal() {
  const { isOpen, mode, setMode, closeAuthModal, redirectTo } = useAuthModal();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [loginPersona, setLoginPersona] = useState<'learner' | 'mentor'>('learner');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [nonStaffEmail, setNonStaffEmail] = useState<string | null>(null);

  useEffect(() => {
    setError('');
    setSuccessMsg('');
    setNonStaffEmail(null);
  }, [mode, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAuthModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, closeAuthModal]);

  const finishAuthNavigation = (role: string) => {
    closeAuthModal();
    if (redirectTo && redirectTo !== '/login' && redirectTo !== '/register' && redirectTo !== '/admin/login') {
      navigate(redirectTo, { replace: true });
      return;
    }
    if (['super_admin', 'admin', 'course_manager', 'support_staff'].includes(role)) {
      navigate('/admin', { replace: true });
    } else if (role === 'instructor') {
      navigate('/instructor/dashboard', { replace: true });
    } else {
      navigate('/student/dashboard', { replace: true });
    }
  };

  const handleGoogle = async () => {
    setError('');
    setNonStaffEmail(null);
    setLoading(true);
    try {
      const prof = await loginWithGoogle();
      if (mode === 'admin' && !STAFF_ROLES.includes(prof.role)) {
        setNonStaffEmail(prof.email);
        setError(`Signed in as ${prof.email} (Student role). Admin privileges are required.`);
        return;
      }
      finishAuthNavigation(prof.role);
    } catch (err) {
      setError(formatAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setNonStaffEmail(null);

    if (mode === 'forgot') {
      setLoading(true);
      try {
        await requestPasswordReset(email);
        setSuccessMsg('Password reset instructions sent if an Email/Password account exists for this address.');
      } catch (err) {
        setError(formatAuthErrorMessage(err));
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === 'register') {
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      if (!acceptedTerms) {
        setError('Please accept the Terms and Conditions to continue.');
        return;
      }
      setLoading(true);
      try {
        const prof = await registerWithEmail({ fullName, email, mobile, password });
        finishAuthNavigation(prof.role);
      } catch (err) {
        setError(formatAuthErrorMessage(err));
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    try {
      const prof = await loginWithEmail(email, password);
      if (mode === 'admin' && !STAFF_ROLES.includes(prof.role)) {
        setNonStaffEmail(prof.email);
        setError(`Signed in as ${prof.email} (Student role). Admin privileges are required.`);
        return;
      }
      finishAuthNavigation(prof.role);
    } catch (err) {
      setError(formatAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (next: AuthModalMode) => {
    setMode(next);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-popup-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={closeAuthModal}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1F3A]/55 backdrop-blur-md overflow-y-auto"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md my-auto rounded-2xl border border-white/60 dark:border-slate-700/70 bg-white/80 dark:bg-slate-900/80 backdrop-blur-2xl shadow-2xl overflow-hidden"
          >
            {/* Subtle top gold-royal hairline */}
            <div className="h-1 w-full bg-gradient-to-r from-[#0B1F3A] via-[#1D4ED8] to-amber-500" />

            <button
              type="button"
              onClick={closeAuthModal}
              aria-label="Close sign in pop-up"
              className="absolute top-4 right-4 p-2 rounded-lg bg-white/60 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 hover:text-[#0B1F3A] dark:hover:text-white transition-all duration-200"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="p-6 sm:p-7 space-y-5">
              <BrandLockup size="sm" />

              {/* Translucent segmented portal switcher */}
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-200/60 dark:bg-slate-800/70 backdrop-blur-sm border border-white/40 dark:border-slate-700/60">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className={`py-2 px-2 rounded-lg text-xs font-semibold transition-all duration-200 whitespace-nowrap ${
                    mode === 'login'
                      ? 'bg-white/95 dark:bg-slate-950/90 text-[#0B1F3A] dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-[#0B1F3A] dark:hover:text-white hover:bg-white/40 dark:hover:bg-slate-700/40'
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className={`py-2 px-2 rounded-lg text-xs font-semibold transition-all duration-200 inline-flex items-center justify-center gap-1 whitespace-nowrap ${
                    mode === 'register'
                      ? 'bg-white/95 dark:bg-slate-950/90 text-[#0B1F3A] dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-[#0B1F3A] dark:hover:text-white hover:bg-white/40 dark:hover:bg-slate-700/40'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Register
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('admin')}
                  className={`py-2 px-2 rounded-lg text-xs font-semibold transition-all duration-200 inline-flex items-center justify-center gap-1 whitespace-nowrap ${
                    mode === 'admin'
                      ? 'bg-[#0B1F3A] text-amber-300 shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-[#0B1F3A] dark:hover:text-white hover:bg-white/40 dark:hover:bg-slate-700/40'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Admin
                </button>
              </div>

              {mode === 'login' && (
                <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60">
                  <button
                    type="button"
                    onClick={() => setLoginPersona('learner')}
                    className={`py-1.5 rounded-md text-[11px] font-semibold transition-colors ${
                      loginPersona === 'learner'
                        ? 'bg-white dark:bg-slate-900 text-[#0B1F3A] dark:text-white shadow-xs'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    Learner Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => setLoginPersona('mentor')}
                    className={`py-1.5 rounded-md text-[11px] font-semibold transition-colors ${
                      loginPersona === 'mentor'
                        ? 'bg-white dark:bg-slate-900 text-[#1D4ED8] dark:text-blue-400 shadow-xs'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    Mentor / Instructor
                  </button>
                </div>
              )}

              <div className="space-y-1">
                <h2
                  id="auth-popup-title"
                  className="text-xl font-bold text-[#0B1F3A] dark:text-white font-display"
                >
                  {mode === 'register'
                    ? 'Create Student Account'
                    : mode === 'admin'
                    ? 'Admin & Staff Console'
                    : mode === 'forgot'
                    ? 'Reset Password'
                    : loginPersona === 'mentor'
                    ? 'Mentor Portal Sign In'
                    : 'Welcome Back'}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {mode === 'register'
                    ? 'Enroll in courses, access study notes, and earn verified certificates.'
                    : mode === 'admin'
                    ? 'Sign in with an authorized Administrator, Course Manager, or Instructor account.'
                    : mode === 'forgot'
                    ? 'Enter your email address to receive a Firebase password reset link.'
                    : loginPersona === 'mentor'
                    ? 'Sign in with your assigned Mentor account to access cohorts and student submissions.'
                    : 'Sign in to continue your courses, mock tests, and learning progress.'}
                </p>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-50/90 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 space-y-2">
                  <p>{error}</p>
                  {nonStaffEmail && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          closeAuthModal();
                          navigate('/student/dashboard');
                        }}
                        className="px-2.5 py-1 rounded-md bg-[#0B1F3A] text-white font-semibold"
                      >
                        Student Dashboard
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await logoutUser();
                          setNonStaffEmail(null);
                          setError('');
                        }}
                        className="px-2.5 py-1 rounded-md border border-red-300 dark:border-red-800 font-semibold"
                      >
                        Switch Account
                      </button>
                    </div>
                  )}
                </div>
              )}

              {successMsg && (
                <div className="p-3 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-700 dark:text-emerald-300">
                  {successMsg}
                </div>
              )}

              {mode !== 'forgot' && (
                <>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleGoogle}
                    className="w-full py-2.5 px-4 rounded-xl border border-slate-300/80 dark:border-slate-700/80 bg-white/60 dark:bg-slate-950/50 backdrop-blur-sm text-xs sm:text-sm font-semibold text-[#0B1F3A] dark:text-slate-100 hover:bg-white/95 dark:hover:bg-slate-800/80 hover:border-amber-500/60 hover:-translate-y-0.5 hover:shadow-md transition-all duration-200"
                  >
                    {mode === 'admin' ? 'Continue with Admin Google Account' : 'Continue with Google'}
                  </button>

                  <div className="relative flex items-center justify-center text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="border-t border-slate-300/70 dark:border-slate-700/70 w-full" />
                    <span className="px-3 shrink-0">or continue with email</span>
                    <span className="border-t border-slate-300/70 dark:border-slate-700/70 w-full" />
                  </div>
                </>
              )}

              <form onSubmit={handleEmailSubmit} className="space-y-3.5">
                {mode === 'register' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={120}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Aarav Sharma"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300/80 dark:border-slate-700/80 bg-white/70 dark:bg-slate-950/70 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Mobile Number
                      </label>
                      <input
                        type="tel"
                        required
                        minLength={6}
                        maxLength={24}
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300/80 dark:border-slate-700/80 bg-white/70 dark:bg-slate-950/70 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={mode === 'admin' ? 'mapeduseva@gmail.com' : 'learner@example.com'}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300/80 dark:border-slate-700/80 bg-white/70 dark:bg-slate-950/70 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  />
                </div>

                {mode !== 'forgot' && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Password
                      </label>
                      {mode !== 'register' && (
                        <button
                          type="button"
                          onClick={() => switchMode('forgot')}
                          className="text-xs font-medium text-[#1D4ED8] dark:text-blue-400 hover:underline"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300/80 dark:border-slate-700/80 bg-white/70 dark:bg-slate-950/70 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                  </div>
                )}

                {mode === 'register' && (
                  <>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Confirm Password
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300/80 dark:border-slate-700/80 bg-white/70 dark:bg-slate-950/70 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                      />
                    </div>
                    <label className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300 pt-0.5">
                      <input
                        type="checkbox"
                        checked={acceptedTerms}
                        onChange={(e) => setAcceptedTerms(e.target.checked)}
                        className="mt-0.5 rounded border-slate-300"
                      />
                      <span>I accept the Terms &amp; Conditions and Privacy Policy.</span>
                    </label>
                  </>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] hover:-translate-y-0.5 hover:shadow-lg transition-all duration-200 disabled:opacity-50 inline-flex items-center justify-center gap-2"
                >
                  {mode === 'forgot' && <KeyRound className="w-4 h-4" />}
                  <span>
                    {loading
                      ? 'Please wait...'
                      : mode === 'register'
                      ? 'Create Account'
                      : mode === 'admin'
                      ? 'Sign In to Admin Console'
                      : mode === 'forgot'
                      ? 'Send Reset Link'
                      : 'Sign In'}
                  </span>
                  {mode !== 'forgot' && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>

              {mode === 'forgot' && (
                <div className="flex items-center justify-between text-xs pt-1">
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline"
                  >
                    Back to Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      closeAuthModal();
                      navigate('/reset-password');
                    }}
                    className="text-slate-500 dark:text-slate-400 hover:text-[#1D4ED8] hover:underline"
                  >
                    Open Reset Portal
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

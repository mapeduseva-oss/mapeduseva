import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { PublicLayout } from '../../components/PublicLayout';
import {
  formatAuthErrorMessage,
  loginWithEmail,
  loginWithGoogle,
  logoutUser,
  registerWithEmail,
  requestPasswordReset,
} from '../../services/firebaseAuth';
import { ShieldCheck } from 'lucide-react';
import { BrandLockup } from '../../components/BrandLockup';

const STAFF_ROLES = ['super_admin', 'admin', 'course_manager', 'support_staff', 'instructor'];

export function LoginPage({ initialMode = 'student' }: { initialMode?: 'student' | 'admin' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const stateFrom = (location.state as { from?: string })?.from;
  const searchParams = new URLSearchParams(location.search);
  const queryMode = searchParams.get('mode') === 'admin' ? 'admin' : initialMode;

  const [loginMode, setLoginMode] = useState<'student' | 'admin'>(queryMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [nonStaffSignedInEmail, setNonStaffSignedInEmail] = useState<string | null>(null);

  const routeAfterAuth = (role: string) => {
    if (loginMode === 'admin' && !STAFF_ROLES.includes(role)) {
      setNonStaffSignedInEmail(email || 'Signed-in account');
      setError(
        'This account currently has a Student role and is not authorized for the Admin Console.'
      );
      return;
    }

    if (stateFrom && stateFrom !== '/login' && stateFrom !== '/admin/login' && stateFrom !== '/register') {
      navigate(stateFrom, { replace: true });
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
    setNonStaffSignedInEmail(null);
    setLoading(true);
    try {
      const prof = await loginWithGoogle();
      if (loginMode === 'admin' && !STAFF_ROLES.includes(prof.role)) {
        setNonStaffSignedInEmail(prof.email);
        setError(
          `Signed in as ${prof.email} (Student role). This account does not have Admin Console privileges.`
        );
        return;
      }
      routeAfterAuth(prof.role);
    } catch (err) {
      setError(formatAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNonStaffSignedInEmail(null);
    setLoading(true);
    try {
      const prof = await loginWithEmail(email, password);
      if (loginMode === 'admin' && !STAFF_ROLES.includes(prof.role)) {
        setNonStaffSignedInEmail(prof.email);
        setError(
          `Signed in as ${prof.email} (Student role). This account does not have Admin Console privileges.`
        );
        return;
      }
      routeAfterAuth(prof.role);
    } catch (err) {
      setError(formatAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchAccount = async () => {
    await logoutUser();
    setNonStaffSignedInEmail(null);
    setError('');
  };

  return (
    <PublicLayout>
      <div className="academy-hero-surface academy-grid-pattern py-16 px-4">
        <div className="max-w-md mx-auto p-7 sm:p-8 rounded-2xl border border-white/60 dark:border-slate-700/70 bg-white/80 dark:bg-slate-900/80 backdrop-blur-2xl shadow-xl space-y-6">
          <BrandLockup size="sm" />

          {/* Portal Mode Selector */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => {
                setLoginMode('student');
                setError('');
                setNonStaffSignedInEmail(null);
              }}
              className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all duration-200 whitespace-nowrap ${
                loginMode === 'student'
                  ? 'bg-white dark:bg-slate-950 text-[#0B1F3A] dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Student Login
            </button>
            <button
              type="button"
              onClick={() => {
                setLoginMode('admin');
                setError('');
                setNonStaffSignedInEmail(null);
              }}
              className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all duration-200 inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                loginMode === 'admin'
                  ? 'bg-[#0B1F3A] text-amber-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Admin Login
            </button>
          </div>

          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold text-[#0B1F3A] dark:text-white font-display">
              {loginMode === 'admin' ? 'Admin & Staff Sign In' : 'Student Sign In'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {loginMode === 'admin'
                ? 'Sign in with an authorized Administrator, Course Manager, Instructor, or Support Staff account.'
                : 'Access your enrolled courses, study materials, and dashboard.'}
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50/90 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 space-y-2">
              <p>{error}</p>
              {nonStaffSignedInEmail && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => navigate('/student/dashboard')}
                    className="px-2.5 py-1 rounded bg-[#0B1F3A] text-white font-semibold"
                  >
                    Open Student Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={handleSwitchAccount}
                    className="px-2.5 py-1 rounded border border-red-300 dark:border-red-800 font-semibold"
                  >
                    Switch Account
                  </button>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleGoogle}
            className="w-full py-2.5 px-4 rounded-xl border border-slate-300/80 dark:border-slate-700 bg-white/60 dark:bg-slate-950/60 backdrop-blur-sm text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-white dark:hover:bg-slate-800 hover:border-amber-500/60 hover:-translate-y-0.5 hover:shadow-md transition-all duration-200"
          >
            {loginMode === 'admin' ? 'Continue with Admin Google Account' : 'Continue with Google'}
          </button>

          <div className="relative flex items-center justify-center text-xs text-slate-400">
            <span className="border-t border-slate-200 dark:border-slate-800 w-full" />
            <span className="px-3 bg-white dark:bg-slate-900 shrink-0">or email</span>
            <span className="border-t border-slate-200 dark:border-slate-800 w-full" />
          </div>

          <form onSubmit={handleEmailLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={loginMode === 'admin' ? 'admin@academy.edu.in' : 'learner@example.com'}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Password
                </label>
                <Link to="/forgot-password" className="text-xs text-[#1D4ED8] hover:underline">
                  Forgot password?
                </Link>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] transition-colors disabled:opacity-50"
            >
              {loading
                ? 'Signing in...'
                : loginMode === 'admin'
                ? 'Sign In to Admin Console'
                : 'Sign In'}
            </button>
          </form>

          {loginMode === 'student' ? (
            <p className="text-xs text-center text-slate-500 dark:text-slate-400">
              New to Professional&apos;s Academy?{' '}
              <Link to="/register" className="font-semibold text-[#1D4ED8] hover:underline">
                Create Student Account
              </Link>
            </p>
          ) : (
          <p className="text-xs text-center text-slate-500 dark:text-slate-400">
              Admin privileges are assigned by the Super Admin via Firebase Role Controls.
            </p>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}

export function AdminLoginPage() {
  return <LoginPage initialMode="admin" />;
}

export function RegisterPage() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      await loginWithGoogle();
      navigate('/student/dashboard', { replace: true });
    } catch (err) {
      setError(formatAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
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
      await registerWithEmail({ fullName, email, mobile, password });
      navigate('/student/dashboard', { replace: true });
    } catch (err) {
      setError(formatAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="academy-hero-surface academy-grid-pattern py-14 px-4">
        <div className="max-w-md mx-auto p-7 sm:p-8 rounded-2xl border border-white/60 dark:border-slate-700/70 bg-white/80 dark:bg-slate-900/80 backdrop-blur-2xl shadow-xl space-y-6">
          <BrandLockup size="sm" />
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold text-[#0B1F3A] dark:text-white font-display">
              Student Registration
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Create your learner profile to enroll in courses and earn certificates.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50/90 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleGoogle}
            className="w-full py-2.5 px-4 rounded-xl border border-slate-300/80 dark:border-slate-700 bg-white/60 dark:bg-slate-950/60 backdrop-blur-sm text-sm font-semibold hover:bg-white dark:hover:bg-slate-800 hover:border-amber-500/60 hover:-translate-y-0.5 hover:shadow-md transition-all duration-200"
          >
            Continue with Google
          </button>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold">Full Name</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold">Mobile Number</label>
              <input
                type="tel"
                required
                minLength={6}
                maxLength={24}
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Confirm Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 pt-1">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 rounded border-slate-300"
              />
              <span>
                I accept the{' '}
                <Link to="/terms" className="text-[#1D4ED8] hover:underline">
                  Terms and Conditions
                </Link>{' '}
                and{' '}
                <Link to="/privacy-policy" className="text-[#1D4ED8] hover:underline">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] transition-colors disabled:opacity-50"
            >
              {loading ? 'Creating Account...' : 'Register Account'}
            </button>
          </form>

          <p className="text-xs text-center text-slate-500">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-[#1D4ED8] hover:underline">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMsg('');
    setLoading(true);
    try {
      await requestPasswordReset(email);
      setMsg('Password reset instructions have been sent to your email address.');
    } catch (err) {
      setError(formatAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="academy-hero-surface academy-grid-pattern py-16 px-4">
        <div className="max-w-md mx-auto p-7 sm:p-8 rounded-2xl border border-white/60 dark:border-slate-700/70 bg-white/80 dark:bg-slate-900/80 backdrop-blur-2xl shadow-xl space-y-5">
          <BrandLockup size="sm" />
          <h1 className="text-2xl font-bold text-[#0B1F3A] dark:text-white font-display">
            Reset Password
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Enter your registered email address to receive a Firebase password reset link.
          </p>
          {msg && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-xs text-emerald-700 dark:text-emerald-300 space-y-1.5">
              <p>{msg}</p>
              <Link to="/reset-password" className="inline-block font-semibold underline">
                Open Password Reset Portal
              </Link>
            </div>
          )}
          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-950/80 text-sm"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#1D4ED8] hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 disabled:opacity-50"
            >
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
          <div className="flex items-center justify-between text-xs">
            <Link to="/login" className="text-[#1D4ED8] hover:underline">
              Back to Sign In
            </Link>
            <Link to="/reset-password" className="text-slate-500 hover:text-[#1D4ED8] hover:underline">
              Have a reset link?
            </Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}

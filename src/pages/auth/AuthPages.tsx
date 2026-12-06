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

import { SeoHead } from '../../components/SeoHead';

const ADMIN_ROLES = ['super_admin', 'admin', 'course_manager', 'support_staff'];

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const stateFrom = (location.state as { from?: string })?.from;

  const [loginPersona, setLoginPersona] = useState<'student' | 'mentor'>('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const routeAfterAuth = (role: string) => {
    if (stateFrom && stateFrom !== '/login' && stateFrom !== '/admin/login' && stateFrom !== '/register') {
      navigate(stateFrom, { replace: true });
      return;
    }
    if (ADMIN_ROLES.includes(role)) {
      navigate('/admin', { replace: true });
    } else if (role === 'instructor') {
      navigate('/instructor/dashboard', { replace: true });
    } else {
      navigate('/student/dashboard', { replace: true });
    }
  };

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      const prof = await loginWithGoogle();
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
    setLoading(true);
    try {
      const prof = await loginWithEmail(email, password);
      routeAfterAuth(prof.role);
    } catch (err) {
      setError(formatAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <SeoHead
        title="Sign In | Student & Mentor Portal"
        description="Sign in as a Student or Mentor / Instructor to access your courses, cohorts, and dashboard."
        canonicalPath="/login"
        noIndex
      />
      <div className="academy-hero-surface academy-grid-pattern py-16 px-4">
        <div className="max-w-md mx-auto p-7 sm:p-8 rounded-2xl border border-white/60 dark:border-slate-700/70 bg-white/80 dark:bg-slate-900/80 backdrop-blur-2xl shadow-xl space-y-6">
          <BrandLockup size="sm" />

          {/* Public Portal Selector: Student & Mentor / Instructor only */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => {
                setLoginPersona('student');
                setError('');
              }}
              className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all duration-200 whitespace-nowrap ${
                loginPersona === 'student'
                  ? 'bg-white dark:bg-slate-950 text-[#0B1F3A] dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Student Login
            </button>
            <button
              type="button"
              onClick={() => {
                setLoginPersona('mentor');
                setError('');
              }}
              className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all duration-200 whitespace-nowrap ${
                loginPersona === 'mentor'
                  ? 'bg-white dark:bg-slate-950 text-[#1D4ED8] dark:text-blue-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Mentor / Instructor
            </button>
          </div>

          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold text-[#0B1F3A] dark:text-white font-display">
              {loginPersona === 'mentor' ? 'Mentor / Instructor Sign In' : 'Student Sign In'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {loginPersona === 'mentor'
                ? 'Sign in with your assigned Mentor / Instructor account to manage cohorts and student submissions.'
                : 'Access your enrolled courses, study materials, and learning dashboard.'}
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50/90 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
              <p>{error}</p>
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleGoogle}
            className="w-full py-2.5 px-4 rounded-xl border border-slate-300/80 dark:border-slate-700 bg-white/60 dark:bg-slate-950/60 backdrop-blur-sm text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-white dark:hover:bg-slate-800 hover:border-amber-500/60 hover:-translate-y-0.5 hover:shadow-md transition-all duration-200"
          >
            Continue with Google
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
                placeholder={loginPersona === 'mentor' ? 'mentor@example.com' : 'learner@example.com'}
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
                : loginPersona === 'mentor'
                ? 'Sign In as Mentor / Instructor'
                : 'Sign In as Student'}
            </button>
          </form>

          {loginPersona === 'student' ? (
            <p className="text-xs text-center text-slate-500 dark:text-slate-400">
              New to Professional&apos;s Academy?{' '}
              <Link to="/register" className="font-semibold text-[#1D4ED8] hover:underline">
                Create Student Account
              </Link>
            </p>
          ) : (
            <p className="text-xs text-center text-slate-500 dark:text-slate-400">
              Mentor / Instructor accounts are provisioned by our Academic Operations team.
            </p>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}

/**
 * Separate, standalone Admin Portal Login (/admin/login).
 * Intentionally decoupled from the public website navigation and not linked publicly.
 */
export function AdminLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const stateFrom = (location.state as { from?: string })?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [unauthorizedEmail, setUnauthorizedEmail] = useState<string | null>(null);

  const handleAuthorizedNavigation = (role: string, userEmail: string) => {
    if (!ADMIN_ROLES.includes(role)) {
      setUnauthorizedEmail(userEmail);
      setError(
        `Signed in as ${userEmail}, which does not have Administrator console privileges.`
      );
      return;
    }
    if (stateFrom && stateFrom.startsWith('/admin') && stateFrom !== '/admin/login') {
      navigate(stateFrom, { replace: true });
      return;
    }
    navigate('/admin', { replace: true });
  };

  const handleGoogle = async () => {
    setError('');
    setUnauthorizedEmail(null);
    setLoading(true);
    try {
      const prof = await loginWithGoogle();
      handleAuthorizedNavigation(prof.role, prof.email);
    } catch (err) {
      setError(formatAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setUnauthorizedEmail(null);
    setLoading(true);
    try {
      const prof = await loginWithEmail(email, password);
      handleAuthorizedNavigation(prof.role, prof.email);
    } catch (err) {
      setError(formatAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchAccount = async () => {
    await logoutUser();
    setUnauthorizedEmail(null);
    setError('');
  };

  return (
    <div className="min-h-screen bg-[#071426] text-slate-100 flex flex-col justify-center items-center px-4 py-12">
      <SeoHead
        title="Admin Console Sign In"
        description="Restricted administrative sign-in portal."
        canonicalPath="/admin/login"
        noIndex
      />
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0B1F3A] shadow-2xl overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-amber-500 via-[#1D4ED8] to-amber-400" />
        <div className="p-7 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-3">
            <BrandLockup size="sm" tone="dark" />
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-semibold uppercase tracking-wider bg-amber-500/15 text-amber-300 border border-amber-400/30">
              <ShieldCheck className="w-3 h-3" />
              Restricted
            </span>
          </div>

          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold text-white font-display">Admin Console Login</h1>
            <p className="text-xs text-slate-300">
              Authorized Administrator, Course Manager, and Support Staff accounts only.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-950/60 border border-red-800 text-xs text-red-200 space-y-2">
              <p>{error}</p>
              {unauthorizedEmail && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleSwitchAccount}
                    className="px-2.5 py-1 rounded border border-red-400/50 text-white font-semibold hover:bg-red-900/50"
                  >
                    Sign Out &amp; Switch Account
                  </button>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleGoogle}
            className="w-full py-2.5 px-4 rounded-xl border border-white/20 bg-white/10 text-sm font-semibold text-white hover:bg-white/15 hover:border-amber-400/60 transition-all duration-200 disabled:opacity-50"
          >
            Continue with Admin Google Account
          </button>

          <div className="relative flex items-center justify-center text-xs text-slate-400">
            <span className="border-t border-slate-700 w-full" />
            <span className="px-3 bg-[#0B1F3A] shrink-0">or admin email</span>
            <span className="border-t border-slate-700 w-full" />
          </div>

          <form onSubmit={handleEmailLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-200">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-700 bg-[#071426] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-200">Password</label>
                <Link to="/forgot-password" className="text-xs text-amber-300 hover:underline">
                  Forgot password?
                </Link>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-700 bg-[#071426] text-sm text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-amber-500 text-[#0B1F3A] text-sm font-bold hover:bg-amber-400 transition-colors disabled:opacity-50"
            >
              {loading ? 'Verifying...' : 'Sign In to Admin Console'}
            </button>
          </form>

          <p className="text-[11px] text-center text-slate-400">
            Admin access is assigned strictly by the Super Admin.
          </p>
        </div>
      </div>
    </div>
  );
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
            Enter your registered email address to receive your MAP EduSeva password reset email.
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

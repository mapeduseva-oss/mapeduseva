import {
  ActionCodeSettings,
  GoogleAuthProvider,
  User,
  applyActionCode,
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  verifyPasswordResetCode,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { createEmailLog, logUserActivity, makeId } from './firestoreService';
import type { UserProfile, UserRole, WebsiteSettings } from '../types/academy';

export const BOOTSTRAPPED_SUPER_ADMIN_EMAIL = 'mapeduseva@gmail.com';
export const DEFAULT_WELCOME_FROM_EMAIL = 'mapeducation@gmail.com';

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

const inFlightProfileSyncs = new Map<string, Promise<UserProfile>>();

function sanitizeFullName(rawName: string | null | undefined, email: string | null | undefined): string {
  const emailPrefix = email?.split('@')[0]?.trim() || '';
  const candidate = (rawName?.trim() || emailPrefix || 'Learner').replace(/\s+/g, ' ');
  if (candidate.length >= 2) {
    return candidate.slice(0, 120);
  }
  return `${candidate || 'Academy'} Learner`.slice(0, 120);
}

export function getActionContinueUrl(path: string): string | undefined {
  if (typeof window === 'undefined') return undefined;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const rawBase = import.meta.env.BASE_URL || '/';
  const useHash =
    import.meta.env.VITE_HASH_ROUTER === 'true' ||
    rawBase === './' ||
    (window.location.hostname.endsWith('.github.io') && rawBase === '/');
  if (useHash) {
    const baseDir = window.location.pathname.endsWith('/')
      ? window.location.pathname
      : `${window.location.pathname.replace(/[^/]*$/, '')}`;
    return `${window.location.origin}${baseDir}#${cleanPath}`;
  }
  const normalizedBase = rawBase === '/' ? '' : rawBase.replace(/\/+$/, '');
  return `${window.location.origin}${normalizedBase}${cleanPath}`;
}

export function resolveApiUrl(apiPath: string): string {
  const clean = apiPath.startsWith('/') ? apiPath : `/${apiPath}`;
  const base = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim().replace(/\/+$/, '');
  return base ? `${base}${clean}` : clean;
}

export async function dispatchWelcomeEmailForUser(
  user: User,
  fullNameOverride?: string
): Promise<{ sent: boolean; configured: boolean; reason?: string; fromEmail: string }> {
  const fallbackFrom = DEFAULT_WELCOME_FROM_EMAIL;
  const recipientEmail = (user.email || '').trim();
  if (!recipientEmail) {
    return { sent: false, configured: false, reason: 'User has no email address.', fromEmail: fallbackFrom };
  }

  let welcomeEnabled = true;
  let fromEmail = fallbackFrom;
  let customSubject = "Welcome to Professional's Academy — Your Learning Journey Begins!";
  let customBody =
    "Welcome to Professional's Academy (A Unit of M.A.P. Enterprises). Your learner account is ready—explore structured courses, focused video tutorials, and mock tests anytime from your Student Dashboard.";

  try {
    const settingsSnap = await getDoc(doc(db, 'websiteSettings', 'main'));
    if (settingsSnap.exists()) {
      const s = settingsSnap.data() as Partial<WebsiteSettings>;
      if (s.welcomeEmailEnabled === false) welcomeEnabled = false;
      if (s.welcomeEmailFrom?.trim()) fromEmail = s.welcomeEmailFrom.trim();
      if (s.welcomeEmailSubject?.trim()) customSubject = s.welcomeEmailSubject.trim();
      if (s.welcomeEmailBody?.trim()) customBody = s.welcomeEmailBody.trim();
    }
  } catch {
    // Use defaults if settings unavailable
  }

  if (!welcomeEnabled) {
    return { sent: false, configured: false, reason: 'Welcome emails disabled by Admin.', fromEmail };
  }

  const displayName = sanitizeFullName(fullNameOverride || user.displayName, recipientEmail);
  let sent = false;
  let configured = false;
  let reason = '';

  try {
    const idToken = await user.getIdToken();
    const res = await fetch(resolveApiUrl('/api/auth/welcome-email'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        fullName: displayName,
        fromEmail,
        customSubject,
        customBody,
      }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const payload = (await res.json()) as {
        sent?: boolean;
        configured?: boolean;
        reason?: string;
        error?: string;
      };
      sent = Boolean(payload.sent);
      configured = Boolean(payload.configured);
      reason = payload.reason || payload.error || '';
    } else {
      reason = 'Static hosting build without active SMTP server endpoint (/api/auth/welcome-email).';
    }
  } catch (err) {
    reason =
      err instanceof Error
        ? err.message
        : 'Welcome mail endpoint unreachable in current hosting environment.';
  }

  await createEmailLog({
    emailId: makeId('eml'),
    userId: user.uid,
    recipientEmail,
    recipientName: displayName,
    fromEmail,
    subject: customSubject,
    type: 'welcome',
    status: sent ? 'sent' : 'queued',
    provider: 'smtp-mapeducation',
    ...(reason && !sent ? { errorMessage: reason } : {}),
  });

  void logUserActivity({
    action: sent ? `Welcome Email Sent (${fromEmail})` : `Welcome Email Queued (${fromEmail})`,
    category: 'email',
    userId: user.uid,
    userEmail: recipientEmail,
    userName: displayName,
    resourceType: 'email',
    resourceId: recipientEmail,
    details: sent ? `Delivered to ${recipientEmail}` : reason || 'Queued in Firestore emailLogs',
  });

  return { sent, configured, reason, fromEmail };
}

export async function triggerManualWelcomeEmailTest(): Promise<{
  sent: boolean;
  configured: boolean;
  reason?: string;
  fromEmail: string;
}> {
  if (!auth.currentUser) {
    throw new Error('Sign in required to send a test welcome email.');
  }
  return dispatchWelcomeEmailForUser(auth.currentUser, auth.currentUser.displayName || undefined);
}

async function performSyncUserProfileOnAuth(
  user: User,
  extra?: { fullName?: string; mobile?: string }
): Promise<UserProfile> {
  const userRef = doc(db, 'users', user.uid);
  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
  }

  const isBootstrappedAdmin =
    user.emailVerified && user.email?.toLowerCase() === BOOTSTRAPPED_SUPER_ADMIN_EMAIL;

  if (!snap.exists()) {
    const safeEmail = (user.email?.trim() || `${user.uid}@user.local`).slice(0, 254);
    const fullName = sanitizeFullName(extra?.fullName || user.displayName, user.email);
    const profile: UserProfile = {
      uid: user.uid,
      fullName,
      email: safeEmail,
      mobile: (extra?.mobile?.trim() || '').slice(0, 24),
      photoURL: (user.photoURL?.trim() || '').slice(0, 1000),
      role: isBootstrappedAdmin ? 'super_admin' : 'student',
      status: 'active',
      emailVerified: Boolean(user.emailVerified),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(userRef, profile);
      void logUserActivity({
        action: 'New Account Registered',
        category: 'auth',
        userId: user.uid,
        userEmail: safeEmail,
        userName: fullName,
        resourceType: 'user',
        resourceId: user.uid,
        details: `Role: ${profile.role}`,
      });
      void dispatchWelcomeEmailForUser(user, fullName);
      return profile;
    } catch (err) {
      // Handle rare cross-tab race where another listener created users/{uid} simultaneously
      try {
        const retrySnap = await getDoc(userRef);
        if (retrySnap.exists()) {
          const existingRetry = retrySnap.data() as UserProfile;
          return {
            ...existingRetry,
            role: isBootstrappedAdmin ? 'super_admin' : existingRetry.role,
            emailVerified: Boolean(user.emailVerified),
          };
        }
      } catch {
        // Fall through to structured Firestore error reporting
      }
      handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}`);
    }
  }

  const existingData = snap.data() as UserProfile;

  // Check if user has an active staff record in admins/{uid}
  let effectiveRole: UserRole = existingData.role;
  if (isBootstrappedAdmin) {
    effectiveRole = 'super_admin';
  } else {
    try {
      const adminSnap = await getDoc(doc(db, 'admins', user.uid));
      if (adminSnap.exists() && adminSnap.data().status === 'active') {
        effectiveRole = adminSnap.data().role as UserRole;
      }
    } catch {
      // Non-admins do not have list/read on other admins, own doc read is permitted
    }
  }

  // Sync emailVerified if changed
  if (existingData.emailVerified !== user.emailVerified) {
    try {
      await updateDoc(userRef, {
        emailVerified: user.emailVerified,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Ignore non-critical sync failure
    }
  }

  return {
    ...existingData,
    role: effectiveRole,
    emailVerified: user.emailVerified,
  };
}

export async function syncUserProfileOnAuth(
  user: User,
  extra?: { fullName?: string; mobile?: string }
): Promise<UserProfile> {
  const existingPromise = inFlightProfileSyncs.get(user.uid);
  if (existingPromise && !extra?.fullName && !extra?.mobile) {
    return existingPromise;
  }

  const syncPromise = performSyncUserProfileOnAuth(user, extra).finally(() => {
    if (inFlightProfileSyncs.get(user.uid) === syncPromise) {
      inFlightProfileSyncs.delete(user.uid);
    }
  });
  inFlightProfileSyncs.set(user.uid, syncPromise);
  return syncPromise;
}

export async function loginWithGoogle(): Promise<UserProfile> {
  const result = await signInWithPopup(auth, googleProvider);
  const profile = await syncUserProfileOnAuth(result.user);
  void logUserActivity({
    action: 'User Signed In (Google)',
    category: 'auth',
    userId: result.user.uid,
    userEmail: profile.email,
    userName: profile.fullName,
    resourceType: 'user',
    resourceId: result.user.uid,
  });
  return profile;
}

export async function registerWithEmail(params: {
  fullName: string;
  email: string;
  mobile: string;
  password: string;
}): Promise<UserProfile> {
  const cred = await createUserWithEmailAndPassword(auth, params.email.trim(), params.password);
  await updateProfile(cred.user, { displayName: params.fullName.trim() });
  try {
    const continueUrl = getActionContinueUrl('/reset-password');
    if (continueUrl) {
      await sendEmailVerification(cred.user, { url: continueUrl, handleCodeInApp: false });
    } else {
      await sendEmailVerification(cred.user);
    }
  } catch (err) {
    try {
      await sendEmailVerification(cred.user);
    } catch (fallbackErr) {
      console.warn('Email verification dispatch note:', fallbackErr || err);
    }
  }
  return syncUserProfileOnAuth(cred.user, {
    fullName: params.fullName,
    mobile: params.mobile,
  });
}

export async function loginWithEmail(email: string, password: string): Promise<UserProfile> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  const profile = await syncUserProfileOnAuth(cred.user);
  void logUserActivity({
    action: 'User Signed In (Email)',
    category: 'auth',
    userId: cred.user.uid,
    userEmail: profile.email,
    userName: profile.fullName,
    resourceType: 'user',
    resourceId: cred.user.uid,
  });
  return profile;
}

export async function resendVerificationEmail(): Promise<void> {
  if (!auth.currentUser) throw new Error('No authenticated session.');
  try {
    const continueUrl = getActionContinueUrl('/reset-password');
    if (continueUrl) {
      await sendEmailVerification(auth.currentUser, { url: continueUrl, handleCodeInApp: false });
      return;
    }
  } catch {
    // Fallback to default verification dispatch if continueUrl fails validation
  }
  await sendEmailVerification(auth.currentUser);
}

async function sendClientPasswordResetFallback(
  trimmedEmail: string,
  continueUrl: string | undefined
): Promise<void> {
  try {
    if (continueUrl && !continueUrl.includes('#')) {
      const actionSettings: ActionCodeSettings = {
        url: continueUrl,
        handleCodeInApp: true,
      };
      await sendPasswordResetEmail(auth, trimmedEmail, actionSettings);
    } else {
      await sendPasswordResetEmail(auth, trimmedEmail);
    }
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/unauthorized-continue-uri' || code === 'auth/invalid-continue-uri') {
      await sendPasswordResetEmail(auth, trimmedEmail);
    } else {
      throw err;
    }
  }
}

export async function requestPasswordReset(email: string): Promise<void> {
  const trimmedEmail = email.trim().toLowerCase();
  if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    throw new Error('Please enter a valid email address.');
  }

  const continueUrl = getActionContinueUrl('/reset-password');
  let usedBackendReset = false;

  try {
    const res = await fetch(resolveApiUrl('/api/auth/password-reset'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: trimmedEmail,
        continueUrl,
      }),
    });

    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const payload = (await res.json()) as {
        sent?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !payload.sent) {
        throw new Error(
          payload.error || 'Unable to send password reset email right now. Please try again.'
        );
      }
      usedBackendReset = true;
    } else {
      // Static hosting (e.g., GitHub Pages) returns HTML 404 when no backend API is hosted at this origin
      await sendClientPasswordResetFallback(trimmedEmail, continueUrl);
    }
  } catch (err) {
    // Network unreachable (offline/CORS/static host without API) -> fallback to Firebase Auth client reset
    if (err instanceof TypeError) {
      await sendClientPasswordResetFallback(trimmedEmail, continueUrl);
    } else {
      throw err;
    }
  }

  if (auth.currentUser) {
    void createEmailLog({
      emailId: makeId('eml'),
      userId: auth.currentUser.uid,
      recipientEmail: trimmedEmail,
      recipientName: auth.currentUser.displayName || '',
      fromEmail: usedBackendReset ? 'MAP EduSeva Team' : DEFAULT_WELCOME_FROM_EMAIL,
      subject: 'Reset Your MAP EduSeva Password',
      type: 'password_reset',
      status: 'sent',
      provider: usedBackendReset ? 'hostinger-smtp' : 'firebase-auth',
    });
    void logUserActivity({
      action: 'Password Reset Requested',
      category: 'auth',
      userId: auth.currentUser.uid,
      userEmail: trimmedEmail,
      resourceType: 'user',
      resourceId: trimmedEmail,
    });
  }
}

export async function verifyPasswordResetActionCode(oobCode: string): Promise<string> {
  return verifyPasswordResetCode(auth, oobCode);
}

export async function confirmPasswordResetWithCode(
  oobCode: string,
  newPassword: string
): Promise<void> {
  await confirmPasswordReset(auth, oobCode, newPassword);
}

export async function applyEmailActionCode(oobCode: string): Promise<void> {
  await applyActionCode(auth, oobCode);
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}

export async function updateOwnProfile(
  uid: string,
  updates: { fullName: string; mobile: string; photoURL?: string }
): Promise<void> {
  const userRef = doc(db, 'users', uid);
  try {
    await updateDoc(userRef, {
      fullName: updates.fullName.trim(),
      mobile: updates.mobile.trim(),
      photoURL: updates.photoURL ?? '',
      updatedAt: serverTimestamp(),
    });
    if (auth.currentUser) {
      const authPhoto =
        updates.photoURL && !updates.photoURL.startsWith('data:') && updates.photoURL.length <= 1500
          ? updates.photoURL
          : auth.currentUser.photoURL && auth.currentUser.photoURL.length <= 1500
          ? auth.currentUser.photoURL
          : undefined;
      await updateProfile(auth.currentUser, {
        displayName: updates.fullName.trim(),
        ...(authPhoto ? { photoURL: authPhoto } : {}),
      });
    }
    void logUserActivity({
      action: 'Updated Own Profile',
      category: 'auth',
      userId: uid,
      userName: updates.fullName.trim(),
      resourceType: 'user',
      resourceId: uid,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export function formatAuthErrorMessage(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  switch (code) {
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled yet. Please contact support.';
    case 'auth/email-already-in-use':
      return 'An account with this email address already exists. Please sign in instead.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email address or password.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/expired-action-code':
      return 'This reset link has expired. Please request a new password reset link.';
    case 'auth/invalid-action-code':
      return 'This password reset link is invalid or has already been used. Please request a fresh reset email.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing authentication.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    default: {
      const raw = error instanceof Error ? error.message : 'Authentication failed. Please try again.';
      // Never expose internal Firebase project numbers, database IDs, or raw SDK prefixes to users
      return raw
        .replace(/^Firebase:\s*/i, '')
        .replace(/\(auth\/[^)]+\)\.?/gi, '')
        .replace(/gen-lang-client-\d+(\.firebaseapp\.com)?/gi, 'MAP EduSeva')
        .replace(/ai-studio-[a-z0-9-]+/gi, 'account')
        .trim() || 'Authentication failed. Please try again.';
    }
  }
}

import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import type { UserProfile, UserRole } from '../types/academy';

export const BOOTSTRAPPED_SUPER_ADMIN_EMAIL = 'mapeduseva@gmail.com';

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
    const profile: UserProfile = {
      uid: user.uid,
      fullName: sanitizeFullName(extra?.fullName || user.displayName, user.email),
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
  return syncUserProfileOnAuth(result.user);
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
    await sendEmailVerification(cred.user);
  } catch (err) {
    console.warn('Email verification dispatch note:', err);
  }
  return syncUserProfileOnAuth(cred.user, {
    fullName: params.fullName,
    mobile: params.mobile,
  });
}

export async function loginWithEmail(email: string, password: string): Promise<UserProfile> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return syncUserProfileOnAuth(cred.user);
}

export async function resendVerificationEmail(): Promise<void> {
  if (!auth.currentUser) throw new Error('No authenticated session.');
  await sendEmailVerification(auth.currentUser);
}

export async function requestPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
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
      await updateProfile(auth.currentUser, {
        displayName: updates.fullName.trim(),
        photoURL: updates.photoURL || auth.currentUser.photoURL || undefined,
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export function formatAuthErrorMessage(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  switch (code) {
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication -> Sign-in method). Please use Google Sign-In or enable Email/Password in Firebase Console.';
    case 'auth/email-already-in-use':
      return 'An account with this email address already exists. Please sign in instead.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email address or password.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing authentication.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    default:
      return error instanceof Error ? error.message : 'Authentication failed. Please try again.';
  }
}

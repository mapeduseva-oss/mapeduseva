import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '../services/firebase';
import {
  BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
  syncUserProfileOnAuth,
} from '../services/firebaseAuth';
import type { UserProfile, UserRole } from '../types/academy';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  role: UserRole;
  authReady: boolean;
  isEmailVerified: boolean;
  isSuperAdmin: boolean;
  isAdmin: boolean;
  isStaff: boolean;
  isInstructor: boolean;
  refreshProfile: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [emailVerifiedState, setEmailVerifiedState] = useState(false);

  const loadProfile = useCallback(async (user: User | null) => {
    if (!user) {
      setProfile(null);
      setEmailVerifiedState(false);
      setAuthReady(true);
      return;
    }
    setEmailVerifiedState(Boolean(user.emailVerified));
    try {
      const p = await syncUserProfileOnAuth(user);
      setProfile(p);
      setEmailVerifiedState(Boolean(user.emailVerified));
    } catch (err) {
      console.error('Failed to load user profile:', err);
    } finally {
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setEmailVerifiedState(Boolean(user?.emailVerified));
      loadProfile(user);
    });
    return () => unsub();
  }, [loadProfile]);

  const refreshProfile = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    if (auth.currentUser.emailVerified) {
      await auth.currentUser.getIdToken(true);
    }
    setFirebaseUser(auth.currentUser);
    const verified = Boolean(auth.currentUser.emailVerified);
    setEmailVerifiedState(verified);
    await loadProfile(auth.currentUser);
    return verified;
  }, [loadProfile]);

  const isEmailVerified = Boolean(
    firebaseUser && (emailVerifiedState || firebaseUser.emailVerified)
  );

  const isBootstrappedSuperAdmin = Boolean(
    isEmailVerified &&
      firebaseUser?.email?.toLowerCase() === BOOTSTRAPPED_SUPER_ADMIN_EMAIL
  );

  const role: UserRole = isBootstrappedSuperAdmin
    ? 'super_admin'
    : profile?.role || 'student';

  const isSuperAdmin = role === 'super_admin';
  const isAdmin = role === 'super_admin' || role === 'admin';
  const isStaff =
    role === 'super_admin' ||
    role === 'admin' ||
    role === 'course_manager' ||
    role === 'instructor' ||
    role === 'support_staff';
  const isInstructor = role === 'instructor' || isAdmin;

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        role,
        authReady,
        isEmailVerified,
        isSuperAdmin,
        isAdmin,
        isStaff,
        isInstructor,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

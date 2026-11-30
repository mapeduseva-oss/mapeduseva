import React, { createContext, useCallback, useContext, useState } from 'react';

export type AuthModalMode = 'login' | 'register' | 'admin' | 'forgot';

interface AuthModalContextValue {
  isOpen: boolean;
  mode: AuthModalMode;
  redirectTo: string | null;
  openAuthModal: (mode?: AuthModalMode, redirectTo?: string) => void;
  setMode: (mode: AuthModalMode) => void;
  closeAuthModal: () => void;
}

const AuthModalContext = createContext<AuthModalContextValue | undefined>(undefined);

export function AuthModalProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<AuthModalMode>('login');
  const [redirectTo, setRedirectTo] = useState<string | null>(null);

  const openAuthModal = useCallback((nextMode: AuthModalMode = 'login', nextRedirect?: string) => {
    setMode(nextMode);
    setRedirectTo(nextRedirect || null);
    setIsOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsOpen(false);
    setRedirectTo(null);
  }, []);

  return (
    <AuthModalContext.Provider
      value={{
        isOpen,
        mode,
        redirectTo,
        openAuthModal,
        setMode,
        closeAuthModal,
      }}
    >
      {children}
    </AuthModalContext.Provider>
  );
}

export function useAuthModal() {
  const ctx = useContext(AuthModalContext);
  if (!ctx) throw new Error('useAuthModal must be used inside AuthModalProvider');
  return ctx;
}

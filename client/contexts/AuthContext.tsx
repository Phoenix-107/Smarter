import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { DailyRoutine, UserPublic, WellnessProfile } from '@/types/wellness';
import { setUnauthorizedHandler } from '@/services/api';
import { authService, type Session } from '@/services/auth';
import { syncReminders } from '@/services/notifications';

type Status = 'loading' | 'signedOut' | 'signedIn';

interface AuthContextValue {
  status: Status;
  user: UserPublic | null;
  profile: WellnessProfile | null;
  routine: DailyRoutine | null;
  isOnboarded: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (p: { fullName: string; email: string; password: string; age: number }) => Promise<void>;
  signInDemo: () => Promise<void>;
  signOut: () => Promise<void>;
  setProfile: (profile: WellnessProfile) => void;
  setRoutine: (routine: DailyRoutine) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [user, setUser] = useState<UserPublic | null>(null);
  const [profile, setProfile] = useState<WellnessProfile | null>(null);
  const [routine, setRoutine] = useState<DailyRoutine | null>(null);

  const applySession = useCallback((s: Session | null) => {
    setUser(s?.user ?? null);
    setProfile(s?.profile ?? null);
    setRoutine(s?.routine ?? null);
    setStatus(s ? 'signedIn' : 'signedOut');
  }, []);

  const signOut = useCallback(async () => {
    await authService.logout();
    applySession(null);
  }, [applySession]);

  useEffect(() => {
    setUnauthorizedHandler(() => void signOut());
    authService.restore().then(applySession).catch(() => applySession(null));
    return () => setUnauthorizedHandler(null);
  }, [applySession, signOut]);

  // Keep local reminders aligned with the saved profile + routine.
  useEffect(() => {
    if (status === 'signedIn' && profile && routine) {
      syncReminders(profile, routine).catch(() => undefined);
    }
  }, [status, profile, routine]);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      profile,
      routine,
      isOnboarded: Boolean(profile?.onboardingCompleted && routine),
      signIn: async (email, password) => applySession(await authService.login(email, password)),
      signUp: async (p) => applySession(await authService.register(p)),
      signInDemo: async () => applySession(await authService.loginDemo()),
      signOut,
      setProfile,
      setRoutine,
    }),
    [status, user, profile, routine, applySession, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>.');
  return ctx;
}

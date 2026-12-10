import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import type { DailyRoutine, UserPublic, WellnessProfile } from '@/types/wellness';
import { api, setSessionToken } from './api';

const TOKEN_KEY = 'bango_bie_token';

export interface Session {
  user: UserPublic;
  profile: WellnessProfile | null;
  routine: DailyRoutine | null;
}

async function storeToken(token: string): Promise<void> {
  if (Platform.OS === 'web') {
    globalThis.localStorage?.setItem(TOKEN_KEY, token);
    return;
  }
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

async function readToken(): Promise<string | null> {
  if (Platform.OS === 'web') return globalThis.localStorage?.getItem(TOKEN_KEY) ?? null;
  return SecureStore.getItemAsync(TOKEN_KEY);
}

async function clearToken(): Promise<void> {
  if (Platform.OS === 'web') {
    globalThis.localStorage?.removeItem(TOKEN_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

async function startSession(auth: { token: string; user: UserPublic; profile: WellnessProfile | null }): Promise<Session> {
  setSessionToken(auth.token);
  await storeToken(auth.token);
  const { routine } = await api.getRoutine();
  return { user: auth.user, profile: auth.profile, routine };
}

export const authService = {
  /** Restores a saved session on app start. Returns null when there is no valid session. */
  async restore(): Promise<Session | null> {
    const token = await readToken();
    if (!token) return null;
    setSessionToken(token);
    try {
      const { user, profile } = await api.getProfile();
      const { routine } = await api.getRoutine();
      return { user, profile, routine };
    } catch {
      await this.logout();
      return null;
    }
  },
  async login(email: string, password: string): Promise<Session> {
    return startSession(await api.login({ email: email.trim().toLowerCase(), password }));
  },
  async register(p: { fullName: string; email: string; password: string; age: number }): Promise<Session> {
    return startSession(await api.register({ ...p, email: p.email.trim().toLowerCase() }));
  },
  async loginDemo(): Promise<Session> {
    return startSession(await api.loginDemo());
  },
  async logout(): Promise<void> {
    setSessionToken(null);
    await clearToken();
  },
};

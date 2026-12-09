import { Platform } from 'react-native';
import type {
  ActivityCatalogItem, ActivityLog, ChatMessage, ChatSession, DailyNutritionTotals, DailyRoutine,
  FoodItem, KnowledgeSource, MealLog, MoodLog, Recommendation, SleepLog, TimeWindow, UserPublic,
  VitalRecord, WellnessProfile, WellnessSummary,
} from '@/types/wellness';

const DEFAULT_URL = Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL || DEFAULT_URL).replace(/\/$/, '');
const TIMEOUT_MS = 20000;

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
    this.name = 'ApiError';
  }
}

let sessionToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function setSessionToken(token: string | null): void {
  sessionToken = token;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${API_BASE_URL}/api${path}`, { ...options, headers, signal: controller.signal });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401 && sessionToken) onUnauthorized?.();
      throw new ApiError(data.error || `Request failed (${res.status})`, res.status);
    }
    return data as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if ((err as Error).name === 'AbortError') throw new ApiError('The server took too long to respond.', 0);
    throw new ApiError(`Cannot reach the Bango Bie server at ${API_BASE_URL}.`, 0);
  } finally {
    clearTimeout(timer);
  }
}

const json = (method: string, body?: unknown): RequestInit => ({
  method,
  body: body === undefined ? undefined : JSON.stringify(body),
});

type AuthResult = { token: string; user: UserPublic; profile: WellnessProfile | null };

export const api = {
  // auth
  register: (p: { fullName: string; email: string; password: string; age: number }) =>
    request<AuthResult>('/auth/register', json('POST', p)),
  login: (p: { email: string; password: string }) => request<AuthResult>('/auth/login', json('POST', p)),
  loginDemo: () => request<AuthResult>('/auth/demo', json('POST')),

  // profile + routine
  getProfile: () => request<{ user: UserPublic; profile: WellnessProfile | null }>('/profile'),
  saveWellnessProfile: (p: Omit<WellnessProfile, 'id' | 'userId' | 'onboardingCompleted' | 'updatedAt'>) =>
    request<{ profile: WellnessProfile }>('/profile/wellness', json('PUT', p)),
  updateNotifications: (p: {
    notificationEnabled: boolean; quietHoursStart: string; quietHoursEnd: string; reminderCategories: string[];
  }) => request<{ profile: WellnessProfile }>('/profile/notifications', json('PATCH', p)),
  getRoutine: () => request<{ routine: DailyRoutine | null }>('/routine'),
  saveRoutine: (p: {
    wakeTime: string; sleepTime: string; workScheduleType: DailyRoutine['workScheduleType']; availableWindows: TimeWindow[];
  }) => request<{ routine: DailyRoutine }>('/routine', json('PUT', p)),

  // activities
  listActivities: () => request<{ activities: ActivityCatalogItem[] }>('/activities'),
  getRecommendations: () => request<{ recommendations: Recommendation[] }>('/recommendations'),
  refreshRecommendations: () => request<{ recommendations: Recommendation[] }>('/recommendations/refresh', json('POST')),
  actOnRecommendation: (
    id: string,
    p: { action: 'accept' | 'complete' | 'postpone' | 'dismiss'; postponeWindow?: string; perceivedEffort?: number; notes?: string }
  ) => request<{ recommendation: Recommendation }>(`/recommendations/${encodeURIComponent(id)}/action`, json('POST', p)),
  getActivityLogs: () => request<{ logs: ActivityLog[] }>('/activity-logs'),
  logCustomActivity: (p: {
    activityId: string; status: 'completed' | 'skipped'; durationMinutes: number; perceivedEffort?: number; notes?: string;
  }) => request<{ log: ActivityLog }>('/activity-logs', json('POST', p)),

  // nutrition
  listFoods: (query?: string) =>
    request<{ foods: FoodItem[] }>(`/foods${query ? `?q=${encodeURIComponent(query)}` : ''}`),
  getMeals: () => request<{ meals: MealLog[]; todayTotals: DailyNutritionTotals }>('/meals'),
  logMeal: (p: { mealType: MealLog['mealType']; items: { foodId: string; servings: number }[] }) =>
    request<{ meal: MealLog; todayTotals: DailyNutritionTotals }>('/meals', json('POST', p)),
  deleteMeal: (id: string) =>
    request<{ deleted: boolean; todayTotals: DailyNutritionTotals }>(`/meals/${encodeURIComponent(id)}`, json('DELETE')),

  // wellness
  getWellnessHistory: () =>
    request<{ vitals: VitalRecord[]; sleepLogs: SleepLog[]; moodLogs: MoodLog[]; summary: WellnessSummary }>('/wellness/history'),
  getWellnessSummary: () => request<{ summary: WellnessSummary }>('/wellness/summary'),
  logVital: (p: {
    systolicBp?: number | null; diastolicBp?: number | null; heartRate?: number | null;
    weightKg?: number | null; hydrationMl?: number | null; notes?: string;
  }) => request<{ record: VitalRecord }>('/wellness/vitals', json('POST', p)),
  logSleep: (p: { durationHours: number; qualityRating: number; bedtime: string; wakeTime: string; notes?: string }) =>
    request<{ record: SleepLog }>('/wellness/sleep', json('POST', p)),
  logMood: (p: { moodScore: number; stressLevel: number; energyLevel: number; reflection?: string }) =>
    request<{ record: MoodLog }>('/wellness/mood', json('POST', p)),

  // assistant
  listKnowledgeSources: () => request<{ sources: KnowledgeSource[] }>('/knowledge-sources'),
  listChatSessions: () => request<{ sessions: ChatSession[] }>('/assistant/sessions'),
  getChatMessages: (sessionId: string) =>
    request<{ messages: ChatMessage[] }>(`/assistant/sessions/${encodeURIComponent(sessionId)}/messages`),
  sendChatMessage: (p: { sessionId?: string; message: string }) =>
    request<{ session: ChatSession; userMessage: ChatMessage; assistantMessage: ChatMessage }>('/assistant/chat', json('POST', p)),
};

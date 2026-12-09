export interface UserPublic {
  id: string;
  email: string;
  fullName: string;
  age: number;
  isDemo: boolean;
  createdAt: string;
}

export interface WellnessProfile {
  id: string;
  userId: string;
  primaryGoal: string;
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'vigorous';
  availableEnvironments: string[];
  availableEquipment: string[];
  physicalLimitations: string[];
  dietaryPreferences: string[];
  dailyCalorieTarget: number;
  notificationEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  reminderCategories: string[];
  onboardingCompleted: boolean;
  updatedAt: string;
}

export interface TimeWindow {
  id: string;
  label: string;
  start: string;
  end: string;
  preferredEnvironment: string;
}

export interface DailyRoutine {
  id: string;
  userId: string;
  wakeTime: string;
  sleepTime: string;
  workScheduleType: 'fixed_desk' | 'hybrid_desk' | 'shift_work' | 'flexible';
  availableWindows: TimeWindow[];
  updatedAt: string;
}

export interface ActivityCatalogItem {
  id: string;
  title: string;
  category: string;
  environment: string;
  requiredEquipment: string[];
  contraindications: string[];
  durationMinutes: number;
  intensity: 'low' | 'moderate' | 'vigorous';
  caloriesEstimate: number;
  instructions: string[];
  benefitSummary: string;
  imageUrl: string | null;
  compatible?: boolean;
  compatibilityNote?: string;
}

export interface Recommendation {
  id: string;
  userId: string;
  activityId: string;
  activityTitle: string;
  category: string;
  environment: string;
  intensity: string;
  imageUrl: string | null;
  scheduledWindow: string;
  targetDate: string;
  reason: string;
  instructions: string[];
  durationMinutes: number;
  status: 'pending' | 'accepted' | 'completed' | 'postponed' | 'dismissed';
  adaptationNote: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLog {
  id: string;
  userId: string;
  recommendationId: string | null;
  activityId: string;
  activityTitle: string;
  status: 'completed' | 'skipped' | 'postponed';
  durationMinutes: number;
  perceivedEffort: number | null;
  notes: string | null;
  loggedAt: string;
}

export interface FoodItem {
  id: string;
  name: string;
  category: string;
  servingLabel: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  tags: string[];
}

export interface MealLog {
  id: string;
  userId: string;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'drink';
  items: { foodId: string; name: string; servings: number }[];
  totalCalories: number;
  totalProteinG: number;
  totalCarbsG: number;
  totalFatG: number;
  totalFiberG: number;
  feedbackSummary: string;
  loggedAt: string;
}

export interface DailyNutritionTotals {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  targetCalories: number;
  mealCount: number;
}

export interface VitalRecord {
  id: string;
  userId: string;
  systolicBp: number | null;
  diastolicBp: number | null;
  heartRate: number | null;
  weightKg: number | null;
  hydrationMl: number | null;
  notes: string | null;
  educationalNote: string;
  recordedAt: string;
}

export interface SleepLog {
  id: string;
  userId: string;
  durationHours: number;
  qualityRating: number;
  bedtime: string;
  wakeTime: string;
  notes: string | null;
  loggedAt: string;
}

export interface MoodLog {
  id: string;
  userId: string;
  moodScore: number;
  stressLevel: number;
  energyLevel: number;
  reflection: string | null;
  loggedAt: string;
}

export interface WellnessSummary {
  periodLabel: string;
  dailyCompletedActivities: number;
  weeklyCompletedActivities: number;
  weeklyActivityMinutes: number;
  averageSleepHours: number | null;
  averageMoodScore: number | null;
  averageStressLevel: number | null;
  latestVitals: VitalRecord | null;
  todayCalories: number;
  dailyCalorieTarget: number;
  habitInsights: string[];
  nonDiagnosticNotice: string;
}

export interface KnowledgeCitation {
  id: string;
  title: string;
  organization: string;
}

export interface KnowledgeSource {
  id: string;
  topic: string;
  title: string;
  organization: string;
  summary: string;
  guidancePoints: string[];
  keywords: string[];
}

export interface ChatSession {
  id: string;
  userId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  sessionId: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  citations: KnowledgeCitation[];
  safetyNotice: string | null;
  createdAt: string;
}

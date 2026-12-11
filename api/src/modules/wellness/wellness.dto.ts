export interface LogVitalRecordDto {
  systolicBp?: number | null;
  diastolicBp?: number | null;
  heartRate?: number | null;
  weightKg?: number | null;
  hydrationMl?: number | null;
  notes?: string;
}

export interface VitalRecordDto {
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

export interface LogSleepDto {
  durationHours: number;
  qualityRating: number;
  bedtime: string;
  wakeTime: string;
  notes?: string;
}

export interface SleepLogDto {
  id: string;
  userId: string;
  durationHours: number;
  qualityRating: number;
  bedtime: string;
  wakeTime: string;
  notes: string | null;
  loggedAt: string;
}

export interface LogMoodDto {
  moodScore: number;
  stressLevel: number;
  energyLevel: number;
  reflection?: string;
}

export interface MoodLogDto {
  id: string;
  userId: string;
  moodScore: number;
  stressLevel: number;
  energyLevel: number;
  reflection: string | null;
  loggedAt: string;
}

export interface WellnessSummaryDto {
  periodLabel: string;
  dailyCompletedActivities: number;
  weeklyCompletedActivities: number;
  weeklyActivityMinutes: number;
  averageSleepHours: number | null;
  averageMoodScore: number | null;
  averageStressLevel: number | null;
  latestVitals: VitalRecordDto | null;
  todayCalories: number;
  dailyCalorieTarget: number;
  habitInsights: string[];
  nonDiagnosticNotice: string;
}

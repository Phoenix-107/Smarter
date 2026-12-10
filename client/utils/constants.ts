import type { DailyRoutine, WellnessProfile } from '@/types/wellness';

export interface Option {
  id: string;
  label: string;
}

export const ENVIRONMENTS: Option[] = [
  { id: 'home', label: 'Home' },
  { id: 'outdoor', label: 'Outdoor / Park' },
  { id: 'office', label: 'Office / Desk' },
  { id: 'gym', label: 'Gym' },
];

export const EQUIPMENT: Option[] = [
  { id: 'none', label: 'No equipment' },
  { id: 'mat', label: 'Exercise mat' },
  { id: 'resistance_bands', label: 'Resistance bands' },
  { id: 'dumbbells', label: 'Dumbbells' },
];

export const LIMITATIONS: Option[] = [
  { id: 'knee_pain', label: 'Knee sensitivity' },
  { id: 'lower_back_pain', label: 'Lower back stiffness' },
  { id: 'shoulder_impingement', label: 'Shoulder discomfort' },
  { id: 'severe_ankle_injury', label: 'Ankle limitation' },
];

export const DIETARY_PREFERENCES: Option[] = [
  { id: 'vegetarian', label: 'Vegetarian' },
  { id: 'vegan', label: 'Vegan' },
  { id: 'gluten_free', label: 'Gluten free' },
  { id: 'high_protein', label: 'High protein' },
];

export const ACTIVITY_LEVELS: { id: WellnessProfile['activityLevel']; label: string }[] = [
  { id: 'sedentary', label: 'Sedentary' },
  { id: 'light', label: 'Light' },
  { id: 'moderate', label: 'Moderate' },
  { id: 'vigorous', label: 'Vigorous' },
];

export const WORK_SCHEDULES: { id: DailyRoutine['workScheduleType']; label: string }[] = [
  { id: 'fixed_desk', label: 'Fixed desk' },
  { id: 'hybrid_desk', label: 'Hybrid' },
  { id: 'shift_work', label: 'Shift work' },
  { id: 'flexible', label: 'Flexible' },
];

export const REMINDER_CATEGORIES: Option[] = [
  { id: 'exercise', label: 'Exercise reminders' },
  { id: 'hydration', label: 'Hydration nudges' },
  { id: 'sleep', label: 'Evening wind-down' },
];

export const MEAL_TYPES: Option[] = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'dinner', label: 'Dinner' },
  { id: 'snack', label: 'Snack' },
  { id: 'drink', label: 'Drink' },
];

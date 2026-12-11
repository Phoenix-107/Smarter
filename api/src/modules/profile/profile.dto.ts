export interface RegisterUserDto {
  fullName: string;
  email: string;
  password: string;
  age: number;
}

export interface LoginUserDto {
  email: string;
  password: string;
}

export interface UpdateWellnessProfileDto {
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
}

export interface UpdateNotificationSettingsDto {
  notificationEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  reminderCategories: string[];
}

export interface UserPublicDto {
  id: string;
  email: string;
  fullName: string;
  age: number;
  isDemo: boolean;
  createdAt: string;
}

export interface WellnessProfileDto {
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

export interface ScheduledReminderDto {
  id: string;
  category: string;
  title: string;
  body: string;
  timeHHMM: string;
  allowed: boolean;
  reason: string;
}

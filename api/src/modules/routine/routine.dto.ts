export interface TimeWindowDto {
  id: string;
  label: string;
  start: string;
  end: string;
  preferredEnvironment: string;
}

export interface UpsertRoutineDto {
  wakeTime: string;
  sleepTime: string;
  workScheduleType: 'fixed_desk' | 'hybrid_desk' | 'shift_work' | 'flexible';
  availableWindows: TimeWindowDto[];
}

export interface DailyRoutineDto {
  id: string;
  userId: string;
  wakeTime: string;
  sleepTime: string;
  workScheduleType: 'fixed_desk' | 'hybrid_desk' | 'shift_work' | 'flexible';
  availableWindows: TimeWindowDto[];
  updatedAt: string;
}

export interface ActivityCatalogDto {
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

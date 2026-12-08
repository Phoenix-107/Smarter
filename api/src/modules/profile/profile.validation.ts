import type {
  LoginUserDto,
  RegisterUserDto,
  UpdateNotificationSettingsDto,
  UpdateWellnessProfileDto,
} from './profile.dto';

export interface ValidationResult<T> {
  valid: boolean;
  errors: string[];
  value?: T;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HHMM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
const VALID_ACTIVITY_LEVELS = new Set(['sedentary', 'light', 'moderate', 'vigorous']);

export function validateRegisterDto(raw: unknown): ValidationResult<RegisterUserDto> {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Registration payload is required.'] };
  }
  const input = raw as Record<string, unknown>;
  const fullName = typeof input.fullName === 'string' ? input.fullName.trim() : '';
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = typeof input.password === 'string' ? input.password : '';
  const age = typeof input.age === 'number' ? input.age : Number(input.age);

  if (fullName.length < 2) errors.push('Full name must be at least 2 characters.');
  if (!EMAIL_RE.test(email)) errors.push('A valid email address is required.');
  if (password.length < 8) errors.push('Password must be at least 8 characters.');
  if (!Number.isFinite(age) || age < 13 || age > 110) {
    errors.push('Age must be between 13 and 110 years.');
  }

  if (errors.length > 0) return { valid: false, errors };
  return {
    valid: true,
    errors: [],
    value: { fullName, email, password, age: Math.round(age) },
  };
}

export function validateLoginDto(raw: unknown): ValidationResult<LoginUserDto> {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Login credentials are required.'] };
  }
  const input = raw as Record<string, unknown>;
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = typeof input.password === 'string' ? input.password : '';
  if (!EMAIL_RE.test(email)) errors.push('Valid email address is required.');
  if (!password) errors.push('Password is required.');
  if (errors.length > 0) return { valid: false, errors };
  return { valid: true, errors: [], value: { email, password } };
}

export function validateWellnessProfileDto(raw: unknown): ValidationResult<UpdateWellnessProfileDto> {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Wellness profile data is required.'] };
  }
  const input = raw as Record<string, unknown>;
  const primaryGoal = typeof input.primaryGoal === 'string' ? input.primaryGoal.trim() : '';
  const activityLevel = typeof input.activityLevel === 'string' ? input.activityLevel : '';
  const availableEnvironments = Array.isArray(input.availableEnvironments)
    ? input.availableEnvironments.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
    : [];
  const availableEquipment = Array.isArray(input.availableEquipment)
    ? input.availableEquipment.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
    : [];
  const physicalLimitations = Array.isArray(input.physicalLimitations)
    ? input.physicalLimitations.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
    : [];
  const dietaryPreferences = Array.isArray(input.dietaryPreferences)
    ? input.dietaryPreferences.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
    : [];
  const dailyCalorieTarget =
    typeof input.dailyCalorieTarget === 'number'
      ? input.dailyCalorieTarget
      : Number(input.dailyCalorieTarget || 2000);
  const notificationEnabled = typeof input.notificationEnabled === 'boolean' ? input.notificationEnabled : true;
  const quietHoursStart = typeof input.quietHoursStart === 'string' ? input.quietHoursStart : '22:00';
  const quietHoursEnd = typeof input.quietHoursEnd === 'string' ? input.quietHoursEnd : '07:00';
  const reminderCategories = Array.isArray(input.reminderCategories)
    ? input.reminderCategories.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
    : ['exercise', 'hydration'];

  if (primaryGoal.length < 4) errors.push('Primary wellness goal is required.');
  if (!VALID_ACTIVITY_LEVELS.has(activityLevel)) {
    errors.push('Activity level must be sedentary, light, moderate, or vigorous.');
  }
  if (availableEnvironments.length === 0) {
    errors.push('Select at least one available workout environment.');
  }
  if (!Number.isFinite(dailyCalorieTarget) || dailyCalorieTarget < 1200 || dailyCalorieTarget > 4500) {
    errors.push('Daily calorie target must be between 1200 and 4500 kcal.');
  }
  if (!HHMM_RE.test(quietHoursStart) || !HHMM_RE.test(quietHoursEnd)) {
    errors.push('Quiet hours must use valid 24-hour HH:MM timestamps.');
  }

  if (errors.length > 0) return { valid: false, errors };
  return {
    valid: true,
    errors: [],
    value: {
      primaryGoal,
      activityLevel: activityLevel as UpdateWellnessProfileDto['activityLevel'],
      availableEnvironments,
      availableEquipment: availableEquipment.length > 0 ? availableEquipment : ['none'],
      physicalLimitations,
      dietaryPreferences,
      dailyCalorieTarget: Math.round(dailyCalorieTarget),
      notificationEnabled,
      quietHoursStart,
      quietHoursEnd,
      reminderCategories,
    },
  };
}

export function validateNotificationSettingsDto(raw: unknown): ValidationResult<UpdateNotificationSettingsDto> {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Notification settings payload is required.'] };
  }
  const input = raw as Record<string, unknown>;
  const notificationEnabled = typeof input.notificationEnabled === 'boolean' ? input.notificationEnabled : null;
  const quietHoursStart = typeof input.quietHoursStart === 'string' ? input.quietHoursStart : '';
  const quietHoursEnd = typeof input.quietHoursEnd === 'string' ? input.quietHoursEnd : '';
  const reminderCategories = Array.isArray(input.reminderCategories)
    ? input.reminderCategories.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
    : [];

  if (notificationEnabled === null) errors.push('notificationEnabled boolean is required.');
  if (!HHMM_RE.test(quietHoursStart) || !HHMM_RE.test(quietHoursEnd)) {
    errors.push('Quiet hours must be formatted as HH:MM.');
  }

  if (errors.length > 0) return { valid: false, errors };
  return {
    valid: true,
    errors: [],
    value: {
      notificationEnabled: Boolean(notificationEnabled),
      quietHoursStart,
      quietHoursEnd,
      reminderCategories,
    },
  };
}

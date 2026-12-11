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

// Constants
const HHMM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

// Used for LOGIN only. Deliberately lenient so existing accounts can always sign in
// even if registration rules are tightened later.
const LOGIN_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Used for REGISTRATION. ASCII-only, bounded labels (no catastrophic backtracking).
const REGISTER_EMAIL_RE =
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

// Letters/marks in any script, plus space, period, apostrophe and hyphen. Must start with a letter.
const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M} .'’-]*$/u;

// Control chars, zero-width/bidi characters and line separators.
// eslint-disable-next-line no-control-regex
const INVISIBLE_RE = /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u2028-\u202E\u2060-\u2064\uFEFF]/g;

const LIMITS = {
  nameMin: 2,
  nameMax: 80,
  emailMax: 254,
  emailLocalMax: 64,
  passwordMin: 8,
  // scrypt is synchronous in password.ts: an unbounded password is a cheap way to stall the event loop.
  passwordMax: 128,
  ageMin: 13,
  ageMax: 110,
  goalMin: 4,
  goalMax: 200,
  listMax: 12,
  calorieMin: 1200,
  calorieMax: 4500,
};

const VALID_ACTIVITY_LEVELS = new Set(['sedentary', 'light', 'moderate', 'vigorous']);

// Allowlists mirror client/utils/constants.ts and the seeded catalog's contraindication keys.
// Free-text values here would silently fail to match catalog contraindications (a safety problem),
// and they are also interpolated into the LLM prompt (an injection surface).
const ALLOWED_ENVIRONMENTS = new Set(['home', 'outdoor', 'office', 'gym']);
const ALLOWED_EQUIPMENT = new Set(['none', 'mat', 'resistance_bands', 'dumbbells']);
const ALLOWED_LIMITATIONS = new Set([
  'knee_pain',
  'lower_back_pain',
  'shoulder_impingement',
  'severe_ankle_injury',
  'ankle_injury',
  'high_blood_pressure_uncontrolled',
]);
const ALLOWED_DIETARY = new Set([
  'vegetarian',
  'vegan',
  'gluten_free',
  'high_protein',
  'high_fiber',
  'pescatarian_friendly',
]);
const ALLOWED_REMINDER_CATEGORIES = new Set(['exercise', 'hydration', 'sleep', 'posture']);

const COMMON_PASSWORDS = new Set([
  'password',
  'password1',
  'password123',
  '12345678',
  '123456789',
  '1234567890',
  'qwertyuiop',
  'qwerty123',
  'iloveyou',
  'letmein123',
  'welcome123',
  'admin1234',
  'bangobie',
]);

// Helpers

function isPlainObject(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw);
}

/** Unicode-normalise, strip invisible characters, collapse runs of whitespace, trim. */
function cleanText(value: string): string {
  return value.normalize('NFC').replace(INVISIBLE_RE, '').replace(/\s+/g, ' ').trim();
}

/**
 * Splits a normalised full name into first and family name.
 * - "Maya Lin"            -> { firstName: 'Maya', lastName: 'Lin' }
 * - "Jean-Luc van Dyke"   -> { firstName: 'Jean-Luc', lastName: 'van Dyke' }
 * - "Sukarno" (mononym)   -> { firstName: 'Sukarno', lastName: '' }
 * Name order differs across cultures, so treat this as a display helper, never as identity data.
 */
export function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const parts = cleanText(fullName).split(' ').filter(Boolean);
  if (parts.length === 0) return { firstName: '', lastName: '' };
  return { firstName: parts[0], lastName: parts.slice(1).join(' ') };
}

/** Accepts a real integer, or a string made only of digits. Rejects '', null, [5], '0x1F', '1e1', 12.5, true. */
function parseStrictInteger(value: unknown, maxDigits = 6): number | null {
  if (typeof value === 'number') return Number.isInteger(value) ? value : null;
  if (typeof value === 'string' && new RegExp(`^\\d{1,${maxDigits}}$`).test(value.trim())) {
    return Number(value.trim());
  }
  return null;
}

/**
 * Reads an optional list and checks it against an allowlist.
 * - missing/null  -> fallback
 * - not an array, too long, non-string or unknown item -> error (nothing is silently dropped)
 */
function readAllowedList(
  value: unknown,
  allowed: Set<string>,
  label: string,
  errors: string[],
  fallback: string[]
): string[] {
  if (value === undefined || value === null) return fallback;
  if (!Array.isArray(value)) {
    errors.push(`${label} must be a list.`);
    return fallback;
  }
  if (value.length > LIMITS.listMax) {
    errors.push(`${label} can contain at most ${LIMITS.listMax} items.`);
    return fallback;
  }
  const out = new Set<string>();
  for (const item of value) {
    if (typeof item !== 'string') {
      errors.push(`${label} must only contain text values.`);
      return fallback;
    }
    const key = item.trim().toLowerCase();
    if (!allowed.has(key)) {
      errors.push(`${label}: '${cleanText(item).slice(0, 40)}' is not a supported option.`);
      continue;
    }
    out.add(key);
  }
  return [...out];
}

function readHHMM(value: unknown, fallback: string | null, label: string, errors: string[]): string {
  if ((value === undefined || value === null) && fallback !== null) return fallback;
  if (typeof value !== 'string' || !HHMM_RE.test(value.trim())) {
    errors.push(`${label} must use valid 24-hour HH:MM format.`);
    return fallback ?? '';
  }
  return value.trim();
}

function checkQuietHoursDiffer(start: string, end: string, errors: string[]): void {
  // profile.rules.canDeliverNotification treats start === end as an empty range (never quiet).
  if (HHMM_RE.test(start) && HHMM_RE.test(end) && start === end) {
    errors.push('Quiet hours start and end must be different times.');
  }
}

function readEmail(value: unknown): string {
  return typeof value === 'string' ? value.normalize('NFKC').trim().toLowerCase() : '';
}

// ---------------------------------------------------------------------------
// Registration
// ---------------------------------------------------------------------------

export function validateRegisterDto(raw: unknown): ValidationResult<RegisterUserDto> {
  const errors: string[] = [];
  if (!isPlainObject(raw)) {
    return { valid: false, errors: ['Registration payload is required.'] };
  }
  const input = raw;

  // Name: normalised so "  Maya   Lin " becomes "Maya Lin" and can be split reliably.
  const fullName = typeof input.fullName === 'string' ? cleanText(input.fullName) : '';
  const email = readEmail(input.email);
  const password = typeof input.password === 'string' ? input.password : '';
  const age = parseStrictInteger(input.age, 3);

  if (fullName.length < LIMITS.nameMin || fullName.length > LIMITS.nameMax) {
    errors.push(`Full name must be between ${LIMITS.nameMin} and ${LIMITS.nameMax} characters.`);
  } else if (!NAME_RE.test(fullName)) {
    errors.push('Full name may only contain letters, spaces, hyphens, apostrophes and periods.');
  }

  const [localPart = ''] = email.split('@');
  if (email.length > LIMITS.emailMax || localPart.length > LIMITS.emailLocalMax || !REGISTER_EMAIL_RE.test(email)) {
    errors.push('A valid email address is required.');
  }

  if (password.length < LIMITS.passwordMin) {
    errors.push(`Password must be at least ${LIMITS.passwordMin} characters.`);
  } else if (password.length > LIMITS.passwordMax) {
    errors.push(`Password must be ${LIMITS.passwordMax} characters or fewer.`);
  } else if (password.trim().length === 0) {
    errors.push('Password cannot be only whitespace.');
  } else {
    const lowered = password.toLowerCase();
    if (
      COMMON_PASSWORDS.has(lowered) ||
      lowered === email ||
      (localPart.length >= 4 && lowered.includes(localPart))
    ) {
      errors.push('Choose a password that is harder to guess (not common, and not based on your email).');
    }
  }

  if (age === null || age < LIMITS.ageMin || age > LIMITS.ageMax) {
    errors.push(`Age must be a whole number between ${LIMITS.ageMin} and ${LIMITS.ageMax} years.`);
  }

  if (errors.length > 0) return { valid: false, errors };
  return {
    valid: true,
    errors: [],
    value: { fullName, email, password, age: age as number },
  };
}

// ---------------------------------------------------------------------------
// Login
// ---------------------------------------------------------------------------

export function validateLoginDto(raw: unknown): ValidationResult<LoginUserDto> {
  const errors: string[] = [];
  if (!isPlainObject(raw)) {
    return { valid: false, errors: ['Login credentials are required.'] };
  }
  const input = raw;
  const email = readEmail(input.email);
  const password = typeof input.password === 'string' ? input.password : '';

  if (email.length > LIMITS.emailMax || !LOGIN_EMAIL_RE.test(email)) {
    errors.push('Valid email address is required.');
  }
  if (!password) errors.push('Password is required.');
  // Upper bound only. Never apply strength rules at login.
  if (password.length > LIMITS.passwordMax) errors.push('Invalid email or password.');

  if (errors.length > 0) return { valid: false, errors };
  return { valid: true, errors: [], value: { email, password } };
}

// ---------------------------------------------------------------------------
// Wellness profile
// ---------------------------------------------------------------------------

export function validateWellnessProfileDto(raw: unknown): ValidationResult<UpdateWellnessProfileDto> {
  const errors: string[] = [];
  if (!isPlainObject(raw)) {
    return { valid: false, errors: ['Wellness profile data is required.'] };
  }
  const input = raw;

  const primaryGoal = typeof input.primaryGoal === 'string' ? cleanText(input.primaryGoal) : '';
  const activityLevel = typeof input.activityLevel === 'string' ? input.activityLevel.trim().toLowerCase() : '';

  const availableEnvironments = readAllowedList(
    input.availableEnvironments,
    ALLOWED_ENVIRONMENTS,
    'Environments',
    errors,
    []
  );
  const availableEquipment = readAllowedList(input.availableEquipment, ALLOWED_EQUIPMENT, 'Equipment', errors, []);
  const physicalLimitations = readAllowedList(
    input.physicalLimitations,
    ALLOWED_LIMITATIONS,
    'Physical limitations',
    errors,
    []
  );
  const dietaryPreferences = readAllowedList(
    input.dietaryPreferences,
    ALLOWED_DIETARY,
    'Dietary preferences',
    errors,
    []
  );
  const reminderCategories = readAllowedList(
    input.reminderCategories,
    ALLOWED_REMINDER_CATEGORIES,
    'Reminder categories',
    errors,
    ['exercise', 'hydration']
  );

  // Calories: missing/null/'' -> default; anything else must be a clean integer.
  let dailyCalorieTarget = 2000;
  const rawCalories = input.dailyCalorieTarget;
  if (rawCalories !== undefined && rawCalories !== null && rawCalories !== '') {
    const parsed = parseStrictInteger(rawCalories, 5);
    if (parsed === null || parsed < LIMITS.calorieMin || parsed > LIMITS.calorieMax) {
      errors.push(`Daily calorie target must be a whole number between ${LIMITS.calorieMin} and ${LIMITS.calorieMax} kcal.`);
    } else {
      dailyCalorieTarget = parsed;
    }
  }

  // A present-but-wrong-type value is an error. Previously the string "false" silently became true.
  let notificationEnabled = true;
  if (input.notificationEnabled !== undefined && input.notificationEnabled !== null) {
    if (typeof input.notificationEnabled === 'boolean') notificationEnabled = input.notificationEnabled;
    else errors.push('notificationEnabled must be true or false.');
  }

  const quietHoursStart = readHHMM(input.quietHoursStart, '22:00', 'Quiet hours start', errors);
  const quietHoursEnd = readHHMM(input.quietHoursEnd, '07:00', 'Quiet hours end', errors);
  checkQuietHoursDiffer(quietHoursStart, quietHoursEnd, errors);

  if (primaryGoal.length < LIMITS.goalMin) errors.push('Primary wellness goal is required.');
  if (primaryGoal.length > LIMITS.goalMax) {
    errors.push(`Primary wellness goal must be ${LIMITS.goalMax} characters or fewer.`);
  }
  if (!VALID_ACTIVITY_LEVELS.has(activityLevel)) {
    errors.push('Activity level must be sedentary, light, moderate, or vigorous.');
  }
  if (availableEnvironments.length === 0 && !errors.some((e) => e.startsWith('Environments'))) {
    errors.push('Select at least one available workout environment.');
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
      dailyCalorieTarget,
      notificationEnabled,
      quietHoursStart,
      quietHoursEnd,
      reminderCategories,
    },
  };
}

// ---------------------------------------------------------------------------
// Notification settings
// ---------------------------------------------------------------------------

export function validateNotificationSettingsDto(raw: unknown): ValidationResult<UpdateNotificationSettingsDto> {
  const errors: string[] = [];
  if (!isPlainObject(raw)) {
    return { valid: false, errors: ['Notification settings payload is required.'] };
  }
  const input = raw;

  if (typeof input.notificationEnabled !== 'boolean') {
    errors.push('notificationEnabled boolean is required.');
  }
  const quietHoursStart = readHHMM(input.quietHoursStart, null, 'Quiet hours start', errors);
  const quietHoursEnd = readHHMM(input.quietHoursEnd, null, 'Quiet hours end', errors);
  checkQuietHoursDiffer(quietHoursStart, quietHoursEnd, errors);

  // Required here (an omitted list used to silently switch every reminder category off). An empty list is allowed.
  if (!Array.isArray(input.reminderCategories)) {
    errors.push('reminderCategories list is required.');
  }
  const reminderCategories = readAllowedList(
    input.reminderCategories,
    ALLOWED_REMINDER_CATEGORIES,
    'Reminder categories',
    errors,
    []
  );

  if (errors.length > 0) return { valid: false, errors };
  return {
    valid: true,
    errors: [],
    value: {
      notificationEnabled: input.notificationEnabled as boolean,
      quietHoursStart,
      quietHoursEnd,
      reminderCategories,
    },
  };
}

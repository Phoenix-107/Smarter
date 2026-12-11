import type { ValidationResult } from '../profile/profile.validation';
import type { TimeWindowDto, UpsertRoutineDto } from './routine.dto';

const HHMM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
const VALID_SCHEDULES = new Set(['fixed_desk', 'hybrid_desk', 'shift_work', 'flexible']);

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function validateUpsertRoutineDto(raw: unknown): ValidationResult<UpsertRoutineDto> {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Daily routine payload is required.'] };
  }
  const input = raw as Record<string, unknown>;
  const wakeTime = typeof input.wakeTime === 'string' ? input.wakeTime.trim() : '';
  const sleepTime = typeof input.sleepTime === 'string' ? input.sleepTime.trim() : '';
  const workScheduleType = typeof input.workScheduleType === 'string' ? input.workScheduleType : '';
  const rawWindows = Array.isArray(input.availableWindows) ? input.availableWindows : [];

  if (!HHMM_RE.test(wakeTime)) errors.push('Wake time must use HH:MM format.');
  if (!HHMM_RE.test(sleepTime)) errors.push('Sleep time must use HH:MM format.');
  if (!VALID_SCHEDULES.has(workScheduleType)) {
    errors.push('Work schedule type must be fixed_desk, hybrid_desk, shift_work, or flexible.');
  }

  const availableWindows: TimeWindowDto[] = [];
  for (let i = 0; i < rawWindows.length; i++) {
    const w = rawWindows[i] as Record<string, unknown>;
    const label = typeof w?.label === 'string' ? w.label.trim() : '';
    const start = typeof w?.start === 'string' ? w.start.trim() : '';
    const end = typeof w?.end === 'string' ? w.end.trim() : '';
    const preferredEnvironment =
      typeof w?.preferredEnvironment === 'string' ? w.preferredEnvironment.trim() : 'home';

    if (!label) errors.push(`Window ${i + 1}: label is required.`);
    if (!HHMM_RE.test(start) || !HHMM_RE.test(end)) {
      errors.push(`Window ${i + 1}: start and end must use HH:MM format.`);
    } else if (toMinutes(end) <= toMinutes(start)) {
      errors.push(`Window ${i + 1}: end time must be after start time.`);
    }

    availableWindows.push({
      id: typeof w?.id === 'string' && w.id ? w.id : `win_${i + 1}`,
      label: label || `Window ${i + 1}`,
      start,
      end,
      preferredEnvironment,
    });
  }

  if (availableWindows.length === 0) {
    errors.push('Configure at least one daily available activity window.');
  }

  if (errors.length > 0) return { valid: false, errors };
  return {
    valid: true,
    errors: [],
    value: {
      wakeTime,
      sleepTime,
      workScheduleType: workScheduleType as UpsertRoutineDto['workScheduleType'],
      availableWindows,
    },
  };
}

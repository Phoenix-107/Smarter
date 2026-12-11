import type { ValidationResult } from '../profile/profile.validation';
import type { LogMoodDto, LogSleepDto, LogVitalRecordDto } from './wellness.dto';

const HHMM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function validateVitalRecordDto(raw: unknown): ValidationResult<LogVitalRecordDto> {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Vital measurement payload is required.'] };
  }
  const input = raw as Record<string, unknown>;

  const parseOptNum = (v: unknown) =>
    v === undefined || v === null || v === '' ? null : Number(v);

  const systolicBp = parseOptNum(input.systolicBp);
  const diastolicBp = parseOptNum(input.diastolicBp);
  const heartRate = parseOptNum(input.heartRate);
  const weightKg = parseOptNum(input.weightKg);
  const hydrationMl = parseOptNum(input.hydrationMl);
  const notes = typeof input.notes === 'string' ? input.notes.trim() : undefined;

  if (systolicBp === null && diastolicBp === null && heartRate === null && weightKg === null && hydrationMl === null) {
    errors.push('Enter at least one wellness measurement to log.');
  }

  if ((systolicBp !== null && diastolicBp === null) || (systolicBp === null && diastolicBp !== null)) {
    errors.push('Provide both systolic and diastolic blood pressure values together.');
  }
  if (systolicBp !== null && (!Number.isFinite(systolicBp) || systolicBp < 70 || systolicBp > 250)) {
    errors.push('Systolic blood pressure must be between 70 and 250 mmHg.');
  }
  if (diastolicBp !== null && (!Number.isFinite(diastolicBp) || diastolicBp < 40 || diastolicBp > 150)) {
    errors.push('Diastolic blood pressure must be between 40 and 150 mmHg.');
  }
  if (systolicBp !== null && diastolicBp !== null && diastolicBp >= systolicBp) {
    errors.push('Systolic pressure must be greater than diastolic pressure.');
  }
  if (heartRate !== null && (!Number.isFinite(heartRate) || heartRate < 35 || heartRate > 220)) {
    errors.push('Heart rate must be between 35 and 220 bpm.');
  }
  if (weightKg !== null && (!Number.isFinite(weightKg) || weightKg < 25 || weightKg > 300)) {
    errors.push('Weight must be between 25 and 300 kg.');
  }
  if (hydrationMl !== null && (!Number.isFinite(hydrationMl) || hydrationMl < 0 || hydrationMl > 8000)) {
    errors.push('Hydration intake must be between 0 and 8000 ml.');
  }

  if (errors.length > 0) return { valid: false, errors };
  return {
    valid: true,
    errors: [],
    value: {
      systolicBp: systolicBp !== null ? Math.round(systolicBp) : null,
      diastolicBp: diastolicBp !== null ? Math.round(diastolicBp) : null,
      heartRate: heartRate !== null ? Math.round(heartRate) : null,
      weightKg: weightKg !== null ? Math.round(weightKg * 10) / 10 : null,
      hydrationMl: hydrationMl !== null ? Math.round(hydrationMl) : null,
      notes,
    },
  };
}

export function validateSleepDto(raw: unknown): ValidationResult<LogSleepDto> {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Sleep record payload is required.'] };
  }
  const input = raw as Record<string, unknown>;
  const durationHours = Number(input.durationHours);
  const qualityRating = Number(input.qualityRating);
  const bedtime = typeof input.bedtime === 'string' ? input.bedtime.trim() : '';
  const wakeTime = typeof input.wakeTime === 'string' ? input.wakeTime.trim() : '';
  const notes = typeof input.notes === 'string' ? input.notes.trim() : undefined;

  if (!Number.isFinite(durationHours) || durationHours <= 0 || durationHours > 24) {
    errors.push('Sleep duration must be greater than 0 and up to 24 hours.');
  }
  if (!Number.isFinite(qualityRating) || qualityRating < 1 || qualityRating > 5) {
    errors.push('Sleep quality rating must be between 1 and 5.');
  }
  if (!HHMM_RE.test(bedtime) || !HHMM_RE.test(wakeTime)) {
    errors.push('Bedtime and wake time must use HH:MM format.');
  }

  if (errors.length > 0) return { valid: false, errors };
  return {
    valid: true,
    errors: [],
    value: {
      durationHours: Math.round(durationHours * 10) / 10,
      qualityRating: Math.round(qualityRating),
      bedtime,
      wakeTime,
      notes,
    },
  };
}

export function validateMoodDto(raw: unknown): ValidationResult<LogMoodDto> {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Mood check-in payload is required.'] };
  }
  const input = raw as Record<string, unknown>;
  const moodScore = Number(input.moodScore);
  const stressLevel = Number(input.stressLevel);
  const energyLevel = Number(input.energyLevel);
  const reflection = typeof input.reflection === 'string' ? input.reflection.trim() : undefined;

  if (!Number.isFinite(moodScore) || moodScore < 1 || moodScore > 5) {
    errors.push('Mood score must be between 1 and 5.');
  }
  if (!Number.isFinite(stressLevel) || stressLevel < 1 || stressLevel > 5) {
    errors.push('Stress level must be between 1 and 5.');
  }
  if (!Number.isFinite(energyLevel) || energyLevel < 1 || energyLevel > 5) {
    errors.push('Energy level must be between 1 and 5.');
  }

  if (errors.length > 0) return { valid: false, errors };
  return {
    valid: true,
    errors: [],
    value: {
      moodScore: Math.round(moodScore),
      stressLevel: Math.round(stressLevel),
      energyLevel: Math.round(energyLevel),
      reflection,
    },
  };
}

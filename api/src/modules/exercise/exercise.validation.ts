import type { ValidationResult } from '../profile/profile.validation';
import type { LogCustomActivityDto, RecommendationActionDto } from './exercise.dto';

const VALID_ACTIONS = new Set(['accept', 'complete', 'postpone', 'dismiss']);

export function validateRecommendationActionDto(raw: unknown): ValidationResult<RecommendationActionDto> {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Action payload is required.'] };
  }
  const input = raw as Record<string, unknown>;
  const action = typeof input.action === 'string' ? input.action : '';
  if (!VALID_ACTIONS.has(action)) {
    errors.push('Action must be accept, complete, postpone, or dismiss.');
  }
  const postponeWindow = typeof input.postponeWindow === 'string' ? input.postponeWindow.trim() : undefined;
  const perceivedEffort =
    input.perceivedEffort !== undefined && input.perceivedEffort !== null
      ? Number(input.perceivedEffort)
      : undefined;
  const notes = typeof input.notes === 'string' ? input.notes.trim() : undefined;

  if (perceivedEffort !== undefined && (!Number.isFinite(perceivedEffort) || perceivedEffort < 1 || perceivedEffort > 5)) {
    errors.push('Perceived effort must be between 1 and 5.');
  }
  if (action === 'postpone' && postponeWindow && postponeWindow.length < 3) {
    errors.push('Provide a valid target window label when postponing.');
  }

  if (errors.length > 0) return { valid: false, errors };
  return {
    valid: true,
    errors: [],
    value: {
      action: action as RecommendationActionDto['action'],
      postponeWindow,
      perceivedEffort,
      notes,
    },
  };
}

export function validateLogCustomActivityDto(raw: unknown): ValidationResult<LogCustomActivityDto> {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Activity log payload is required.'] };
  }
  const input = raw as Record<string, unknown>;
  const activityId = typeof input.activityId === 'string' ? input.activityId.trim() : '';
  const status = input.status === 'skipped' ? 'skipped' : input.status === 'completed' ? 'completed' : '';
  const durationMinutes = Number(input.durationMinutes);
  const perceivedEffort =
    input.perceivedEffort !== undefined && input.perceivedEffort !== null
      ? Number(input.perceivedEffort)
      : undefined;
  const notes = typeof input.notes === 'string' ? input.notes.trim() : undefined;

  if (!activityId) errors.push('activityId is required.');
  if (!status) errors.push('status must be completed or skipped.');
  if (!Number.isFinite(durationMinutes) || durationMinutes < 1 || durationMinutes > 240) {
    errors.push('durationMinutes must be between 1 and 240.');
  }
  if (perceivedEffort !== undefined && (!Number.isFinite(perceivedEffort) || perceivedEffort < 1 || perceivedEffort > 5)) {
    errors.push('perceivedEffort must be between 1 and 5.');
  }

  if (errors.length > 0) return { valid: false, errors };
  return {
    valid: true,
    errors: [],
    value: {
      activityId,
      status: status as 'completed' | 'skipped',
      durationMinutes: Math.round(durationMinutes),
      perceivedEffort,
      notes,
    },
  };
}

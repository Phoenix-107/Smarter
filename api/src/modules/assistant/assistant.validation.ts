import type { ValidationResult } from '../profile/profile.validation';
import type { SendChatMessageDto } from './assistant.dto';

export function validateSendChatMessageDto(raw: unknown): ValidationResult<SendChatMessageDto> {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Message payload is required.'] };
  }
  const input = raw as Record<string, unknown>;
  const message = typeof input.message === 'string' ? input.message.trim() : '';
  const sessionId = typeof input.sessionId === 'string' && input.sessionId.trim() ? input.sessionId.trim() : undefined;

  if (message.length < 2) {
    errors.push('Please enter a wellness question or message (at least 2 characters).');
  }
  if (message.length > 1500) {
    errors.push('Message must be 1500 characters or fewer.');
  }

  if (errors.length > 0) return { valid: false, errors };
  return { valid: true, errors: [], value: { sessionId, message } };
}

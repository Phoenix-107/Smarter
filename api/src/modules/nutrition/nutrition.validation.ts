import type { ValidationResult } from '../profile/profile.validation';
import type { LogMealDto, MealItemInputDto, MealType } from './nutrition.dto';

const VALID_MEAL_TYPES = new Set(['breakfast', 'lunch', 'dinner', 'snack', 'drink']);

export function validateLogMealDto(raw: unknown): ValidationResult<LogMealDto> {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Meal payload is required.'] };
  }
  const input = raw as Record<string, unknown>;
  const mealType = typeof input.mealType === 'string' ? input.mealType : '';
  const rawItems = Array.isArray(input.items) ? input.items : [];

  if (!VALID_MEAL_TYPES.has(mealType)) {
    errors.push('Meal type must be breakfast, lunch, dinner, snack, or drink.');
  }
  if (rawItems.length === 0) {
    errors.push('Select at least one food item to log a meal.');
  }

  const items: MealItemInputDto[] = [];
  for (let i = 0; i < rawItems.length; i++) {
    const it = rawItems[i] as Record<string, unknown>;
    const foodId = typeof it?.foodId === 'string' ? it.foodId.trim() : '';
    const servings = Number(it?.servings);
    if (!foodId) errors.push(`Item ${i + 1}: foodId is required.`);
    if (!Number.isFinite(servings) || servings <= 0 || servings > 12) {
      errors.push(`Item ${i + 1}: servings must be between 0.25 and 12.`);
    }
    items.push({ foodId, servings: Math.round(servings * 100) / 100 });
  }

  const loggedAt = typeof input.loggedAt === 'string' && input.loggedAt.trim() ? input.loggedAt.trim() : undefined;

  if (errors.length > 0) return { valid: false, errors };
  return {
    valid: true,
    errors: [],
    value: {
      mealType: mealType as MealType,
      items,
      loggedAt,
    },
  };
}

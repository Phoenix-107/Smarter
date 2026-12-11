import test from 'node:test';
import assert from 'node:assert/strict';
import type { FoodItemDto } from './nutrition.dto';
import { estimateMealNutrition } from './nutrition.rules';
import { validateLogMealDto } from './nutrition.validation';

test('meal validation and nutritional estimation calculate totals and feedback', () => {
  const bad = validateLogMealDto({ mealType: 'lunch', items: [] });
  assert.equal(bad.valid, false);

  const check = validateLogMealDto({
    mealType: 'lunch',
    items: [
      { foodId: 'food_salmon_quinoa_bowl', servings: 1 },
      { foodId: 'food_apple_almond_butter', servings: 0.5 },
    ],
  });
  assert.equal(check.valid, true);

  const foods = new Map<string, FoodItemDto>([
    [
      'food_salmon_quinoa_bowl',
      {
        id: 'food_salmon_quinoa_bowl',
        name: 'Grilled Salmon, Quinoa & Greens Bowl',
        category: 'lunch',
        servingLabel: '1 bowl',
        calories: 540,
        proteinG: 38,
        carbsG: 44,
        fatG: 22,
        fiberG: 8,
        tags: ['omega_3', 'balanced'],
      },
    ],
    [
      'food_apple_almond_butter',
      {
        id: 'food_apple_almond_butter',
        name: 'Crisp Apple & Almond Butter',
        category: 'snack',
        servingLabel: '1 apple',
        calories: 190,
        proteinG: 4,
        carbsG: 24,
        fatG: 9,
        fiberG: 5,
        tags: ['whole_food'],
      },
    ],
  ]);

  const est = estimateMealNutrition(check.value!.items, foods, 'lunch', 2000);
  assert.equal(est.totalCalories, 635);
  assert.equal(est.totalProteinG, 40);
  assert.equal(est.totalFiberG, 10.5);
  assert.match(est.feedbackSummary, /protein/i);
});

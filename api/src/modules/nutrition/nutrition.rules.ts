import { NotFoundException } from '@nestjs/common';
import type { FoodItemDto, LoggedFoodEntryDto, MealItemInputDto, MealType } from './nutrition.dto';

export interface NutritionalEstimation {
  entries: LoggedFoodEntryDto[];
  totalCalories: number;
  totalProteinG: number;
  totalCarbsG: number;
  totalFatG: number;
  totalFiberG: number;
  feedbackSummary: string;
}

export function estimateMealNutrition(
  items: MealItemInputDto[],
  foodById: Map<string, FoodItemDto>,
  mealType: MealType,
  dailyCalorieTarget: number
): NutritionalEstimation {
  let totalCalories = 0;
  let totalProteinG = 0;
  let totalCarbsG = 0;
  let totalFatG = 0;
  let totalFiberG = 0;
  const entries: LoggedFoodEntryDto[] = [];
  const tags = new Set<string>();

  for (const item of items) {
    const food = foodById.get(item.foodId);
    if (!food) {
      throw new NotFoundException(`Food item '${item.foodId}' does not exist in catalog.`);
    }
    totalCalories += food.calories * item.servings;
    totalProteinG += food.proteinG * item.servings;
    totalCarbsG += food.carbsG * item.servings;
    totalFatG += food.fatG * item.servings;
    totalFiberG += food.fiberG * item.servings;
    food.tags.forEach((t) => tags.add(t));
    entries.push({
      foodId: food.id,
      name: food.name,
      servings: item.servings,
    });
  }

  const rounded = {
    totalCalories: Math.round(totalCalories),
    totalProteinG: Math.round(totalProteinG * 10) / 10,
    totalCarbsG: Math.round(totalCarbsG * 10) / 10,
    totalFatG: Math.round(totalFatG * 10) / 10,
    totalFiberG: Math.round(totalFiberG * 10) / 10,
  };

  const feedbackParts: string[] = [];
  if (rounded.totalProteinG >= 22) {
    feedbackParts.push(`Solid ${rounded.totalProteinG}g protein supports satiety and muscle recovery.`);
  } else if (mealType === 'lunch' || mealType === 'dinner') {
    feedbackParts.push('Consider adding a lean or plant protein source next time to sustain energy longer.');
  }

  if (rounded.totalFiberG >= 7) {
    feedbackParts.push(`${rounded.totalFiberG}g fiber promotes steady digestion and glucose stability.`);
  }

  if (tags.has('refined_carb') || tags.has('added_sugar')) {
    feedbackParts.push('Contains refined carbs/added sugar—pairing with protein or taking a 10-minute walk helps smooth energy.');
  }

  const pctOfDay = Math.round((rounded.totalCalories / Math.max(1200, dailyCalorieTarget)) * 100);
  if (feedbackParts.length === 0) {
    feedbackParts.push(`Estimated ${rounded.totalCalories} kcal (${pctOfDay}% of your daily target).`);
  }

  return {
    entries,
    ...rounded,
    feedbackSummary: feedbackParts.join(' '),
  };
}

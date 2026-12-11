export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'drink';

export interface FoodItemDto {
  id: string;
  name: string;
  category: string;
  servingLabel: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  tags: string[];
}

export interface MealItemInputDto {
  foodId: string;
  servings: number;
}

export interface LogMealDto {
  mealType: MealType;
  items: MealItemInputDto[];
  loggedAt?: string;
}

export interface LoggedFoodEntryDto {
  foodId: string;
  name: string;
  servings: number;
}

export interface MealLogDto {
  id: string;
  userId: string;
  mealType: MealType;
  items: LoggedFoodEntryDto[];
  totalCalories: number;
  totalProteinG: number;
  totalCarbsG: number;
  totalFatG: number;
  totalFiberG: number;
  feedbackSummary: string;
  loggedAt: string;
}

export interface DailyNutritionTotalsDto {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  targetCalories: number;
  mealCount: number;
}

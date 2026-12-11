import crypto from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import type { Food, MealLog, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { assertRecordOwnership } from '../profile/profile.rules';
import { ProfileService } from '../profile/profile.service';
import type {
  DailyNutritionTotalsDto,
  FoodItemDto,
  LogMealDto,
  LoggedFoodEntryDto,
  MealLogDto,
  MealType,
} from './nutrition.dto';
import { estimateMealNutrition } from './nutrition.rules';

function mapFood(row: Food): FoodItemDto {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    servingLabel: row.servingLabel,
    calories: row.calories,
    proteinG: row.proteinG,
    carbsG: row.carbsG,
    fatG: row.fatG,
    fiberG: row.fiberG,
    tags: row.tags,
  };
}

function mapMealLog(row: MealLog): MealLogDto {
  return {
    id: row.id,
    userId: row.userId,
    mealType: row.mealType as MealType,
    items: (row.items as unknown as LoggedFoodEntryDto[]) || [],
    totalCalories: row.totalCalories,
    totalProteinG: row.totalProteinG,
    totalCarbsG: row.totalCarbsG,
    totalFatG: row.totalFatG,
    totalFiberG: row.totalFiberG,
    feedbackSummary: row.feedbackSummary,
    loggedAt: row.loggedAt.toISOString(),
  };
}

@Injectable()
export class NutritionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly profileService: ProfileService
  ) {}

  async listFoods(query?: string): Promise<FoodItemDto[]> {
    const rows = await this.prisma.food.findMany({
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
    const all = rows.map(mapFood);
    if (!query || !query.trim()) return all;
    const q = query.trim().toLowerCase();
    return all.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q) ||
        f.tags.some((t) => t.toLowerCase().includes(q))
    );
  }

  async getMealLogs(userId: string, limit = 30): Promise<MealLogDto[]> {
    const rows = await this.prisma.mealLog.findMany({
      where: { userId },
      orderBy: { loggedAt: 'desc' },
      take: limit,
    });
    return rows.map(mapMealLog);
  }

  async getTodayTotals(userId: string): Promise<DailyNutritionTotalsDto> {
    const [profile, meals] = await Promise.all([
      this.profileService.getProfile(userId),
      this.getMealLogs(userId, 50),
    ]);
    const targetCalories = profile?.dailyCalorieTarget ?? 2000;
    const todayPrefix = new Date().toISOString().slice(0, 10);
    const todayMeals = meals.filter((m) => m.loggedAt.startsWith(todayPrefix));

    return todayMeals.reduce<DailyNutritionTotalsDto>(
      (acc, m) => ({
        calories: acc.calories + m.totalCalories,
        proteinG: Math.round((acc.proteinG + m.totalProteinG) * 10) / 10,
        carbsG: Math.round((acc.carbsG + m.totalCarbsG) * 10) / 10,
        fatG: Math.round((acc.fatG + m.totalFatG) * 10) / 10,
        fiberG: Math.round((acc.fiberG + m.totalFiberG) * 10) / 10,
        targetCalories,
        mealCount: acc.mealCount + 1,
      }),
      { calories: 0, proteinG: 0, carbsG: 0, fatG: 0, fiberG: 0, targetCalories, mealCount: 0 }
    );
  }

  async logMeal(userId: string, dto: LogMealDto): Promise<MealLogDto> {
    const [profile, foods] = await Promise.all([
      this.profileService.getProfile(userId),
      this.listFoods(),
    ]);
    const targetCalories = profile?.dailyCalorieTarget ?? 2000;
    const foodMap = new Map(foods.map((f) => [f.id, f]));

    const estimation = estimateMealNutrition(dto.items, foodMap, dto.mealType, targetCalories);
    const created = await this.prisma.mealLog.create({
      data: {
        id: `meal_${crypto.randomUUID().slice(0, 12)}`,
        userId,
        mealType: dto.mealType,
        items: estimation.entries as unknown as Prisma.InputJsonValue,
        totalCalories: estimation.totalCalories,
        totalProteinG: estimation.totalProteinG,
        totalCarbsG: estimation.totalCarbsG,
        totalFatG: estimation.totalFatG,
        totalFiberG: estimation.totalFiberG,
        feedbackSummary: estimation.feedbackSummary,
        loggedAt: dto.loggedAt ? new Date(dto.loggedAt) : new Date(),
      },
    });

    return mapMealLog(created);
  }

  async deleteMeal(userId: string, mealId: string): Promise<void> {
    const row = await this.prisma.mealLog.findUnique({
      where: { id: mealId },
      select: { id: true, userId: true },
    });
    if (!row) {
      throw new NotFoundException('Meal log not found.');
    }
    assertRecordOwnership(row.userId, userId);
    await this.prisma.mealLog.delete({ where: { id: mealId } });
  }
}

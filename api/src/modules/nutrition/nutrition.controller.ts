import { BadRequestException, Body, Controller, Delete, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import type { AuthTokenPayload } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { NutritionService } from './nutrition.service';
import { validateLogMealDto } from './nutrition.validation';

@UseGuards(JwtAuthGuard)
@Controller()
export class NutritionController {
  constructor(private readonly nutritionService: NutritionService) {}

  @Get('foods')
  async listFoods(@Query('q') q?: string) {
    const foods = await this.nutritionService.listFoods(q);
    return { foods };
  }

  @Get('meals')
  async getMeals(@CurrentUser() auth: AuthTokenPayload) {
    const [meals, todayTotals] = await Promise.all([
      this.nutritionService.getMealLogs(auth.userId),
      this.nutritionService.getTodayTotals(auth.userId),
    ]);
    return { meals, todayTotals };
  }

  @Post('meals')
  async logMeal(@CurrentUser() auth: AuthTokenPayload, @Body() body: unknown) {
    const check = validateLogMealDto(body);
    if (!check.valid || !check.value) {
      throw new BadRequestException({ message: check.errors[0], errors: check.errors });
    }
    const meal = await this.nutritionService.logMeal(auth.userId, check.value);
    const todayTotals = await this.nutritionService.getTodayTotals(auth.userId);
    return { meal, todayTotals };
  }

  @Delete('meals/:id')
  async deleteMeal(@CurrentUser() auth: AuthTokenPayload, @Param('id') id: string) {
    await this.nutritionService.deleteMeal(auth.userId, id);
    const todayTotals = await this.nutritionService.getTodayTotals(auth.userId);
    return { deleted: true, todayTotals };
  }
}

import { BadRequestException, Body, Controller, Get, HttpCode, HttpStatus, Param, Post, UseGuards } from '@nestjs/common';
import type { AuthTokenPayload } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ExerciseService } from './exercise.service';
import { validateLogCustomActivityDto, validateRecommendationActionDto } from './exercise.validation';

@UseGuards(JwtAuthGuard)
@Controller()
export class ExerciseController {
  constructor(private readonly exerciseService: ExerciseService) {}

  @Get('recommendations')
  async getRecommendations(@CurrentUser() auth: AuthTokenPayload) {
    const recommendations = await this.exerciseService.getRecommendations(auth.userId);
    return { recommendations };
  }

  @Post('recommendations/refresh')
  @HttpCode(HttpStatus.OK)
  async refreshRecommendations(@CurrentUser() auth: AuthTokenPayload) {
    const recommendations = await this.exerciseService.refreshRecommendations(auth.userId);
    return { recommendations };
  }

  @Post('recommendations/:id/action')
  @HttpCode(HttpStatus.OK)
  async actOnRecommendation(
    @CurrentUser() auth: AuthTokenPayload,
    @Param('id') id: string,
    @Body() body: unknown
  ) {
    const check = validateRecommendationActionDto(body);
    if (!check.valid || !check.value) {
      throw new BadRequestException({ message: check.errors[0], errors: check.errors });
    }
    const recommendation = await this.exerciseService.actOnRecommendation(auth.userId, id, check.value);
    return { recommendation };
  }

  @Get('activity-logs')
  async getActivityLogs(@CurrentUser() auth: AuthTokenPayload) {
    const logs = await this.exerciseService.getActivityLogs(auth.userId);
    return { logs };
  }

  @Post('activity-logs')
  async logCustomActivity(@CurrentUser() auth: AuthTokenPayload, @Body() body: unknown) {
    const check = validateLogCustomActivityDto(body);
    if (!check.valid || !check.value) {
      throw new BadRequestException({ message: check.errors[0], errors: check.errors });
    }
    const log = await this.exerciseService.logCustomActivity(auth.userId, check.value);
    return { log };
  }
}

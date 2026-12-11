import { BadRequestException, Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import type { AuthTokenPayload } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { WellnessService } from './wellness.service';
import { validateMoodDto, validateSleepDto, validateVitalRecordDto } from './wellness.validation';

@UseGuards(JwtAuthGuard)
@Controller('wellness')
export class WellnessController {
  constructor(private readonly wellnessService: WellnessService) {}

  @Get('history')
  async getHistory(@CurrentUser() auth: AuthTokenPayload) {
    const [vitals, sleepLogs, moodLogs, summary] = await Promise.all([
      this.wellnessService.getVitals(auth.userId),
      this.wellnessService.getSleepLogs(auth.userId),
      this.wellnessService.getMoodLogs(auth.userId),
      this.wellnessService.getSummary(auth.userId),
    ]);
    return { vitals, sleepLogs, moodLogs, summary };
  }

  @Get('summary')
  async getSummary(@CurrentUser() auth: AuthTokenPayload) {
    const summary = await this.wellnessService.getSummary(auth.userId);
    return { summary };
  }

  @Post('vitals')
  async logVital(@CurrentUser() auth: AuthTokenPayload, @Body() body: unknown) {
    const check = validateVitalRecordDto(body);
    if (!check.valid || !check.value) {
      throw new BadRequestException({ message: check.errors[0], errors: check.errors });
    }
    const record = await this.wellnessService.logVital(auth.userId, check.value);
    return { record };
  }

  @Post('sleep')
  async logSleep(@CurrentUser() auth: AuthTokenPayload, @Body() body: unknown) {
    const check = validateSleepDto(body);
    if (!check.valid || !check.value) {
      throw new BadRequestException({ message: check.errors[0], errors: check.errors });
    }
    const record = await this.wellnessService.logSleep(auth.userId, check.value);
    return { record };
  }

  @Post('mood')
  async logMood(@CurrentUser() auth: AuthTokenPayload, @Body() body: unknown) {
    const check = validateMoodDto(body);
    if (!check.valid || !check.value) {
      throw new BadRequestException({ message: check.errors[0], errors: check.errors });
    }
    const record = await this.wellnessService.logMood(auth.userId, check.value);
    return { record };
  }
}

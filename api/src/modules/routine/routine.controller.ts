import { BadRequestException, Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import type { AuthTokenPayload } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RoutineService } from './routine.service';
import { validateUpsertRoutineDto } from './routine.validation';

@UseGuards(JwtAuthGuard)
@Controller()
export class RoutineController {
  constructor(private readonly routineService: RoutineService) {}

  @Get('routine')
  async getRoutine(@CurrentUser() auth: AuthTokenPayload) {
    const routine = await this.routineService.getRoutine(auth.userId);
    return { routine };
  }

  @Put('routine')
  async upsertRoutine(@CurrentUser() auth: AuthTokenPayload, @Body() body: unknown) {
    const check = validateUpsertRoutineDto(body);
    if (!check.valid || !check.value) {
      throw new BadRequestException({ message: check.errors[0], errors: check.errors });
    }
    const routine = await this.routineService.upsertRoutine(auth.userId, check.value);
    return { routine };
  }

  @Get('activities')
  async listActivities(@CurrentUser() auth: AuthTokenPayload) {
    const activities = await this.routineService.listActivitiesForUser(auth.userId);
    return { activities };
  }
}

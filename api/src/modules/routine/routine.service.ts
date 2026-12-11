import crypto from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type { Activity, DailyRoutine, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { assertRecordOwnership } from '../profile/profile.rules';
import { ProfileService } from '../profile/profile.service';
import type { ActivityCatalogDto, DailyRoutineDto, TimeWindowDto, UpsertRoutineDto } from './routine.dto';
import { isSafeForLimitations, matchesEnvironmentAndEquipment } from './routine.rules';

function mapRoutine(row: DailyRoutine): DailyRoutineDto {
  return {
    id: row.id,
    userId: row.userId,
    wakeTime: row.wakeTime,
    sleepTime: row.sleepTime,
    workScheduleType: row.workScheduleType as DailyRoutineDto['workScheduleType'],
    availableWindows: (row.availableWindows as unknown as TimeWindowDto[]) || [],
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function mapActivity(row: Activity): ActivityCatalogDto {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    environment: row.environment,
    requiredEquipment: row.requiredEquipment,
    contraindications: row.contraindications,
    durationMinutes: row.durationMinutes,
    intensity: row.intensity as ActivityCatalogDto['intensity'],
    caloriesEstimate: row.caloriesEstimate,
    instructions: row.instructions,
    benefitSummary: row.benefitSummary,
    imageUrl: row.imageUrl,
  };
}

@Injectable()
export class RoutineService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly profileService: ProfileService
  ) {}

  async getRoutine(userId: string): Promise<DailyRoutineDto | null> {
    const row = await this.prisma.dailyRoutine.findUnique({ where: { userId } });
    if (!row) return null;
    assertRecordOwnership(row.userId, userId);
    return mapRoutine(row);
  }

  async upsertRoutine(userId: string, dto: UpsertRoutineDto): Promise<DailyRoutineDto> {
    const existing = await this.prisma.dailyRoutine.findUnique({
      where: { userId },
      select: { id: true, userId: true },
    });
    if (existing) {
      assertRecordOwnership(existing.userId, userId);
    }

    const windowsJson = dto.availableWindows as unknown as Prisma.InputJsonValue;
    const saved = await this.prisma.dailyRoutine.upsert({
      where: { userId },
      update: {
        wakeTime: dto.wakeTime,
        sleepTime: dto.sleepTime,
        workScheduleType: dto.workScheduleType,
        availableWindows: windowsJson,
      },
      create: {
        id: `dr_${crypto.randomUUID().slice(0, 12)}`,
        userId,
        wakeTime: dto.wakeTime,
        sleepTime: dto.sleepTime,
        workScheduleType: dto.workScheduleType,
        availableWindows: windowsJson,
      },
    });

    return mapRoutine(saved);
  }

  async listActivitiesForUser(userId: string): Promise<ActivityCatalogDto[]> {
    const [profile, rows] = await Promise.all([
      this.profileService.getProfile(userId),
      this.prisma.activity.findMany({ orderBy: { durationMinutes: 'asc' } }),
    ]);

    return rows.map((r) => {
      const activity = mapActivity(r);
      if (!profile) return activity;
      const envCheck = matchesEnvironmentAndEquipment(activity, profile);
      const safeCheck = isSafeForLimitations(activity, profile);
      const compatible = envCheck.matches && safeCheck.safe;
      const compatibilityNote = !safeCheck.safe
        ? safeCheck.reason
        : !envCheck.matches
          ? envCheck.reason
          : `${envCheck.reason} ${safeCheck.reason}`;
      return { ...activity, compatible, compatibilityNote };
    });
  }
}

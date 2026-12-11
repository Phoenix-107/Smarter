import crypto from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type { MoodLog, SleepLog, VitalRecord } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { ExerciseService } from '../exercise/exercise.service';
import { NutritionService } from '../nutrition/nutrition.service';
import { ProfileService } from '../profile/profile.service';
import type {
  LogMoodDto,
  LogSleepDto,
  LogVitalRecordDto,
  MoodLogDto,
  SleepLogDto,
  VitalRecordDto,
  WellnessSummaryDto,
} from './wellness.dto';
import { buildHabitInsights, buildNonDiagnosticVitalNote, NON_DIAGNOSTIC_NOTICE } from './wellness.rules';

function mapVital(row: VitalRecord): VitalRecordDto {
  return {
    id: row.id,
    userId: row.userId,
    systolicBp: row.systolicBp,
    diastolicBp: row.diastolicBp,
    heartRate: row.heartRate,
    weightKg: row.weightKg,
    hydrationMl: row.hydrationMl,
    notes: row.notes,
    educationalNote: buildNonDiagnosticVitalNote(row.systolicBp, row.diastolicBp, row.heartRate),
    recordedAt: row.recordedAt.toISOString(),
  };
}

function mapSleep(row: SleepLog): SleepLogDto {
  return {
    id: row.id,
    userId: row.userId,
    durationHours: row.durationHours,
    qualityRating: row.qualityRating,
    bedtime: row.bedtime,
    wakeTime: row.wakeTime,
    notes: row.notes,
    loggedAt: row.loggedAt.toISOString(),
  };
}

function mapMood(row: MoodLog): MoodLogDto {
  return {
    id: row.id,
    userId: row.userId,
    moodScore: row.moodScore,
    stressLevel: row.stressLevel,
    energyLevel: row.energyLevel,
    reflection: row.reflection,
    loggedAt: row.loggedAt.toISOString(),
  };
}

@Injectable()
export class WellnessService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly profileService: ProfileService,
    private readonly exerciseService: ExerciseService,
    private readonly nutritionService: NutritionService
  ) {}

  async getVitals(userId: string, limit = 20): Promise<VitalRecordDto[]> {
    const rows = await this.prisma.vitalRecord.findMany({
      where: { userId },
      orderBy: { recordedAt: 'desc' },
      take: limit,
    });
    return rows.map(mapVital);
  }

  async logVital(userId: string, dto: LogVitalRecordDto): Promise<VitalRecordDto> {
    const created = await this.prisma.vitalRecord.create({
      data: {
        id: `vit_${crypto.randomUUID().slice(0, 12)}`,
        userId,
        systolicBp: dto.systolicBp ?? null,
        diastolicBp: dto.diastolicBp ?? null,
        heartRate: dto.heartRate ?? null,
        weightKg: dto.weightKg ?? null,
        hydrationMl: dto.hydrationMl ?? null,
        notes: dto.notes ?? null,
      },
    });
    return mapVital(created);
  }

  async getSleepLogs(userId: string, limit = 14): Promise<SleepLogDto[]> {
    const rows = await this.prisma.sleepLog.findMany({
      where: { userId },
      orderBy: { loggedAt: 'desc' },
      take: limit,
    });
    return rows.map(mapSleep);
  }

  async logSleep(userId: string, dto: LogSleepDto): Promise<SleepLogDto> {
    const created = await this.prisma.sleepLog.create({
      data: {
        id: `slp_${crypto.randomUUID().slice(0, 12)}`,
        userId,
        durationHours: dto.durationHours,
        qualityRating: dto.qualityRating,
        bedtime: dto.bedtime,
        wakeTime: dto.wakeTime,
        notes: dto.notes ?? null,
      },
    });
    return mapSleep(created);
  }

  async getMoodLogs(userId: string, limit = 14): Promise<MoodLogDto[]> {
    const rows = await this.prisma.moodLog.findMany({
      where: { userId },
      orderBy: { loggedAt: 'desc' },
      take: limit,
    });
    return rows.map(mapMood);
  }

  async logMood(userId: string, dto: LogMoodDto): Promise<MoodLogDto> {
    const created = await this.prisma.moodLog.create({
      data: {
        id: `mood_${crypto.randomUUID().slice(0, 12)}`,
        userId,
        moodScore: dto.moodScore,
        stressLevel: dto.stressLevel,
        energyLevel: dto.energyLevel,
        reflection: dto.reflection ?? null,
      },
    });
    return mapMood(created);
  }

  async getSummary(userId: string): Promise<WellnessSummaryDto> {
    const [profile, vitals, sleepLogs, moodLogs, activityLogs, meals, todayNutrition] = await Promise.all([
      this.profileService.getProfile(userId),
      this.getVitals(userId, 10),
      this.getSleepLogs(userId, 7),
      this.getMoodLogs(userId, 7),
      this.exerciseService.getActivityLogs(userId, 30),
      this.nutritionService.getMealLogs(userId, 20),
      this.nutritionService.getTodayTotals(userId),
    ]);

    const todayStr = new Date().toISOString().slice(0, 10);
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

    const completedWeekly = activityLogs.filter(
      (l) => l.status === 'completed' && l.loggedAt >= sevenDaysAgo
    );
    const completedToday = completedWeekly.filter((l) => l.loggedAt.startsWith(todayStr));

    const avgSleep =
      sleepLogs.length > 0
        ? Math.round((sleepLogs.reduce((s, x) => s + x.durationHours, 0) / sleepLogs.length) * 10) / 10
        : null;
    const avgMood =
      moodLogs.length > 0
        ? Math.round((moodLogs.reduce((s, x) => s + x.moodScore, 0) / moodLogs.length) * 10) / 10
        : null;
    const avgStress =
      moodLogs.length > 0
        ? Math.round((moodLogs.reduce((s, x) => s + x.stressLevel, 0) / moodLogs.length) * 10) / 10
        : null;

    const latestVitals = vitals[0] ?? null;

    return {
      periodLabel: 'Last 7 Days',
      dailyCompletedActivities: completedToday.length,
      weeklyCompletedActivities: completedWeekly.length,
      weeklyActivityMinutes: completedWeekly.reduce((s, x) => s + x.durationMinutes, 0),
      averageSleepHours: avgSleep,
      averageMoodScore: avgMood,
      averageStressLevel: avgStress,
      latestVitals,
      todayCalories: todayNutrition.calories,
      dailyCalorieTarget: profile?.dailyCalorieTarget ?? 2000,
      habitInsights: buildHabitInsights({
        sleepLogs,
        moodLogs,
        activityLogs,
        meals,
        latestVitals,
      }),
      nonDiagnosticNotice: NON_DIAGNOSTIC_NOTICE,
    };
  }
}

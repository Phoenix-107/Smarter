import crypto from 'node:crypto';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Activity, ActivityLog, Recommendation } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AiClientService } from '../ai-client/ai-client.service';
import { assertRecordOwnership, hasCompletedOnboarding } from '../profile/profile.rules';
import { ProfileService } from '../profile/profile.service';
import type { ActivityCatalogDto } from '../routine/routine.dto';
import { hasConfiguredRoutine, isSafeForLimitations, matchesEnvironmentAndEquipment } from '../routine/routine.rules';
import { mapActivity, RoutineService } from '../routine/routine.service';
import type {
  ActivityLogDto,
  LogCustomActivityDto,
  RecommendationActionDto,
  RecommendationDto,
  RecommendationStatus,
} from './exercise.dto';
import { generatePersonalizedRecommendations, resolveRecommendationTransition } from './exercise.rules';

type RecommendationWithActivity = Recommendation & {
  activity: Pick<Activity, 'title' | 'category' | 'environment' | 'intensity' | 'imageUrl'>;
};

type ActivityLogWithActivity = ActivityLog & {
  activity: Pick<Activity, 'title'>;
};

function mapRecommendation(row: RecommendationWithActivity): RecommendationDto {
  return {
    id: row.id,
    userId: row.userId,
    activityId: row.activityId,
    activityTitle: row.activity.title,
    category: row.activity.category,
    environment: row.activity.environment,
    intensity: row.activity.intensity,
    imageUrl: row.activity.imageUrl,
    scheduledWindow: row.scheduledWindow,
    targetDate: row.targetDate,
    reason: row.reason,
    instructions: row.instructions,
    durationMinutes: row.durationMinutes,
    status: row.status as RecommendationStatus,
    adaptationNote: row.adaptationNote,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function mapActivityLog(row: ActivityLogWithActivity): ActivityLogDto {
  return {
    id: row.id,
    userId: row.userId,
    recommendationId: row.recommendationId,
    activityId: row.activityId,
    activityTitle: row.activity.title,
    status: row.status as ActivityLogDto['status'],
    durationMinutes: row.durationMinutes,
    perceivedEffort: row.perceivedEffort,
    notes: row.notes,
    loggedAt: row.loggedAt.toISOString(),
  };
}

@Injectable()
export class ExerciseService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly profileService: ProfileService,
    private readonly routineService: RoutineService,
    private readonly aiClient: AiClientService
  ) {}

  async getRecommendations(userId: string): Promise<RecommendationDto[]> {
    const rows = await this.prisma.recommendation.findMany({
      where: { userId },
      include: {
        activity: {
          select: { title: true, category: true, environment: true, intensity: true, imageUrl: true },
        },
      },
      orderBy: [{ targetDate: 'desc' }, { scheduledWindow: 'asc' }],
    });
    return rows.map(mapRecommendation);
  }

  async refreshRecommendations(userId: string): Promise<RecommendationDto[]> {
    const profile = await this.profileService.getProfile(userId);
    if (!hasCompletedOnboarding(profile)) {
      throw new BadRequestException('Complete your wellness profile onboarding first.');
    }
    const routine = await this.routineService.getRoutine(userId);
    if (!hasConfiguredRoutine(routine)) {
      throw new BadRequestException('Configure your daily routine schedule first.');
    }

    const [catalogRows, recentLogs, latestSleep, latestMood] = await Promise.all([
      this.prisma.activity.findMany(),
      this.getActivityLogs(userId, 14),
      this.prisma.sleepLog.findFirst({
        where: { userId },
        orderBy: { loggedAt: 'desc' },
        select: { durationHours: true },
      }),
      this.prisma.moodLog.findFirst({
        where: { userId },
        orderBy: { loggedAt: 'desc' },
        select: { stressLevel: true },
      }),
    ]);

    const catalog: ActivityCatalogDto[] = catalogRows.map(mapActivity);
    const safeCompatible = catalog.filter(
      (act) =>
        matchesEnvironmentAndEquipment(act, profile!).matches &&
        isSafeForLimitations(act, profile!).safe
    );

    const lowRecoveryMode =
      (latestSleep?.durationHours !== undefined && latestSleep.durationHours < 6.5) ||
      (latestMood?.stressLevel !== undefined && latestMood.stressLevel >= 4);

    const skippedIds = recentLogs.filter((l) => l.status === 'skipped').map((l) => l.activityId);

    // Optional lightweight FastAPI AI service hook; falls back to local deterministic scoring if unset/unreachable
    const aiPicks =
      safeCompatible.length > 0
        ? await this.aiClient.scoreRecommendationsViaAiService({
            activityLevel: profile!.activityLevel,
            lowRecoveryMode,
            availableWindows: routine!.availableWindows,
            candidates: safeCompatible.map((a) => ({
              id: a.id,
              title: a.title,
              environment: a.environment,
              durationMinutes: a.durationMinutes,
              intensity: a.intensity,
              benefitSummary: a.benefitSummary,
            })),
            skippedIds,
          })
        : null;

    let specs = generatePersonalizedRecommendations(profile!, routine!, catalog, {
      latestSleepHours: latestSleep?.durationHours,
      latestStressLevel: latestMood?.stressLevel,
      recentLogs,
    });

    if (aiPicks && aiPicks.length > 0) {
      const byActivityId = new Map(safeCompatible.map((a) => [a.id, a]));
      const byWindowId = new Map(routine!.availableWindows.map((w) => [w.id, w]));
      const aiSpecs = aiPicks
        .map((pick) => {
          const activity = byActivityId.get(pick.activityId);
          const window = byWindowId.get(pick.windowId);
          if (!activity || !window) return null;
          const limitationNote =
            profile!.physicalLimitations.length > 0
              ? `Respects your ${profile!.physicalLimitations.map((l) => l.replace(/_/g, ' ')).join(', ')} comfort profile.`
              : `Uses ${activity.requiredEquipment.join(', ')} in ${activity.environment}.`;
          return {
            activity,
            window,
            durationMinutes: Math.max(5, Math.min(pick.durationMinutes, activity.durationMinutes)),
            reason:
              pick.reason ||
              `Timed for your ${window.label} (${window.start}–${window.end}) in your ${activity.environment} setting. ${activity.benefitSummary}`,
            adaptationNote: limitationNote,
          };
        })
        .filter((s): s is NonNullable<typeof s> => s !== null);

      if (aiSpecs.length > 0) {
        specs = aiSpecs;
      }
    }

    const todayStr = new Date().toISOString().slice(0, 10);

    await this.prisma.$transaction(async (tx) => {
      await tx.recommendation.deleteMany({
        where: {
          userId,
          targetDate: todayStr,
          status: { in: ['pending', 'postponed'] },
        },
      });

      if (specs.length > 0) {
        await tx.recommendation.createMany({
          data: specs.map((s) => ({
            id: `rec_${crypto.randomUUID().slice(0, 12)}`,
            userId,
            activityId: s.activity.id,
            scheduledWindow: `${s.window.start} - ${s.window.end}`,
            targetDate: todayStr,
            reason: s.reason,
            instructions: s.activity.instructions,
            durationMinutes: s.durationMinutes,
            status: 'pending',
            adaptationNote: s.adaptationNote,
          })),
        });
      }
    });

    return this.getRecommendations(userId);
  }

  async actOnRecommendation(userId: string, recId: string, dto: RecommendationActionDto): Promise<RecommendationDto> {
    const existing = await this.prisma.recommendation.findUnique({ where: { id: recId } });
    if (!existing) {
      throw new NotFoundException('Recommendation not found.');
    }
    assertRecordOwnership(existing.userId, userId);

    const nextStatus = resolveRecommendationTransition(existing.status as RecommendationStatus, dto.action);
    const updatedWindow =
      dto.action === 'postpone' && dto.postponeWindow ? dto.postponeWindow : existing.scheduledWindow;

    const updated = await this.prisma.$transaction(async (tx) => {
      const rec = await tx.recommendation.update({
        where: { id: recId },
        data: { status: nextStatus, scheduledWindow: updatedWindow },
        include: {
          activity: {
            select: { title: true, category: true, environment: true, intensity: true, imageUrl: true },
          },
        },
      });

      if (dto.action === 'complete' || dto.action === 'dismiss' || dto.action === 'postpone') {
        const logStatus = dto.action === 'complete' ? 'completed' : dto.action === 'dismiss' ? 'skipped' : 'postponed';
        await tx.activityLog.create({
          data: {
            id: `alog_${crypto.randomUUID().slice(0, 12)}`,
            userId,
            recommendationId: recId,
            activityId: existing.activityId,
            status: logStatus,
            durationMinutes: existing.durationMinutes,
            perceivedEffort: dto.perceivedEffort ?? null,
            notes: dto.notes ?? null,
          },
        });
      }

      return rec;
    });

    return mapRecommendation(updated);
  }

  async getActivityLogs(userId: string, limit = 30): Promise<ActivityLogDto[]> {
    const rows = await this.prisma.activityLog.findMany({
      where: { userId },
      include: { activity: { select: { title: true } } },
      orderBy: { loggedAt: 'desc' },
      take: limit,
    });
    return rows.map(mapActivityLog);
  }

  async logCustomActivity(userId: string, dto: LogCustomActivityDto): Promise<ActivityLogDto> {
    const activity = await this.prisma.activity.findUnique({
      where: { id: dto.activityId },
      select: { id: true, title: true },
    });
    if (!activity) {
      throw new NotFoundException('Selected activity was not found.');
    }

    const created = await this.prisma.activityLog.create({
      data: {
        id: `alog_${crypto.randomUUID().slice(0, 12)}`,
        userId,
        recommendationId: null,
        activityId: dto.activityId,
        status: dto.status,
        durationMinutes: dto.durationMinutes,
        perceivedEffort: dto.perceivedEffort ?? null,
        notes: dto.notes ?? null,
      },
      include: { activity: { select: { title: true } } },
    });

    return mapActivityLog(created);
  }
}

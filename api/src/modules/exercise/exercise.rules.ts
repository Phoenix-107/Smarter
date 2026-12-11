import { BadRequestException } from '@nestjs/common';
import type { WellnessProfileDto } from '../profile/profile.dto';
import type { ActivityCatalogDto, DailyRoutineDto, TimeWindowDto } from '../routine/routine.dto';
import {
  getWindowDurationMinutes,
  isSafeForLimitations,
  matchesEnvironmentAndEquipment,
} from '../routine/routine.rules';
import type { ActivityLogDto, RecommendationAction, RecommendationStatus } from './exercise.dto';

export interface ReadinessContext {
  latestSleepHours?: number;
  latestStressLevel?: number;
  recentLogs: Pick<ActivityLogDto, 'activityId' | 'status'>[];
}

export interface GeneratedRecommendationSpec {
  activity: ActivityCatalogDto;
  window: TimeWindowDto;
  durationMinutes: number;
  reason: string;
  adaptationNote: string;
}

export function resolveRecommendationTransition(
  currentStatus: RecommendationStatus,
  action: RecommendationAction
): RecommendationStatus {
  if (currentStatus === 'completed' || currentStatus === 'dismissed') {
    throw new BadRequestException(`Recommendation is already ${currentStatus} and cannot transition via ${action}.`);
  }
  switch (action) {
    case 'accept':
      return 'accepted';
    case 'complete':
      return 'completed';
    case 'postpone':
      return 'postponed';
    case 'dismiss':
      return 'dismissed';
  }
}

export function generatePersonalizedRecommendations(
  profile: WellnessProfileDto,
  routine: DailyRoutineDto,
  catalog: ActivityCatalogDto[],
  context: ReadinessContext
): GeneratedRecommendationSpec[] {
  const safeCompatible = catalog.filter(
    (act) =>
      matchesEnvironmentAndEquipment(act, profile).matches &&
      isSafeForLimitations(act, profile).safe
  );

  if (safeCompatible.length === 0) return [];

  const lowRecoveryMode =
    (context.latestSleepHours !== undefined && context.latestSleepHours < 6.5) ||
    (context.latestStressLevel !== undefined && context.latestStressLevel >= 4);

  const skippedIds = new Set(
    context.recentLogs.filter((l) => l.status === 'skipped').map((l) => l.activityId)
  );

  const usedIds = new Set<string>();
  const specs: GeneratedRecommendationSpec[] = [];

  for (const win of routine.availableWindows) {
    const winCapacity = Math.max(8, getWindowDurationMinutes(win));
    const scored = safeCompatible
      .filter((act) => !usedIds.has(act.id))
      .map((act) => {
        let score = 0;
        if (act.environment === win.preferredEnvironment) score += 30;
        if (act.durationMinutes <= winCapacity) score += 25;
        if (lowRecoveryMode) {
          score += act.intensity === 'low' ? 25 : act.intensity === 'moderate' ? 10 : -20;
        } else if (profile.activityLevel === 'sedentary' || profile.activityLevel === 'light') {
          score += act.intensity === 'low' ? 20 : act.intensity === 'moderate' ? 12 : -15;
        } else {
          score += act.intensity === 'moderate' ? 20 : act.intensity === 'vigorous' ? 15 : 8;
        }
        if (skippedIds.has(act.id)) {
          score -= 15;
        }
        return { act, score };
      })
      .sort((a, b) => b.score - a.score);

    const chosen = scored[0]?.act ?? safeCompatible[0];
    usedIds.add(chosen.id);

    const adaptedDuration = Math.min(chosen.durationMinutes, winCapacity);
    const reasonParts: string[] = [
      `Timed for your ${win.label} (${win.start}–${win.end}) in your ${chosen.environment} setting.`,
    ];
    if (lowRecoveryMode) {
      reasonParts.push('Intensity softened to support recovery based on your recent sleep or stress check-in.');
    } else {
      reasonParts.push(chosen.benefitSummary);
    }

    const limitationNote =
      profile.physicalLimitations.length > 0
        ? `Respects your ${profile.physicalLimitations.map((l) => l.replace(/_/g, ' ')).join(', ')} comfort profile.`
        : `Uses ${chosen.requiredEquipment.join(', ')} in ${chosen.environment}.`;

    specs.push({
      activity: chosen,
      window: win,
      durationMinutes: adaptedDuration,
      reason: reasonParts.join(' '),
      adaptationNote: limitationNote,
    });
  }

  return specs;
}

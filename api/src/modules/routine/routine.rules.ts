import type { WellnessProfileDto } from '../profile/profile.dto';
import type { ActivityCatalogDto, DailyRoutineDto, TimeWindowDto } from './routine.dto';

export function hasConfiguredRoutine(routine: DailyRoutineDto | null): boolean {
  return Boolean(routine && routine.wakeTime && routine.sleepTime && routine.availableWindows.length > 0);
}

export function matchesEnvironmentAndEquipment(
  activity: Pick<ActivityCatalogDto, 'environment' | 'requiredEquipment'>,
  profile: Pick<WellnessProfileDto, 'availableEnvironments' | 'availableEquipment'>
): { matches: boolean; reason: string } {
  const envOk = profile.availableEnvironments.includes(activity.environment);
  if (!envOk) {
    return {
      matches: false,
      reason: `Requires '${activity.environment}' environment (not in your setup).`,
    };
  }
  const missingEq = activity.requiredEquipment.filter(
    (eq) => eq !== 'none' && !profile.availableEquipment.includes(eq)
  );
  if (missingEq.length > 0) {
    return {
      matches: false,
      reason: `Requires equipment: ${missingEq.join(', ')}.`,
    };
  }
  return { matches: true, reason: `Matches your ${activity.environment} setup.` };
}

export function isSafeForLimitations(
  activity: Pick<ActivityCatalogDto, 'contraindications'>,
  profile: Pick<WellnessProfileDto, 'physicalLimitations'>
): { safe: boolean; reason: string } {
  const conflict = activity.contraindications.find((c) => profile.physicalLimitations.includes(c));
  if (conflict) {
    return {
      safe: false,
      reason: `Excluded to protect against ${conflict.replace(/_/g, ' ')}.`,
    };
  }
  return { safe: true, reason: 'Safe for your reported physical profile.' };
}

export function getWindowDurationMinutes(win: TimeWindowDto): number {
  const [sh, sm] = win.start.split(':').map(Number);
  const [eh, em] = win.end.split(':').map(Number);
  return Math.max(0, eh * 60 + em - (sh * 60 + sm));
}

export function findActiveOrNextWindow(routine: DailyRoutineDto, currentHHMM: string): TimeWindowDto | null {
  if (routine.availableWindows.length === 0) return null;
  const toMin = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  };
  const nowMin = toMin(currentHHMM);
  const sorted = [...routine.availableWindows].sort((a, b) => toMin(a.start) - toMin(b.start));
  const active = sorted.find((w) => nowMin >= toMin(w.start) && nowMin <= toMin(w.end));
  if (active) return active;
  const upcoming = sorted.find((w) => toMin(w.start) > nowMin);
  return upcoming ?? sorted[0];
}

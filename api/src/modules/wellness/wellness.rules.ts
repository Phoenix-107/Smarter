import type { ActivityLogDto } from '../exercise/exercise.dto';
import type { MealLogDto } from '../nutrition/nutrition.dto';
import type { MoodLogDto, SleepLogDto, VitalRecordDto } from './wellness.dto';

export const NON_DIAGNOSTIC_NOTICE =
  'Informational trend tracking only: Bango Bie does not diagnose medical conditions or prescribe treatments. Discuss persistent or concerning readings with a qualified clinician.';

export function buildNonDiagnosticVitalNote(
  systolicBp: number | null,
  diastolicBp: number | null,
  heartRate: number | null
): string {
  const notes: string[] = [];
  if (systolicBp !== null && diastolicBp !== null) {
    if (systolicBp >= 140 || diastolicBp >= 90) {
      notes.push(
        `Logged ${systolicBp}/${diastolicBp} mmHg, which is above typical resting reference ranges. Repeat after 5 minutes of quiet rest and share repeated readings with a healthcare professional—this log is not a diagnosis.`
      );
    } else if (systolicBp >= 120 || diastolicBp >= 80) {
      notes.push(
        `Logged ${systolicBp}/${diastolicBp} mmHg. Tracking seated morning readings over several weeks helps reveal lifestyle patterns; not a clinical diagnosis.`
      );
    } else {
      notes.push(`Logged ${systolicBp}/${diastolicBp} mmHg within common resting reference ranges (non-diagnostic).`);
    }
  }
  if (heartRate !== null) {
    if (heartRate > 100) {
      notes.push(`Resting pulse ${heartRate} bpm is higher than typical 60–100 bpm resting ranges; hydration, caffeine, or stress can influence single checks.`);
    } else {
      notes.push(`Pulse ${heartRate} bpm logged for trend tracking.`);
    }
  }
  if (notes.length === 0) {
    notes.push('Measurement saved to your longitudinal wellness history (non-diagnostic).');
  }
  return notes.join(' ');
}

export function buildHabitInsights(input: {
  sleepLogs: SleepLogDto[];
  moodLogs: MoodLogDto[];
  activityLogs: ActivityLogDto[];
  meals: MealLogDto[];
  latestVitals: VitalRecordDto | null;
}): string[] {
  const insights: string[] = [];

  if (input.sleepLogs.length > 0) {
    const avgSleep =
      input.sleepLogs.reduce((s, l) => s + l.durationHours, 0) / input.sleepLogs.length;
    if (avgSleep < 7) {
      insights.push(
        `Sleep averaged ${avgSleep.toFixed(1)} hrs across your recent logs—prioritizing an earlier evening wind-down and limiting late afternoon caffeine can support recovery.`
      );
    } else {
      insights.push(`Sleep consistency is healthy at an average of ${avgSleep.toFixed(1)} hrs.`);
    }
  }

  const skippedCount = input.activityLogs.filter((l) => l.status === 'skipped').length;
  const completedCount = input.activityLogs.filter((l) => l.status === 'completed').length;
  if (skippedCount >= 2 && completedCount <= skippedCount) {
    insights.push(
      'Several recent activities were skipped—Bango Bie recommends shorter 8–12 minute micro-sessions in your most reliable daily window.'
    );
  } else if (completedCount >= 3) {
    insights.push(
      `Strong momentum: ${completedCount} completed movement sessions logged this week.`
    );
  }

  const refinedMeals = input.meals.filter((m) =>
    m.feedbackSummary.toLowerCase().includes('refined carbs')
  );
  if (refinedMeals.length > 0) {
    insights.push(
      'Afternoon refined snacks appeared in your recent logs; pairing snacks with protein and fiber helps avoid late-day energy dips.'
    );
  }

  if (input.latestVitals?.hydrationMl !== null && input.latestVitals?.hydrationMl !== undefined && input.latestVitals.hydrationMl < 1500) {
    insights.push(
      `Hydration was ${input.latestVitals.hydrationMl} ml on your latest check—keeping a water bottle near your workspace helps reach steady daily hydration.`
    );
  }

  if (insights.length === 0) {
    insights.push('Keep logging meals, sleep, and short movement breaks to unlock deeper weekly habit insights.');
  }

  return insights;
}

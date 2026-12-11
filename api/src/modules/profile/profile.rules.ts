import { ForbiddenException } from '@nestjs/common';
import type { WellnessProfileDto } from './profile.dto';

export function hasCompletedOnboarding(profile: WellnessProfileDto | null): boolean {
  if (!profile) return false;
  return (
    profile.onboardingCompleted &&
    profile.primaryGoal.trim().length >= 4 &&
    profile.availableEnvironments.length > 0
  );
}

export function assertRecordOwnership(recordUserId: string, authenticatedUserId: string): void {
  if (recordUserId !== authenticatedUserId) {
    throw new ForbiddenException('Access denied: you may only access your own wellness records.');
  }
}

export function canDeliverNotification(
  profile: Pick<
    WellnessProfileDto,
    'notificationEnabled' | 'quietHoursStart' | 'quietHoursEnd' | 'reminderCategories'
  >,
  category: string,
  currentTimeHHMM: string
): { allowed: boolean; reason: string } {
  if (!profile.notificationEnabled) {
    return { allowed: false, reason: 'Notifications are paused by user preference.' };
  }
  if (!profile.reminderCategories.includes(category)) {
    return { allowed: false, reason: `Reminders for '${category}' are disabled in your preferences.` };
  }

  const toMinutes = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + m;
  };
  const nowMin = toMinutes(currentTimeHHMM);
  const startMin = toMinutes(profile.quietHoursStart);
  const endMin = toMinutes(profile.quietHoursEnd);

  const inQuietHours =
    startMin <= endMin
      ? nowMin >= startMin && nowMin < endMin
      : nowMin >= startMin || nowMin < endMin;

  if (inQuietHours) {
    return {
      allowed: false,
      reason: `Suppressed during your quiet hours (${profile.quietHoursStart}–${profile.quietHoursEnd}).`,
    };
  }
  return { allowed: true, reason: 'Active within your preferred reminder window.' };
}

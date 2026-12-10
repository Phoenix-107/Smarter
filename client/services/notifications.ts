// Step 5 skeleton: local daily reminders built from the user's routine windows.
// Later steps replace this with server-driven scheduling and push (see the fix plan).
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { DailyRoutine, WellnessProfile } from '@/types/wellness';
import { isWithinQuietHours, toMinutes } from '@/utils/time';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

export async function cancelAllReminders(): Promise<void> {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync();
}

export async function syncReminders(profile: WellnessProfile, routine: DailyRoutine): Promise<void> {
  if (Platform.OS === 'web') return;
  await cancelAllReminders();
  if (!profile.notificationEnabled || !profile.reminderCategories.includes('exercise')) return;
  if (!(await ensureNotificationPermission())) return;

  for (const win of routine.availableWindows) {
    if (isWithinQuietHours(win.start, profile.quietHoursStart, profile.quietHoursEnd)) continue;
    const minutes = toMinutes(win.start);
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `Time for ${win.label}`,
        body: 'Open Bango Bie to see the activity picked for this window.',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: Math.floor(minutes / 60),
        minute: minutes % 60,
      },
    });
  }
}

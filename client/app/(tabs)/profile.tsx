import { useState } from 'react';
import { Text } from 'react-native';
import { Button, Card, ErrorBanner, Screen, SectionHeader, SuccessBanner } from '@/components';
import {
  NotificationSettings, RoutineEditor, WellnessProfileForm,
  draftFromProfile, draftFromRoutine, validateDraft, validateRoutine,
  type NotificationDraft,
} from '@/features/profile';
import { useAuth } from '@/hooks/useAuth';
import { useSubmit } from '@/hooks/useSubmit';
import { api } from '@/services/api';
import { colors } from '@/utils/theme';

export default function ProfileScreen() {
  const { user, profile, routine, setProfile, setRoutine, signOut } = useAuth();
  const [profileDraft, setProfileDraft] = useState(() => draftFromProfile(profile));
  const [routineDraft, setRoutineDraft] = useState(() => draftFromRoutine(routine));
  const [notif, setNotif] = useState<NotificationDraft>({
    enabled: profile?.notificationEnabled ?? true,
    quietStart: profile?.quietHoursStart ?? '22:00',
    quietEnd: profile?.quietHoursEnd ?? '07:00',
    categories: profile?.reminderCategories ?? [],
  });
  const { busy, error, success, run, fail } = useSubmit();

  const saveAll = () => {
    const problem = validateDraft(profileDraft) ?? validateRoutine(routineDraft);
    if (problem) return fail(problem);
    void run(async () => {
      const saved = await api.saveWellnessProfile({
        primaryGoal: profileDraft.primaryGoal.trim(),
        activityLevel: profileDraft.activityLevel,
        availableEnvironments: profileDraft.environments,
        availableEquipment: profileDraft.equipment,
        physicalLimitations: profileDraft.limitations,
        dietaryPreferences: profileDraft.diet,
        dailyCalorieTarget: Number(profileDraft.calorieTarget),
        notificationEnabled: notif.enabled,
        quietHoursStart: notif.quietStart,
        quietHoursEnd: notif.quietEnd,
        reminderCategories: notif.categories,
      });
      const savedRoutine = await api.saveRoutine({
        wakeTime: routineDraft.wakeTime,
        sleepTime: routineDraft.sleepTime,
        workScheduleType: routineDraft.workScheduleType,
        availableWindows: routineDraft.windows,
      });
      setProfile(saved.profile);
      setRoutine(savedRoutine.routine);
    }, 'Saved. Refresh your plan on the Today tab to apply the changes.');
  };

  return (
    <Screen>
      <Card>
        <Text style={{ fontSize: 20, fontWeight: '700', color: colors.text }}>{user?.fullName}</Text>
        <Text style={{ color: colors.muted }}>{user?.email}</Text>
      </Card>
      <ErrorBanner message={error} />
      <SuccessBanner message={success} />
      <Card>
        <SectionHeader title="Wellness profile" />
        <WellnessProfileForm value={profileDraft} onChange={setProfileDraft} />
      </Card>
      <Card>
        <SectionHeader title="Daily routine" />
        <RoutineEditor value={routineDraft} onChange={setRoutineDraft} />
      </Card>
      <Card>
        <SectionHeader title="Reminders" />
        <NotificationSettings value={notif} onChange={setNotif} />
      </Card>
      <Button title="Save changes" onPress={saveAll} loading={busy} />
      <Button title="Sign out" variant="danger" onPress={() => void signOut()} />
    </Screen>
  );
}

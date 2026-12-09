import { useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Card, ErrorBanner, SectionHeader } from '@/components';
import { useAuth } from '@/hooks/useAuth';
import { useSubmit } from '@/hooks/useSubmit';
import { api } from '@/services/api';
import { colors } from '@/utils/theme';
import { NotificationSettings, type NotificationDraft } from './NotificationSettings';
import { RoutineEditor, draftFromRoutine, validateRoutine } from './RoutineEditor';
import { WellnessProfileForm, draftFromProfile, validateDraft } from './WellnessProfileForm';

const STEPS = ['About you', 'Your day', 'Reminders'];

export function OnboardingWizard() {
  const router = useRouter();
  const { profile, routine, user, setProfile, setRoutine } = useAuth();
  const { busy, error, run, fail } = useSubmit();
  const [step, setStep] = useState(0);
  const [profileDraft, setProfileDraft] = useState(() => draftFromProfile(profile));
  const [routineDraft, setRoutineDraft] = useState(() => draftFromRoutine(routine));
  const [notif, setNotif] = useState<NotificationDraft>({
    enabled: profile?.notificationEnabled ?? true,
    quietStart: profile?.quietHoursStart ?? '22:00',
    quietEnd: profile?.quietHoursEnd ?? '07:00',
    categories: profile?.reminderCategories ?? ['exercise', 'hydration', 'sleep'],
  });

  const next = () => {
    const problem = step === 0 ? validateDraft(profileDraft) : step === 1 ? validateRoutine(routineDraft) : null;
    if (problem) return fail(problem);
    setStep(step + 1);
  };

  const finish = () =>
    run(async () => {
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
      await api.refreshRecommendations();
      setProfile(saved.profile);
      setRoutine(savedRoutine.routine);
      router.replace('/(tabs)');
    });

  return (
    <View style={{ gap: 20 }}>
      <View style={{ gap: 4 }}>
        <Text style={{ fontSize: 26, fontWeight: '700', color: colors.text }}>Welcome{user ? `, ${user.fullName.split(' ')[0]}` : ''}</Text>
        <Text style={{ color: colors.muted }}>Step {step + 1} of {STEPS.length}: {STEPS[step]}</Text>
      </View>
      <ErrorBanner message={error} />
      <Card>
        <SectionHeader title={STEPS[step]} />
        {step === 0 ? <WellnessProfileForm value={profileDraft} onChange={setProfileDraft} /> : null}
        {step === 1 ? <RoutineEditor value={routineDraft} onChange={setRoutineDraft} /> : null}
        {step === 2 ? <NotificationSettings value={notif} onChange={setNotif} /> : null}
      </Card>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {step > 0 ? <Button title="Back" variant="secondary" style={{ flex: 1 }} onPress={() => setStep(step - 1)} disabled={busy} /> : null}
        {step < STEPS.length - 1 ? (
          <Button title="Continue" style={{ flex: 1 }} onPress={next} />
        ) : (
          <Button title="Finish setup" style={{ flex: 1 }} onPress={() => void finish()} loading={busy} />
        )}
      </View>
    </View>
  );
}

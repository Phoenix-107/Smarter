import { View, Text } from 'react-native';
import { ChipGroup, TextField } from '@/components';
import type { WellnessProfile } from '@/types/wellness';
import { ACTIVITY_LEVELS, DIETARY_PREFERENCES, ENVIRONMENTS, EQUIPMENT, LIMITATIONS } from '@/utils/constants';
import { colors } from '@/utils/theme';

export interface WellnessProfileDraft {
  primaryGoal: string;
  activityLevel: WellnessProfile['activityLevel'];
  environments: string[];
  equipment: string[];
  limitations: string[];
  diet: string[];
  calorieTarget: string;
}

export function draftFromProfile(profile: WellnessProfile | null): WellnessProfileDraft {
  return {
    primaryGoal: profile?.primaryGoal ?? 'Build steady daily energy and mobility',
    activityLevel: profile?.activityLevel ?? 'light',
    environments: profile?.availableEnvironments ?? ['home', 'outdoor'],
    equipment: profile?.availableEquipment ?? ['mat'],
    limitations: profile?.physicalLimitations ?? [],
    diet: profile?.dietaryPreferences ?? [],
    calorieTarget: String(profile?.dailyCalorieTarget ?? 2000),
  };
}

/** Returns an error message, or null when the draft is valid (mirrors server rules BR-005). */
export function validateDraft(d: WellnessProfileDraft): string | null {
  if (d.primaryGoal.trim().length < 4) return 'Describe your main goal (at least 4 characters).';
  if (d.environments.length === 0) return 'Pick at least one place where you can be active.';
  const kcal = Number(d.calorieTarget);
  if (!Number.isFinite(kcal) || kcal < 1200 || kcal > 4500) return 'Calorie target must be between 1200 and 4500.';
  return null;
}

const Label = ({ children }: { children: string }) => (
  <Text style={{ fontSize: 13, fontWeight: '600', color: colors.muted }}>{children}</Text>
);

export function WellnessProfileForm({ value, onChange }: { value: WellnessProfileDraft; onChange: (d: WellnessProfileDraft) => void }) {
  const set = <K extends keyof WellnessProfileDraft>(key: K, v: WellnessProfileDraft[K]) => onChange({ ...value, [key]: v });
  return (
    <View style={{ gap: 16 }}>
      <TextField label="Main wellness goal" value={value.primaryGoal} onChangeText={(v) => set('primaryGoal', v)} autoCapitalize="sentences" />
      <View style={{ gap: 8 }}>
        <Label>Current activity level</Label>
        <ChipGroup options={ACTIVITY_LEVELS} value={value.activityLevel} onChange={(v) => set('activityLevel', v)} />
      </View>
      <View style={{ gap: 8 }}>
        <Label>Where can you be active?</Label>
        <ChipGroup multi options={ENVIRONMENTS} value={value.environments} onChange={(v) => set('environments', v)} />
      </View>
      <View style={{ gap: 8 }}>
        <Label>Equipment you have</Label>
        <ChipGroup multi options={EQUIPMENT} value={value.equipment} onChange={(v) => set('equipment', v)} />
      </View>
      <View style={{ gap: 8 }}>
        <Label>Physical limitations (so we avoid unsuitable activities)</Label>
        <ChipGroup multi options={LIMITATIONS} value={value.limitations} onChange={(v) => set('limitations', v)} />
      </View>
      <View style={{ gap: 8 }}>
        <Label>Dietary preferences</Label>
        <ChipGroup multi options={DIETARY_PREFERENCES} value={value.diet} onChange={(v) => set('diet', v)} />
      </View>
      <TextField label="Daily calorie target (kcal)" value={value.calorieTarget} onChangeText={(v) => set('calorieTarget', v)} keyboardType="number-pad" maxLength={4} />
    </View>
  );
}

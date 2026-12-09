import { Switch, Text, View } from 'react-native';
import { ChipGroup, TextField } from '@/components';
import { REMINDER_CATEGORIES } from '@/utils/constants';
import { colors } from '@/utils/theme';

export interface NotificationDraft {
  enabled: boolean;
  quietStart: string;
  quietEnd: string;
  categories: string[];
}

export function NotificationSettings({ value, onChange }: { value: NotificationDraft; onChange: (d: NotificationDraft) => void }) {
  return (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <Text style={{ flex: 1, fontSize: 15, color: colors.text }}>Enable time-aware reminders outside quiet hours</Text>
        <Switch value={value.enabled} onValueChange={(enabled) => onChange({ ...value, enabled })} trackColor={{ true: colors.primary }} />
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <TextField label="Quiet hours start" value={value.quietStart} onChangeText={(quietStart) => onChange({ ...value, quietStart })} placeholder="22:00" maxLength={5} />
        </View>
        <View style={{ flex: 1 }}>
          <TextField label="Quiet hours end" value={value.quietEnd} onChangeText={(quietEnd) => onChange({ ...value, quietEnd })} placeholder="07:00" maxLength={5} />
        </View>
      </View>
      <ChipGroup multi options={REMINDER_CATEGORIES} value={value.categories} onChange={(categories) => onChange({ ...value, categories })} />
    </View>
  );
}

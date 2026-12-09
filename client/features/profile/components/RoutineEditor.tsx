import { Text, View } from 'react-native';
import { Button, Card, ChipGroup, TextField } from '@/components';
import type { DailyRoutine, TimeWindow } from '@/types/wellness';
import { ENVIRONMENTS, WORK_SCHEDULES } from '@/utils/constants';
import { isHHMM, toMinutes } from '@/utils/time';
import { colors } from '@/utils/theme';

export interface RoutineDraft {
  wakeTime: string;
  sleepTime: string;
  workScheduleType: DailyRoutine['workScheduleType'];
  windows: TimeWindow[];
}

export function draftFromRoutine(routine: DailyRoutine | null): RoutineDraft {
  return {
    wakeTime: routine?.wakeTime ?? '07:00',
    sleepTime: routine?.sleepTime ?? '22:30',
    workScheduleType: routine?.workScheduleType ?? 'hybrid_desk',
    windows: routine?.availableWindows ?? [
      { id: 'win_1', label: 'Morning Movement', start: '07:30', end: '08:00', preferredEnvironment: 'home' },
    ],
  };
}

export function validateRoutine(d: RoutineDraft): string | null {
  if (!isHHMM(d.wakeTime) || !isHHMM(d.sleepTime)) return 'Wake and sleep times must look like 07:00.';
  if (d.windows.length === 0) return 'Add at least one activity window.';
  for (const [i, w] of d.windows.entries()) {
    if (!w.label.trim()) return `Window ${i + 1} needs a name.`;
    if (!isHHMM(w.start) || !isHHMM(w.end)) return `Window ${i + 1}: use HH:MM times.`;
    if (toMinutes(w.end) <= toMinutes(w.start)) return `Window ${i + 1}: end must be after start.`;
  }
  return null;
}

export function RoutineEditor({ value, onChange }: { value: RoutineDraft; onChange: (d: RoutineDraft) => void }) {
  const updateWindow = (index: number, patch: Partial<TimeWindow>) =>
    onChange({ ...value, windows: value.windows.map((w, i) => (i === index ? { ...w, ...patch } : w)) });
  const addWindow = () =>
    onChange({
      ...value,
      windows: [...value.windows, { id: `win_${Date.now()}`, label: 'New window', start: '12:30', end: '12:50', preferredEnvironment: 'office' }],
    });
  const removeWindow = (index: number) => onChange({ ...value, windows: value.windows.filter((_, i) => i !== index) });

  return (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <TextField label="Wake time" value={value.wakeTime} onChangeText={(wakeTime) => onChange({ ...value, wakeTime })} placeholder="07:00" maxLength={5} />
        </View>
        <View style={{ flex: 1 }}>
          <TextField label="Sleep time" value={value.sleepTime} onChangeText={(sleepTime) => onChange({ ...value, sleepTime })} placeholder="22:30" maxLength={5} />
        </View>
      </View>
      <View style={{ gap: 8 }}>
        <Text style={{ fontSize: 13, fontWeight: '600', color: colors.muted }}>Work pattern</Text>
        <ChipGroup options={WORK_SCHEDULES} value={value.workScheduleType} onChange={(workScheduleType) => onChange({ ...value, workScheduleType })} />
      </View>
      <Text style={{ fontSize: 13, fontWeight: '600', color: colors.muted }}>Activity windows</Text>
      {value.windows.map((w, i) => (
        <Card key={w.id}>
          <TextField label="Name" value={w.label} onChangeText={(label) => updateWindow(i, { label })} autoCapitalize="words" />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <TextField label="Start" value={w.start} onChangeText={(start) => updateWindow(i, { start })} maxLength={5} />
            </View>
            <View style={{ flex: 1 }}>
              <TextField label="End" value={w.end} onChangeText={(end) => updateWindow(i, { end })} maxLength={5} />
            </View>
          </View>
          <ChipGroup options={ENVIRONMENTS} value={w.preferredEnvironment} onChange={(preferredEnvironment) => updateWindow(i, { preferredEnvironment })} />
          {value.windows.length > 1 ? <Button title="Remove window" variant="danger" small onPress={() => removeWindow(i)} /> : null}
        </Card>
      ))}
      <Button title="Add another window" variant="secondary" onPress={addWindow} />
    </View>
  );
}

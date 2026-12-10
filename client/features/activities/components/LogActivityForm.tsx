import { useState } from 'react';
import { View } from 'react-native';
import { Button, Card, ChipGroup, ErrorBanner, Rating, SectionHeader, SuccessBanner, TextField } from '@/components';
import { useSubmit } from '@/hooks/useSubmit';
import { api } from '@/services/api';
import type { ActivityCatalogItem, ActivityLog } from '@/types/wellness';

export function LogActivityForm({ activities, onLogged }: { activities: ActivityCatalogItem[]; onLogged: (log: ActivityLog) => void }) {
  const choices = activities.filter((a) => a.compatible !== false);
  const [activityId, setActivityId] = useState(choices[0]?.id ?? '');
  const [status, setStatus] = useState<'completed' | 'skipped'>('completed');
  const [minutes, setMinutes] = useState('20');
  const [effort, setEffort] = useState(3);
  const { busy, error, success, run, fail } = useSubmit();

  const submit = () => {
    const duration = Number(minutes);
    if (!activityId) return fail('Pick an activity.');
    if (!Number.isFinite(duration) || duration < 1 || duration > 300) return fail('Duration must be 1–300 minutes.');
    void run(async () => {
      const { log } = await api.logCustomActivity({ activityId, status, durationMinutes: duration, perceivedEffort: effort });
      onLogged(log);
    }, 'Activity logged.');
  };

  return (
    <Card>
      <SectionHeader title="Log an activity" subtitle="Did something that wasn't on today's plan?" />
      <ErrorBanner message={error} />
      <SuccessBanner message={success} />
      <ChipGroup options={choices.map((a) => ({ id: a.id, label: a.title }))} value={activityId} onChange={setActivityId} />
      <ChipGroup options={[{ id: 'completed', label: 'Completed' }, { id: 'skipped', label: 'Skipped' }]} value={status} onChange={setStatus} />
      <View style={{ gap: 12 }}>
        <TextField label="Minutes" value={minutes} onChangeText={setMinutes} keyboardType="number-pad" maxLength={3} />
        <Rating label="Perceived effort" value={effort} onChange={setEffort} lowLabel="Easy" highLabel="Very hard" />
      </View>
      <Button title="Save log" onPress={submit} loading={busy} />
    </Card>
  );
}

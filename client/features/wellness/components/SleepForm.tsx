import { useState } from 'react';
import { View } from 'react-native';
import { Button, Card, ErrorBanner, Rating, SectionHeader, SuccessBanner, TextField } from '@/components';
import { useSubmit } from '@/hooks/useSubmit';
import { api } from '@/services/api';
import type { SleepLog } from '@/types/wellness';
import { isHHMM } from '@/utils/time';

export function SleepForm({ onLogged }: { onLogged: (r: SleepLog) => void }) {
  const [hours, setHours] = useState('7.5');
  const [bedtime, setBedtime] = useState('22:30');
  const [wake, setWake] = useState('06:00');
  const [quality, setQuality] = useState(3);
  const { busy, error, success, run, fail } = useSubmit();

  const submit = () => {
    const h = Number(hours);
    if (!Number.isFinite(h) || h <= 0 || h > 16) return fail('Sleep duration must be between 0 and 16 hours.');
    if (!isHHMM(bedtime) || !isHHMM(wake)) return fail('Use HH:MM for bedtime and wake time.');
    void run(async () => {
      const { record } = await api.logSleep({ durationHours: h, qualityRating: quality, bedtime, wakeTime: wake });
      onLogged(record);
    }, 'Sleep saved.');
  };

  return (
    <Card>
      <SectionHeader title="Log last night's sleep" />
      <ErrorBanner message={error} />
      <SuccessBanner message={success} />
      <TextField label="Hours slept" value={hours} onChangeText={setHours} keyboardType="decimal-pad" maxLength={4} />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}><TextField label="Bedtime" value={bedtime} onChangeText={setBedtime} maxLength={5} /></View>
        <View style={{ flex: 1 }}><TextField label="Woke up" value={wake} onChangeText={setWake} maxLength={5} /></View>
      </View>
      <Rating label="Sleep quality" value={quality} onChange={setQuality} lowLabel="Poor" highLabel="Great" />
      <Button title="Save sleep" onPress={submit} loading={busy} />
    </Card>
  );
}

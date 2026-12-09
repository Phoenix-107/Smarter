import { useState } from 'react';
import { View } from 'react-native';
import { Button, Card, ErrorBanner, NoticeBanner, SectionHeader, SuccessBanner, TextField } from '@/components';
import { useSubmit } from '@/hooks/useSubmit';
import { api } from '@/services/api';
import type { VitalRecord } from '@/types/wellness';
import { parseOptionalNumber } from '@/utils/validation';

export function VitalForm({ onLogged }: { onLogged: (r: VitalRecord) => void }) {
  const [sys, setSys] = useState('');
  const [dia, setDia] = useState('');
  const [hr, setHr] = useState('');
  const [weight, setWeight] = useState('');
  const [water, setWater] = useState('');
  const { busy, error, success, run, fail } = useSubmit();

  const submit = () => {
    const vals = [sys, dia, hr, weight, water].map(parseOptionalNumber);
    if (vals.includes('invalid')) return fail('Use numbers only.');
    const [systolicBp, diastolicBp, heartRate, weightKg, hydrationMl] = vals as (number | null)[];
    if ([systolicBp, diastolicBp, heartRate, weightKg, hydrationMl].every((v) => v === null)) return fail('Enter at least one measurement.');
    if ((systolicBp === null) !== (diastolicBp === null)) return fail('Enter both blood pressure numbers, or neither.');
    void run(async () => {
      const { record } = await api.logVital({ systolicBp, diastolicBp, heartRate, weightKg, hydrationMl });
      setSys(''); setDia(''); setHr(''); setWeight(''); setWater('');
      onLogged(record);
    }, 'Measurement saved.');
  };

  return (
    <Card>
      <SectionHeader title="Log vitals" />
      <NoticeBanner message="For trend tracking only. Not a diagnosis." />
      <ErrorBanner message={error} />
      <SuccessBanner message={success} />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}><TextField label="Systolic" value={sys} onChangeText={setSys} keyboardType="number-pad" maxLength={3} /></View>
        <View style={{ flex: 1 }}><TextField label="Diastolic" value={dia} onChangeText={setDia} keyboardType="number-pad" maxLength={3} /></View>
      </View>
      <TextField label="Resting heart rate (bpm)" value={hr} onChangeText={setHr} keyboardType="number-pad" maxLength={3} />
      <TextField label="Weight (kg)" value={weight} onChangeText={setWeight} keyboardType="decimal-pad" maxLength={5} />
      <TextField label="Water today (ml)" value={water} onChangeText={setWater} keyboardType="number-pad" maxLength={5} />
      <Button title="Save vitals" onPress={submit} loading={busy} />
    </Card>
  );
}

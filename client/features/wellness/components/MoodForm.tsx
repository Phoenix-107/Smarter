import { useState } from 'react';
import { Button, Card, ErrorBanner, Rating, SectionHeader, SuccessBanner, TextField } from '@/components';
import { useSubmit } from '@/hooks/useSubmit';
import { api } from '@/services/api';
import type { MoodLog } from '@/types/wellness';

export function MoodForm({ onLogged }: { onLogged: (r: MoodLog) => void }) {
  const [mood, setMood] = useState(3);
  const [stress, setStress] = useState(3);
  const [energy, setEnergy] = useState(3);
  const [note, setNote] = useState('');
  const { busy, error, success, run } = useSubmit();

  const submit = () =>
    void run(async () => {
      const { record } = await api.logMood({ moodScore: mood, stressLevel: stress, energyLevel: energy, reflection: note.trim() || undefined });
      setNote('');
      onLogged(record);
    }, 'Check-in saved.');

  return (
    <Card>
      <SectionHeader title="Daily check-in" />
      <ErrorBanner message={error} />
      <SuccessBanner message={success} />
      <Rating label="Mood" value={mood} onChange={setMood} lowLabel="Low" highLabel="Great" />
      <Rating label="Stress" value={stress} onChange={setStress} lowLabel="Calm" highLabel="Very stressed" />
      <Rating label="Energy" value={energy} onChange={setEnergy} lowLabel="Drained" highLabel="Energised" />
      <TextField label="Reflection (optional)" value={note} onChangeText={setNote} multiline autoCapitalize="sentences" />
      <Button title="Save check-in" onPress={submit} loading={busy} />
    </Card>
  );
}

import { Text, View } from 'react-native';
import { Card, EmptyState, SectionHeader } from '@/components';
import type { MoodLog, SleepLog, VitalRecord } from '@/types/wellness';
import { formatDayTime } from '@/utils/time';
import { colors } from '@/utils/theme';

const Row = ({ title, detail, when }: { title: string; detail?: string | null; when: string }) => (
  <View style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 2 }}>
    <Text style={{ fontSize: 14, fontWeight: '600', color: colors.text }}>{title}</Text>
    {detail ? <Text style={{ fontSize: 13, color: colors.muted }}>{detail}</Text> : null}
    <Text style={{ fontSize: 12, color: colors.muted }}>{formatDayTime(when)}</Text>
  </View>
);

export function VitalHistory({ items }: { items: VitalRecord[] }) {
  return (
    <Card>
      <SectionHeader title="Vitals history" />
      {items.length === 0 ? <EmptyState title="No vitals yet" /> : null}
      {items.slice(0, 8).map((v) => {
        const parts = [
          v.systolicBp !== null ? `${v.systolicBp}/${v.diastolicBp} mmHg` : null,
          v.heartRate !== null ? `${v.heartRate} bpm` : null,
          v.weightKg !== null ? `${v.weightKg} kg` : null,
          v.hydrationMl !== null ? `${v.hydrationMl} ml water` : null,
        ].filter(Boolean);
        return <Row key={v.id} title={parts.join(' · ') || 'Measurement'} detail={v.educationalNote} when={v.recordedAt} />;
      })}
    </Card>
  );
}

export function SleepHistory({ items }: { items: SleepLog[] }) {
  return (
    <Card>
      <SectionHeader title="Sleep history" />
      {items.length === 0 ? <EmptyState title="No sleep logged yet" /> : null}
      {items.slice(0, 8).map((s) => (
        <Row key={s.id} title={`${s.durationHours} h · quality ${s.qualityRating}/5`} detail={`${s.bedtime} → ${s.wakeTime}`} when={s.loggedAt} />
      ))}
    </Card>
  );
}

export function MoodHistory({ items }: { items: MoodLog[] }) {
  return (
    <Card>
      <SectionHeader title="Check-in history" />
      {items.length === 0 ? <EmptyState title="No check-ins yet" /> : null}
      {items.slice(0, 8).map((m) => (
        <Row key={m.id} title={`Mood ${m.moodScore} · Stress ${m.stressLevel} · Energy ${m.energyLevel}`} detail={m.reflection} when={m.loggedAt} />
      ))}
    </Card>
  );
}

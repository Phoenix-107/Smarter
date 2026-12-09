import { Text, View } from 'react-native';
import { Card, NoticeBanner, SectionHeader, Stat } from '@/components';
import type { WellnessSummary } from '@/types/wellness';
import { colors } from '@/utils/theme';

export function InsightsCard({ summary }: { summary: WellnessSummary }) {
  return (
    <Card>
      <SectionHeader title="Your week" subtitle={summary.periodLabel} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Stat label="Sessions" value={String(summary.weeklyCompletedActivities)} />
        <Stat label="Active min" value={String(summary.weeklyActivityMinutes)} />
        <Stat label="Avg sleep" value={summary.averageSleepHours !== null ? `${summary.averageSleepHours}h` : '—'} />
      </View>
      <View style={{ gap: 8 }}>
        {summary.habitInsights.map((text, i) => (
          <Text key={i} style={{ color: colors.text, fontSize: 14, lineHeight: 20 }}>• {text}</Text>
        ))}
      </View>
      <NoticeBanner message={summary.nonDiagnosticNotice} />
    </Card>
  );
}

import { Text, View } from 'react-native';
import { Card, EmptyState, ErrorBanner, LoadingView, Screen, SectionHeader } from '@/components';
import { CatalogCard, LogActivityForm } from '@/features/activities';
import { useAsyncData } from '@/hooks/useAsyncData';
import { api } from '@/services/api';
import { formatDayTime } from '@/utils/time';
import { colors } from '@/utils/theme';

export default function ActivitiesScreen() {
  const catalog = useAsyncData(async () => (await api.listActivities()).activities);
  const logs = useAsyncData(async () => (await api.getActivityLogs()).logs);

  if (catalog.loading && !catalog.data) return <LoadingView />;

  return (
    <Screen refreshing={catalog.refreshing} onRefresh={() => { void catalog.refresh(); void logs.refresh(); }}>
      <ErrorBanner message={catalog.error ?? logs.error} />
      <LogActivityForm activities={catalog.data ?? []} onLogged={(log) => logs.setData((l) => [log, ...(l ?? [])])} />

      <SectionHeader title="Recent activity" />
      {(logs.data ?? []).length === 0 ? <EmptyState title="Nothing logged yet" /> : null}
      <Card>
        {(logs.data ?? []).slice(0, 8).map((l) => (
          <View key={l.id} style={{ paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.border }}>
            <Text style={{ fontWeight: '600', color: colors.text }}>{l.activityTitle}</Text>
            <Text style={{ fontSize: 12, color: colors.muted }}>{l.status} · {l.durationMinutes} min · {formatDayTime(l.loggedAt)}</Text>
          </View>
        ))}
      </Card>

      <SectionHeader title="Activity library" subtitle="Dimmed items don't fit your setup or limitations." />
      {(catalog.data ?? []).map((a) => <CatalogCard key={a.id} activity={a} />)}
    </Screen>
  );
}

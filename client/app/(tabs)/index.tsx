import { useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, EmptyState, ErrorBanner, LoadingView, Screen, SectionHeader } from '@/components';
import { RecommendationCard } from '@/features/activities';
import { InsightsCard } from '@/features/insights';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useAuth } from '@/hooks/useAuth';
import { api } from '@/services/api';
import { greeting, localDateKey } from '@/utils/time';
import { colors } from '@/utils/theme';

export default function TodayScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const recs = useAsyncData(async () => (await api.getRecommendations()).recommendations);
  const summary = useAsyncData(async () => (await api.getWellnessSummary()).summary);

  if (recs.loading && !recs.data) return <LoadingView />;

  const all = recs.data ?? [];
  const todayKey = localDateKey();
  const todays = all.filter((r) => r.targetDate === todayKey);
  const plan = todays.length > 0 ? todays : all.filter((r) => r.targetDate === all[0]?.targetDate);

  const act = async (id: string, action: 'accept' | 'complete' | 'postpone' | 'dismiss', effort?: number) => {
    setBusyId(id);
    setActionError(null);
    try {
      const { recommendation } = await api.actOnRecommendation(id, { action, perceivedEffort: effort });
      recs.setData((list) => (list ?? []).map((r) => (r.id === id ? recommendation : r)));
      void summary.reload();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Could not update this activity.');
    } finally {
      setBusyId(null);
    }
  };

  const regenerate = async () => {
    setRefreshing(true);
    setActionError(null);
    try {
      recs.setData((await api.refreshRecommendations()).recommendations);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Could not refresh your plan.');
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <Screen refreshing={recs.refreshing} onRefresh={() => { void recs.refresh(); void summary.refresh(); }}>
      <View>
        <Text style={{ fontSize: 24, fontWeight: '700', color: colors.text }}>{greeting()}, {user?.fullName.split(' ')[0]}</Text>
        <Text style={{ color: colors.muted }}>Here is what fits your day.</Text>
      </View>
      <ErrorBanner message={recs.error ?? actionError} />
      <Button title="Ask the coach" variant="secondary" onPress={() => router.push('/chatbot')} />
      {summary.data ? <InsightsCard summary={summary.data} /> : null}
      <SectionHeader
        title="Today's plan"
        right={<Button title="Refresh plan" small variant="ghost" onPress={() => void regenerate()} loading={refreshing} />}
      />
      {plan.length === 0 ? <EmptyState title="No plan yet" body="Tap “Refresh plan” to build today's suggestions from your routine." /> : null}
      {plan.map((r) => (
        <RecommendationCard key={r.id} rec={r} busy={busyId === r.id} onAct={(action, effort) => void act(r.id, action, effort)} />
      ))}
    </Screen>
  );
}

import { useState } from 'react';
import { ChipGroup, ErrorBanner, LoadingView, Screen } from '@/components';
import { InsightsCard } from '@/features/insights';
import { MoodForm, MoodHistory, SleepForm, SleepHistory, VitalForm, VitalHistory } from '@/features/wellness';
import { useAsyncData } from '@/hooks/useAsyncData';
import { api } from '@/services/api';

type Section = 'vitals' | 'sleep' | 'mood';

export default function WellnessScreen() {
  const [section, setSection] = useState<Section>('sleep');
  const history = useAsyncData(() => api.getWellnessHistory());

  if (history.loading && !history.data) return <LoadingView />;
  const data = history.data;

  return (
    <Screen refreshing={history.refreshing} onRefresh={() => void history.refresh()}>
      <ErrorBanner message={history.error} />
      {data ? <InsightsCard summary={data.summary} /> : null}
      <ChipGroup
        options={[{ id: 'sleep', label: 'Sleep' }, { id: 'mood', label: 'Mood' }, { id: 'vitals', label: 'Vitals' }]}
        value={section}
        onChange={setSection}
      />
      {section === 'sleep' ? (
        <>
          <SleepForm onLogged={() => void history.reload()} />
          <SleepHistory items={data?.sleepLogs ?? []} />
        </>
      ) : null}
      {section === 'mood' ? (
        <>
          <MoodForm onLogged={() => void history.reload()} />
          <MoodHistory items={data?.moodLogs ?? []} />
        </>
      ) : null}
      {section === 'vitals' ? (
        <>
          <VitalForm onLogged={() => void history.reload()} />
          <VitalHistory items={data?.vitals ?? []} />
        </>
      ) : null}
    </Screen>
  );
}

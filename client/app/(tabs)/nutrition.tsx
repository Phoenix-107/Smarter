import { useState } from 'react';
import { ErrorBanner, LoadingView, Screen } from '@/components';
import { MacroSummary, MealHistory, MealLogger } from '@/features/nutrition';
import { useAsyncData } from '@/hooks/useAsyncData';
import { api } from '@/services/api';
import type { DailyNutritionTotals, MealLog } from '@/types/wellness';

interface MealsData { meals: MealLog[]; totals: DailyNutritionTotals }

export default function NutritionScreen() {
  const foods = useAsyncData(async () => (await api.listFoods()).foods);
  const meals = useAsyncData<MealsData>(async () => {
    const res = await api.getMeals();
    return { meals: res.meals, totals: res.todayTotals };
  });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  if ((foods.loading || meals.loading) && !meals.data) return <LoadingView />;

  const remove = async (id: string) => {
    setBusyId(id);
    setDeleteError(null);
    try {
      const res = await api.deleteMeal(id);
      meals.setData((d) => (d ? { meals: d.meals.filter((m) => m.id !== id), totals: res.todayTotals } : d));
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : 'Could not delete this meal.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Screen refreshing={meals.refreshing} onRefresh={() => { void meals.refresh(); void foods.refresh(); }}>
      <ErrorBanner message={foods.error ?? meals.error ?? deleteError} />
      {meals.data ? <MacroSummary totals={meals.data.totals} /> : null}
      <MealLogger
        foods={foods.data ?? []}
        onLogged={(meal, totals) => meals.setData((d) => ({ meals: [meal, ...(d?.meals ?? [])], totals }))}
      />
      <MealHistory meals={meals.data?.meals ?? []} onDelete={(id) => void remove(id)} busyId={busyId} />
    </Screen>
  );
}

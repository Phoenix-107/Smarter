import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button, Card, ChipGroup, ErrorBanner, SectionHeader, SuccessBanner, TextField } from '@/components';
import { useSubmit } from '@/hooks/useSubmit';
import { api } from '@/services/api';
import type { DailyNutritionTotals, FoodItem, MealLog } from '@/types/wellness';
import { MEAL_TYPES } from '@/utils/constants';
import { colors, radius } from '@/utils/theme';

interface Props {
  foods: FoodItem[];
  onLogged: (meal: MealLog, totals: DailyNutritionTotals) => void;
}

export function MealLogger({ foods, onLogged }: Props) {
  const [mealType, setMealType] = useState<MealLog['mealType']>('lunch');
  const [query, setQuery] = useState('');
  const [servings, setServings] = useState<Record<string, number>>({});
  const { busy, error, success, run, fail } = useSubmit();

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return foods.filter((f) => !q || f.name.toLowerCase().includes(q) || f.category.includes(q) || f.tags.some((t) => t.includes(q)));
  }, [foods, query]);

  const change = (id: string, delta: number) =>
    setServings((s) => {
      const next = Math.max(0, Math.min(5, (s[id] ?? 0) + delta));
      const copy = { ...s };
      if (next === 0) delete copy[id];
      else copy[id] = next;
      return copy;
    });

  const submit = () => {
    const items = Object.entries(servings).map(([foodId, count]) => ({ foodId, servings: count }));
    if (items.length === 0) return fail('Add at least one food.');
    void run(async () => {
      const res = await api.logMeal({ mealType, items });
      setServings({});
      onLogged(res.meal, res.todayTotals);
    }, 'Meal logged.');
  };

  return (
    <Card>
      <SectionHeader title="Log a meal" />
      <ErrorBanner message={error} />
      <SuccessBanner message={success} />
      <ChipGroup options={MEAL_TYPES as { id: MealLog['mealType']; label: string }[]} value={mealType} onChange={setMealType} />
      <TextField label="Search foods" value={query} onChangeText={setQuery} placeholder="e.g. oats, vegan, protein" />
      <View style={{ gap: 8 }}>
        {visible.map((f) => {
          const count = servings[f.id] ?? 0;
          return (
            <View key={f.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: count ? colors.primary : colors.border, borderRadius: radius.md, padding: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.text }}>{f.name}</Text>
                <Text style={{ fontSize: 12, color: colors.muted }}>{f.servingLabel} · {f.calories} kcal · {f.proteinG}g protein</Text>
              </View>
              <Pressable accessibilityLabel={`Remove ${f.name}`} onPress={() => change(f.id, -1)} style={{ padding: 8 }}><Text style={{ fontSize: 20, color: colors.primary }}>−</Text></Pressable>
              <Text style={{ width: 16, textAlign: 'center', color: colors.text }}>{count}</Text>
              <Pressable accessibilityLabel={`Add ${f.name}`} onPress={() => change(f.id, 1)} style={{ padding: 8 }}><Text style={{ fontSize: 20, color: colors.primary }}>+</Text></Pressable>
            </View>
          );
        })}
      </View>
      <Button title="Save meal" onPress={submit} loading={busy} />
    </Card>
  );
}

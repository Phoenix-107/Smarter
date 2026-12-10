import { Text, View } from 'react-native';
import { Card, SectionHeader, Stat } from '@/components';
import type { DailyNutritionTotals } from '@/types/wellness';
import { colors } from '@/utils/theme';

export function MacroSummary({ totals }: { totals: DailyNutritionTotals }) {
  const pct = Math.min(100, Math.round((totals.calories / Math.max(1, totals.targetCalories)) * 100));
  return (
    <Card>
      <SectionHeader title="Today" subtitle={`${totals.calories} of ${totals.targetCalories} kcal · ${totals.mealCount} meals`} />
      <View style={{ height: 10, borderRadius: 5, backgroundColor: colors.border, overflow: 'hidden' }}>
        <View style={{ width: `${pct}%`, height: 10, backgroundColor: colors.primary }} />
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Stat label="Protein" value={`${totals.proteinG}g`} />
        <Stat label="Carbs" value={`${totals.carbsG}g`} />
        <Stat label="Fat" value={`${totals.fatG}g`} />
        <Stat label="Fiber" value={`${totals.fiberG}g`} />
      </View>
    </Card>
  );
}

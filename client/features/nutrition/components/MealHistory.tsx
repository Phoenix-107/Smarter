import { Text, View } from 'react-native';
import { Button, Card, EmptyState, SectionHeader } from '@/components';
import type { MealLog } from '@/types/wellness';
import { formatDayTime } from '@/utils/time';
import { colors } from '@/utils/theme';

export function MealHistory({ meals, onDelete, busyId }: { meals: MealLog[]; onDelete: (id: string) => void; busyId: string | null }) {
  return (
    <View style={{ gap: 12 }}>
      <SectionHeader title="Recent meals" />
      {meals.length === 0 ? <EmptyState title="No meals logged yet" body="Log your first meal to get feedback." /> : null}
      {meals.slice(0, 10).map((m) => (
        <Card key={m.id}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text }}>
            {m.mealType[0].toUpperCase() + m.mealType.slice(1)} · {m.totalCalories} kcal
          </Text>
          <Text style={{ fontSize: 12, color: colors.muted }}>{formatDayTime(m.loggedAt)}</Text>
          <Text style={{ fontSize: 14, color: colors.text }}>{m.items.map((i) => `${i.name} ×${i.servings}`).join(', ')}</Text>
          <Text style={{ fontSize: 13, color: colors.muted }}>{m.feedbackSummary}</Text>
          <Button title="Delete" variant="danger" small loading={busyId === m.id} onPress={() => onDelete(m.id)} />
        </Card>
      ))}
    </View>
  );
}

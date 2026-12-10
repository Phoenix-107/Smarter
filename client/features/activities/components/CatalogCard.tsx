import { Text, View } from 'react-native';
import { Card } from '@/components';
import type { ActivityCatalogItem } from '@/types/wellness';
import { colors, radius } from '@/utils/theme';

export function CatalogCard({ activity }: { activity: ActivityCatalogItem }) {
  const compatible = activity.compatible !== false;
  return (
    <Card style={compatible ? undefined : { opacity: 0.6 }}>
      <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>{activity.title}</Text>
      <Text style={{ fontSize: 13, color: colors.muted }}>
        {activity.durationMinutes} min · {activity.intensity} · {activity.environment} · ~{activity.caloriesEstimate} kcal
      </Text>
      <Text style={{ fontSize: 14, color: colors.text }}>{activity.benefitSummary}</Text>
      {activity.compatibilityNote ? (
        <View style={{ backgroundColor: compatible ? colors.accent : colors.warnBg, borderRadius: radius.sm, padding: 8 }}>
          <Text style={{ fontSize: 12, color: compatible ? colors.primary : colors.warn }}>{activity.compatibilityNote}</Text>
        </View>
      ) : null}
    </Card>
  );
}

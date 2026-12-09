import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '@/utils/theme';

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.box}>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, backgroundColor: colors.accent, borderRadius: radius.md, padding: spacing.md, gap: 2 },
  value: { fontSize: 20, fontWeight: '700', color: colors.primary },
  label: { fontSize: 12, color: colors.muted },
});

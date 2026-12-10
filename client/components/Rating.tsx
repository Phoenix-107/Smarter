import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '@/utils/theme';

interface Props {
  label: string;
  value: number;
  onChange: (v: number) => void;
  lowLabel?: string;
  highLabel?: string;
  max?: number;
}

export function Rating({ label, value, onChange, lowLabel, highLabel, max = 5 }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
          <Pressable
            key={n}
            accessibilityRole="button"
            accessibilityLabel={`${label} ${n}`}
            onPress={() => onChange(n)}
            style={[styles.dot, value === n && styles.dotOn]}
          >
            <Text style={[styles.num, value === n && styles.numOn]}>{n}</Text>
          </Pressable>
        ))}
      </View>
      {lowLabel || highLabel ? (
        <View style={styles.ends}>
          <Text style={styles.endText}>{lowLabel}</Text>
          <Text style={styles.endText}>{highLabel}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  label: { fontSize: 13, fontWeight: '600', color: colors.muted },
  row: { flexDirection: 'row', gap: spacing.sm },
  dot: {
    flex: 1, height: 44, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border,
    alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF',
  },
  dotOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  num: { fontSize: 16, fontWeight: '600', color: colors.text },
  numOn: { color: colors.primaryText },
  ends: { flexDirection: 'row', justifyContent: 'space-between' },
  endText: { fontSize: 12, color: colors.muted },
});

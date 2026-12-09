import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '@/utils/theme';

export function ErrorBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <View style={[styles.banner, { backgroundColor: colors.dangerBg }]} accessibilityRole="alert">
      <Text style={{ color: colors.danger, fontSize: 14 }}>{message}</Text>
    </View>
  );
}

export function SuccessBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <View style={[styles.banner, { backgroundColor: colors.accent }]}>
      <Text style={{ color: colors.primary, fontSize: 14 }}>{message}</Text>
    </View>
  );
}

export function NoticeBanner({ message }: { message: string }) {
  return (
    <View style={[styles.banner, { backgroundColor: colors.warnBg }]}>
      <Text style={{ color: colors.warn, fontSize: 13 }}>{message}</Text>
    </View>
  );
}

export function LoadingView() {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}

export function EmptyState({ title, body }: { title: string; body?: string }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>{title}</Text>
      {body ? <Text style={styles.emptyBody}>{body}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { borderRadius: radius.md, padding: spacing.md },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, backgroundColor: colors.bg },
  empty: { alignItems: 'center', padding: spacing.xl, gap: spacing.xs },
  emptyTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  emptyBody: { fontSize: 13, color: colors.muted, textAlign: 'center' },
});

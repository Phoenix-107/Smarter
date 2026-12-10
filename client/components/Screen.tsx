import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing } from '@/utils/theme';

interface Props {
  children: ReactNode;
  /** Use on screens without a navigation header (auth, onboarding). */
  safeTop?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
}

export function Screen({ children, safeTop, refreshing, onRefresh }: Props) {
  const body = (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined}
    >
      {children}
    </ScrollView>
  );
  const wrapped = (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {body}
    </KeyboardAvoidingView>
  );
  return safeTop ? (
    <SafeAreaView style={styles.flex} edges={['top']}>{wrapped}</SafeAreaView>
  ) : (
    <View style={styles.flex}>{wrapped}</View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  scroll: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xl * 2 },
});

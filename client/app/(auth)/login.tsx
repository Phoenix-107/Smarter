import { Text } from 'react-native';
import { Screen } from '@/components';
import { LoginForm } from '@/features/auth';
import { colors } from '@/utils/theme';

export default function LoginScreen() {
  return (
    <Screen safeTop>
      <Text style={{ fontSize: 30, fontWeight: '700', color: colors.primary, marginTop: 24 }}>Bango Bie</Text>
      <Text style={{ color: colors.muted, marginBottom: 8 }}>Your personal, time-aware wellness assistant.</Text>
      <LoginForm />
    </Screen>
  );
}

import { Text } from 'react-native';
import { Screen } from '@/components';
import { RegisterForm } from '@/features/auth';
import { colors } from '@/utils/theme';

export default function RegisterScreen() {
  return (
    <Screen safeTop>
      <Text style={{ fontSize: 28, fontWeight: '700', color: colors.primary, marginTop: 24 }}>Create your account</Text>
      <RegisterForm />
    </Screen>
  );
}

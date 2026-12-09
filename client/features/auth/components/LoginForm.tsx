import { useState } from 'react';
import { Link } from 'expo-router';
import { Text, View } from 'react-native';
import { Button, ErrorBanner, TextField } from '@/components';
import { useAuth } from '@/hooks/useAuth';
import { useSubmit } from '@/hooks/useSubmit';
import { isEmail } from '@/utils/validation';
import { colors } from '@/utils/theme';

export function LoginForm() {
  const { signIn, signInDemo } = useAuth();
  const { busy, error, run, fail } = useSubmit();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const submit = () => {
    if (!isEmail(email)) return fail('Enter a valid email address.');
    if (!password) return fail('Enter your password.');
    void run(() => signIn(email, password));
  };

  return (
    <View style={{ gap: 16 }}>
      <ErrorBanner message={error} />
      <TextField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" placeholder="you@example.com" />
      <TextField label="Password" value={password} onChangeText={setPassword} secure />
      <Button title="Sign in" onPress={submit} loading={busy} />
      {__DEV__ ? <Button title="Try the demo profile" variant="secondary" onPress={() => void run(signInDemo)} disabled={busy} /> : null}
      <Link href="/(auth)/register" style={{ color: colors.primary, textAlign: 'center', fontWeight: '600' }}>
        <Text>New here? Create an account</Text>
      </Link>
    </View>
  );
}

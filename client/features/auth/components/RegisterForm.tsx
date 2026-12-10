import { useState } from 'react';
import { Link } from 'expo-router';
import { Text, View } from 'react-native';
import { Button, ErrorBanner, TextField } from '@/components';
import { useAuth } from '@/hooks/useAuth';
import { useSubmit } from '@/hooks/useSubmit';
import { isEmail } from '@/utils/validation';
import { colors } from '@/utils/theme';

export function RegisterForm() {
  const { signUp } = useAuth();
  const { busy, error, run, fail } = useSubmit();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [age, setAge] = useState('');
  const [password, setPassword] = useState('');

  const submit = () => {
    const ageNum = Number(age);
    if (fullName.trim().length < 2) return fail('Enter your full name.');
    if (!isEmail(email)) return fail('Enter a valid email address.');
    if (!Number.isInteger(ageNum) || ageNum < 13 || ageNum > 110) return fail('Age must be between 13 and 110.');
    if (password.length < 8) return fail('Password must be at least 8 characters.');
    void run(() => signUp({ fullName: fullName.trim(), email, password, age: ageNum }));
  };

  return (
    <View style={{ gap: 16 }}>
      <ErrorBanner message={error} />
      <TextField label="Full name" value={fullName} onChangeText={setFullName} autoCapitalize="words" />
      <TextField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" />
      <TextField label="Age" value={age} onChangeText={setAge} keyboardType="number-pad" maxLength={3} />
      <TextField label="Password" value={password} onChangeText={setPassword} secure hint="At least 8 characters." />
      <Button title="Create account" onPress={submit} loading={busy} />
      <Link href="/(auth)/login" style={{ color: colors.primary, textAlign: 'center', fontWeight: '600' }}>
        <Text>I already have an account</Text>
      </Link>
    </View>
  );
}

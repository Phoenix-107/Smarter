import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { LoadingView } from '@/components';
import { AuthProvider } from '@/contexts/AuthContext';
import { useAuth } from '@/hooks/useAuth';
import { colors } from '@/utils/theme';

function RouteGuard() {
  const { status, isOnboarded } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const group = segments[0] as string | undefined;

  useEffect(() => {
    if (status === 'loading') return;
    if (status === 'signedOut' && group !== '(auth)') router.replace('/(auth)/login');
    else if (status === 'signedIn' && !isOnboarded && group !== 'onboarding') router.replace('/onboarding');
    else if (status === 'signedIn' && isOnboarded && (group === '(auth)' || group === 'onboarding' || group === undefined)) router.replace('/(tabs)');
  }, [status, isOnboarded, group, router]);

  if (status === 'loading') return <LoadingView />;

  return (
    <Stack screenOptions={{ headerTintColor: colors.primary, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="onboarding" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="chatbot" options={{ title: 'Bango Bie Coach', presentation: 'modal' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <RouteGuard />
    </AuthProvider>
  );
}

import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '@/lib/auth';
import { QueryProvider, clearCache } from '@/lib/query';
import { homeFor } from '@/lib/routes';
import { initSentry } from '@/lib/sentry';

initSentry(); // EXPO_PUBLIC_SENTRY_DSN yoksa hiçbir şey yapmaz

// Oturum durumuna göre yönlendirme: girişsizse (auth) grubuna, girişliyse rolün ana sekmesine
function Gate() {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    const authGrubunda = segments[0] === '(auth)';
    if (!user && !authGrubunda) router.replace('/(auth)/login');
    if (user && authGrubunda) router.replace(homeFor(user.role));
    if (!user) void clearCache(); // çıkış yapınca önceki kullanıcının önbelleği silinir
  }, [user, loading, segments, router]);

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color="#4f46e5" />
      </View>
    );
  }
  return <Stack screenOptions={{ headerShown: false }} />;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <QueryProvider>
        <AuthProvider>
          <StatusBar style="dark" />
          <Gate />
        </AuthProvider>
      </QueryProvider>
    </SafeAreaProvider>
  );
}

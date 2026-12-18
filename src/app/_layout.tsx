import { Caveat_500Medium, Caveat_700Bold, useFonts } from '@expo-google-fonts/caveat';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SessionProvider } from '@/lib/session';
import { colors } from '@/lib/theme';

// Keep the notebook under any screen opened by a link (widget, email sign-in), so Back always leads home.
export const unstable_settings = { anchor: 'index' };

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Caveat_500Medium, Caveat_700Bold });
  if (!fontsLoaded) return null;
  return (
    <SessionProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.desk },
          headerTintColor: '#fff',
          contentStyle: { backgroundColor: colors.desk },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'Kurip' }} />
        <Stack.Screen name="login" options={{ title: 'Sign in', headerBackVisible: false }} />
        <Stack.Screen name="auth" options={{ title: 'Signing in' }} />
        <Stack.Screen name="capture" options={{ title: 'Quick idea', presentation: 'modal' }} />
        <Stack.Screen name="scan" options={{ title: 'Scan page' }} />
        <Stack.Screen name="page/[id]" options={{ title: '' }} />
      </Stack>
    </SessionProvider>
  );
}

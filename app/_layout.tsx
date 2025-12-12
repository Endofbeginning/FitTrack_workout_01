import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { AuthProvider } from '@/contexts/auth-context';
import { AuthGuard } from '@/components/auth-guard';
import { ToastProvider } from '@/contexts/toast-context';
import { WorkoutProvider } from '@/contexts/workout-context';

export const unstable_settings = {
  // Start with login screen - AuthGuard will handle routing
  initialRouteName: 'login',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <AuthProvider>
      <WorkoutProvider>
        <ToastProvider>
          <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
            <AuthGuard>
            <Stack
              screenOptions={{
                headerShown: false,
              }}
              initialRouteName="login">
              <Stack.Screen name="login" />
              <Stack.Screen name="signup" />
              <Stack.Screen name="location-permission" />
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="run" />
              <Stack.Screen name="edit-profile" options={{ presentation: 'modal', title: 'Edit Profile' }} />
              <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
            </Stack>
            <StatusBar style="auto" />
          </AuthGuard>
        </ThemeProvider>
      </ToastProvider>
      </WorkoutProvider>
    </AuthProvider>
  );
}

import { useEffect, useRef } from 'react';
import { useRouter, useSegments, usePathname } from 'expo-router';
import { View, ActivityIndicator, StyleSheet } from 'react-native';

import { useAuth } from '@/contexts/auth-context';
import { ThemedText } from './themed-text';

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const pathname = usePathname();
  const hasNavigated = useRef(false);

  useEffect(() => {
    if (loading) {
      // Show loading screen while checking auth
      return;
    }

    const inAuthGroup = segments[0] === '(tabs)';
    const inAuthScreen = pathname === '/login' || pathname === '/signup';

    // If user is authenticated
    if (user) {
      // If on login/signup screens, redirect to home (tabs/index)
      if (inAuthScreen && !hasNavigated.current) {
        hasNavigated.current = true;
        router.replace('/(tabs)');
      }
    }
    // If user is not authenticated
    else {
      // Always redirect to login if trying to access protected routes
      if (inAuthGroup && !hasNavigated.current) {
        hasNavigated.current = true;
        router.replace('/login');
      }
    }
  }, [user, loading, segments, pathname, router]);

  // Reset navigation flag when auth state changes
  useEffect(() => {
    hasNavigated.current = false;
  }, [user]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#12E38C" />
        <ThemedText style={styles.loadingText}>Loading...</ThemedText>
      </View>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0C1626',
    gap: 16,
  },
  loadingText: {
    color: '#8CA0C2',
    fontSize: 16,
  },
});


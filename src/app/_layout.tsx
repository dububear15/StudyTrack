import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { router, Stack, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { TaskProvider } from '@/context/TaskContext';
import { AccountProvider, useAccount } from '@/context/AccountContext';
import { ThemeProvider, useTheme } from '@/context/ThemeContext';
import ErrorBoundary from '@/components/ErrorBoundary';
import { configureNotificationHandler } from '@/services/device';

configureNotificationHandler();

function AppRoutes() {
  const { ready, signedIn, profile } = useAccount();
  const { isDark, palette } = useTheme();
  const segments = useSegments();
  const firstSegment = segments[0];

  useEffect(() => {
    if (!ready) return;
    const isAuthRoute = firstSegment === 'welcome' || firstSegment === 'login' || firstSegment === 'register';
    const isProtectedRoute = firstSegment === '(tabs)'
      || firstSegment === 'profile'
      || firstSegment === 'add-task'
      || firstSegment === 'calendar';

    if (signedIn && isAuthRoute) router.replace('/(tabs)');
    else if (!signedIn && isProtectedRoute) router.replace(profile ? '/login' : '/welcome');
  }, [firstSegment, profile, ready, signedIn]);

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="add-task" options={{ presentation: 'modal' }} />
        <Stack.Screen name="calendar" />
        <Stack.Screen name="profile" />
        <Stack.Screen name="welcome" />
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
      </Stack>
      {!ready && (
        <View style={[styles.loading, { backgroundColor: palette.background }]}>
          <ActivityIndicator color={palette.primary} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  loading: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <ThemeProvider>
          <AccountProvider>
            <TaskProvider>
              <AppRoutes />
            </TaskProvider>
          </AccountProvider>
        </ThemeProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}

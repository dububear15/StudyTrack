import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { router, Stack, useSegments } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { TaskProvider } from '@/context/TaskContext';
import { AccountProvider, useAccount } from '@/context/AccountContext';
import ErrorBoundary from '@/components/ErrorBoundary';
import { configureNotificationHandler } from '@/services/device';
import colors from '@/constants/colors';

configureNotificationHandler();

function AppRoutes() {
  const { ready, signedIn, profile } = useAccount();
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
    <View style={styles.root}>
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
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} />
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
    backgroundColor: colors.background,
  },
});

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <AccountProvider>
          <TaskProvider>
            <AppRoutes />
          </TaskProvider>
        </AccountProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}

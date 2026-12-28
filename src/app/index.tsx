import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useAccount } from '@/context/AccountContext';
import colors from '@/constants/colors';

export default function IndexRoute() {
  const { ready, signedIn, profile } = useAccount();
  if (!ready) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  return <Redirect href={signedIn ? '/(tabs)' : profile ? '/login' : '/welcome'} />;
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});

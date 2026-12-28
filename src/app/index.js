import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useAccount } from '../context/AccountContext';
import colors from '../constants/colors';

export default function IndexRoute() {
  const { ready, signedIn, profile } = useAccount();
  if (!ready) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}><ActivityIndicator color={colors.primary} /></View>;
  return <Redirect href={signedIn ? '/(tabs)' : profile ? '/login' : '/welcome'} />;
}

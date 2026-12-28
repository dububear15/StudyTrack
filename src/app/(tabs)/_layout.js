import React from 'react';
import { Tabs, router } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import colors from '../../constants/colors';

const iconNames = {
  index: ['home', 'home-outline'],
  tasks: ['checkbox-marked', 'checkbox-blank-outline'],
  progress: ['chart-bar', 'chart-bar'],
  settings: ['cog', 'cog-outline'],
};

export default function TabLayout() {
  return (
    <Tabs screenOptions={({ route }) => ({
      headerShown: false,
      tabBarActiveTintColor: colors.primary,
      tabBarInactiveTintColor: colors.muted,
      tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
      tabBarStyle: { height: 61, paddingTop: 5, paddingBottom: 5, backgroundColor: '#FFFFFF', borderTopColor: colors.border },
      tabBarIcon: ({ color, size, focused }) => {
        if (route.name === 'add') return <MaterialCommunityIcons name="plus-circle" size={31} color={colors.primary} />;
        const names = iconNames[route.name] || ['circle', 'circle'];
        return <MaterialCommunityIcons name={focused ? names[0] : names[1]} size={size + 1} color={color} />;
      },
    })}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="tasks" options={{ title: 'Tasks' }} />
      <Tabs.Screen name="add" options={{ title: '', tabBarLabel: '' }} listeners={{ tabPress: event => { event.preventDefault(); router.push('/add-task'); } }} />
      <Tabs.Screen name="progress" options={{ title: 'Progress' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
  );
}

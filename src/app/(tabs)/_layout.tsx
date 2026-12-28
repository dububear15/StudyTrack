import React from 'react';
import { Tabs, router } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTasks } from '@/context/TaskContext';
import { useTheme } from '@/context/ThemeContext';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

const iconNames: Record<string, [IconName, IconName]> = {
  index: ['home', 'home-outline'],
  tasks: ['checkbox-marked', 'checkbox-blank-outline'],
  progress: ['chart-bar', 'chart-bar'],
  settings: ['cog', 'cog-outline'],
};

export default function TabLayout() {
  const { tasks } = useTasks();
  const { palette } = useTheme();
  const openCount = tasks.filter(task => !task.completed).length;

  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: palette.primary,
        tabBarInactiveTintColor: palette.muted,
        tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
        tabBarStyle: {
          height: 61,
          paddingTop: 5,
          paddingBottom: 5,
          backgroundColor: palette.surface,
          borderTopColor: palette.border,
        },
        tabBarIcon: ({ color, size, focused }) => {
          if (route.name === 'add') {
            return <MaterialCommunityIcons name="plus-circle" size={31} color={palette.primary} />;
          }
          const names = iconNames[route.name] || ['circle', 'circle'];
          return (
            <MaterialCommunityIcons
              name={focused ? names[0] : names[1]}
              size={size + 1}
              color={typeof color === 'string' ? color : palette.muted}
            />
          );
        },
      })}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen
        name="tasks"
        options={{
          title: 'Tasks',
          tabBarBadge: openCount > 0 ? openCount : undefined,
          tabBarBadgeStyle: { backgroundColor: palette.primary, color: '#FFFFFF', fontSize: 10 },
        }}
      />
      <Tabs.Screen
        name="add"
        options={{ title: '', tabBarLabel: '' }}
        listeners={{
          tabPress: event => {
            event.preventDefault();
            router.push('/add-task');
          },
        }}
      />
      <Tabs.Screen name="progress" options={{ title: 'Progress' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
  );
}

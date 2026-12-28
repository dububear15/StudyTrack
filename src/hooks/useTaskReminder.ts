import { useCallback } from 'react';
import { Alert } from 'react-native';
import {
  cancelTaskReminder,
  openAppSettings,
  scheduleTaskReminder,
} from '@/services/device';
import { useProfileStore } from '@/store/useProfileStore';
import type { Task } from '@/types/studytrack';

export function useTaskReminder() {
  const reminders = useProfileStore(state => state.reminders);
  const setReminder = useProfileStore(state => state.setReminder);
  const clearReminder = useProfileStore(state => state.clearReminder);

  const toggleReminder = useCallback(async (task: Pick<Task, 'id' | 'title' | 'subject'>) => {
    const existingId = reminders[task.id];
    if (existingId) {
      await cancelTaskReminder(existingId);
      clearReminder(task.id);
      Alert.alert('Reminder canceled', `No reminder is scheduled for “${task.title}”.`);
      return;
    }

    try {
      const result = await scheduleTaskReminder(task, 5);
      if (result.status === 'scheduled') {
        setReminder(task.id, result.notificationId);
        Alert.alert('Reminder set', `You will get a reminder for “${task.title}” in 5 seconds.`);
        return;
      }

      if (result.status === 'denied' && result.blocked) {
        Alert.alert('Permission blocked', result.message, [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => { void openAppSettings(); } },
        ]);
        return;
      }

      Alert.alert('Reminders unavailable', result.message);
    } catch {
      Alert.alert('Could not set reminder', 'Please try again on your device.');
    }
  }, [clearReminder, reminders, setReminder]);

  return { reminders, toggleReminder };
}

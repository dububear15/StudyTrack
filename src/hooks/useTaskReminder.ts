import { useCallback, useEffect, useState } from 'react';
import { Alert, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import {
  cancelTaskReminder,
  getScheduledReminderIds,
  openAppSettings,
  scheduleTaskReminder,
} from '@/services/device';
import { useProfileStore } from '@/store/useProfileStore';
import type { Task } from '@/types/studytrack';

export interface ReminderFeedback {
  tone: 'info' | 'warning' | 'error';
  message: string;
  blocked?: boolean;
}

export function useTaskReminder() {
  const reminders = useProfileStore(state => state.reminders);
  const setReminder = useProfileStore(state => state.setReminder);
  const clearReminder = useProfileStore(state => state.clearReminder);
  const [feedback, setFeedback] = useState<ReminderFeedback | null>(null);

  // Sync out stale reminder IDs that already fired on the device
  useEffect(() => {
    if (Platform.OS === 'web') return;

    let active = true;
    const syncPending = async () => {
      const pendingIds = new Set(await getScheduledReminderIds());
      if (!active) return;
      const current = useProfileStore.getState().reminders;
      Object.entries(current).forEach(([taskId, notificationId]) => {
        if (!pendingIds.has(notificationId)) {
          useProfileStore.getState().clearReminder(taskId);
        }
      });
    };

    void syncPending();

    const receivedSub = Notifications.addNotificationReceivedListener(notification => {
      const taskId = notification.request.content.data?.taskId;
      if (typeof taskId === 'string') {
        useProfileStore.getState().clearReminder(taskId);
      }
    });

    return () => {
      active = false;
      receivedSub.remove();
    };
  }, []);

  const toggleReminder = useCallback(async (
    task: Pick<Task, 'id' | 'title' | 'subject'>,
    delaySeconds: number = 5,
  ): Promise<ReminderFeedback> => {
    const existingId = reminders[task.id];
    if (existingId) {
      await cancelTaskReminder(existingId);
      clearReminder(task.id);
      const result: ReminderFeedback = {
        tone: 'info',
        message: `Reminder canceled for “${task.title}”.`,
      };
      setFeedback(result);
      if (Platform.OS !== 'web') {
        Alert.alert('Reminder canceled', result.message);
      }
      return result;
    }

    try {
      const result = await scheduleTaskReminder(task, delaySeconds);
      if (result.status === 'scheduled') {
        setReminder(task.id, result.notificationId);
        // Clear locally shortly after the reminder fires so the UI stays accurate
        setTimeout(() => {
          const latest = useProfileStore.getState().reminders[task.id];
          if (latest === result.notificationId) {
            useProfileStore.getState().clearReminder(task.id);
          }
        }, (delaySeconds + 1) * 1000);

        const nextFeedback: ReminderFeedback = {
          tone: 'info',
          message: `Reminder set for “${task.title}” — arrives in ${delaySeconds} seconds.`,
        };
        setFeedback(nextFeedback);
        if (Platform.OS !== 'web') {
          Alert.alert('Reminder set', nextFeedback.message);
        }
        return nextFeedback;
      }

      const nextFeedback: ReminderFeedback = {
        tone: result.status === 'denied' ? 'warning' : 'info',
        message: result.message,
        blocked: result.status === 'denied' ? result.blocked : false,
      };
      setFeedback(nextFeedback);

      if (Platform.OS !== 'web') {
        if (result.status === 'denied' && result.blocked) {
          Alert.alert('Permission blocked', result.message, [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => { void openAppSettings(); } },
          ]);
        } else {
          Alert.alert('Reminders unavailable', result.message);
        }
      }
      return nextFeedback;
    } catch {
      const nextFeedback: ReminderFeedback = {
        tone: 'error',
        message: 'Could not schedule reminder. Try testing on your Android phone.',
      };
      setFeedback(nextFeedback);
      if (Platform.OS !== 'web') {
        Alert.alert('Could not set reminder', nextFeedback.message);
      }
      return nextFeedback;
    }
  }, [clearReminder, reminders, setReminder]);

  return { reminders, feedback, clearFeedback: () => setFeedback(null), toggleReminder };
}

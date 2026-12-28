import { Linking, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';

// v2 ensures Android creates a HIGH importance channel for visible heads-up banners
const REMINDER_CHANNEL_ID = 'studytrack-reminders-v2';

export type PhotoResult =
  | { status: 'selected'; uri: string }
  | { status: 'canceled' }
  | { status: 'denied'; blocked: boolean; message: string };

export type ReminderResult =
  | { status: 'scheduled'; notificationId: string }
  | { status: 'denied'; blocked: boolean; message: string }
  | { status: 'unsupported'; message: string };

let handlerConfigured = false;

export function configureNotificationHandler(): void {
  if (handlerConfigured || Platform.OS === 'web') return;
  handlerConfigured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export async function openAppSettings(): Promise<void> {
  try {
    await Linking.openSettings();
  } catch {
    // Ignore if platform does not support opening app settings
  }
}

export async function pickProfilePhoto(source: 'camera' | 'library'): Promise<PhotoResult> {
  if (Platform.OS === 'web' && source === 'camera') {
    return {
      status: 'denied',
      blocked: false,
      message: 'Camera capture is only available on mobile devices. Use Choose photo instead.',
    };
  }

  const current = source === 'camera'
    ? await ImagePicker.getCameraPermissionsAsync()
    : await ImagePicker.getMediaLibraryPermissionsAsync();

  if (!current.granted) {
    if (!current.canAskAgain) {
      return {
        status: 'denied',
        blocked: true,
        message: source === 'camera'
          ? 'Camera access is blocked. Open Settings to allow it.'
          : 'Photo library access is blocked. Open Settings to allow it.',
      };
    }

    const requested = source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!requested.granted) {
      return {
        status: 'denied',
        blocked: !requested.canAskAgain,
        message: source === 'camera'
          ? 'Camera permission was denied. You can still use StudyTrack without a photo.'
          : 'Photo library permission was denied. You can still use StudyTrack without a photo.',
      };
    }
  }

  const pickerOptions: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.8,
  };

  const result = source === 'camera'
    ? await ImagePicker.launchCameraAsync(pickerOptions)
    : await ImagePicker.launchImageLibraryAsync(pickerOptions);

  if (result.canceled || !result.assets?.[0]?.uri) {
    return { status: 'canceled' };
  }

  return { status: 'selected', uri: result.assets[0].uri };
}

export async function scheduleTaskReminder(
  task: { id: string; title: string; subject: string },
  delaySeconds: number = 5,
): Promise<ReminderResult> {
  if (Platform.OS === 'web') {
    return {
      status: 'unsupported',
      message: 'Local reminders work on Android and iOS devices.',
    };
  }

  configureNotificationHandler();

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
      name: 'Study reminders',
      importance: AndroidImportance.HIGH,
      sound: 'default',
      vibrationPattern: [0, 250, 250, 250],
    });
  }

  const current = await Notifications.getPermissionsAsync();
  if (!current.granted) {
    if (!current.canAskAgain) {
      return {
        status: 'denied',
        blocked: true,
        message: 'Notifications are blocked. Open Settings to enable reminders.',
      };
    }

    const requested = await Notifications.requestPermissionsAsync();
    if (!requested.granted) {
      return {
        status: 'denied',
        blocked: !requested.canAskAgain,
        message: 'Notification permission was denied. Reminders will stay turned off.',
      };
    }
  }

  const notificationId = await Notifications.scheduleNotificationAsync({
    content: {
      title: `Study reminder: ${task.title}`,
      body: `Subject: ${task.subject}`,
      sound: 'default',
      data: { taskId: task.id },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: Math.max(1, delaySeconds),
      repeats: false,
      channelId: Platform.OS === 'android' ? REMINDER_CHANNEL_ID : undefined,
    },
  });

  return { status: 'scheduled', notificationId };
}

export async function cancelTaskReminder(notificationId: string): Promise<void> {
  if (Platform.OS === 'web' || !notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // Ignore if the reminder already fired or was cleared
  }
}

export async function getScheduledReminderIds(): Promise<string[]> {
  if (Platform.OS === 'web') return [];
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    return scheduled.map(item => item.identifier);
  } catch {
    return [];
  }
}

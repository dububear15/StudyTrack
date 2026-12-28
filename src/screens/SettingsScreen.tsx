import React, { useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import Constants from 'expo-constants';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import ScreenContainer from '@/components/ScreenContainer';
import PrimaryButton from '@/components/PrimaryButton';
import { useTheme } from '@/context/ThemeContext';
import { useTaskReminder } from '@/hooks/useTaskReminder';
import { openAppSettings } from '@/services/device';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

interface SettingRowProps {
  icon: IconName;
  title: string;
  subtitle: string;
  onPress?: () => void;
  right?: React.ReactNode;
  isLast?: boolean;
}

function SettingRow({ icon, title, subtitle, onPress, right, isLast = false }: SettingRowProps) {
  const { palette } = useTheme();
  const content = (
    <>
      <View style={[styles.iconBox, { backgroundColor: palette.surface }]}>
        <MaterialCommunityIcons name={icon} size={20} color={palette.text} />
      </View>
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, { color: palette.text }]}>{title}</Text>
        <Text style={[styles.rowSubtitle, { color: palette.muted }]}>{subtitle}</Text>
      </View>
      {right || (onPress ? <MaterialCommunityIcons name="chevron-right" size={19} color={palette.muted} /> : null)}
    </>
  );

  const rowStyle = [
    styles.row,
    !isLast && { borderBottomWidth: 1, borderBottomColor: palette.divider },
  ];

  return onPress ? (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [rowStyle, pressed && styles.pressed]}
      accessibilityRole="button"
    >
      {content}
    </Pressable>
  ) : (
    <View style={rowStyle}>{content}</View>
  );
}

const TEST_REMINDER_TASK = {
  id: 'studytrack-test-reminder',
  title: 'Time to review your tasks',
  subject: 'StudyTrack',
};

export default function SettingsScreen() {
  const { isDark, palette, toggleTheme } = useTheme();
  const { reminders, feedback, toggleReminder } = useTaskReminder();
  const [infoModal, setInfoModal] = useState<'about' | 'version' | null>(null);

  const hasTestReminder = Boolean(reminders[TEST_REMINDER_TASK.id]);
  const activeReminderCount = Object.keys(reminders).length;
  const appVersion = Constants.expoConfig?.version || '1.0.0';
  const appName = Constants.expoConfig?.name || 'StudyTrack';
  const platformLabel = Platform.OS === 'ios' ? 'iOS' : Platform.OS === 'android' ? 'Android' : 'Web';

  return (
    <ScreenContainer style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <Text style={[styles.heading, { color: palette.text }]}>Settings</Text>
        <Text style={[styles.section, { color: palette.text }]}>Preferences</Text>

        <View style={[styles.group, { backgroundColor: palette.lightBlue }]}>
          <SettingRow
            icon="account-circle-outline"
            title="User Profile"
            subtitle="Edit your profile and photo"
            onPress={() => router.push('/profile')}
          />

          <SettingRow
            icon={hasTestReminder ? 'bell-ring-outline' : 'bell-outline'}
            title="Study Reminders"
            subtitle={hasTestReminder
              ? 'Test reminder scheduled · tap to cancel'
              : activeReminderCount > 0
                ? `${activeReminderCount} active · tap to send a 5-sec test`
                : 'Tap to send a 5-second test reminder'}
            onPress={() => { void toggleReminder(TEST_REMINDER_TASK, 5); }}
          />

          <SettingRow
            icon={isDark ? 'weather-night' : 'white-balance-sunny'}
            title="Theme"
            subtitle={isDark ? 'Dark theme (tap switch for light)' : 'Light theme (tap switch for dark)'}
            onPress={toggleTheme}
            isLast
            right={(
              <Switch
                value={isDark}
                onValueChange={toggleTheme}
                trackColor={{ false: '#B8C4DA', true: palette.primary }}
                thumbColor="#FFFFFF"
                accessibilityLabel="Toggle dark theme"
              />
            )}
          />
        </View>

        {!!feedback && (
          <View
            style={[
              styles.feedbackBox,
              {
                backgroundColor: feedback.tone === 'error'
                  ? (isDark ? '#2D1A1F' : '#FFF4F5')
                  : feedback.tone === 'warning'
                    ? (isDark ? '#332914' : '#FFF8E6')
                    : palette.surface,
                borderColor: feedback.tone === 'error'
                  ? palette.red
                  : feedback.tone === 'warning'
                    ? palette.orange
                    : palette.border,
              },
            ]}
            accessibilityRole="alert"
          >
            <Text style={[styles.feedbackText, { color: palette.text }]}>{feedback.message}</Text>
            {feedback.blocked && (
              <Pressable
                onPress={() => { void openAppSettings(); }}
                style={[styles.settingsButton, { backgroundColor: palette.primary }]}
                accessibilityRole="button"
              >
                <Text style={styles.settingsButtonText}>Open Settings</Text>
              </Pressable>
            )}
          </View>
        )}

        <Text style={[styles.section, { color: palette.text }]}>About</Text>

        <View style={[styles.group, { backgroundColor: palette.lightBlue }]}>
          <SettingRow
            icon="information-outline"
            title="About StudyTrack"
            subtitle="Learn more about the app"
            onPress={() => setInfoModal('about')}
          />

          <SettingRow
            icon="cellphone"
            title="App Version"
            subtitle={`${appVersion} · ${platformLabel}`}
            onPress={() => setInfoModal('version')}
            isLast
          />
        </View>

        <View style={[styles.brandCard, { backgroundColor: palette.paleBlue, borderColor: palette.border }]}>
          <MaterialCommunityIcons name="school" size={25} color={palette.primary} />
          <Text style={[styles.brand, { color: palette.text }]}>{appName}</Text>
          <Text style={[styles.brandSubtitle, { color: palette.muted }]}>Plan Today, Achieve Tomorrow</Text>
        </View>
      </ScrollView>

      <Modal
        visible={infoModal !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setInfoModal(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <View style={[styles.modalIcon, { backgroundColor: palette.lightBlue }]}>
              <MaterialCommunityIcons
                name={infoModal === 'version' ? 'cellphone-check' : 'school'}
                size={26}
                color={palette.primary}
              />
            </View>
            <Text style={[styles.modalTitle, { color: palette.text }]}>
              {infoModal === 'version' ? `${appName} Version` : `About ${appName}`}
            </Text>

            {infoModal === 'version' ? (
              <View style={styles.infoList}>
                <Text style={[styles.modalBody, { color: palette.muted }]}>
                  Version: <Text style={[styles.bold, { color: palette.text }]}>{appVersion}</Text>
                </Text>
                <Text style={[styles.modalBody, { color: palette.muted }]}>
                  Platform: <Text style={[styles.bold, { color: palette.text }]}>{platformLabel}</Text>
                </Text>
                <Text style={[styles.modalBody, { color: palette.muted }]}>
                  Runtime: <Text style={[styles.bold, { color: palette.text }]}>Expo SDK 58 · React Native</Text>
                </Text>
                <Text style={[styles.modalBody, { color: palette.muted }]}>
                  Backend: <Text style={[styles.bold, { color: palette.text }]}>Supabase Auth & PostgreSQL (RLS)</Text>
                </Text>
              </View>
            ) : (
              <Text style={[styles.modalBody, { color: palette.muted }]}>
                StudyTrack helps students organize assignments, quizzes, exams, readings, and study sessions in one place — with cloud sync, weekly planning, progress tracking, profile photos, dark mode, and local study reminders.
              </Text>
            )}

            <PrimaryButton title="Close" onPress={() => setInfoModal(null)} style={styles.modalButton} />
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 22,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  heading: {
    fontSize: 22,
    fontWeight: '900',
    marginBottom: 16,
  },
  section: {
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 7,
    marginTop: 7,
  },
  group: {
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  row: {
    minHeight: 59,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  pressed: {
    opacity: 0.72,
  },
  iconBox: {
    width: 29,
    height: 29,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 12,
    fontWeight: '800',
  },
  rowSubtitle: {
    fontSize: 10,
    marginTop: 2,
  },
  feedbackBox: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 11,
    marginTop: 10,
    alignItems: 'center',
  },
  feedbackText: {
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
  },
  settingsButton: {
    marginTop: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
  },
  settingsButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  brandCard: {
    marginTop: 18,
    borderWidth: 1,
    borderRadius: 11,
    alignItems: 'center',
    padding: 16,
  },
  brand: {
    fontWeight: '900',
    fontSize: 15,
    marginTop: 4,
  },
  brandSubtitle: {
    fontSize: 9,
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    borderWidth: 1,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
  },
  modalIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '900',
    marginBottom: 10,
    textAlign: 'center',
  },
  infoList: {
    alignSelf: 'stretch',
    gap: 6,
    marginBottom: 6,
  },
  modalBody: {
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  bold: {
    fontWeight: '800',
  },
  modalButton: {
    marginTop: 16,
    alignSelf: 'stretch',
  },
});

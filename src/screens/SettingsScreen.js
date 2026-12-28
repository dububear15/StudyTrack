
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';

import ScreenContainer from '../components/ScreenContainer';
import colors from '../constants/colors';

function SettingRow({ icon, title, subtitle, onPress, right }) {
  const content = <>
    <View style={styles.iconBox}>
      <MaterialCommunityIcons name={icon} size={20} color={colors.text} />
    </View>
    <View style={styles.rowText}>
      <Text style={styles.rowTitle}>{title}</Text>
      <Text style={styles.rowSubtitle}>{subtitle}</Text>
    </View>
    {right || (onPress ? <MaterialCommunityIcons name="chevron-right" size={19} color={colors.muted} /> : null)}
  </>;

  return (
    onPress
      ? <Pressable onPress={onPress} style={styles.row}>{content}</Pressable>
      : <View style={styles.row}>{content}</View>
  );
}

export default function SettingsScreen() {
  return (
    <ScreenContainer style={styles.container}>
      <Text style={styles.heading}>Settings</Text>
      <Text style={styles.section}>Preferences</Text>

      <View style={styles.group}>
        <SettingRow
          icon="account-circle-outline"
          title="User Profile"
          subtitle="Edit your profile information"
          onPress={() => router.push('/profile')}
        />

        <SettingRow
          icon="bell-outline"
          title="Notification"
          subtitle="Reminders are not enabled in this prototype"
          onPress={() => Alert.alert('Reminders', 'StudyTrack does not send task reminders in this version.')}
        />

        <SettingRow
          icon="moon-waning-crescent"
          title="Theme"
          subtitle="Light theme"
        />
      </View>

      <Text style={styles.section}>About</Text>

      <View style={styles.group}>
        <SettingRow
          icon="information-outline"
          title="About StudyTrack"
          subtitle="Learn more about the app"
          onPress={() =>
            Alert.alert(
              'About StudyTrack',
              'StudyTrack helps students organize and track study tasks.'
            )
          }
        />

        <SettingRow
          icon="cellphone"
          title="App Version"
          subtitle="1.0.0"
          onPress={() =>
            Alert.alert('StudyTrack', 'Version 1.0.0')
          }
        />
      </View>

      <View style={styles.brandCard}>
        <MaterialCommunityIcons
          name="school"
          size={25}
          color={colors.primary}
        />
        <Text style={styles.brand}>StudyTrack</Text>
        <Text style={styles.brandSubtitle}>
          Plan Today, Achieve Tomorrow
        </Text>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 22,
  },
  heading: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '900',
    marginBottom: 16,
  },
  section: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 7,
    marginTop: 7,
  },
  group: {
    backgroundColor: colors.lightBlue,
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  row: {
    minHeight: 59,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#C9D8F3',
  },
  iconBox: {
    width: 29,
    height: 29,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    color: colors.text,
    fontSize: 11,
    fontWeight: '800',
  },
  rowSubtitle: {
    color: colors.muted,
    fontSize: 9,
    marginTop: 2,
  },
  brandCard: {
    marginTop: 18,
    backgroundColor: '#E4EEFF',
    borderWidth: 1,
    borderColor: '#C5D8FA',
    borderRadius: 11,
    alignItems: 'center',
    padding: 16,
  },
  brand: {
    color: colors.text,
    fontWeight: '900',
    fontSize: 15,
    marginTop: 4,
  },
  brandSubtitle: {
    color: colors.muted,
    fontSize: 9,
    marginTop: 2,
  },
});

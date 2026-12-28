import React, { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import PrimaryButton from '@/components/PrimaryButton';
import { useAccount } from '@/context/AccountContext';
import { useTheme } from '@/context/ThemeContext';
import { openAppSettings, pickProfilePhoto } from '@/services/device';
import { useProfileStore } from '@/store/useProfileStore';
import colors from '@/constants/colors';

export default function ProfileScreen() {
  const { profile, updateProfile, signOut } = useAccount();
  const { palette } = useTheme();
  const photoUri = useProfileStore(state => state.photoUri);
  const setPhotoUri = useProfileStore(state => state.setPhotoUri);

  const [name, setName] = useState(profile?.name || '');
  const [editing, setEditing] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [photoStatus, setPhotoStatus] = useState<{ message: string; blocked: boolean } | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/settings');
  }

  async function handlePickPhoto(source: 'camera' | 'library') {
    if (photoBusy) return;
    setPhotoBusy(true);
    setPhotoStatus(null);
    try {
      const result = await pickProfilePhoto(source);
      if (result.status === 'selected') {
        setPhotoUri(result.uri);
      } else if (result.status === 'denied') {
        setPhotoStatus({ message: result.message, blocked: result.blocked });
      }
    } catch {
      setPhotoStatus({ message: 'Could not open your photo. Please try again.', blocked: false });
    } finally {
      setPhotoBusy(false);
    }
  }

  async function saveProfile() {
    setError('');
    if (!name.trim()) {
      setError('Enter your name before saving.');
      return;
    }
    if (newPassword && !currentPassword) {
      setError('Enter your current password to set a new one.');
      return;
    }
    if (newPassword && newPassword.length < 8) {
      setError('Use a new password with at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('The new passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const result = await updateProfile({ name, currentPassword, password: newPassword });
      if (!result.ok) {
        setError(result.message || 'Could not update your profile.');
        return;
      }
      setEditing(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      Alert.alert('Profile updated', 'Your StudyTrack profile has been updated.');
    } catch (updateError: unknown) {
      setError(updateError instanceof Error
        ? updateError.message
        : 'We could not save your changes. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    try {
      await signOut();
      router.replace('/login');
    } catch {
      Alert.alert('Unable to sign out', 'Please try again.');
    }
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Pressable onPress={goBack} style={styles.back} accessibilityRole="button">
            <MaterialCommunityIcons name="arrow-left" size={23} color={palette.text} />
            <Text style={[styles.backText, { color: palette.text }]}>Profile</Text>
          </Pressable>

          <View style={[styles.banner, { backgroundColor: palette.primary }]}>
            <View style={[styles.avatar, { borderColor: palette.background }]}>
              {photoUri ? (
                <Image source={{ uri: photoUri }} style={styles.avatarImage} accessibilityLabel="Profile photo" />
              ) : (
                <MaterialCommunityIcons name="account" size={54} color="#FFFFFF" />
              )}
            </View>
          </View>

          <Text style={[styles.name, { color: palette.text }]}>{(profile?.name || '').toUpperCase()}</Text>
          <Text style={[styles.email, { color: palette.muted }]}>{profile?.email}</Text>

          <View style={styles.photoActions}>
            <Pressable
              onPress={() => { void handlePickPhoto('library'); }}
              disabled={photoBusy}
              style={[styles.photoButton, { backgroundColor: palette.lightBlue, borderColor: palette.border }]}
              accessibilityRole="button"
            >
              <MaterialCommunityIcons name="image-outline" size={16} color={palette.primary} />
              <Text style={[styles.photoButtonText, { color: palette.primary }]}>Choose photo</Text>
            </Pressable>
            <Pressable
              onPress={() => { void handlePickPhoto('camera'); }}
              disabled={photoBusy}
              style={[styles.photoButton, { backgroundColor: palette.lightBlue, borderColor: palette.border }]}
              accessibilityRole="button"
            >
              <MaterialCommunityIcons name="camera-outline" size={16} color={palette.primary} />
              <Text style={[styles.photoButtonText, { color: palette.primary }]}>Take photo</Text>
            </Pressable>
          </View>

          {!!photoUri && (
            <Pressable
              onPress={() => { setPhotoUri(null); setPhotoStatus(null); }}
              style={styles.removePhoto}
              accessibilityRole="button"
            >
              <Text style={[styles.removePhotoText, { color: palette.muted }]}>Remove photo</Text>
            </Pressable>
          )}

          {!!photoStatus && (
            <View style={styles.permissionBox} accessibilityRole="alert">
              <Text style={styles.permissionText}>{photoStatus.message}</Text>
              {photoStatus.blocked && (
                <Pressable onPress={() => { void openAppSettings(); }} style={[styles.settingsLink, { backgroundColor: palette.primary }]} accessibilityRole="button">
                  <Text style={styles.settingsLinkText}>Open Settings</Text>
                </Pressable>
              )}
            </View>
          )}

          <View style={[styles.panel, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <Text style={[styles.panelTitle, { color: palette.text }]}>Account information</Text>
            <Text style={[styles.label, { color: palette.muted }]}>Full name</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              editable={editing}
              style={[
                styles.input,
                { borderColor: palette.border, color: editing ? palette.text : palette.muted },
                !editing && { backgroundColor: palette.subtle },
              ]}
              autoComplete="name"
            />
            <Text style={[styles.label, { color: palette.muted }]}>Email</Text>
            <TextInput
              value={profile?.email || ''}
              editable={false}
              style={[styles.input, { backgroundColor: palette.subtle, borderColor: palette.border, color: palette.muted }]}
            />
            {editing && (
              <>
                <Text style={[styles.sectionTitle, { color: palette.text }]}>Change password (optional)</Text>
                <Text style={[styles.label, { color: palette.muted }]}>Current password</Text>
                <TextInput value={currentPassword} onChangeText={setCurrentPassword} secureTextEntry style={[styles.input, { borderColor: palette.border, color: palette.text }]} autoComplete="current-password" />
                <Text style={[styles.label, { color: palette.muted }]}>New password</Text>
                <TextInput value={newPassword} onChangeText={setNewPassword} secureTextEntry style={[styles.input, { borderColor: palette.border, color: palette.text }]} autoComplete="new-password" />
                <Text style={[styles.label, { color: palette.muted }]}>Confirm new password</Text>
                <TextInput value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry style={[styles.input, { borderColor: palette.border, color: palette.text }]} autoComplete="new-password" />
              </>
            )}
            {!!error && <Text accessibilityRole="alert" style={[styles.error, { color: palette.red }]}>{error}</Text>}
            <PrimaryButton
              title={editing ? (busy ? 'Saving…' : 'Save Changes') : 'Edit Profile'}
              onPress={editing ? () => { void saveProfile(); } : () => { setError(''); setEditing(true); }}
              style={styles.button}
              disabled={busy}
            />
            {editing && (
              <Pressable
                onPress={() => {
                  setEditing(false);
                  setName(profile?.name || '');
                  setError('');
                  setCurrentPassword('');
                  setNewPassword('');
                  setConfirmPassword('');
                }}
                style={styles.cancel}
              >
                <Text style={[styles.cancelText, { color: palette.muted }]}>Cancel</Text>
              </Pressable>
            )}
          </View>

          <Pressable style={[styles.logout, { borderColor: palette.border }]} onPress={() => { void logout(); }} accessibilityRole="button">
            <MaterialCommunityIcons name="logout" size={18} color={palette.red} />
            <Text style={[styles.logoutText, { color: palette.red }]}>Log out</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safe: { flex: 1, backgroundColor: colors.background },
  container: { padding: 16, paddingBottom: 30 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  backText: { color: colors.text, fontSize: 17, fontWeight: '800' },
  banner: { height: 112, backgroundColor: colors.primary, alignItems: 'center', borderRadius: 12 },
  avatar: { width: 88, height: 88, borderRadius: 44, backgroundColor: '#8DB8FA', alignItems: 'center', justifyContent: 'center', marginTop: 66, borderWidth: 4, borderColor: colors.background, overflow: 'hidden' },
  avatarImage: { width: '100%', height: '100%' },
  name: { color: colors.text, fontSize: 13, fontWeight: '900', textAlign: 'center', marginTop: 48 },
  email: { color: colors.muted, fontSize: 10, textAlign: 'center', marginBottom: 12 },
  photoActions: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginBottom: 6 },
  photoButton: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.lightBlue, borderWidth: 1, borderColor: '#C5D8FA', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
  photoButtonText: { color: colors.primary, fontSize: 11, fontWeight: '700' },
  removePhoto: { alignSelf: 'center', paddingVertical: 4, marginBottom: 8 },
  removePhotoText: { color: colors.muted, fontSize: 10, fontWeight: '600' },
  permissionBox: { backgroundColor: '#FFF8E6', borderWidth: 1, borderColor: '#F4D382', borderRadius: 9, padding: 10, marginBottom: 12, alignItems: 'center' },
  permissionText: { color: '#7A5200', fontSize: 11, textAlign: 'center', lineHeight: 16 },
  settingsLink: { marginTop: 8, backgroundColor: colors.primary, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  settingsLinkText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  panel: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 12, marginBottom: 12, marginTop: 6 },
  panelTitle: { color: colors.text, fontSize: 12, fontWeight: '900', marginBottom: 8 },
  sectionTitle: { color: colors.text, fontSize: 11, fontWeight: '800', marginTop: 12 },
  label: { color: colors.muted, fontSize: 9, marginTop: 8, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 6, paddingHorizontal: 9, minHeight: 38, color: colors.text, fontSize: 11 },
  readOnly: { backgroundColor: '#F3F5F9', color: colors.muted },
  error: { color: colors.red, fontSize: 10, lineHeight: 15, marginTop: 9 },
  button: { marginTop: 12 },
  cancel: { alignItems: 'center', padding: 11 },
  cancelText: { color: colors.muted, fontSize: 11, fontWeight: '700' },
  logout: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 7, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 12, marginTop: 3 },
  logoutText: { color: colors.red, fontSize: 11, fontWeight: '800' },
});

import React, { useMemo, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Modal,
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
import { useTasks } from '@/context/TaskContext';
import { useTheme } from '@/context/ThemeContext';
import { openAppSettings, pickProfilePhoto } from '@/services/device';
import { useProfileStore } from '@/store/useProfileStore';
import { getTaskDateStatus } from '@/utils/taskDates';

export default function ProfileScreen() {
  const { profile, updateProfile, signOut } = useAccount();
  const { tasks } = useTasks();
  const { isDark, palette } = useTheme();
  const userId = profile?.id || '';
  const photoUri = useProfileStore(state => (userId ? state.photoUris[userId] || null : null));
  const setPhotoUri = useProfileStore(state => state.setPhotoUri);

  const [name, setName] = useState(profile?.name || '');
  const [editing, setEditing] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [photoStatus, setPhotoStatus] = useState<{ message: string; blocked: boolean } | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmLogoutVisible, setConfirmLogoutVisible] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const stats = useMemo(() => {
    const completed = tasks.filter(task => task.completed).length;
    const open = tasks.length - completed;
    const overdue = tasks.filter(task => !task.completed && getTaskDateStatus(task) === 'overdue').length;
    return { open, completed, overdue };
  }, [tasks]);

  const initials = useMemo(() => {
    const raw = (profile?.name || profile?.email || 'S').trim();
    const parts = raw.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return raw.slice(0, 2).toUpperCase();
  }, [profile?.email, profile?.name]);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/settings');
  }

  function startEditing() {
    setError('');
    setSuccessMessage('');
    setName(profile?.name || '');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setShowCurrentPassword(false);
    setShowNewPassword(false);
    setShowConfirmPassword(false);
    setEditing(true);
  }

  function cancelEditing() {
    setEditing(false);
    setName(profile?.name || '');
    setError('');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  }

  async function handlePickPhoto(source: 'camera' | 'library') {
    if (photoBusy || !userId) return;
    setPhotoBusy(true);
    setPhotoStatus(null);
    setSuccessMessage('');
    try {
      const result = await pickProfilePhoto(source);
      if (result.status === 'selected') {
        setPhotoUri(userId, result.uri);
        setSuccessMessage('Profile photo updated on this device.');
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
    setSuccessMessage('');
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
      setSuccessMessage('Your StudyTrack profile has been updated.');
    } catch (updateError: unknown) {
      setError(updateError instanceof Error
        ? updateError.message
        : 'We could not save your changes. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmLogout() {
    setLoggingOut(true);
    setError('');
    try {
      await signOut();
      setConfirmLogoutVisible(false);
      router.replace('/login');
    } catch (logoutError: unknown) {
      setConfirmLogoutVisible(false);
      setError(logoutError instanceof Error ? logoutError.message : 'Unable to sign out. Please try again.');
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Pressable onPress={goBack} style={styles.back} accessibilityRole="button" accessibilityLabel="Go back">
            <MaterialCommunityIcons name="arrow-left" size={23} color={palette.text} />
            <Text style={[styles.backText, { color: palette.text }]}>Profile</Text>
          </Pressable>

          <View style={[styles.banner, { backgroundColor: palette.primary }]}>
            <View style={[styles.avatar, { borderColor: palette.background, backgroundColor: '#4F7FF0' }]}>
              {photoUri ? (
                <Image source={{ uri: photoUri }} style={styles.avatarImage} accessibilityLabel="Profile photo" />
              ) : (
                <Text style={styles.initials}>{initials}</Text>
              )}
            </View>
          </View>

          <Text style={[styles.name, { color: palette.text }]}>
            {(profile?.name || 'Student').toUpperCase()}
          </Text>
          <Text style={[styles.email, { color: palette.muted }]}>{profile?.email}</Text>

          <View style={styles.statsRow}>
            <View style={[styles.statCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
              <Text style={[styles.statValue, { color: palette.text }]}>{stats.open}</Text>
              <Text style={[styles.statLabel, { color: palette.muted }]}>Open</Text>
            </View>
            <View style={[styles.statCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
              <Text style={[styles.statValue, { color: palette.green }]}>{stats.completed}</Text>
              <Text style={[styles.statLabel, { color: palette.muted }]}>Completed</Text>
            </View>
            <View style={[styles.statCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
              <Text style={[styles.statValue, { color: stats.overdue > 0 ? palette.red : palette.text }]}>{stats.overdue}</Text>
              <Text style={[styles.statLabel, { color: palette.muted }]}>Overdue</Text>
            </View>
          </View>

          <View style={styles.photoActions}>
            <Pressable
              onPress={() => { void handlePickPhoto('library'); }}
              disabled={photoBusy}
              style={({ pressed }) => [
                styles.photoButton,
                { backgroundColor: palette.lightBlue, borderColor: palette.border },
                (pressed || photoBusy) && styles.pressed,
              ]}
              accessibilityRole="button"
            >
              <MaterialCommunityIcons name="image-outline" size={16} color={palette.primary} />
              <Text style={[styles.photoButtonText, { color: palette.primary }]}>
                {photoBusy ? 'Opening…' : 'Choose photo'}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => { void handlePickPhoto('camera'); }}
              disabled={photoBusy}
              style={({ pressed }) => [
                styles.photoButton,
                { backgroundColor: palette.lightBlue, borderColor: palette.border },
                (pressed || photoBusy) && styles.pressed,
              ]}
              accessibilityRole="button"
            >
              <MaterialCommunityIcons name="camera-outline" size={16} color={palette.primary} />
              <Text style={[styles.photoButtonText, { color: palette.primary }]}>Take photo</Text>
            </Pressable>
          </View>

          {!!photoUri && (
            <Pressable
              onPress={() => {
                if (userId) setPhotoUri(userId, null);
                setPhotoStatus(null);
                setSuccessMessage('Profile photo removed.');
              }}
              style={styles.removePhoto}
              accessibilityRole="button"
            >
              <Text style={[styles.removePhotoText, { color: palette.muted }]}>Remove photo</Text>
            </Pressable>
          )}

          {!!photoStatus && (
            <View
              style={[
                styles.noticeBox,
                {
                  backgroundColor: isDark ? '#332914' : '#FFF8E6',
                  borderColor: isDark ? palette.orange : '#F4D382',
                },
              ]}
              accessibilityRole="alert"
            >
              <Text style={[styles.noticeText, { color: isDark ? '#FDE68A' : '#7A5200' }]}>
                {photoStatus.message}
              </Text>
              {photoStatus.blocked && (
                <Pressable
                  onPress={() => { void openAppSettings(); }}
                  style={[styles.settingsLink, { backgroundColor: palette.primary }]}
                  accessibilityRole="button"
                >
                  <Text style={styles.settingsLinkText}>Open Settings</Text>
                </Pressable>
              )}
            </View>
          )}

          {!!successMessage && (
            <View
              style={[
                styles.noticeBox,
                {
                  backgroundColor: isDark ? '#122B22' : '#ECFDF3',
                  borderColor: palette.green,
                },
              ]}
              accessibilityRole="alert"
            >
              <Text style={[styles.noticeText, { color: isDark ? '#A7F3D0' : '#065F46' }]}>
                {successMessage}
              </Text>
            </View>
          )}

          <View style={[styles.panel, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <Text style={[styles.panelTitle, { color: palette.text }]}>Account information</Text>

            <Text style={[styles.label, { color: palette.muted }]}>Full name</Text>
            <TextInput
              value={editing ? name : (profile?.name || '')}
              onChangeText={value => {
                setName(value);
                if (error) setError('');
              }}
              editable={editing}
              placeholder="Enter your name"
              placeholderTextColor={palette.muted}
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
                <View style={styles.passwordWrap}>
                  <TextInput
                    value={currentPassword}
                    onChangeText={setCurrentPassword}
                    secureTextEntry={!showCurrentPassword}
                    placeholder="Enter current password"
                    placeholderTextColor={palette.muted}
                    style={[styles.passwordInput, { borderColor: palette.border, color: palette.text }]}
                    autoComplete="current-password"
                  />
                  <Pressable
                    onPress={() => setShowCurrentPassword(value => !value)}
                    style={styles.eyeButton}
                    accessibilityRole="button"
                    accessibilityLabel={showCurrentPassword ? 'Hide current password' : 'Show current password'}
                  >
                    <MaterialCommunityIcons name={showCurrentPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={palette.muted} />
                  </Pressable>
                </View>

                <Text style={[styles.label, { color: palette.muted }]}>New password</Text>
                <View style={styles.passwordWrap}>
                  <TextInput
                    value={newPassword}
                    onChangeText={setNewPassword}
                    secureTextEntry={!showNewPassword}
                    placeholder="At least 8 characters"
                    placeholderTextColor={palette.muted}
                    style={[styles.passwordInput, { borderColor: palette.border, color: palette.text }]}
                    autoComplete="new-password"
                  />
                  <Pressable
                    onPress={() => setShowNewPassword(value => !value)}
                    style={styles.eyeButton}
                    accessibilityRole="button"
                    accessibilityLabel={showNewPassword ? 'Hide new password' : 'Show new password'}
                  >
                    <MaterialCommunityIcons name={showNewPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={palette.muted} />
                  </Pressable>
                </View>

                <Text style={[styles.label, { color: palette.muted }]}>Confirm new password</Text>
                <View style={styles.passwordWrap}>
                  <TextInput
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry={!showConfirmPassword}
                    placeholder="Re-enter new password"
                    placeholderTextColor={palette.muted}
                    style={[styles.passwordInput, { borderColor: palette.border, color: palette.text }]}
                    autoComplete="new-password"
                  />
                  <Pressable
                    onPress={() => setShowConfirmPassword(value => !value)}
                    style={styles.eyeButton}
                    accessibilityRole="button"
                    accessibilityLabel={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  >
                    <MaterialCommunityIcons name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={palette.muted} />
                  </Pressable>
                </View>
              </>
            )}

            {!!error && <Text accessibilityRole="alert" style={[styles.error, { color: palette.red }]}>{error}</Text>}

            <PrimaryButton
              title={editing ? (busy ? 'Saving…' : 'Save Changes') : 'Edit Profile'}
              onPress={editing ? () => { void saveProfile(); } : startEditing}
              style={styles.button}
              disabled={busy}
            />

            {editing && (
              <Pressable onPress={cancelEditing} style={styles.cancel} accessibilityRole="button">
                <Text style={[styles.cancelText, { color: palette.muted }]}>Cancel</Text>
              </Pressable>
            )}
          </View>

          <Pressable
            style={({ pressed }) => [styles.logout, { borderColor: palette.border, backgroundColor: palette.surface }, pressed && styles.pressed]}
            onPress={() => setConfirmLogoutVisible(true)}
            accessibilityRole="button"
          >
            <MaterialCommunityIcons name="logout" size={18} color={palette.red} />
            <Text style={[styles.logoutText, { color: palette.red }]}>Log out</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        visible={confirmLogoutVisible}
        transparent
        animationType="fade"
        onRequestClose={() => { if (!loggingOut) setConfirmLogoutVisible(false); }}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <MaterialCommunityIcons name="logout" size={28} color={palette.red} />
            <Text style={[styles.modalTitle, { color: palette.text }]}>Log out?</Text>
            <Text style={[styles.modalBody, { color: palette.muted }]}>
              Your tasks stay safely synced in Supabase. You can sign back in anytime.
            </Text>
            <View style={styles.modalActions}>
              <PrimaryButton
                title="Cancel"
                outline
                disabled={loggingOut}
                onPress={() => setConfirmLogoutVisible(false)}
                style={styles.modalBtn}
              />
              <PrimaryButton
                title={loggingOut ? 'Logging out…' : 'Log out'}
                disabled={loggingOut}
                onPress={() => { void handleConfirmLogout(); }}
                style={[styles.modalBtn, { backgroundColor: palette.red }]}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safe: { flex: 1 },
  container: { padding: 16, paddingBottom: 30 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  backText: { fontSize: 17, fontWeight: '800' },
  banner: { height: 112, alignItems: 'center', borderRadius: 12 },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 66,
    borderWidth: 4,
    overflow: 'hidden',
  },
  avatarImage: { width: '100%', height: '100%' },
  initials: { color: '#FFFFFF', fontSize: 28, fontWeight: '900' },
  name: { fontSize: 14, fontWeight: '900', textAlign: 'center', marginTop: 48 },
  email: { fontSize: 11, textAlign: 'center', marginBottom: 14 },
  statsRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  statCard: { flex: 1, alignItems: 'center', borderWidth: 1, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 8 },
  statValue: { fontSize: 17, fontWeight: '900' },
  statLabel: { fontSize: 9, marginTop: 2 },
  photoActions: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginBottom: 6 },
  photoButton: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
  photoButtonText: { fontSize: 11, fontWeight: '700' },
  pressed: { opacity: 0.7 },
  removePhoto: { alignSelf: 'center', paddingVertical: 4, marginBottom: 8 },
  removePhotoText: { fontSize: 10, fontWeight: '600' },
  noticeBox: { borderWidth: 1, borderRadius: 9, padding: 10, marginBottom: 12, alignItems: 'center' },
  noticeText: { fontSize: 11, textAlign: 'center', lineHeight: 16 },
  settingsLink: { marginTop: 8, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  settingsLinkText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  panel: { borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 12, marginTop: 4 },
  panelTitle: { fontSize: 12, fontWeight: '900', marginBottom: 6 },
  sectionTitle: { fontSize: 11, fontWeight: '800', marginTop: 12 },
  label: { fontSize: 9, marginTop: 8, marginBottom: 4 },
  input: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 9, minHeight: 40, fontSize: 12 },
  passwordWrap: { position: 'relative' },
  passwordInput: { borderWidth: 1, borderRadius: 6, paddingLeft: 9, paddingRight: 38, minHeight: 40, fontSize: 12 },
  eyeButton: { position: 'absolute', right: 0, width: 38, height: 40, alignItems: 'center', justifyContent: 'center' },
  error: { fontSize: 11, lineHeight: 15, marginTop: 9 },
  button: { marginTop: 12 },
  cancel: { alignItems: 'center', padding: 11 },
  cancelText: { fontSize: 11, fontWeight: '700' },
  logout: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 7, borderWidth: 1, borderRadius: 8, padding: 12, marginTop: 3 },
  logoutText: { fontSize: 12, fontWeight: '800' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.5)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  modalCard: { width: '100%', maxWidth: 330, borderWidth: 1, borderRadius: 16, padding: 20, alignItems: 'center' },
  modalTitle: { fontSize: 17, fontWeight: '900', marginTop: 8 },
  modalBody: { fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 6 },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 18, alignSelf: 'stretch' },
  modalBtn: { flex: 1, minHeight: 42 },
});

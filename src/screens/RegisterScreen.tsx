import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import ScreenContainer from '@/components/ScreenContainer';
import PrimaryButton from '@/components/PrimaryButton';
import { useAccount } from '@/context/AccountContext';
import { useTheme } from '@/context/ThemeContext';
import type { AuthFieldErrors } from '@/types/studytrack';
import { isValidEmail } from '@/utils/taskFilters';
import colors from '@/constants/colors';

export default function RegisterScreen() {
  const { createAccount } = useAccount();
  const { palette } = useTheme();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<AuthFieldErrors>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/welcome');
  }

  async function register() {
    setError('');
    const nextErrors: AuthFieldErrors = {};

    if (!name.trim()) nextErrors.name = 'Enter your full name.';
    if (!email.trim()) nextErrors.email = 'Enter your email address.';
    else if (!isValidEmail(email)) nextErrors.email = 'Enter a valid email address.';
    if (!password) nextErrors.password = 'Enter a password.';
    else if (password.length < 8) nextErrors.password = 'Use at least 8 characters.';
    if (!confirmPassword) nextErrors.confirmPassword = 'Re-enter your password.';
    else if (password !== confirmPassword) nextErrors.confirmPassword = 'The passwords do not match.';

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setBusy(true);
    try {
      const result = await createAccount({ name, email, password });
      if (result.ok) router.replace('/(tabs)');
      else setError(result.message || 'Could not create your account.');
    } catch (createError: unknown) {
      setError(createError instanceof Error
        ? createError.message
        : 'We could not create your account. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScreenContainer style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false}>
          <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={goBack} style={styles.back}>
            <MaterialCommunityIcons name="arrow-left" size={23} color={palette.text} />
          </Pressable>
          <View style={styles.intro}>
            <View style={[styles.icon, { backgroundColor: palette.primary }]}><MaterialCommunityIcons name="account-plus-outline" size={27} color="#FFFFFF" /></View>
            <Text style={[styles.heading, { color: palette.text }]}>Create your account</Text>
            <Text style={[styles.subtitle, { color: palette.muted }]}>Create an account to sync your tasks across devices.</Text>
          </View>
          <View style={styles.form}>
            <View style={[styles.formCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
              <Text style={[styles.label, { color: palette.text }]}>Full name</Text>
              <TextInput
                value={name}
                onChangeText={value => { setName(value); if (fieldErrors.name) setFieldErrors(prev => ({ ...prev, name: undefined })); }}
                placeholder="Enter your name"
                placeholderTextColor={palette.muted}
                style={[styles.input, { backgroundColor: palette.surface, borderColor: fieldErrors.name ? palette.red : palette.border, color: palette.text }]}
                autoComplete="name"
                returnKeyType="next"
              />
              {!!fieldErrors.name && <Text accessibilityRole="alert" style={[styles.error, { color: palette.red }]}>{fieldErrors.name}</Text>}

              <Text style={[styles.label, { color: palette.text }]}>Email</Text>
              <TextInput
                value={email}
                onChangeText={value => { setEmail(value); if (fieldErrors.email) setFieldErrors(prev => ({ ...prev, email: undefined })); }}
                placeholder="you@example.com"
                placeholderTextColor={palette.muted}
                style={[styles.input, { backgroundColor: palette.surface, borderColor: fieldErrors.email ? palette.red : palette.border, color: palette.text }]}
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
                returnKeyType="next"
              />
              {!!fieldErrors.email && <Text accessibilityRole="alert" style={[styles.error, { color: palette.red }]}>{fieldErrors.email}</Text>}

              <Text style={[styles.label, { color: palette.text }]}>Password</Text>
              <View style={styles.passwordWrap}>
                <TextInput
                  value={password}
                  onChangeText={value => { setPassword(value); if (fieldErrors.password) setFieldErrors(prev => ({ ...prev, password: undefined })); }}
                  placeholder="At least 8 characters"
                  placeholderTextColor={palette.muted}
                  style={[styles.passwordInput, { backgroundColor: palette.surface, borderColor: fieldErrors.password ? palette.red : palette.border, color: palette.text }]}
                  secureTextEntry={!showPassword}
                  autoComplete="new-password"
                  returnKeyType="next"
                />
                <Pressable onPress={() => setShowPassword(value => !value)} style={styles.eyeButton} accessibilityRole="button" accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}>
                  <MaterialCommunityIcons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={palette.muted} />
                </Pressable>
              </View>
              {!!fieldErrors.password && <Text accessibilityRole="alert" style={[styles.error, { color: palette.red }]}>{fieldErrors.password}</Text>}

              <Text style={[styles.label, { color: palette.text }]}>Confirm password</Text>
              <View style={styles.passwordWrap}>
                <TextInput
                  value={confirmPassword}
                  onChangeText={value => { setConfirmPassword(value); if (fieldErrors.confirmPassword) setFieldErrors(prev => ({ ...prev, confirmPassword: undefined })); }}
                  placeholder="Re-enter your password"
                  placeholderTextColor={palette.muted}
                  style={[styles.passwordInput, { backgroundColor: palette.surface, borderColor: fieldErrors.confirmPassword ? palette.red : palette.border, color: palette.text }]}
                  secureTextEntry={!showConfirmPassword}
                  autoComplete="new-password"
                  returnKeyType="done"
                  onSubmitEditing={() => { void register(); }}
                />
                <Pressable onPress={() => setShowConfirmPassword(value => !value)} style={styles.eyeButton} accessibilityRole="button" accessibilityLabel={showConfirmPassword ? 'Hide password' : 'Show password'}>
                  <MaterialCommunityIcons name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={palette.muted} />
                </Pressable>
              </View>
              {!!fieldErrors.confirmPassword && <Text accessibilityRole="alert" style={[styles.error, { color: palette.red }]}>{fieldErrors.confirmPassword}</Text>}

              {!!error && <Text accessibilityRole="alert" style={[styles.error, { color: palette.red }]}>{error}</Text>}
              <PrimaryButton title={busy ? 'Creating account…' : 'Create Account'} onPress={() => { void register(); }} style={styles.submit} disabled={busy} />
              <Text style={[styles.helper, { color: palette.muted }]}>Your account and tasks are stored securely in your StudyTrack cloud database.</Text>
            </View>
          </View>
          <View style={styles.footer}><Text style={[styles.helper, { color: palette.muted }]}>Already registered?</Text><Link href="/login" style={[styles.link, { color: palette.primary }]}>Sign In</Link></View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { paddingTop: 12, paddingBottom: 24 },
  scrollContent: { flexGrow: 1 },
  back: { height: 35, justifyContent: 'center' },
  intro: { alignItems: 'center', marginTop: 12, marginBottom: 16 },
  icon: { width: 52, height: 52, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  heading: { color: colors.text, fontSize: 21, fontWeight: '900', marginTop: 12 },
  subtitle: { color: colors.muted, fontSize: 11, textAlign: 'center', marginTop: 4 },
  form: { gap: 7 },
  formCard: { gap: 7, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 14 },
  label: { color: colors.text, fontSize: 11, fontWeight: '700', marginTop: 3 },
  input: { borderWidth: 1, borderColor: colors.border, backgroundColor: '#FFFFFF', borderRadius: 8, minHeight: 43, paddingHorizontal: 12, fontSize: 12, color: colors.text },
  passwordWrap: { position: 'relative' },
  passwordInput: { borderWidth: 1, borderColor: colors.border, backgroundColor: '#FFFFFF', borderRadius: 8, minHeight: 43, paddingLeft: 12, paddingRight: 42, fontSize: 12, color: colors.text },
  inputError: { borderColor: colors.red },
  eyeButton: { position: 'absolute', right: 0, width: 42, height: 43, alignItems: 'center', justifyContent: 'center' },
  error: { color: colors.red, fontSize: 11, lineHeight: 16 },
  submit: { marginTop: 4 },
  helper: { color: colors.muted, fontSize: 10, lineHeight: 15, textAlign: 'center' },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 5, marginTop: 'auto', paddingTop: 16 },
  link: { color: colors.primary, fontWeight: '800', fontSize: 11 },
});

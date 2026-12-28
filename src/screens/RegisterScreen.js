import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import ScreenContainer from '../components/ScreenContainer';
import PrimaryButton from '../components/PrimaryButton';
import { useAccount } from '../context/AccountContext';
import colors from '../constants/colors';

export default function RegisterScreen() {
  const { createAccount } = useAccount();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function register() {
    setError('');
    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      setError('Complete all fields to create your account.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Use a password with at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const result = await createAccount({ name, email, password });
      if (result.ok) router.replace('/(tabs)');
      else setError(result.message);
    } catch (createError) {
      setError(createError.message || 'We could not create your account. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScreenContainer style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false}>
      <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.back}>
        <MaterialCommunityIcons name="arrow-left" size={23} color={colors.text} />
      </Pressable>
      <View style={styles.intro}>
        <View style={styles.icon}><MaterialCommunityIcons name="account-plus-outline" size={27} color="#FFFFFF" /></View>
        <Text style={styles.heading}>Create your account</Text>
        <Text style={styles.subtitle}>Create an account to sync your tasks across devices.</Text>
      </View>
      <View style={styles.form}>
        <View style={styles.formCard}>
        <Text style={styles.label}>Full name</Text>
        <TextInput value={name} onChangeText={setName} placeholder="Enter your name" style={styles.input} autoComplete="name" returnKeyType="next" />
        <Text style={styles.label}>Email</Text>
        <TextInput value={email} onChangeText={setEmail} placeholder="you@example.com" style={styles.input} autoCapitalize="none" keyboardType="email-address" autoComplete="email" returnKeyType="next" />
        <Text style={styles.label}>Password</Text>
        <View style={styles.passwordWrap}>
          <TextInput value={password} onChangeText={setPassword} placeholder="At least 8 characters" style={styles.passwordInput} secureTextEntry={!showPassword} autoComplete="new-password" returnKeyType="next" />
          <Pressable onPress={() => setShowPassword(value => !value)} style={styles.eyeButton} accessibilityRole="button" accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}>
            <MaterialCommunityIcons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} />
          </Pressable>
        </View>
        <Text style={styles.label}>Confirm password</Text>
        <View style={styles.passwordWrap}>
          <TextInput value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Re-enter your password" style={styles.passwordInput} secureTextEntry={!showConfirmPassword} autoComplete="new-password" returnKeyType="done" onSubmitEditing={register} />
          <Pressable onPress={() => setShowConfirmPassword(value => !value)} style={styles.eyeButton} accessibilityRole="button" accessibilityLabel={showConfirmPassword ? 'Hide password' : 'Show password'}>
            <MaterialCommunityIcons name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} />
          </Pressable>
        </View>
        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        <PrimaryButton title={busy ? 'Creating account…' : 'Create Account'} onPress={register} style={styles.submit} disabled={busy} />
        <Text style={styles.helper}>Your account and tasks are stored securely in your StudyTrack cloud database.</Text>
        </View>
      </View>
      <View style={styles.footer}><Text style={styles.helper}>Already registered?</Text><Link href="/login" style={styles.link}>Sign In</Link></View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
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
  eyeButton: { position: 'absolute', right: 0, width: 42, height: 43, alignItems: 'center', justifyContent: 'center' },
  error: { color: colors.red, fontSize: 11, lineHeight: 16 },
  submit: { marginTop: 4 },
  helper: { color: colors.muted, fontSize: 10, lineHeight: 15, textAlign: 'center' },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 5, marginTop: 'auto', paddingTop: 16 },
  link: { color: colors.primary, fontWeight: '800', fontSize: 11 },
});


import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Pressable,
  ScrollView,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import ScreenContainer from '../components/ScreenContainer';
import PrimaryButton from '../components/PrimaryButton';
import { useAccount } from '../context/AccountContext';
import colors from '../constants/colors';

export default function LoginScreen() {
  const { signIn, profile } = useAccount();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSignIn() {
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      const result = await signIn({ email, password });
      if (!result.ok) setError(result.message);
      else router.replace('/(tabs)');
    } catch (signInError) {
      setError(signInError.message || 'We could not sign you in. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScreenContainer style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false}>
      <Pressable
        onPress={() => router.back()}
        style={styles.back}
      >
        <MaterialCommunityIcons
          name="arrow-left"
          size={23}
          color={colors.text}
        />
      </Pressable>

      <View style={styles.logo}>
        <View style={styles.logoIcon}>
          <MaterialCommunityIcons
            name="school"
            size={30}
            color="#FFFFFF"
          />
        </View>

        <Text style={styles.brand}>
          Study<Text style={styles.blue}>Track</Text>
        </Text>

        <Text style={styles.subtitle}>Welcome back! Sign in to continue.</Text>
      </View>

      <View style={styles.form}>
        <View style={styles.formCard}>
        <Text style={styles.label}>Email</Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="Enter your email"
          style={styles.input}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          accessibilityLabel="Email address"
        />

        <Text style={styles.label}>Password</Text>
        <View style={styles.passwordWrap}>
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Enter password"
            style={styles.passwordInput}
            secureTextEntry={!showPassword}
            autoComplete="current-password"
          />
          <Pressable
            onPress={() => setShowPassword(value => !value)}
            style={styles.eyeButton}
            accessibilityRole="button"
            accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
          >
            <MaterialCommunityIcons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} />
          </Pressable>
        </View>

        {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        {!profile && <Text style={styles.helper}>Create a StudyTrack account to sync your tasks across devices.</Text>}
        <PrimaryButton title={busy ? 'Signing in…' : 'Sign In'} onPress={handleSignIn} disabled={busy} />
        </View>
      </View>

      <View style={styles.signupRow}>
        <Text style={styles.signup}>Don’t have an account?</Text>
        <Link href="/register" style={styles.link}>Sign Up</Link>
      </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 12,
    paddingBottom: 24,
  },
  scrollContent: { flexGrow: 1 },
  back: {
    height: 35,
    justifyContent: 'center',
  },
  logo: {
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 26,
  },
  logoIcon: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '900',
    marginTop: 5,
  },
  blue: {
    color: colors.primary,
  },
  subtitle: {
    color: colors.text,
    fontSize: 11,
  },
  form: {
    gap: 8,
  },
  formCard: {
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 14,
  },
  label: {
    color: colors.text,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 5,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#FFFFFF',
    borderRadius: 5,
    height: 40,
    paddingHorizontal: 10,
    fontSize: 12,
  },
  passwordWrap: {
    position: 'relative',
  },
  passwordInput: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#FFFFFF',
    borderRadius: 5,
    height: 40,
    paddingLeft: 10,
    paddingRight: 42,
    fontSize: 12,
  },
  eyeButton: {
    position: 'absolute',
    right: 0,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  link: {
    fontSize: 10,
    color: colors.primary,
    fontWeight: '700',
  },
  signup: {
    color: colors.text,
    fontSize: 10,
  },
  signupRow: { flexDirection: 'row', justifyContent: 'center', gap: 5, marginTop: 'auto', paddingTop: 22 },
  error: { color: colors.red, fontSize: 11, lineHeight: 16 },
  helper: { color: colors.muted, fontSize: 10, textAlign: 'center', lineHeight: 15 },
});

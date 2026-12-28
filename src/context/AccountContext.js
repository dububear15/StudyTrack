import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase, getSupabaseClient } from '../lib/supabase';

const AccountContext = createContext(null);
const PROFILE_KEY = 'studytrack.profile.v1';

function getProfile(user) {
  return {
    id: user.id,
    name: user.user_metadata?.name || '',
    email: user.email || '',
  };
}

async function saveProfile(profile) {
  try {
    await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch (error) {
    console.warn('Could not cache the profile on this device.', error);
  }
}

export function AccountProvider({ children }) {
  const [profile, setProfile] = useState(null);
  const [signedIn, setSignedIn] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    const subscription = supabase?.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setSignedIn(Boolean(session?.user));
      if (session?.user) {
        const nextProfile = getProfile(session.user);
        setProfile(nextProfile);
        saveProfile(nextProfile);
      }
    }).data.subscription;

    AsyncStorage.getItem(PROFILE_KEY).then(savedProfile => {
      if (!active) return;
      setProfile(savedProfile ? JSON.parse(savedProfile) : null);
    }).catch(() => {
      if (active) {
        setProfile(null);
        setSignedIn(false);
      }
    }).finally(() => {
      if (active) setReady(true);
    });
    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, []);

  async function createAccount({ name, email, password }) {
    const client = getSupabaseClient();
    const { data, error } = await client.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { data: { name: name.trim() } },
    });
    if (error) return { ok: false, message: error.message };
    if (!data.user) return { ok: false, message: 'Supabase did not return a user. Please try again.' };

    const nextProfile = getProfile(data.user);
    setProfile(nextProfile);
    await saveProfile(nextProfile);
    if (!data.session) {
      return { ok: false, message: 'Account created. Check your email to confirm it, then sign in.' };
    }

    setSignedIn(true);
    return { ok: true };
  }

  async function signIn({ email, password }) {
    const client = getSupabaseClient();
    const { data, error } = await client.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) return { ok: false, message: error.message };
    if (!data.user) return { ok: false, message: 'Supabase did not return a user. Please try again.' };
    const nextProfile = getProfile(data.user);
    await saveProfile(nextProfile);
    setProfile(nextProfile);
    setSignedIn(true);
    return { ok: true };
  }

  async function updateProfile({ name, currentPassword, password }) {
    if (!profile) return { ok: false, message: 'No account is available on this device.' };
    const client = getSupabaseClient();
    if (password) {
      const { error } = await client.auth.signInWithPassword({
        email: profile.email,
        password: currentPassword,
      });
      if (error) return { ok: false, message: 'Current password is incorrect.' };
    }
    const updates = { data: { name: name.trim() } };
    if (password) updates.password = password;
    const { data, error } = await client.auth.updateUser(updates);
    if (error) return { ok: false, message: error.message };
    const nextProfile = getProfile(data.user);
    await saveProfile(nextProfile);
    setProfile(nextProfile);
    return { ok: true };
  }

  async function signOut() {
    const { error } = await getSupabaseClient().auth.signOut();
    if (error) throw error;
    setSignedIn(false);
  }

  return (
    <AccountContext.Provider value={{ profile, signedIn, ready, createAccount, signIn, updateProfile, signOut }}>
      {children}
    </AccountContext.Provider>
  );
}

export function useAccount() {
  const context = useContext(AccountContext);
  if (!context) throw new Error('useAccount must be used inside AccountProvider');
  return context;
}

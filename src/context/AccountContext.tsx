import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AuthResult, UserProfile } from '@/types/studytrack';
import {
  getCurrentSession,
  mapUserToProfile,
  signInWithEmail,
  signOutUser,
  signUpWithEmail,
  subscribeToAuthChanges,
  updateUserProfile,
} from '@/services/authApi';

interface AccountContextValue {
  profile: UserProfile | null;
  signedIn: boolean;
  ready: boolean;
  sessionMessage: string;
  clearSessionMessage: () => void;
  handleSessionExpired: (message?: string) => Promise<void>;
  createAccount: (params: { name: string; email: string; password: string }) => Promise<AuthResult>;
  signIn: (params: { email: string; password: string }) => Promise<AuthResult>;
  updateProfile: (params: { name: string; currentPassword?: string; password?: string }) => Promise<AuthResult>;
  signOut: () => Promise<void>;
}

const AccountContext = createContext<AccountContextValue | null>(null);
const PROFILE_KEY = 'studytrack.profile.v1';

async function saveProfile(profile: UserProfile): Promise<void> {
  try {
    await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch (error) {
    console.warn('Could not cache the profile on this device.', error);
  }
}

async function clearSavedProfile(): Promise<void> {
  try {
    await AsyncStorage.removeItem(PROFILE_KEY);
  } catch (error) {
    console.warn('Could not clear cached profile.', error);
  }
}

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [ready, setReady] = useState(false);
  const [sessionMessage, setSessionMessage] = useState('');

  const handleSessionExpired = useCallback(async (message: string = 'Your session has expired. Please sign in again.') => {
    setSignedIn(false);
    setSessionMessage(message);
    try {
      await signOutUser();
    } catch {
      // Clear local session state even when offline
    }
  }, []);

  useEffect(() => {
    let active = true;

    const unsubscribe = subscribeToAuthChanges((event, session) => {
      if (!active) return;

      if (session?.user) {
        const nextProfile = mapUserToProfile(session.user);
        if (nextProfile) {
          setProfile(nextProfile);
          setSignedIn(true);
          setSessionMessage('');
          void saveProfile(nextProfile);
        }
      } else if (event === 'SIGNED_OUT') {
        setSignedIn(false);
      }
    });

    async function restoreAuth() {
      try {
        const savedProfile = await AsyncStorage.getItem(PROFILE_KEY);
        if (active && savedProfile) {
          setProfile(JSON.parse(savedProfile) as UserProfile);
        }
      } catch {
        if (active) setProfile(null);
      }

      try {
        const { session, expired } = await getCurrentSession();
        if (!active) return;

        if (session?.user) {
          const nextProfile = mapUserToProfile(session.user);
          if (nextProfile) {
            setProfile(nextProfile);
            setSignedIn(true);
            setSessionMessage('');
            await saveProfile(nextProfile);
          }
        } else {
          setSignedIn(false);
          if (expired) {
            setSessionMessage('Your session has expired. Please sign in again.');
          }
        }
      } catch (error) {
        if (!active) return;
        setSignedIn(false);
        setSessionMessage(error instanceof Error ? error.message : 'Could not restore your session. Please sign in.');
      } finally {
        if (active) setReady(true);
      }
    }

    void restoreAuth();

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  async function createAccount(params: { name: string; email: string; password: string }): Promise<AuthResult> {
    const result = await signUpWithEmail(params);
    if (result.profile) {
      setProfile(result.profile);
      await saveProfile(result.profile);
    }
    if (result.ok) {
      setSessionMessage('');
      setSignedIn(true);
    }
    return result;
  }

  async function signIn(params: { email: string; password: string }): Promise<AuthResult> {
    const result = await signInWithEmail(params);
    if (!result.ok || !result.profile) return result;

    await saveProfile(result.profile);
    setProfile(result.profile);
    setSessionMessage('');
    setSignedIn(true);
    return { ok: true, profile: result.profile };
  }

  async function updateProfile(params: {
    name: string;
    currentPassword?: string;
    password?: string;
  }): Promise<AuthResult> {
    if (!profile) return { ok: false, message: 'No account is available on this device.' };
    const result = await updateUserProfile({
      email: profile.email,
      name: params.name,
      currentPassword: params.currentPassword,
      password: params.password,
    });
    if (!result.ok) {
      if (result.expired) await handleSessionExpired(result.message);
      return result;
    }

    if (result.profile) {
      await saveProfile(result.profile);
      setProfile(result.profile);
    }
    return { ok: true, profile: result.profile };
  }

  async function signOut(): Promise<void> {
    await signOutUser();
    await clearSavedProfile();
    setProfile(null);
    setSignedIn(false);
    setSessionMessage('');
  }

  const clearSessionMessage = useCallback(() => {
    setSessionMessage('');
  }, []);

  return (
    <AccountContext.Provider
      value={{
        profile,
        signedIn,
        ready,
        sessionMessage,
        clearSessionMessage,
        handleSessionExpired,
        createAccount,
        signIn,
        updateProfile,
        signOut,
      }}
    >
      {children}
    </AccountContext.Provider>
  );
}

export function useAccount(): AccountContextValue {
  const context = useContext(AccountContext);
  if (!context) throw new Error('useAccount must be used inside AccountProvider');
  return context;
}

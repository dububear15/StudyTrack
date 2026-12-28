import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js';
import type { AuthResult, UserProfile } from '@/types/studytrack';
import {
  getSupabaseClient,
  isAuthExpiredError,
  ServiceError,
  supabase,
  toFriendlyError,
  withTimeout,
} from './supabase';

export function mapUserToProfile(user: User | null | undefined): UserProfile | null {
  if (!user) return null;
  const metaName = typeof user.user_metadata?.name === 'string' ? user.user_metadata.name : '';
  return {
    id: user.id,
    name: metaName,
    email: user.email || '',
  };
}

export async function getCurrentSession(): Promise<{ session: Session | null; expired: boolean }> {
  if (!supabase) return { session: null, expired: false };
  try {
    const { data, error } = await withTimeout(supabase.auth.getSession());
    if (error) {
      if (isAuthExpiredError(error)) {
        await supabase.auth.signOut().catch(() => {});
        return { session: null, expired: true };
      }
      throw error;
    }
    return { session: data.session || null, expired: false };
  } catch (error) {
    if (isAuthExpiredError(error)) {
      await supabase.auth.signOut().catch(() => {});
      return { session: null, expired: true };
    }
    throw new ServiceError(toFriendlyError(error, 'Could not restore your session.'));
  }
}

export function subscribeToAuthChanges(
  listener: (event: AuthChangeEvent, session: Session | null) => void,
): () => void {
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    listener(event, session);
  });
  return () => data.subscription?.unsubscribe();
}

export async function signUpWithEmail(params: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthResult> {
  try {
    const client = getSupabaseClient();
    const cleanName = params.name.trim();
    const cleanEmail = params.email.trim().toLowerCase();

    const { data, error } = await withTimeout(client.auth.signUp({
      email: cleanEmail,
      password: params.password,
      options: { data: { name: cleanName } },
    }));
    if (error) return { ok: false, message: toFriendlyError(error, 'Could not create your account.') };
    if (!data.user) return { ok: false, message: 'No account was returned. Please try again.' };

    const profile = mapUserToProfile(data.user) || undefined;
    if (!data.session) {
      return {
        ok: false,
        needsConfirmation: true,
        profile,
        message: 'Account created! Check your email to confirm it, then sign in.',
      };
    }

    return { ok: true, profile };
  } catch (error) {
    return { ok: false, message: toFriendlyError(error, 'Could not create your account. Check your connection.') };
  }
}

export async function signInWithEmail(params: {
  email: string;
  password: string;
}): Promise<AuthResult> {
  try {
    const client = getSupabaseClient();
    const cleanEmail = params.email.trim().toLowerCase();

    const { data, error } = await withTimeout(client.auth.signInWithPassword({
      email: cleanEmail,
      password: params.password,
    }));
    if (error) return { ok: false, message: toFriendlyError(error, 'Could not sign you in.') };
    if (!data.user) return { ok: false, message: 'No account was returned. Please try again.' };

    return { ok: true, profile: mapUserToProfile(data.user) || undefined };
  } catch (error) {
    return { ok: false, message: toFriendlyError(error, 'Could not sign you in. Check your connection.') };
  }
}

export async function updateUserProfile(params: {
  email: string;
  name: string;
  currentPassword?: string;
  password?: string;
}): Promise<AuthResult> {
  try {
    const client = getSupabaseClient();
    const cleanName = params.name.trim();

    if (params.password) {
      if (!params.currentPassword) {
        return { ok: false, message: 'Enter your current password to change it.' };
      }
      const { error: verifyError } = await withTimeout(client.auth.signInWithPassword({
        email: params.email,
        password: params.currentPassword,
      }));
      if (verifyError) {
        return { ok: false, message: toFriendlyError(verifyError, 'Current password is incorrect.') };
      }
    }

    const updates: { data: { name: string }; password?: string } = {
      data: { name: cleanName },
    };
    if (params.password) updates.password = params.password;

    const { data, error } = await withTimeout(client.auth.updateUser(updates));
    if (error) {
      return {
        ok: false,
        expired: isAuthExpiredError(error),
        message: toFriendlyError(error, 'Could not update your profile.'),
      };
    }

    const profile = mapUserToProfile(data.user) || undefined;

    if (profile?.id) {
      try {
        await withTimeout(
          client
            .from('profiles')
            .upsert({ id: profile.id, full_name: cleanName }, { onConflict: 'id' }),
        );
      } catch {
        // Keep auth update successful even if optional profiles table is missing
      }
    }

    return { ok: true, profile };
  } catch (error) {
    return {
      ok: false,
      expired: isAuthExpiredError(error),
      message: toFriendlyError(error, 'Could not update your profile. Check your connection.'),
    };
  }
}

export async function signOutUser(): Promise<void> {
  if (!supabase) return;
  try {
    const { error } = await withTimeout(supabase.auth.signOut());
    if (error && !isAuthExpiredError(error)) {
      throw new ServiceError(toFriendlyError(error, 'Unable to sign out. Please try again.'));
    }
  } catch (error) {
    if (!isAuthExpiredError(error)) {
      throw new ServiceError(toFriendlyError(error, 'Unable to sign out. Please try again.'));
    }
  }
}

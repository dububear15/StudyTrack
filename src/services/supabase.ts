import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import 'react-native-url-polyfill/auto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const REQUEST_TIMEOUT_MS = 12000;

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() || '';
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() || '';

const hasRealUrl = /^https:\/\/.+\.supabase\.co\/?$/i.test(supabaseUrl)
  && !supabaseUrl.includes('YOUR_PROJECT_ID');
const hasRealKey = supabasePublishableKey.length > 0
  && !supabasePublishableKey.includes('YOUR_SUPABASE_PUBLISHABLE_KEY');

export const supabaseConfigured = hasRealUrl && hasRealKey;

const authStorage = Platform.OS === 'web' && typeof window === 'undefined'
  ? undefined
  : AsyncStorage;

export const supabase: SupabaseClient | null = supabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        storage: authStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;

if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', state => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
  if (AppState.currentState === 'active') supabase.auth.startAutoRefresh();
}

export class ServiceError extends Error {
  isAuthExpired: boolean;
  code?: string;

  constructor(message: string, options?: { isAuthExpired?: boolean; code?: string }) {
    super(message);
    this.name = 'ServiceError';
    this.isAuthExpired = Boolean(options?.isAuthExpired);
    this.code = options?.code;
  }
}

export function getSupabaseClient(): SupabaseClient {
  if (!supabase) {
    throw new ServiceError(
      'StudyTrack is not connected to Supabase yet. Add your project URL and publishable key to .env, then restart Expo.',
    );
  }
  return supabase;
}

function getErrorDetails(error: unknown): { message: string; code: string; status?: number } {
  if (error instanceof Error) {
    const extra = error as Error & { code?: unknown; status?: unknown };
    return {
      message: error.message || '',
      code: typeof extra.code === 'string' ? extra.code : '',
      status: typeof extra.status === 'number' ? extra.status : undefined,
    };
  }
  if (typeof error === 'object' && error !== null) {
    const record = error as { message?: unknown; code?: unknown; status?: unknown };
    return {
      message: typeof record.message === 'string' ? record.message : '',
      code: typeof record.code === 'string' ? record.code : '',
      status: typeof record.status === 'number' ? record.status : undefined,
    };
  }
  return { message: typeof error === 'string' ? error : '', code: '' };
}

export async function withTimeout<T>(promise: PromiseLike<T>, ms: number = REQUEST_TIMEOUT_MS): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new ServiceError('The request took too long. Check your internet connection and try again.', {
        code: 'REQUEST_TIMEOUT',
      }));
    }, ms);
  });

  try {
    return await Promise.race([Promise.resolve(promise), timeoutPromise]);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

export function isAuthExpiredError(error: unknown): boolean {
  if (error instanceof ServiceError && error.isAuthExpired) return true;
  const { message, code, status } = getErrorDetails(error);
  const lowerMessage = message.toLowerCase();
  const lowerCode = code.toLowerCase();
  return status === 401
    || lowerCode === 'pgrst301'
    || lowerMessage.includes('jwt expired')
    || lowerMessage.includes('invalid refresh token')
    || lowerMessage.includes('refresh token not found')
    || lowerMessage.includes('session not found')
    || lowerMessage.includes('auth session missing');
}

export function toFriendlyError(
  error: unknown,
  fallback: string = 'Something went wrong. Please try again.',
): string {
  const { message, code } = getErrorDetails(error);
  const raw = message.trim();
  const lower = raw.toLowerCase();
  const upperCode = code.toUpperCase();

  if (upperCode === 'REQUEST_TIMEOUT' || lower.includes('took too long')) {
    return 'The connection is slow or timed out. Please try again.';
  }
  if (
    lower.includes('network request failed')
    || lower.includes('failed to fetch')
    || lower.includes('network error')
    || lower.includes('unknownhostexception')
    || lower.includes('unable to resolve host')
  ) {
    return 'No internet connection or cannot reach Supabase. Check your Wi-Fi or mobile data, verify your Supabase URL in .env, and try again.';
  }
  if (isAuthExpiredError(error)) {
    return 'Your session has expired. Please sign in again.';
  }
  if (lower.includes('invalid login credentials')) {
    return 'Wrong email or password. Please try again.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please confirm your email address before signing in.';
  }
  if (lower.includes('user already registered')) {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (lower.includes('row-level security')) {
    return 'You do not have permission to change this item.';
  }
  if (lower.includes('not connected to supabase')) {
    return raw;
  }
  if (upperCode === '23514') {
    return 'One of the fields does not meet the required format or range.';
  }
  if (upperCode === '23505') {
    return 'That item already exists.';
  }
  if (lower.includes('relation "public.tasks" does not exist') || lower.includes('could not find the table')) {
    return 'The database table is missing. Run supabase/schema.sql in your Supabase SQL Editor first.';
  }
  return raw || fallback;
}

import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type ThemeMode = 'light' | 'dark';

interface ProfileStoreState {
  photoUris: Record<string, string>;
  reminders: Record<string, string>;
  themeMode: ThemeMode;
  setPhotoUri: (userId: string, uri: string | null) => void;
  setReminder: (taskId: string, notificationId: string) => void;
  clearReminder: (taskId: string) => void;
  setThemeMode: (mode: ThemeMode) => void;
  toggleThemeMode: () => void;
}

export const useProfileStore = create<ProfileStoreState>()(
  persist(
    set => ({
      photoUris: {},
      reminders: {},
      themeMode: 'light',
      setPhotoUri: (userId, uri) => set(state => {
        if (!userId) return state;
        const next = { ...state.photoUris };
        if (uri) next[userId] = uri;
        else delete next[userId];
        return { photoUris: next };
      }),
      setReminder: (taskId, notificationId) => set(state => ({
        reminders: { ...state.reminders, [taskId]: notificationId },
      })),
      clearReminder: taskId => set(state => {
        if (!(taskId in state.reminders)) return state;
        const next = { ...state.reminders };
        delete next[taskId];
        return { reminders: next };
      }),
      setThemeMode: themeMode => set({ themeMode }),
      toggleThemeMode: () => set(state => ({
        themeMode: state.themeMode === 'dark' ? 'light' : 'dark',
      })),
    }),
    {
      name: 'studytrack:profile:v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: state => ({
        photoUris: state.photoUris,
        reminders: state.reminders,
        themeMode: state.themeMode,
      }),
    },
  ),
);

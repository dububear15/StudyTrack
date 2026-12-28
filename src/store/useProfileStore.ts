import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type ThemeMode = 'light' | 'dark';

interface ProfileStoreState {
  photoUri: string | null;
  reminders: Record<string, string>;
  themeMode: ThemeMode;
  setPhotoUri: (uri: string | null) => void;
  setReminder: (taskId: string, notificationId: string) => void;
  clearReminder: (taskId: string) => void;
  setThemeMode: (mode: ThemeMode) => void;
  toggleThemeMode: () => void;
}

export const useProfileStore = create<ProfileStoreState>()(
  persist(
    set => ({
      photoUri: null,
      reminders: {},
      themeMode: 'light',
      setPhotoUri: photoUri => set({ photoUri }),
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
        photoUri: state.photoUri,
        reminders: state.reminders,
        themeMode: state.themeMode,
      }),
    },
  ),
);

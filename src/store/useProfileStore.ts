import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface ProfileStoreState {
  photoUri: string | null;
  reminders: Record<string, string>;
  setPhotoUri: (uri: string | null) => void;
  setReminder: (taskId: string, notificationId: string) => void;
  clearReminder: (taskId: string) => void;
}

export const useProfileStore = create<ProfileStoreState>()(
  persist(
    set => ({
      photoUri: null,
      reminders: {},
      setPhotoUri: photoUri => set({ photoUri }),
      setReminder: (taskId, notificationId) => set(state => ({
        reminders: { ...state.reminders, [taskId]: notificationId },
      })),
      clearReminder: taskId => set(state => {
        const next = { ...state.reminders };
        delete next[taskId];
        return { reminders: next };
      }),
    }),
    {
      name: 'studytrack:profile:v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: state => ({
        photoUri: state.photoUri,
        reminders: state.reminders,
      }),
    },
  ),
);

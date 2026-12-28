import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Task, TaskInput } from '@/types/studytrack';
import { useAccount } from './AccountContext';
import { cancelTaskReminder } from '@/services/device';
import { useProfileStore } from '@/store/useProfileStore';
import {
  createTask,
  deleteTaskRecord,
  fetchTasks,
  updateTaskRecord,
} from '@/services/tasksApi';
import { ServiceError } from '@/services/supabase';
import { showMessage } from '@/utils/alerts';

interface TaskContextValue {
  tasks: Task[];
  addTask: (task: TaskInput) => Promise<boolean>;
  updateTask: (updatedTask: Partial<TaskInput> & { id: string }) => Promise<boolean>;
  toggleTask: (id: string) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  ready: boolean;
  loading: boolean;
  refreshing: boolean;
  error: string;
  refreshTasks: () => Promise<void>;
  clearError: () => void;
}

const TaskContext = createContext<TaskContextValue | null>(null);

export function TaskProvider({ children }: { children: React.ReactNode }) {
  const { profile, signedIn, handleSessionExpired } = useAccount();
  const userId = signedIn ? (profile?.id || null) : null;

  const [tasks, setTasks] = useState<Task[]>([]);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [errorState, setErrorState] = useState<{ userId: string | null; message: string }>({
    userId: null,
    message: '',
  });

  const isCurrentUser = Boolean(userId && userId === loadedUserId);
  const visibleTasks = useMemo(() => (isCurrentUser ? tasks : []), [isCurrentUser, tasks]);
  const ready = !userId || isCurrentUser;
  const loading = Boolean(userId && !isCurrentUser);
  const error = userId && errorState.userId === userId ? errorState.message : '';

  useEffect(() => {
    if (!userId) return;

    let active = true;
    fetchTasks(userId)
      .then(loadedTasks => {
        if (!active) return;
        setTasks(loadedTasks);
        setErrorState({ userId, message: '' });
        setLoadedUserId(userId);
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        const message = loadError instanceof Error
          ? loadError.message
          : 'Could not load your tasks. Check your connection and try again.';
        if (loadError instanceof ServiceError && loadError.isAuthExpired) {
          void handleSessionExpired(message);
          return;
        }
        setTasks([]);
        setErrorState({ userId, message });
        setLoadedUserId(userId);
      });

    return () => {
      active = false;
    };
  }, [handleSessionExpired, userId]);

  const refreshTasks = useCallback(async () => {
    if (!userId) return;
    setRefreshing(true);
    setErrorState({ userId, message: '' });

    try {
      const loadedTasks = await fetchTasks(userId);
      setTasks(loadedTasks);
      setLoadedUserId(userId);
    } catch (loadError: unknown) {
      const message = loadError instanceof Error
        ? loadError.message
        : 'Could not load your tasks. Check your connection and try again.';
      if (loadError instanceof ServiceError && loadError.isAuthExpired) {
        await handleSessionExpired(message);
        return;
      }
      setErrorState({ userId, message });
      setLoadedUserId(userId);
    } finally {
      setRefreshing(false);
    }
  }, [handleSessionExpired, userId]);

  const clearError = useCallback(() => {
    setErrorState({ userId: null, message: '' });
  }, []);

  const addTask = useCallback(async (task: TaskInput): Promise<boolean> => {
    try {
      if (!userId) throw new ServiceError('Sign in before saving tasks.');
      const saved = await createTask(userId, task);
      setTasks(current => (loadedUserId === userId ? [saved, ...current] : [saved]));
      setLoadedUserId(userId);
      setErrorState({ userId, message: '' });
      return true;
    } catch (saveError: unknown) {
      const message = saveError instanceof Error
        ? saveError.message
        : 'Check your connection and try again.';
      if (saveError instanceof ServiceError && saveError.isAuthExpired) {
        await handleSessionExpired(message);
        return false;
      }
      showMessage('Could not save task', message);
      return false;
    }
  }, [handleSessionExpired, loadedUserId, userId]);

  const updateTask = useCallback(async (updatedTask: Partial<TaskInput> & { id: string }): Promise<boolean> => {
    const existingTask = visibleTasks.find(task => task.id === updatedTask.id);
    if (!existingTask) return false;

    try {
      if (!userId) throw new ServiceError('Sign in before saving tasks.');
      const saved = await updateTaskRecord(userId, { ...existingTask, ...updatedTask });
      setTasks(current => current.map(item => (item.id === saved.id ? saved : item)));
      setErrorState({ userId, message: '' });
      return true;
    } catch (saveError: unknown) {
      const message = saveError instanceof Error
        ? saveError.message
        : 'Check your connection and try again.';
      if (saveError instanceof ServiceError && saveError.isAuthExpired) {
        await handleSessionExpired(message);
        return false;
      }
      showMessage('Could not update task', message);
      return false;
    }
  }, [handleSessionExpired, userId, visibleTasks]);

  const toggleTask = useCallback(async (id: string): Promise<void> => {
    const task = visibleTasks.find(item => item.id === id);
    if (!task) return;
    const next: Task = task.completed
      ? { ...task, completed: false, completedAt: undefined }
      : { ...task, completed: true, completedAt: new Date().toISOString() };
    const updated = await updateTask(next);
    if (updated && next.completed) {
      const notifId = useProfileStore.getState().reminders[id];
      if (notifId) {
        await cancelTaskReminder(notifId);
        useProfileStore.getState().clearReminder(id);
      }
    }
  }, [updateTask, visibleTasks]);

  const deleteTask = useCallback(async (id: string): Promise<void> => {
    try {
      if (!userId) throw new ServiceError('Sign in before deleting tasks.');
      await deleteTaskRecord(userId, id);
      const notifId = useProfileStore.getState().reminders[id];
      if (notifId) {
        await cancelTaskReminder(notifId);
        useProfileStore.getState().clearReminder(id);
      }
      setTasks(current => current.filter(task => task.id !== id));
      setErrorState({ userId, message: '' });
    } catch (deleteError: unknown) {
      const message = deleteError instanceof Error
        ? deleteError.message
        : 'Check your connection and try again.';
      if (deleteError instanceof ServiceError && deleteError.isAuthExpired) {
        await handleSessionExpired(message);
        return;
      }
      showMessage('Could not delete task', message);
    }
  }, [handleSessionExpired, userId]);

  return (
    <TaskContext.Provider
      value={{
        tasks: visibleTasks,
        addTask,
        updateTask,
        toggleTask,
        deleteTask,
        ready,
        loading,
        refreshing,
        error,
        refreshTasks,
        clearError,
      }}
    >
      {children}
    </TaskContext.Provider>
  );
}

export function useTasks(): TaskContextValue {
  const context = useContext(TaskContext);
  if (!context) {
    throw new Error('useTasks must be used inside TaskProvider');
  }
  return context;
}

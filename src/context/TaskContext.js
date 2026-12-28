
import React, { createContext, useContext, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAccount } from './AccountContext';
import { getSupabaseClient } from '../lib/supabase';
import taskTypes from '../constants/taskTypes';

const TaskContext = createContext(null);
const TASKS_STORAGE_KEY = 'studytrack.tasks.v1';
const knownTaskTypes = new Set(taskTypes.map(type => type.value));

function normalizeTask(task) {
  const durationMinutes = Number.parseInt(task.durationMinutes, 10);
  return {
    ...task,
    type: knownTaskTypes.has(task.type) ? task.type : 'assignment',
    durationMinutes: Number.isInteger(durationMinutes) && durationMinutes > 0
      ? durationMinutes
      : null,
    completed: Boolean(task.completed),
  };
}

function taskToRow(task, userId) {
  return {
    user_id: userId,
    id: task.id,
    title: task.title,
    subject: task.subject,
    due_date: task.dueDate || '',
    description: task.description || '',
    priority: task.priority,
    type: task.type,
    duration_minutes: task.durationMinutes,
    completed: task.completed,
    completed_at: task.completedAt || null,
    created_at: task.createdAt,
  };
}

function rowToTask(row) {
  return normalizeTask({
    id: row.id,
    title: row.title,
    subject: row.subject,
    dueDate: row.due_date,
    description: row.description,
    priority: row.priority,
    type: row.type,
    durationMinutes: row.duration_minutes,
    completed: row.completed,
    completedAt: row.completed_at || undefined,
    createdAt: row.created_at,
  });
}

async function loadTasks(userId) {
  const client = getSupabaseClient();
  const migrationKey = `studytrack.tasks.migrated.v1.${userId}`;
  const alreadyMigrated = await AsyncStorage.getItem(migrationKey);

  if (!alreadyMigrated) {
    const savedTasks = await AsyncStorage.getItem(TASKS_STORAGE_KEY);
    if (savedTasks) {
      const parsedTasks = JSON.parse(savedTasks);
      if (!Array.isArray(parsedTasks)) throw new Error('Saved local tasks are not in the expected format.');
      const rows = parsedTasks.map((task, index) => {
        const normalizedTask = normalizeTask({
          ...task,
          id: task.id || `${Date.now()}-${index}`,
          createdAt: task.createdAt || new Date().toISOString(),
        });
        return taskToRow(normalizedTask, userId);
      });
      if (rows.length) {
        const { error } = await client.from('tasks').upsert(rows, { onConflict: 'user_id,id' });
        if (error) throw error;
      }
    }
    await AsyncStorage.setItem(migrationKey, 'true');
    await AsyncStorage.removeItem(TASKS_STORAGE_KEY);
  }

  const { data, error } = await client
    .from('tasks')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data.map(rowToTask);
}

export function TaskProvider({ children }) {
  const { profile, signedIn } = useAccount();
  const [tasks, setTasks] = useState([]);
  const [loadedUserId, setLoadedUserId] = useState(null);
  const visibleTasks = signedIn && profile?.id === loadedUserId ? tasks : [];
  const ready = !signedIn || !profile?.id || profile.id === loadedUserId;

  useEffect(() => {
    let active = true;
    if (!signedIn || !profile?.id) return () => { active = false; };
    loadTasks(profile.id).then(loadedTasks => {
      if (active) {
        setTasks(loadedTasks);
        setLoadedUserId(profile.id);
      }
    }).catch(error => {
      if (active) {
        setTasks([]);
        setLoadedUserId(profile.id);
        Alert.alert('Could not load your tasks', error.message || 'Check your connection and Supabase setup.');
      }
    });

    return () => { active = false; };
  }, [profile?.id, signedIn]);

  async function addTask(task) {
    const newTask = {
      ...task,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      completed: false,
    };
    return saveTask(newTask, true);
  }

  async function updateTask(updatedTask) {
    const existingTask = visibleTasks.find(task => task.id === updatedTask.id);
    if (!existingTask) return false;
    return saveTask({ ...existingTask, ...updatedTask }, false);
  }

  async function saveTask(task, isNew) {
    try {
      if (!signedIn || !profile?.id) throw new Error('Sign in before saving tasks.');
      const client = getSupabaseClient();
      const row = taskToRow(task, profile.id);
      const result = isNew
        ? await client.from('tasks').insert(row)
        : await client.from('tasks').update(row).eq('user_id', profile.id).eq('id', task.id).select('id').single();
      if (result.error) throw result.error;
      setTasks(current => isNew
        ? [task, ...current]
        : current.map(item => item.id === task.id ? task : item));
      return true;
    } catch (error) {
      Alert.alert('Could not save task', error.message || 'Check your connection and Supabase setup.');
      return false;
    }
  }

  async function toggleTask(id) {
    const task = visibleTasks.find(item => item.id === id);
    if (!task) return;
    const updatedTask = task.completed
      ? { ...task, completed: false, completedAt: undefined }
      : { ...task, completed: true, completedAt: new Date().toISOString() };
    await saveTask(updatedTask, false);
  }

  async function deleteTask(id) {
    try {
      if (!signedIn || !profile?.id) throw new Error('Sign in before deleting tasks.');
      const { error } = await getSupabaseClient()
        .from('tasks')
        .delete()
        .eq('user_id', profile.id)
        .eq('id', id);
      if (error) throw error;
      setTasks(current => current.filter(task => task.id !== id));
    } catch (error) {
      Alert.alert('Could not delete task', error.message || 'Check your connection and Supabase setup.');
    }
  }

  return (
    <TaskContext.Provider
      value={{ tasks: visibleTasks, addTask, updateTask, toggleTask, deleteTask, ready }}
    >
      {children}
    </TaskContext.Provider>
  );
}

export function useTasks() {
  const context = useContext(TaskContext);

  if (!context) {
    throw new Error('useTasks must be used inside TaskProvider');
  }

  return context;
}

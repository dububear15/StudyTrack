import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SupabaseClient } from '@supabase/supabase-js';
import taskTypes from '@/constants/taskTypes';
import type { Task, TaskInput, TaskPriority, TaskType } from '@/types/studytrack';
import { isValidLocalDate } from '@/utils/taskDates';
import {
  getSupabaseClient,
  isAuthExpiredError,
  ServiceError,
  toFriendlyError,
  withTimeout,
} from './supabase';

const TASKS_STORAGE_KEY = 'studytrack.tasks.v1';
const knownTaskTypes = new Set<string>(taskTypes.map(type => type.value));
const validPriorities = new Set<string>(['Urgent', 'Medium', 'No Rush']);

interface TaskRow {
  user_id: string;
  id: string;
  subject_id: string | null;
  title: string;
  subject: string;
  due_date: string;
  description: string;
  priority: string;
  type: string;
  duration_minutes: number | null;
  completed: boolean;
  completed_at: string | null;
  created_at: string;
}

export function normalizeTask(task: Partial<TaskInput> & { durationMinutes?: number | string | null }): Task {
  const parsedDuration = typeof task.durationMinutes === 'number'
    ? task.durationMinutes
    : Number.parseInt(String(task.durationMinutes ?? ''), 10);
  const durationMinutes = Number.isInteger(parsedDuration) && parsedDuration >= 5 && parsedDuration <= 720
    ? parsedDuration
    : null;

  const dueDate = String(task.dueDate || '').trim();
  const priority: TaskPriority = validPriorities.has(String(task.priority))
    ? (task.priority as TaskPriority)
    : 'Medium';
  const type: TaskType = knownTaskTypes.has(String(task.type))
    ? (task.type as TaskType)
    : 'assignment';
  const completed = Boolean(task.completed);

  return {
    id: String(task.id || '').trim(),
    title: String(task.title || '').trim(),
    subject: String(task.subject || '').trim(),
    subjectId: task.subjectId || null,
    dueDate: !dueDate || isValidLocalDate(dueDate) ? dueDate : '',
    description: String(task.description || '').trim().slice(0, 500),
    priority,
    type,
    durationMinutes,
    completed,
    completedAt: completed ? (task.completedAt || undefined) : undefined,
    createdAt: task.createdAt || new Date().toISOString(),
  };
}

function taskToRow(task: Task, userId: string, subjectId: string | null = null): TaskRow {
  return {
    user_id: userId,
    id: task.id,
    subject_id: subjectId,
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

function rowToTask(row: TaskRow): Task {
  return normalizeTask({
    id: row.id,
    title: row.title,
    subject: row.subject,
    subjectId: row.subject_id || null,
    dueDate: row.due_date,
    description: row.description,
    priority: row.priority as TaskPriority,
    type: row.type as TaskType,
    durationMinutes: row.duration_minutes,
    completed: row.completed,
    completedAt: row.completed_at || undefined,
    createdAt: row.created_at,
  });
}

async function resolveSubjectId(
  client: SupabaseClient,
  userId: string,
  subjectName: string,
): Promise<string | null> {
  const cleanName = subjectName.trim().slice(0, 80);
  if (!cleanName) return null;

  try {
    const existing = await withTimeout(
      client
        .from('subjects')
        .select('id')
        .eq('user_id', userId)
        .ilike('name', cleanName)
        .maybeSingle(),
    );
    if (!existing.error && existing.data?.id) return String(existing.data.id);

    const inserted = await withTimeout(
      client
        .from('subjects')
        .insert({ user_id: userId, name: cleanName })
        .select('id')
        .single(),
    );
    if (!inserted.error && inserted.data?.id) return String(inserted.data.id);

    const retry = await withTimeout(
      client
        .from('subjects')
        .select('id')
        .eq('user_id', userId)
        .ilike('name', cleanName)
        .maybeSingle(),
    );
    return !retry.error && retry.data?.id ? String(retry.data.id) : null;
  } catch {
    return null;
  }
}

export async function migrateLegacyTasks(userId: string): Promise<void> {
  const client = getSupabaseClient();
  const migrationKey = `studytrack.tasks.migrated.v1.${userId}`;
  const alreadyMigrated = await AsyncStorage.getItem(migrationKey);
  if (alreadyMigrated) return;

  const savedTasks = await AsyncStorage.getItem(TASKS_STORAGE_KEY);
  if (savedTasks) {
    const parsed: unknown = JSON.parse(savedTasks);
    if (!Array.isArray(parsed)) {
      throw new ServiceError('Saved local tasks are not in the expected format.');
    }

    const rows: TaskRow[] = [];
    for (let index = 0; index < parsed.length; index += 1) {
      const candidate = parsed[index] as Partial<TaskInput>;
      const normalized = normalizeTask({
        ...candidate,
        id: candidate.id || `${Date.now()}-${index}`,
        createdAt: candidate.createdAt || new Date().toISOString(),
      });
      if (!normalized.title || !normalized.subject) continue;
      const subjectId = await resolveSubjectId(client, userId, normalized.subject);
      rows.push(taskToRow(normalized, userId, subjectId));
    }

    if (rows.length) {
      const { error } = await withTimeout(
        client.from('tasks').upsert(rows, { onConflict: 'user_id,id' }),
      );
      if (error) throw error;
    }
  }

  await AsyncStorage.setItem(migrationKey, 'true');
  await AsyncStorage.removeItem(TASKS_STORAGE_KEY);
}

export async function fetchTasks(userId: string): Promise<Task[]> {
  try {
    const client = getSupabaseClient();
    await migrateLegacyTasks(userId);

    const { data, error } = await withTimeout(
      client
        .from('tasks')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
    );
    if (error) throw error;
    return ((data || []) as TaskRow[]).map(rowToTask);
  } catch (error) {
    throw new ServiceError(toFriendlyError(error, 'Could not load your tasks.'), {
      isAuthExpired: isAuthExpiredError(error),
    });
  }
}

export async function createTask(userId: string, taskInput: TaskInput): Promise<Task> {
  try {
    const client = getSupabaseClient();
    const task = normalizeTask({
      ...taskInput,
      id: taskInput.id || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      completed: false,
      completedAt: undefined,
    });

    if (!task.title || !task.subject) {
      throw new ServiceError('Please enter a task title and subject.');
    }

    const subjectId = await resolveSubjectId(client, userId, task.subject);
    const row = taskToRow(task, userId, subjectId);

    const { data, error } = await withTimeout(
      client.from('tasks').insert(row).select('*').single(),
    );
    if (error) throw error;
    return rowToTask(data as TaskRow);
  } catch (error) {
    throw new ServiceError(toFriendlyError(error, 'Could not save this task.'), {
      isAuthExpired: isAuthExpiredError(error),
    });
  }
}

export async function updateTaskRecord(userId: string, taskInput: Task): Promise<Task> {
  try {
    const client = getSupabaseClient();
    const task = normalizeTask(taskInput);
    if (!task.id) throw new ServiceError('Missing task ID.');
    if (!task.title || !task.subject) {
      throw new ServiceError('Please enter a task title and subject.');
    }

    const subjectId = await resolveSubjectId(client, userId, task.subject);
    const row = taskToRow(task, userId, subjectId);

    const { data, error } = await withTimeout(
      client
        .from('tasks')
        .update(row)
        .eq('user_id', userId)
        .eq('id', task.id)
        .select('*')
        .single(),
    );
    if (error) throw error;
    return rowToTask(data as TaskRow);
  } catch (error) {
    throw new ServiceError(toFriendlyError(error, 'Could not update this task.'), {
      isAuthExpired: isAuthExpiredError(error),
    });
  }
}

export async function deleteTaskRecord(userId: string, taskId: string): Promise<void> {
  try {
    const client = getSupabaseClient();
    const { error } = await withTimeout(
      client
        .from('tasks')
        .delete()
        .eq('user_id', userId)
        .eq('id', taskId),
    );
    if (error) throw error;
  } catch (error) {
    throw new ServiceError(toFriendlyError(error, 'Could not delete this task.'), {
      isAuthExpired: isAuthExpiredError(error),
    });
  }
}

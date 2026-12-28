import type { Task, TaskDateStatus } from '@/types/studytrack';

export function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isValidLocalDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(year, month - 1, day);
  return parsed.getFullYear() === year
    && parsed.getMonth() === month - 1
    && parsed.getDate() === day;
}

export function parseLocalDate(value: string, fallback: Date = new Date()): Date {
  if (!isValidLocalDate(value)) return new Date(fallback);
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(date: Date, count: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + count);
  return next;
}

export function startOfDay(date: Date = new Date()): Date {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  return start;
}

export function getWeekStart(date: Date): Date {
  const start = startOfDay(date);
  const daysSinceMonday = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - daysSinceMonday);
  return start;
}

export function formatShortDate(value: string): string {
  if (!value) return 'No due date';
  return parseLocalDate(value).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getTaskDateStatus(
  task: Pick<Task, 'completed' | 'dueDate'>,
  today: Date = startOfDay(),
): TaskDateStatus {
  if (task.completed || !task.dueDate) return 'other';
  const dueDate = parseLocalDate(task.dueDate);
  const difference = Math.round((startOfDay(dueDate).getTime() - today.getTime()) / 86400000);
  if (difference < 0) return 'overdue';
  if (difference === 0) return 'today';
  return 'upcoming';
}

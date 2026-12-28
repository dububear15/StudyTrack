import type {
  Task,
  TaskFieldErrors,
  TaskFormValues,
  TaskStatusFilter,
  TaskTypeFilter,
} from '@/types/studytrack';
import { getTaskDateStatus, isValidLocalDate, startOfDay } from './taskDates';

export function filterTasks(
  tasks: Task[],
  query: string,
  statusFilter: TaskStatusFilter,
  typeFilter: TaskTypeFilter,
  today: Date = startOfDay(),
): Task[] {
  const cleanQuery = query.trim().toLowerCase();

  return tasks
    .filter(task => {
      const matchesSearch = !cleanQuery || [task.title, task.subject, task.description]
        .some(value => value?.toLowerCase().includes(cleanQuery));

      const status = getTaskDateStatus(task, today);
      const matchesStatus = statusFilter === 'All'
        || (statusFilter === 'Completed'
          ? task.completed
          : !task.completed && status === statusFilter.toLowerCase());

      const matchesType = typeFilter === 'all' || task.type === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    })
    .sort((first, second) => {
      if (first.completed !== second.completed) return Number(first.completed) - Number(second.completed);
      return (first.dueDate || '9999-99-99').localeCompare(second.dueDate || '9999-99-99');
    });
}

export function validateTaskInput(values: TaskFormValues): TaskFieldErrors {
  const errors: TaskFieldErrors = {};
  const title = values.title.trim();
  const subject = values.subject.trim();
  const dueDate = values.dueDate.trim();
  const duration = values.durationMinutes.trim();
  const description = values.description;

  if (!title) {
    errors.title = 'Enter a task title.';
  } else if (title.length > 160) {
    errors.title = 'Keep the title under 160 characters.';
  }

  if (!subject) {
    errors.subject = 'Enter a subject or course.';
  } else if (subject.length > 80) {
    errors.subject = 'Keep the subject under 80 characters.';
  }

  if (dueDate && !isValidLocalDate(dueDate)) {
    errors.dueDate = 'Enter a valid date in YYYY-MM-DD format.';
  }

  if (duration) {
    const minutes = Number.parseInt(duration, 10);
    if (!/^\d+$/.test(duration) || minutes < 5 || minutes > 720) {
      errors.durationMinutes = 'Enter a time between 5 and 720 minutes.';
    }
  }

  if (description.length > 500) {
    errors.description = 'Description cannot exceed 500 characters.';
  }

  return errors;
}

export function findDuplicateTask(
  candidate: { id?: string; title: string; subject: string; dueDate: string },
  existingTasks: Task[],
): Task | null {
  const title = candidate.title.trim().toLowerCase();
  const subject = candidate.subject.trim().toLowerCase();
  const dueDate = candidate.dueDate.trim();

  if (!title || !subject) return null;

  return existingTasks.find(task => {
    if (task.completed) return false;
    if (candidate.id && task.id === candidate.id) return false;
    return task.title.trim().toLowerCase() === title
      && task.subject.trim().toLowerCase() === subject
      && task.dueDate.trim() === dueDate;
  }) || null;
}

export function isValidEmail(value: string): boolean {
  return /^\S+@\S+\.\S+$/.test(value.trim());
}

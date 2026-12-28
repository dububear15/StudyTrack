export function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDate(value, fallback = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return new Date(fallback);
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
    ? date
    : new Date(fallback);
}

export function addDays(date, count) {
  const next = new Date(date);
  next.setDate(next.getDate() + count);
  return next;
}

export function startOfDay(date = new Date()) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  return start;
}

export function getWeekStart(date) {
  const start = startOfDay(date);
  const daysSinceMonday = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - daysSinceMonday);
  return start;
}

export function formatShortDate(value) {
  if (!value) return 'No due date';
  return parseLocalDate(value).toLocaleDateString(undefined, {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

export function getTaskDateStatus(task, today = startOfDay()) {
  if (task.completed || !task.dueDate) return 'other';
  const dueDate = parseLocalDate(task.dueDate);
  const difference = Math.round((startOfDay(dueDate) - today) / 86400000);
  if (difference < 0) return 'overdue';
  if (difference === 0) return 'today';
  return 'upcoming';
}

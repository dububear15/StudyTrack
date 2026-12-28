export type TaskType = 'assignment' | 'quiz' | 'exam' | 'reading' | 'study';

export type TaskPriority = 'Urgent' | 'Medium' | 'No Rush';

export type TaskStatusFilter = 'All' | 'Today' | 'Upcoming' | 'Overdue' | 'Completed';

export type TaskTypeFilter = 'all' | TaskType;

export type TaskDateStatus = 'overdue' | 'today' | 'upcoming' | 'other';

export interface TaskTypeOption {
  value: TaskType;
  label: string;
  icon: 'file-document-outline' | 'help-circle-outline' | 'school-outline' | 'book-open-page-variant-outline' | 'brain';
}

export interface Task {
  id: string;
  title: string;
  subject: string;
  subjectId?: string | null;
  dueDate: string;
  description: string;
  priority: TaskPriority;
  type: TaskType;
  durationMinutes: number | null;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
}

export interface TaskInput {
  id?: string;
  title: string;
  subject: string;
  subjectId?: string | null;
  dueDate: string;
  description: string;
  priority: TaskPriority;
  type: TaskType;
  durationMinutes: number | null;
  completed?: boolean;
  completedAt?: string;
  createdAt?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
}

export interface AuthResult {
  ok: boolean;
  message?: string;
  profile?: UserProfile;
  needsConfirmation?: boolean;
  expired?: boolean;
}

export interface TaskFormValues {
  title: string;
  subject: string;
  dueDate: string;
  durationMinutes: string;
  description: string;
}

export interface TaskFieldErrors {
  title?: string;
  subject?: string;
  dueDate?: string;
  durationMinutes?: string;
  description?: string;
}

export interface AuthFieldErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  currentPassword?: string;
}

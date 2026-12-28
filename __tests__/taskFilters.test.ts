import type { Task } from '@/types/studytrack';
import { getTaskDateStatus, parseLocalDate } from '@/utils/taskDates';
import {
  filterTasks,
  findDuplicateTask,
  isValidEmail,
  validateTaskInput,
} from '@/utils/taskFilters';

const sampleToday = parseLocalDate('2026-12-10');

const sampleTasks: Task[] = [
  {
    id: '1',
    title: 'Database Normalization Quiz',
    subject: 'IT 311',
    dueDate: '2026-12-10',
    description: 'Review 1NF through 3NF',
    priority: 'Urgent',
    type: 'quiz',
    durationMinutes: 45,
    completed: false,
    createdAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: '2',
    title: 'React Native Lab Report',
    subject: 'IT 313',
    dueDate: '2026-12-08',
    description: 'Submit screenshots and link',
    priority: 'Medium',
    type: 'assignment',
    durationMinutes: 90,
    completed: false,
    createdAt: '2026-12-02T08:00:00.000Z',
  },
  {
    id: '3',
    title: 'Calculus Reading',
    subject: 'MATH 101',
    dueDate: '2026-12-15',
    description: 'Chapter 4 derivatives',
    priority: 'No Rush',
    type: 'reading',
    durationMinutes: 30,
    completed: true,
    completedAt: '2026-12-09T10:00:00.000Z',
    createdAt: '2026-12-03T08:00:00.000Z',
  },
];

describe('taskFilters and taskDates utilities', () => {
  it('filters tasks by case-insensitive search across title, subject, and description', () => {
    expect(filterTasks(sampleTasks, 'database', 'All', 'all', sampleToday).map(t => t.id)).toEqual(['1']);
    expect(filterTasks(sampleTasks, 'it 313', 'All', 'all', sampleToday).map(t => t.id)).toEqual(['2']);
    expect(filterTasks(sampleTasks, 'derivatives', 'All', 'all', sampleToday).map(t => t.id)).toEqual(['3']);
  });

  it('filters tasks by status and activity type', () => {
    expect(filterTasks(sampleTasks, '', 'Today', 'all', sampleToday).map(t => t.id)).toEqual(['1']);
    expect(filterTasks(sampleTasks, '', 'Overdue', 'all', sampleToday).map(t => t.id)).toEqual(['2']);
    expect(filterTasks(sampleTasks, '', 'Completed', 'all', sampleToday).map(t => t.id)).toEqual(['3']);
    expect(filterTasks(sampleTasks, '', 'All', 'quiz', sampleToday).map(t => t.id)).toEqual(['1']);
  });

  it('validates task form inputs and returns clear field-level errors', () => {
    const errors = validateTaskInput({
      title: '   ',
      subject: '',
      dueDate: '2026-02-30',
      durationMinutes: '2',
      description: 'x'.repeat(501),
    });

    expect(errors.title).toBeDefined();
    expect(errors.subject).toBeDefined();
    expect(errors.dueDate).toBeDefined();
    expect(errors.durationMinutes).toBeDefined();
    expect(errors.description).toBeDefined();

    const valid = validateTaskInput({
      title: 'Final Review',
      subject: 'IT 313',
      dueDate: '2026-12-19',
      durationMinutes: '60',
      description: 'Practice defense questions.',
    });
    expect(valid).toEqual({});
  });

  it('detects duplicate open tasks while ignoring completed or self tasks', () => {
    const match = findDuplicateTask(
      { title: 'database normalization quiz', subject: 'it 311', dueDate: '2026-12-10' },
      sampleTasks,
    );
    expect(match?.id).toBe('1');

    const editingSelf = findDuplicateTask(
      { id: '1', title: 'Database Normalization Quiz', subject: 'IT 311', dueDate: '2026-12-10' },
      sampleTasks,
    );
    expect(editingSelf).toBeNull();

    const completedMatch = findDuplicateTask(
      { title: 'Calculus Reading', subject: 'MATH 101', dueDate: '2026-12-15' },
      sampleTasks,
    );
    expect(completedMatch).toBeNull();
  });

  it('calculates date status and validates emails accurately', () => {
    expect(getTaskDateStatus(sampleTasks[0], sampleToday)).toBe('today');
    expect(getTaskDateStatus(sampleTasks[1], sampleToday)).toBe('overdue');
    expect(getTaskDateStatus(sampleTasks[2], sampleToday)).toBe('other');
    expect(isValidEmail('student@ustp.edu.ph')).toBe(true);
    expect(isValidEmail('not-an-email')).toBe(false);
  });
});

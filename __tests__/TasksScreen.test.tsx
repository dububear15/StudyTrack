import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import TasksScreen from '@/screens/TasksScreen';
import { TaskProvider } from '@/context/TaskContext';
import { useFilterStore } from '@/store/useFilterStore';
import { fetchTasks } from '@/services/tasksApi';
import type { Task } from '@/types/studytrack';

jest.mock('@expo/vector-icons', () => {
  const ReactActual = require('react');
  const { Text } = require('react-native');
  return {
    MaterialCommunityIcons: ({ name }: { name: string }) => ReactActual.createElement(Text, null, name),
  };
});

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    canGoBack: () => true,
  },
}));

const mockHandleSessionExpired = jest.fn();

jest.mock('@/context/AccountContext', () => ({
  useAccount: () => ({
    profile: { id: 'user-1', name: 'Student Demo', email: 'student@example.com' },
    signedIn: true,
    handleSessionExpired: mockHandleSessionExpired,
  }),
}));

jest.mock('@/services/tasksApi', () => ({
  fetchTasks: jest.fn(),
  createTask: jest.fn(),
  updateTaskRecord: jest.fn(),
  deleteTaskRecord: jest.fn(),
}));

const mockedFetchTasks = fetchTasks as jest.MockedFunction<typeof fetchTasks>;

const sampleTasks: Task[] = [
  {
    id: 't1',
    title: 'Prepare Final Defense Slides',
    subject: 'IT 313',
    dueDate: '2099-01-10',
    description: 'Walk through the rubric',
    priority: 'Urgent',
    type: 'assignment',
    durationMinutes: 120,
    completed: false,
    createdAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 't2',
    title: 'Read Chapter 5',
    subject: 'HIST 101',
    dueDate: '2099-01-12',
    description: 'Take short notes',
    priority: 'No Rush',
    type: 'reading',
    durationMinutes: 30,
    completed: false,
    createdAt: '2026-12-02T00:00:00.000Z',
  },
];

describe('<TasksScreen /> with mocked backend service', () => {
  beforeEach(() => {
    mockedFetchTasks.mockReset();
    useFilterStore.getState().resetFilters();
  });

  it('shows loaded tasks and filters them via the search box', async () => {
    mockedFetchTasks.mockResolvedValueOnce(sampleTasks);

    await render(
      <TaskProvider>
        <TasksScreen />
      </TaskProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Prepare Final Defense Slides')).toBeTruthy();
      expect(screen.getByText('Read Chapter 5')).toBeTruthy();
    });

    await fireEvent.changeText(screen.getByLabelText('Search tasks'), 'defense');

    await waitFor(() => {
      expect(screen.getByText('Prepare Final Defense Slides')).toBeTruthy();
      expect(screen.queryByText('Read Chapter 5')).toBeNull();
    });
  });

  it('shows an error view with Retry when loading fails and reloads on press', async () => {
    mockedFetchTasks
      .mockRejectedValueOnce(new Error('No internet connection. Check your Wi-Fi or mobile data and try again.'))
      .mockResolvedValueOnce(sampleTasks);

    await render(
      <TaskProvider>
        <TasksScreen />
      </TaskProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Could not load tasks')).toBeTruthy();
      expect(screen.getByText(/No internet connection/)).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('Retry'));

    await waitFor(() => {
      expect(mockedFetchTasks).toHaveBeenCalledTimes(2);
      expect(screen.getByText('Prepare Final Defense Slides')).toBeTruthy();
    });
  });
});

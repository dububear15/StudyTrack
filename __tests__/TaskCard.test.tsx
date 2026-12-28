import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import TaskCard from '@/components/TaskCard';
import type { Task } from '@/types/studytrack';

jest.mock('@expo/vector-icons', () => {
  const ReactActual = require('react');
  const { Text } = require('react-native');
  return {
    MaterialCommunityIcons: ({ name }: { name: string }) => ReactActual.createElement(Text, null, name),
  };
});

const baseTask: Task = {
  id: 'task-1',
  title: 'Study Data Structures',
  subject: 'IT 313',
  dueDate: '2099-01-15',
  description: 'Review linked lists and trees',
  priority: 'Urgent',
  type: 'study',
  durationMinutes: 60,
  completed: false,
  createdAt: '2026-12-01T00:00:00.000Z',
};

describe('<TaskCard />', () => {
  it('renders the task details clearly', async () => {
    await render(
      <TaskCard
        task={baseTask}
        onToggle={jest.fn()}
        onEdit={jest.fn()}
        onDelete={jest.fn()}
      />,
    );

    expect(screen.getByText('Study Data Structures')).toBeTruthy();
    expect(screen.getByText('IT 313')).toBeTruthy();
    expect(screen.getByText('Study session')).toBeTruthy();
    expect(screen.getByText('60 min')).toBeTruthy();
    expect(screen.getByText('URGENT')).toBeTruthy();
  });

  it('calls toggle, edit, delete, and remind callbacks with the task ID/data', async () => {
    const onToggle = jest.fn();
    const onEdit = jest.fn();
    const onDelete = jest.fn();
    const onRemind = jest.fn();

    await render(
      <TaskCard
        task={baseTask}
        hasReminder={false}
        onRemind={onRemind}
        onToggle={onToggle}
        onEdit={onEdit}
        onDelete={onDelete}
      />,
    );

    await fireEvent.press(screen.getByLabelText('Mark complete: Study Data Structures'));
    await fireEvent.press(screen.getByLabelText('Remind me about Study Data Structures'));
    await fireEvent.press(screen.getByLabelText('Edit Study Data Structures'));
    await fireEvent.press(screen.getByLabelText('Delete Study Data Structures'));

    expect(onToggle).toHaveBeenCalledWith('task-1');
    expect(onRemind).toHaveBeenCalledWith(baseTask);
    expect(onEdit).toHaveBeenCalledWith('task-1');
    expect(onDelete).toHaveBeenCalledWith('task-1');
  });
});

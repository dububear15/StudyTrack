import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import AddTaskScreen from '@/screens/AddTaskScreen';

export default function AddTaskRoute() {
  const params = useLocalSearchParams<{ taskId?: string; date?: string }>();
  const taskId = Array.isArray(params.taskId) ? params.taskId[0] : params.taskId;
  const initialDate = Array.isArray(params.date) ? params.date[0] : params.date;
  return (
    <AddTaskScreen
      key={`${taskId || 'new-task'}-${initialDate || ''}`}
      taskId={taskId}
      initialDate={initialDate}
    />
  );
}

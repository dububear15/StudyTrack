import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getTaskType } from '@/constants/taskTypes';
import { useTheme } from '@/context/ThemeContext';
import type { Task, TaskPriority } from '@/types/studytrack';
import { parseLocalDate, startOfDay } from '@/utils/taskDates';

function getDueLabel(task: Task): { label: string; overdue: boolean } {
  if (!task.dueDate) return { label: 'No due date', overdue: false };
  const due = parseLocalDate(task.dueDate);
  const today = startOfDay();
  const difference = Math.round((startOfDay(due).getTime() - today.getTime()) / 86400000);

  if (!task.completed && difference < 0) {
    return {
      label: `Overdue · ${due.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`,
      overdue: true,
    };
  }
  if (difference === 0) return { label: 'Due today', overdue: false };
  if (difference === 1) return { label: 'Due tomorrow', overdue: false };
  return {
    label: `Due ${due.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`,
    overdue: false,
  };
}

export interface TaskCardProps {
  task: Task;
  hasReminder?: boolean;
  onRemind?: (task: Task) => void;
  onToggle: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}

function TaskCard({
  task,
  hasReminder = false,
  onRemind,
  onToggle,
  onEdit,
  onDelete,
}: TaskCardProps) {
  const { palette } = useTheme();
  const priorityColors: Record<TaskPriority, string> = {
    Urgent: palette.red,
    Medium: palette.orange,
    'No Rush': palette.green,
  };
  const priorityColor = priorityColors[task.priority] || palette.muted;
  const dueLabel = getDueLabel(task);
  const taskType = getTaskType(task.type);

  return (
    <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      <View style={styles.topRow}>
        <Pressable
          onPress={() => onToggle(task.id)}
          style={({ pressed }) => [styles.checkArea, pressed && styles.pressed]}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: task.completed }}
          accessibilityLabel={`${task.completed ? 'Mark incomplete' : 'Mark complete'}: ${task.title}`}
        >
          <MaterialCommunityIcons
            name={task.completed ? 'checkbox-marked' : 'checkbox-blank-outline'}
            size={21}
            color={task.completed ? palette.green : palette.muted}
          />
        </Pressable>

        <View style={styles.main}>
          <Text style={[styles.title, { color: task.completed ? palette.muted : palette.text }, task.completed && styles.done]}>
            {task.title}
          </Text>

          <Text style={[styles.subject, { color: palette.muted }]}>{task.subject}</Text>

          <View style={styles.metaRow}>
            <View style={[styles.typeBadge, { backgroundColor: palette.lightBlue }]}>
              <MaterialCommunityIcons name={taskType.icon} size={12} color={palette.primary} />
              <Text style={[styles.typeText, { color: palette.primary }]}>{taskType.label}</Text>
            </View>
            {!!task.durationMinutes && (
              <Text style={[styles.duration, { color: palette.muted }]}>{task.durationMinutes} min</Text>
            )}
          </View>

          <View style={[styles.priority, { backgroundColor: `${priorityColor}20` }]}>
            <Text style={[styles.priorityText, { color: priorityColor }]}>
              {task.completed ? 'COMPLETED' : task.priority.toUpperCase()}
            </Text>
          </View>

          <View style={styles.dateRow}>
            <MaterialCommunityIcons
              name="calendar-month-outline"
              size={13}
              color={dueLabel.overdue ? palette.red : palette.muted}
            />
            <Text style={[styles.date, { color: dueLabel.overdue ? palette.red : palette.muted }, dueLabel.overdue && styles.overdue]}>
              {dueLabel.label}
            </Text>
          </View>
        </View>

        <View style={styles.actions}>
          {!!onRemind && !task.completed && (
            <Pressable
              onPress={() => onRemind(task)}
              hitSlop={8}
              style={({ pressed }) => [pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={hasReminder ? `Cancel reminder for ${task.title}` : `Remind me about ${task.title}`}
            >
              <MaterialCommunityIcons
                name={hasReminder ? 'bell-ring' : 'bell-outline'}
                size={18}
                color={hasReminder ? palette.primary : palette.muted}
              />
            </Pressable>
          )}

          <Pressable
            onPress={() => onEdit(task.id)}
            hitSlop={8}
            style={({ pressed }) => [pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={`Edit ${task.title}`}
          >
            <MaterialCommunityIcons
              name="pencil-outline"
              size={18}
              color={palette.muted}
            />
          </Pressable>

          <Pressable
            onPress={() => onDelete(task.id)}
            hitSlop={8}
            style={({ pressed }) => [pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={`Delete ${task.title}`}
          >
            <MaterialCommunityIcons
              name="delete-outline"
              size={18}
              color={palette.muted}
            />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export default React.memo(TaskCard);

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 11,
    marginBottom: 9,
    ...Platform.select({
      ios: {
        shadowColor: '#17233B',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
      },
      android: {
        elevation: 1,
      },
      default: {},
    }),
  },
  pressed: {
    opacity: 0.65,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  checkArea: {
    paddingTop: 2,
    paddingRight: 8,
  },
  main: {
    flex: 1,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
  },
  done: {
    textDecorationLine: 'line-through',
  },
  subject: {
    fontSize: 11,
    marginTop: 3,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  typeBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 10 },
  typeText: { fontSize: 9, fontWeight: '700' },
  duration: { fontSize: 9 },
  priority: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    marginTop: 6,
  },
  priorityText: {
    fontSize: 9,
    fontWeight: '800',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    gap: 4,
  },
  date: {
    fontSize: 10,
  },
  overdue: { fontWeight: '700' },
  actions: {
    flexDirection: 'row',
    gap: 12,
    paddingLeft: 8,
    paddingTop: 2,
  },
});

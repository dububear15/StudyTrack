
import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { getTaskType } from '../constants/taskTypes';
import colors from '../constants/colors';

const priorityColors = {
  Urgent: colors.red,
  Medium: colors.orange,
  'No Rush': colors.green,
};

function getDueLabel(task) {
  if (!task.dueDate) return { label: 'No due date', overdue: false };
  const [year, month, day] = task.dueDate.split('-').map(Number);
  const due = new Date(year, month - 1, day);
  if (due.getFullYear() !== year || due.getMonth() !== month - 1 || due.getDate() !== day) {
    return { label: task.dueDate, overdue: false };
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const difference = Math.round((due.getTime() - today.getTime()) / 86400000);
  if (!task.completed && difference < 0) {
    return { label: `Overdue · ${due.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`, overdue: true };
  }
  if (difference === 0) return { label: 'Due today', overdue: false };
  if (difference === 1) return { label: 'Due tomorrow', overdue: false };
  return { label: `Due ${due.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`, overdue: false };
}

export default function TaskCard({
  task,
  onToggle,
  onEdit,
  onDelete,
}) {
  const priorityColor = priorityColors[task.priority] || colors.muted;
  const dueLabel = getDueLabel(task);
  const taskType = getTaskType(task.type);

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <Pressable onPress={onToggle} style={styles.checkArea} accessibilityRole="checkbox" accessibilityState={{ checked: task.completed }} accessibilityLabel={`${task.completed ? 'Mark incomplete' : 'Mark complete'}: ${task.title}`}>
          <MaterialCommunityIcons
            name={task.completed ? 'checkbox-marked' : 'checkbox-blank-outline'}
            size={21}
            color={task.completed ? colors.green : colors.muted}
          />
        </Pressable>

        <View style={styles.main}>
          <Text style={[styles.title, task.completed && styles.done]}>
            {task.title}
          </Text>

          <Text style={styles.subject}>{task.subject}</Text>

          <View style={styles.metaRow}>
            <View style={styles.typeBadge}>
              <MaterialCommunityIcons name={taskType.icon} size={12} color={colors.primary} />
              <Text style={styles.typeText}>{taskType.label}</Text>
            </View>
            {!!task.durationMinutes && <Text style={styles.duration}>{task.durationMinutes} min</Text>}
          </View>

          <View style={[styles.priority, { backgroundColor: priorityColor + '20' }]}>
            <Text style={[styles.priorityText, { color: priorityColor }]}>
              {task.completed ? 'COMPLETED' : task.priority.toUpperCase()}
            </Text>
          </View>

          <View style={styles.dateRow}>
            <MaterialCommunityIcons
              name="calendar-month-outline"
              size={13}
              color={colors.muted}
            />
            <Text style={[styles.date, dueLabel.overdue && styles.overdue]}>
              {dueLabel.label}
            </Text>
          </View>
        </View>

        <View style={styles.actions}>
          <Pressable onPress={onEdit} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Edit ${task.title}`}>
            <MaterialCommunityIcons
              name="pencil-outline"
              size={18}
              color={colors.muted}
            />
          </Pressable>

          <Pressable onPress={onDelete} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Delete ${task.title}`}>
            <MaterialCommunityIcons
              name="delete-outline"
              size={18}
              color={colors.muted}
            />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 11,
    marginBottom: 9,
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
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  done: {
    textDecorationLine: 'line-through',
    color: colors.muted,
  },
  subject: {
    color: colors.muted,
    fontSize: 11,
    marginTop: 3,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  typeBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.lightBlue, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 10 },
  typeText: { color: colors.primary, fontSize: 9, fontWeight: '700' },
  duration: { color: colors.muted, fontSize: 9 },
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
    color: colors.muted,
    fontSize: 10,
  },
  overdue: { color: colors.red, fontWeight: '700' },
  actions: {
    flexDirection: 'row',
    gap: 12,
    paddingLeft: 8,
    paddingTop: 2,
  },
});

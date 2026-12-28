import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import ScreenContainer from '../components/ScreenContainer';
import TaskCard from '../components/TaskCard';
import { useTasks } from '../context/TaskContext';
import { addDays, formatLocalDate, getWeekStart } from '../utils/taskDates';
import colors from '../constants/colors';

export default function CalendarScreen() {
  const { tasks, toggleTask, deleteTask } = useTasks();
  const [selectedKey, setSelectedKey] = useState(() => formatLocalDate(new Date()));
  const selectedDate = useMemo(() => {
    const [year, month, day] = selectedKey.split('-').map(Number);
    return new Date(year, month - 1, day);
  }, [selectedKey]);
  const weekStart = getWeekStart(selectedDate);
  const weekDays = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  const selectedTasks = tasks
    .filter(task => task.dueDate === selectedKey)
    .sort((first, second) => Number(first.completed) - Number(second.completed));
  const backlog = tasks.filter(task => !task.completed && !task.dueDate);
  const todayKey = formatLocalDate(new Date());

  const weekLabel = `${weekStart.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – ${addDays(weekStart, 6).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`;

  function moveWeek(offset) {
    setSelectedKey(formatLocalDate(addDays(selectedDate, offset * 7)));
  }

  function confirmDelete(id) {
    Alert.alert('Delete task', 'Are you sure you want to delete this task?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteTask(id) },
    ]);
  }

  function renderTask(task) {
    return (
      <TaskCard
        key={task.id}
        task={task}
        onToggle={() => toggleTask(task.id)}
        onEdit={() => router.push({ pathname: '/add-task', params: { taskId: task.id } })}
        onDelete={() => confirmDelete(task.id)}
      />
    );
  }

  return (
    <ScreenContainer style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.topLine}>
          <Pressable onPress={() => router.back()} style={styles.back} accessibilityRole="button" accessibilityLabel="Back to home">
            <MaterialCommunityIcons name="arrow-left" size={22} color={colors.text} />
          </Pressable>
          <Text style={styles.heading}>Weekly Planner</Text>
          <Pressable onPress={() => setSelectedKey(todayKey)} style={styles.todayButton} accessibilityRole="button">
            <Text style={styles.todayText}>Today</Text>
          </Pressable>
        </View>

        <View style={styles.weekHeader}>
          <Pressable onPress={() => moveWeek(-1)} style={styles.weekArrow} accessibilityRole="button" accessibilityLabel="Previous week">
            <MaterialCommunityIcons name="chevron-left" size={23} color={colors.text} />
          </Pressable>
          <Text style={styles.weekLabel}>{weekLabel}</Text>
          <Pressable onPress={() => moveWeek(1)} style={styles.weekArrow} accessibilityRole="button" accessibilityLabel="Next week">
            <MaterialCommunityIcons name="chevron-right" size={23} color={colors.text} />
          </Pressable>
        </View>

        <View style={styles.dayStrip}>
          {weekDays.map(date => {
            const key = formatLocalDate(date);
            const count = tasks.filter(task => task.dueDate === key && !task.completed).length;
            const isSelected = key === selectedKey;
            return (
              <Pressable key={key} onPress={() => setSelectedKey(key)} style={[styles.day, isSelected && styles.selectedDay]} accessibilityRole="button" accessibilityState={{ selected: isSelected }} accessibilityLabel={`${date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}, ${count} open tasks`}>
                <Text style={[styles.weekday, isSelected && styles.selectedText]}>{date.toLocaleDateString(undefined, { weekday: 'short' })}</Text>
                <Text style={[styles.dayNumber, isSelected && styles.selectedText]}>{date.getDate()}</Text>
                <View style={[styles.dayDot, count > 0 && styles.activeDot, isSelected && styles.selectedDot]} />
              </Pressable>
            );
          })}
        </View>

        <View style={styles.agendaHeader}>
          <View>
            <Text style={styles.agendaTitle}>{selectedDate.toLocaleDateString(undefined, { weekday: 'long' })}</Text>
            <Text style={styles.agendaSubtitle}>{selectedDate.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })} · {selectedTasks.length} {selectedTasks.length === 1 ? 'task' : 'tasks'}</Text>
          </View>
          <Pressable onPress={() => router.push({ pathname: '/add-task', params: { date: selectedKey } })} style={styles.addButton} accessibilityRole="button">
            <MaterialCommunityIcons name="plus" size={18} color="#FFFFFF" />
            <Text style={styles.addText}>Add</Text>
          </Pressable>
        </View>

        {selectedTasks.length ? selectedTasks.map(renderTask) : (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="calendar-check-outline" size={29} color={colors.primary} />
            <Text style={styles.emptyTitle}>Nothing scheduled</Text>
            <Text style={styles.emptyText}>Add a class task or study session for this day.</Text>
            <Pressable onPress={() => router.push({ pathname: '/add-task', params: { date: selectedKey } })} style={styles.emptyButton} accessibilityRole="button">
              <Text style={styles.emptyButtonText}>Plan this day</Text>
            </Pressable>
          </View>
        )}

        {!!backlog.length && <>
          <Text style={styles.backlogHeading}>Needs a due date</Text>
          {backlog.slice(0, 3).map(renderTask)}
        </>}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { paddingTop: 17 },
  topLine: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  back: { width: 30, height: 36, justifyContent: 'center' },
  heading: { color: colors.text, fontSize: 21, fontWeight: '900', flex: 1 },
  todayButton: { backgroundColor: colors.lightBlue, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16 },
  todayText: { color: colors.primary, fontSize: 10, fontWeight: '800' },
  weekHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 17, marginBottom: 9 },
  weekArrow: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  weekLabel: { color: colors.text, fontSize: 13, fontWeight: '800' },
  dayStrip: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.border, borderRadius: 13, padding: 7 },
  day: { flex: 1, minHeight: 63, alignItems: 'center', justifyContent: 'center', borderRadius: 10, gap: 3 },
  selectedDay: { backgroundColor: colors.primary },
  weekday: { color: colors.muted, fontSize: 8, fontWeight: '700' },
  dayNumber: { color: colors.text, fontSize: 14, fontWeight: '800' },
  selectedText: { color: '#FFFFFF' },
  dayDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: 'transparent' },
  activeDot: { backgroundColor: colors.primary },
  selectedDot: { backgroundColor: '#FFFFFF' },
  agendaHeader: { flexDirection: 'row', alignItems: 'center', marginTop: 19, marginBottom: 10 },
  agendaTitle: { color: colors.text, fontSize: 16, fontWeight: '900' },
  agendaSubtitle: { color: colors.muted, fontSize: 10, marginTop: 3 },
  addButton: { flexDirection: 'row', alignItems: 'center', gap: 3, marginLeft: 'auto', backgroundColor: colors.primary, borderRadius: 17, paddingHorizontal: 11, paddingVertical: 7 },
  addText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  emptyState: { alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 20 },
  emptyTitle: { color: colors.text, fontSize: 13, fontWeight: '800', marginTop: 8 },
  emptyText: { color: colors.muted, fontSize: 10, textAlign: 'center', lineHeight: 15, marginTop: 4 },
  emptyButton: { marginTop: 12, backgroundColor: colors.lightBlue, borderRadius: 18, paddingHorizontal: 13, paddingVertical: 8 },
  emptyButtonText: { color: colors.primary, fontSize: 10, fontWeight: '800' },
  backlogHeading: { color: colors.text, fontSize: 13, fontWeight: '800', marginTop: 18, marginBottom: 8 },
});

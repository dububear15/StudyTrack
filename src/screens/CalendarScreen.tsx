import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import ScreenContainer from '@/components/ScreenContainer';
import StatusView from '@/components/StatusView';
import TaskCard from '@/components/TaskCard';
import { useTasks } from '@/context/TaskContext';
import { useTheme } from '@/context/ThemeContext';
import { useTaskReminder } from '@/hooks/useTaskReminder';
import { confirmAction } from '@/utils/alerts';
import { addDays, formatLocalDate, getWeekStart } from '@/utils/taskDates';
import colors from '@/constants/colors';

export default function CalendarScreen() {
  const {
    tasks,
    loading,
    refreshing,
    error,
    refreshTasks,
    toggleTask,
    deleteTask,
  } = useTasks();
  const { reminders, toggleReminder } = useTaskReminder();
  const { palette } = useTheme();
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

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  }

  function moveWeek(offset: number) {
    setSelectedKey(formatLocalDate(addDays(selectedDate, offset * 7)));
  }

  const confirmDelete = useCallback((id: string) => {
    confirmAction({
      title: 'Delete task',
      message: 'Are you sure you want to delete this task?',
      confirmLabel: 'Delete',
      destructive: true,
      onConfirm: () => { void deleteTask(id); },
    });
  }, [deleteTask]);

  const handleToggle = useCallback((id: string) => {
    void toggleTask(id);
  }, [toggleTask]);

  const handleEdit = useCallback((id: string) => {
    router.push({ pathname: '/add-task', params: { taskId: id } });
  }, []);

  const handleRemind = useCallback((task: { id: string; title: string; subject: string }) => {
    void toggleReminder(task);
  }, [toggleReminder]);

  const header = (
    <View>
      <View style={styles.topLine}>
        <Pressable onPress={goBack} style={styles.back} accessibilityRole="button" accessibilityLabel="Back to home">
          <MaterialCommunityIcons name="arrow-left" size={22} color={palette.text} />
        </Pressable>
        <Text style={[styles.heading, { color: palette.text }]}>Weekly Planner</Text>
        <Pressable onPress={() => setSelectedKey(todayKey)} style={[styles.todayButton, { backgroundColor: palette.lightBlue }]} accessibilityRole="button">
          <Text style={[styles.todayText, { color: palette.primary }]}>Today</Text>
        </Pressable>
      </View>

      <View style={styles.weekHeader}>
        <Pressable onPress={() => moveWeek(-1)} style={[styles.weekArrow, { backgroundColor: palette.surface, borderColor: palette.border }]} accessibilityRole="button" accessibilityLabel="Previous week">
          <MaterialCommunityIcons name="chevron-left" size={23} color={palette.text} />
        </Pressable>
        <Text style={[styles.weekLabel, { color: palette.text }]}>{weekLabel}</Text>
        <Pressable onPress={() => moveWeek(1)} style={[styles.weekArrow, { backgroundColor: palette.surface, borderColor: palette.border }]} accessibilityRole="button" accessibilityLabel="Next week">
          <MaterialCommunityIcons name="chevron-right" size={23} color={palette.text} />
        </Pressable>
      </View>

      <View style={[styles.dayStrip, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        {weekDays.map(date => {
          const key = formatLocalDate(date);
          const count = tasks.filter(task => task.dueDate === key && !task.completed).length;
          const isSelected = key === selectedKey;
          return (
            <Pressable
              key={key}
              onPress={() => setSelectedKey(key)}
              style={[styles.day, isSelected && { backgroundColor: palette.primary }]}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`${date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}, ${count} open tasks`}
            >
              <Text style={[styles.weekday, { color: isSelected ? '#FFFFFF' : palette.muted }]}>
                {date.toLocaleDateString(undefined, { weekday: 'short' })}
              </Text>
              <Text style={[styles.dayNumber, { color: isSelected ? '#FFFFFF' : palette.text }]}>{date.getDate()}</Text>
              <View style={[styles.dayDot, count > 0 && { backgroundColor: isSelected ? '#FFFFFF' : palette.primary }]} />
            </Pressable>
          );
        })}
      </View>

      <View style={styles.agendaHeader}>
        <View>
          <Text style={[styles.agendaTitle, { color: palette.text }]}>{selectedDate.toLocaleDateString(undefined, { weekday: 'long' })}</Text>
          <Text style={[styles.agendaSubtitle, { color: palette.muted }]}>
            {selectedDate.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })} · {selectedTasks.length} {selectedTasks.length === 1 ? 'task' : 'tasks'}
          </Text>
        </View>
        <Pressable onPress={() => router.push({ pathname: '/add-task', params: { date: selectedKey } })} style={[styles.addButton, { backgroundColor: palette.primary }]} accessibilityRole="button">
          <MaterialCommunityIcons name="plus" size={18} color="#FFFFFF" />
          <Text style={styles.addText}>Add</Text>
        </Pressable>
      </View>

      {!!error && !loading && selectedTasks.length > 0 && (
        <StatusView
          mode="error"
          compact
          title="Could not refresh planner"
          message={error}
          actionLabel="Retry"
          onAction={() => { void refreshTasks(); }}
        />
      )}
    </View>
  );

  let emptyContent: React.ReactElement;
  if (loading) {
    emptyContent = (
      <StatusView
        mode="loading"
        title="Loading planner…"
        message="Fetching your scheduled tasks."
      />
    );
  } else if (error) {
    emptyContent = (
      <StatusView
        mode="error"
        title="Could not load planner"
        message={error}
        actionLabel="Retry"
        onAction={() => { void refreshTasks(); }}
      />
    );
  } else {
    emptyContent = (
      <StatusView
        mode="empty"
        icon="calendar-check-outline"
        title="Nothing scheduled"
        message="Add a class task or study session for this day."
        actionLabel="Plan this day"
        onAction={() => router.push({ pathname: '/add-task', params: { date: selectedKey } })}
      />
    );
  }

  const footer = !loading && backlog.length > 0 ? (
    <View>
      <Text style={[styles.backlogHeading, { color: palette.text }]}>Needs a due date</Text>
      {backlog.slice(0, 3).map(task => (
        <TaskCard
          key={task.id}
          task={task}
          hasReminder={Boolean(reminders[task.id])}
          onRemind={handleRemind}
          onToggle={handleToggle}
          onEdit={handleEdit}
          onDelete={confirmDelete}
        />
      ))}
    </View>
  ) : undefined;

  return (
    <ScreenContainer style={styles.container}>
      <FlatList
        data={loading ? [] : selectedTasks}
        keyExtractor={item => item.id}
        ListHeaderComponent={header}
        ListEmptyComponent={emptyContent}
        ListFooterComponent={footer}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        refreshControl={(
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { void refreshTasks(); }}
            colors={[palette.primary]}
            tintColor={palette.primary}
          />
        )}
        renderItem={({ item }) => (
          <TaskCard
            task={item}
            hasReminder={Boolean(reminders[item.id])}
            onRemind={handleRemind}
            onToggle={handleToggle}
            onEdit={handleEdit}
            onDelete={confirmDelete}
          />
        )}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { paddingTop: 17 },
  listContent: { paddingBottom: 16 },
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
  backlogHeading: { color: colors.text, fontSize: 13, fontWeight: '800', marginTop: 18, marginBottom: 8 },
});

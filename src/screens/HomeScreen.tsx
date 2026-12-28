import React, { useCallback } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import ScreenContainer from '@/components/ScreenContainer';
import StatusView from '@/components/StatusView';
import TaskCard from '@/components/TaskCard';
import { useTasks } from '@/context/TaskContext';
import { useAccount } from '@/context/AccountContext';
import { useTheme } from '@/context/ThemeContext';
import { useTaskReminder } from '@/hooks/useTaskReminder';
import { confirmAction } from '@/utils/alerts';
import { formatLocalDate, getTaskDateStatus, parseLocalDate, startOfDay } from '@/utils/taskDates';
import colors from '@/constants/colors';

export default function HomeScreen() {
  const {
    tasks,
    loading,
    refreshing,
    error,
    refreshTasks,
    toggleTask,
    deleteTask,
  } = useTasks();
  const { profile } = useAccount();
  const { palette } = useTheme();
  const { reminders, toggleReminder } = useTaskReminder();

  const openTasks = tasks.filter(task => !task.completed);
  const todayDate = startOfDay();
  const today = formatLocalDate(todayDate);
  const dueToday = openTasks.filter(task => task.dueDate === today).length;
  const overdue = openTasks.filter(task => getTaskDateStatus(task, todayDate) === 'overdue').length;
  const thisWeek = openTasks.filter(task => {
    if (!task.dueDate || getTaskDateStatus(task, todayDate) !== 'upcoming') return false;
    const daysAway = Math.round((parseLocalDate(task.dueDate).getTime() - todayDate.getTime()) / 86400000);
    return daysAway <= 6;
  }).length;

  const priorityTasks = openTasks
    .slice()
    .sort((first, second) => (first.dueDate || '9999-99-99').localeCompare(second.dueDate || '9999-99-99'))
    .slice(0, 4);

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
      <Text style={[styles.date, { color: palette.muted }]}>
        {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).toUpperCase()}
      </Text>

      <Text style={[styles.greeting, { color: palette.text }]}>Hello, {profile?.name?.split(' ')[0] || 'Student'}</Text>
      <Text style={[styles.subtitle, { color: palette.muted }]}>Let’s get things done.</Text>

      <View style={[styles.summary, { backgroundColor: palette.primary }]}>
        <View style={styles.summaryTop}>
          <MaterialCommunityIcons
            name="book-open-page-variant"
            size={25}
            color="#FFFFFF"
          />

          <View>
            <Text style={styles.summaryLabel}>Due today</Text>
            <Text style={styles.summaryNumber}>
              {dueToday} {dueToday === 1 ? 'task' : 'tasks'}
            </Text>
          </View>
        </View>

        <Text style={styles.summaryNote}>
          {dueToday ? 'Start with these and keep your day on track.' : 'No deadlines today. Use the time to get ahead.'}
        </Text>
      </View>

      <View style={styles.statsRow}>
        <View style={[styles.statCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.statValue, { color: palette.text }]}>{overdue}</Text>
          <Text style={[styles.statLabel, { color: palette.muted }]}>Overdue</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.statValue, { color: palette.text }]}>{thisWeek}</Text>
          <Text style={[styles.statLabel, { color: palette.muted }]}>This week</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.statValue, { color: palette.text }]}>{openTasks.length}</Text>
          <Text style={[styles.statLabel, { color: palette.muted }]}>Open tasks</Text>
        </View>
      </View>

      <Pressable onPress={() => router.push('/calendar')} style={[styles.plannerLink, { backgroundColor: palette.lightBlue }]} accessibilityRole="button">
        <View style={[styles.plannerIcon, { backgroundColor: palette.surface }]}>
          <MaterialCommunityIcons name="calendar-week-outline" size={18} color={palette.primary} />
        </View>
        <View style={styles.plannerCopy}>
          <Text style={[styles.plannerTitle, { color: palette.text }]}>Open weekly planner</Text>
          <Text style={[styles.plannerSubtitle, { color: palette.muted }]}>See deadlines day by day</Text>
        </View>
        <MaterialCommunityIcons name="chevron-right" size={20} color={palette.muted} />
      </Pressable>

      <View style={styles.sectionRow}>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>Next up</Text>

        <Pressable onPress={() => router.push('/(tabs)/tasks')}>
          <Text style={[styles.seeAll, { color: palette.primary }]}>See all</Text>
        </Pressable>
      </View>

      {!!error && !loading && priorityTasks.length > 0 && (
        <StatusView
          mode="error"
          compact
          title="Could not refresh tasks"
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
        title="Loading your tasks…"
        message="Syncing your study list from the cloud."
      />
    );
  } else if (error) {
    emptyContent = (
      <StatusView
        mode="error"
        title="Could not load tasks"
        message={error}
        actionLabel="Retry"
        onAction={() => { void refreshTasks(); }}
      />
    );
  } else {
    emptyContent = (
      <StatusView
        mode="empty"
        icon={tasks.length === 0 ? 'notebook-outline' : 'check-circle-outline'}
        title={tasks.length === 0 ? 'No study tasks yet' : 'All caught up'}
        message={tasks.length === 0
          ? 'Add an assignment, quiz, exam, or study session to start planning.'
          : 'You have no open tasks right now. Great work!'}
        actionLabel={tasks.length === 0 ? 'Add a task' : undefined}
        onAction={tasks.length === 0 ? () => router.push('/add-task') : undefined}
      />
    );
  }

  return (
    <ScreenContainer style={styles.container}>
      <FlatList
        data={loading ? [] : priorityTasks}
        keyExtractor={item => item.id}
        ListHeaderComponent={header}
        ListEmptyComponent={emptyContent}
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
  container: {
    paddingTop: 13,
  },
  listContent: {
    paddingBottom: 16,
  },
  date: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: '600',
  },
  greeting: {
    color: colors.text,
    fontSize: 23,
    fontWeight: '900',
    marginTop: 2,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 11,
  },
  summary: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    padding: 14,
    marginTop: 13,
    marginBottom: 17,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  summaryLabel: {
    color: '#FFFFFF',
    fontSize: 10,
  },
  summaryNumber: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
  },
  summaryNote: {
    color: '#EAF0FF',
    fontSize: 9,
    marginTop: 9,
  },
  statsRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  statCard: { flex: 1, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 9 },
  statValue: { color: colors.text, fontSize: 18, fontWeight: '900' },
  statLabel: { color: colors.muted, fontSize: 9, marginTop: 3 },
  plannerLink: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.lightBlue, borderRadius: 10, padding: 11, marginBottom: 18 },
  plannerIcon: { width: 32, height: 32, borderRadius: 9, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  plannerCopy: { flex: 1 },
  plannerTitle: { color: colors.text, fontSize: 11, fontWeight: '800' },
  plannerSubtitle: { color: colors.muted, fontSize: 9, marginTop: 2 },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 9,
  },
  sectionTitle: {
    color: colors.text,
    fontWeight: '800',
    fontSize: 14,
  },
  seeAll: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '700',
  },
});

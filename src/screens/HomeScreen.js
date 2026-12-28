
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import ScreenContainer from '../components/ScreenContainer';
import TaskCard from '../components/TaskCard';
import { useTasks } from '../context/TaskContext';
import { useAccount } from '../context/AccountContext';
import { getTaskDateStatus, parseLocalDate, formatLocalDate } from '../utils/taskDates';
import colors from '../constants/colors';

export default function HomeScreen() {
  const { tasks, toggleTask, deleteTask } = useTasks();
  const { profile } = useAccount();

  const openTasks = tasks.filter(task => !task.completed);
  const today = formatLocalDate(new Date());
  const dueToday = openTasks.filter(task => task.dueDate === today).length;
  const overdue = openTasks.filter(task => getTaskDateStatus(task) === 'overdue').length;
  const thisWeek = openTasks.filter(task => {
    if (!task.dueDate || getTaskDateStatus(task) !== 'upcoming') return false;
    const daysAway = Math.round((parseLocalDate(task.dueDate) - new Date(new Date().setHours(0, 0, 0, 0))) / 86400000);
    return daysAway <= 6;
  }).length;

  const priorityTasks = tasks
    .filter(task => !task.completed)
    .sort((first, second) => (first.dueDate || '9999-99-99').localeCompare(second.dueDate || '9999-99-99'))
    .slice(0, 4);

  return (
    <ScreenContainer style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <Text style={styles.date}>{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).toUpperCase()}</Text>

        <Text style={styles.greeting}>Hello, {profile?.name?.split(' ')[0] || 'Student'}</Text>
        <Text style={styles.subtitle}>Let’s get things done.</Text>

        <View style={styles.summary}>
          <View style={styles.summaryTop}>
            <MaterialCommunityIcons
              name="book-open-page-variant"
              size={25}
              color="#FFFFFF"
            />

            <View>
              <Text style={styles.summaryLabel}>
                Due today
              </Text>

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
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{overdue}</Text>
            <Text style={styles.statLabel}>Overdue</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{thisWeek}</Text>
            <Text style={styles.statLabel}>This week</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{openTasks.length}</Text>
            <Text style={styles.statLabel}>Open tasks</Text>
          </View>
        </View>

        <Pressable onPress={() => router.push('/calendar')} style={styles.plannerLink} accessibilityRole="button">
          <View style={styles.plannerIcon}><MaterialCommunityIcons name="calendar-week-outline" size={18} color={colors.primary} /></View>
          <View style={styles.plannerCopy}><Text style={styles.plannerTitle}>Open weekly planner</Text><Text style={styles.plannerSubtitle}>See deadlines day by day</Text></View>
          <MaterialCommunityIcons name="chevron-right" size={20} color={colors.muted} />
        </Pressable>

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Next up</Text>

          <Pressable onPress={() => router.push('/(tabs)/tasks')}>
            <Text style={styles.seeAll}>See all</Text>
          </Pressable>
        </View>

        {priorityTasks.length === 0 ? (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name={tasks.length === 0 ? 'notebook-outline' : 'check-circle-outline'} size={29} color={colors.primary} />
            <Text style={styles.empty}>{tasks.length === 0 ? 'Add an assignment, quiz, exam, or study session to start planning.' : 'You’re all caught up. Great work!'}</Text>
            {tasks.length === 0 && <Pressable accessibilityRole="button" onPress={() => router.push('/add-task')} style={styles.addFirstButton}><Text style={styles.addFirstText}>Add a task</Text></Pressable>}
          </View>
        ) : (
          priorityTasks.map(task => (
            <TaskCard
              key={task.id}
              task={task}
              onToggle={() => toggleTask(task.id)}
              onEdit={() =>
                router.push({ pathname: '/add-task', params: { taskId: task.id } })
              }
              onDelete={() => deleteTask(task.id)}
            />
          ))
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 13,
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
  empty: {
    color: colors.muted,
    fontSize: 12,
    padding: 20,
    textAlign: 'center',
  },
  emptyState: { alignItems: 'center', paddingHorizontal: 16, paddingVertical: 18, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: '#FFFFFF' },
  addFirstButton: { marginTop: 10, backgroundColor: colors.primary, borderRadius: 18, paddingHorizontal: 15, paddingVertical: 8 },
  addFirstText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
});

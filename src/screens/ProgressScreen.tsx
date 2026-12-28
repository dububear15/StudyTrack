import React, { useMemo } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import ScreenContainer from '@/components/ScreenContainer';
import StatusView from '@/components/StatusView';
import { useTasks } from '@/context/TaskContext';
import { useTheme } from '@/context/ThemeContext';
import { formatLocalDate, getTaskDateStatus } from '@/utils/taskDates';
import colors from '@/constants/colors';

interface SubjectProgress {
  name: string;
  total: number;
  completed: number;
}

export default function ProgressScreen() {
  const { tasks, loading, refreshing, error, refreshTasks } = useTasks();
  const { palette } = useTheme();

  const completedTasks = useMemo(() => tasks.filter(task => task.completed), [tasks]);
  const openTasks = useMemo(() => tasks.filter(task => !task.completed), [tasks]);
  const overdue = openTasks.filter(task => getTaskDateStatus(task) === 'overdue').length;
  const completed = completedTasks.length;
  const percent = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;

  const datedCompleted = completedTasks.filter(task => {
    if (!task.dueDate || !task.completedAt) return false;
    return !Number.isNaN(new Date(task.completedAt).getTime());
  });
  const onTimeCount = datedCompleted.filter(task => {
    if (!task.completedAt) return false;
    return formatLocalDate(new Date(task.completedAt)) <= task.dueDate;
  }).length;
  const onTimePercent = datedCompleted.length ? Math.round((onTimeCount / datedCompleted.length) * 100) : null;

  const bars = useMemo(() => Array.from({ length: 7 }, (_, offset) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - offset));
    const key = formatLocalDate(date);
    return {
      key,
      label: date.toLocaleDateString(undefined, { weekday: 'short' }),
      value: completedTasks.filter(task => task.completedAt && formatLocalDate(new Date(task.completedAt)) === key).length,
    };
  }), [completedTasks]);
  const max = Math.max(1, ...bars.map(item => item.value));

  const subjects = useMemo(() => {
    const grouped = new Map<string, SubjectProgress>();
    tasks.forEach(task => {
      const name = task.subject?.trim() || 'Other';
      const row = grouped.get(name) || { name, total: 0, completed: 0 };
      row.total += 1;
      if (task.completed) row.completed += 1;
      grouped.set(name, row);
    });
    return [...grouped.values()].sort((first, second) => second.total - first.total || first.name.localeCompare(second.name));
  }, [tasks]);

  return (
    <ScreenContainer style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={(
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { void refreshTasks(); }}
            colors={[palette.primary]}
            tintColor={palette.primary}
          />
        )}
      >
        <Text style={[styles.heading, { color: palette.text }]}>Progress</Text>
        <Text style={[styles.subtitle, { color: palette.muted }]}>A clear view of the work you have completed.</Text>

        {loading ? (
          <View style={styles.stateWrap}>
            <StatusView
              mode="loading"
              title="Loading progress…"
              message="Calculating your study stats from the cloud."
            />
          </View>
        ) : error && tasks.length === 0 ? (
          <View style={styles.stateWrap}>
            <StatusView
              mode="error"
              title="Could not load progress"
              message={error}
              actionLabel="Retry"
              onAction={() => { void refreshTasks(); }}
            />
          </View>
        ) : (
          <>
            {!!error && (
              <StatusView
                mode="error"
                compact
                title="Could not refresh progress"
                message={error}
                actionLabel="Retry"
                onAction={() => { void refreshTasks(); }}
              />
            )}

            <View style={[styles.overview, { backgroundColor: palette.surface, borderColor: palette.border }]}>
              <View style={[styles.circle, { borderColor: palette.chip }, tasks.length > 0 && { borderTopColor: palette.primary, borderRightColor: palette.primary }]}>
                <Text style={[styles.percent, { color: palette.text }]}>{percent}%</Text>
                <Text style={[styles.completedLabel, { color: palette.muted }]}>completed</Text>
              </View>
              <View style={styles.overviewCopy}>
                <Text style={[styles.overviewTitle, { color: palette.text }]}>{completed} of {tasks.length} tasks</Text>
                <Text style={[styles.overviewText, { color: palette.muted }]}>
                  {tasks.length === 0
                    ? 'Add tasks to start tracking your study progress.'
                    : `${openTasks.length} still open${overdue ? ` · ${overdue} overdue` : ''}`}
                </Text>
              </View>
            </View>

            <View style={styles.stats}>
              <View style={[styles.statBox, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                <Text style={[styles.statNumber, { color: palette.green }]}>{completed}</Text>
                <Text style={[styles.statLabel, { color: palette.muted }]}>Completed</Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                <Text style={[styles.statNumber, { color: palette.text }]}>{openTasks.length}</Text>
                <Text style={[styles.statLabel, { color: palette.muted }]}>Open</Text>
              </View>
              <View style={[styles.statBox, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                <Text style={[styles.statNumber, { color: overdue > 0 ? palette.red : palette.text }]}>{overdue}</Text>
                <Text style={[styles.statLabel, { color: palette.muted }]}>Overdue</Text>
              </View>
            </View>

            <View style={[styles.onTimeCard, { backgroundColor: palette.lightBlue }]}>
              <MaterialCommunityIcons name="clock-check-outline" size={19} color={palette.primary} />
              <Text style={[styles.onTimeText, { color: palette.text }]}>On time</Text>
              <Text style={[styles.onTimeValue, { color: palette.primary }]}>{onTimePercent === null ? '—' : `${onTimePercent}%`}</Text>
              <Text style={[styles.onTimeNote, { color: palette.muted }]}>
                {datedCompleted.length ? `${onTimeCount} of ${datedCompleted.length} completed tasks` : 'No dated completions yet'}
              </Text>
            </View>

            <Text style={[styles.section, { color: palette.text }]}>Completed in the last 7 days</Text>
            <View style={[styles.chart, { backgroundColor: palette.surface, borderColor: palette.border }]}>
              {bars.map(item => (
                <View key={item.key} style={styles.barColumn}>
                  <Text style={[styles.barValue, { color: palette.muted }]}>{item.value || ''}</Text>
                  <View style={[styles.barTrack, { backgroundColor: palette.subtle }]}>
                    <View style={[styles.bar, { backgroundColor: palette.primary, height: `${item.value ? Math.max(10, (item.value / max) * 100) : 0}%` }]} />
                  </View>
                  <Text style={[styles.day, { color: palette.muted }]}>{item.label}</Text>
                </View>
              ))}
            </View>

            <Text style={[styles.section, { color: palette.text }]}>Progress by subject</Text>
            {subjects.length === 0 ? (
              <StatusView
                mode="empty"
                compact
                icon="chart-box-outline"
                message="Subject progress will appear after you add tasks."
              />
            ) : subjects.map(subject => {
              const rate = Math.round((subject.completed / subject.total) * 100);
              return (
                <View key={subject.name} style={[styles.subjectCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                  <View style={styles.subjectTop}>
                    <Text style={[styles.subjectName, { color: palette.text }]} numberOfLines={1}>{subject.name}</Text>
                    <Text style={[styles.subjectCount, { color: palette.muted }]}>{subject.completed}/{subject.total} done</Text>
                  </View>
                  <View style={[styles.progressTrack, { backgroundColor: palette.subtle }]}>
                    <View style={[styles.progressFill, { backgroundColor: palette.primary, width: `${rate}%` }]} />
                  </View>
                </View>
              );
            })}

            <View style={[styles.tip, { backgroundColor: palette.lightBlue }]}>
              <MaterialCommunityIcons name="trophy-outline" size={22} color={palette.primary} />
              <View style={styles.tipCopy}>
                <Text style={[styles.tipTitle, { color: palette.text }]}>{completed ? 'Keep your momentum' : 'Your progress starts here'}</Text>
                <Text style={[styles.tipText, { color: palette.muted }]}>
                  {completed ? 'Every completed task brings you closer to your goals.' : 'Check off tasks as you finish them to see your progress grow.'}
                </Text>
              </View>
            </View>
          </>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { paddingTop: 20 },
  heading: { color: colors.text, fontSize: 22, fontWeight: '900' },
  subtitle: { color: colors.muted, fontSize: 10, marginTop: 3 },
  stateWrap: { marginTop: 18 },
  overview: { flexDirection: 'row', alignItems: 'center', gap: 15, marginTop: 18, backgroundColor: '#FFFFFF', borderColor: colors.border, borderWidth: 1, borderRadius: 13, padding: 14 },
  circle: { width: 88, height: 88, borderRadius: 44, borderWidth: 8, borderColor: '#D8DDE7', alignItems: 'center', justifyContent: 'center' },
  circleActive: { borderTopColor: colors.primary, borderRightColor: colors.primary },
  percent: { color: colors.text, fontSize: 20, fontWeight: '900' },
  completedLabel: { color: colors.muted, fontSize: 8 },
  overviewCopy: { flex: 1 },
  overviewTitle: { color: colors.text, fontSize: 14, fontWeight: '800' },
  overviewText: { color: colors.muted, fontSize: 10, lineHeight: 15, marginTop: 4 },
  stats: { flexDirection: 'row', gap: 8, marginTop: 9 },
  statBox: { flex: 1, alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 10 },
  statNumber: { color: colors.text, fontSize: 19, fontWeight: '900' },
  statLabel: { color: colors.muted, fontSize: 9, marginTop: 2 },
  onTimeCard: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: colors.lightBlue, paddingHorizontal: 11, paddingVertical: 10, borderRadius: 10, marginTop: 9 },
  onTimeText: { color: colors.text, fontSize: 10, fontWeight: '800' },
  onTimeValue: { color: colors.primary, fontSize: 14, fontWeight: '900', marginLeft: 'auto' },
  onTimeNote: { color: colors.muted, fontSize: 8 },
  section: { color: colors.text, fontWeight: '800', fontSize: 13, marginTop: 19, marginBottom: 9 },
  chart: { height: 143, backgroundColor: '#FFFFFF', borderRadius: 10, padding: 10, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-end', borderWidth: 1, borderColor: colors.border },
  barColumn: { flex: 1, alignItems: 'center', height: '100%', justifyContent: 'flex-end' },
  barValue: { color: colors.muted, fontSize: 8, height: 12 },
  barTrack: { height: '78%', width: 18, justifyContent: 'flex-end', backgroundColor: '#F0F3FA', borderRadius: 4, overflow: 'hidden' },
  bar: { width: '100%', backgroundColor: colors.primary, borderRadius: 4 },
  day: { color: colors.muted, fontSize: 8, marginTop: 5 },
  subjectCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 11, marginBottom: 7 },
  subjectTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginBottom: 8 },
  subjectName: { flex: 1, color: colors.text, fontSize: 11, fontWeight: '800' },
  subjectCount: { color: colors.muted, fontSize: 9 },
  progressTrack: { height: 6, backgroundColor: '#EEF1F6', borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 4 },
  tip: { flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: colors.lightBlue, borderRadius: 9, padding: 12, marginTop: 5, marginBottom: 12 },
  tipCopy: { flex: 1 },
  tipTitle: { color: colors.text, fontSize: 11, fontWeight: '800' },
  tipText: { color: colors.muted, fontSize: 9, marginTop: 2 },
});

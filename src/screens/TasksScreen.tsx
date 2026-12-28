import React, { useCallback, useMemo } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import ScreenContainer from '@/components/ScreenContainer';
import StatusView from '@/components/StatusView';
import TaskCard from '@/components/TaskCard';
import { useTasks } from '@/context/TaskContext';
import { useTheme } from '@/context/ThemeContext';
import { useTaskReminder } from '@/hooks/useTaskReminder';
import { useFilterStore } from '@/store/useFilterStore';
import { taskTypeOptions } from '@/constants/taskTypes';
import type { Task, TaskStatusFilter, TaskTypeFilter } from '@/types/studytrack';
import { confirmAction } from '@/utils/alerts';
import { filterTasks } from '@/utils/taskFilters';
import colors from '@/constants/colors';

const statusOptions: readonly TaskStatusFilter[] = ['All', 'Today', 'Upcoming', 'Overdue', 'Completed'];

export default function TasksScreen() {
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

  const search = useFilterStore(state => state.searchQuery);
  const filter = useFilterStore(state => state.statusFilter);
  const typeFilter = useFilterStore(state => state.typeFilter);
  const setSearch = useFilterStore(state => state.setSearchQuery);
  const setFilter = useFilterStore(state => state.setStatusFilter);
  const setTypeFilter = useFilterStore(state => state.setTypeFilter);
  const resetFilters = useFilterStore(state => state.resetFilters);

  const filteredTasks = useMemo(
    () => filterTasks(tasks, search, filter, typeFilter),
    [tasks, search, filter, typeFilter],
  );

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

  const handleRemind = useCallback((task: Task) => {
    void toggleReminder(task);
  }, [toggleReminder]);

  const renderTaskItem = useCallback(({ item }: { item: Task }) => (
    <TaskCard
      task={item}
      hasReminder={Boolean(reminders[item.id])}
      onRemind={handleRemind}
      onToggle={handleToggle}
      onEdit={handleEdit}
      onDelete={confirmDelete}
    />
  ), [confirmDelete, handleEdit, handleRemind, handleToggle, reminders]);

  const hasFilters = Boolean(search.trim() || filter !== 'All' || typeFilter !== 'all');
  const typeFilterItems: readonly { value: TaskTypeFilter; label: string }[] = [
    { value: 'all', label: 'Every type' },
    ...taskTypeOptions,
  ];

  let emptyContent: React.ReactElement;
  if (loading) {
    emptyContent = (
      <StatusView
        mode="loading"
        title="Loading your tasks…"
        message="Please wait while we fetch your study list."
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
        icon={tasks.length === 0 ? 'notebook-outline' : 'magnify'}
        title={tasks.length === 0 ? 'No study tasks yet' : 'No matching tasks'}
        message={tasks.length === 0
          ? 'Add an assignment, quiz, or study session to get started.'
          : 'Try another search term or clear your filters.'}
        actionLabel={tasks.length === 0 ? 'Add your first task' : hasFilters ? 'Clear filters' : undefined}
        onAction={tasks.length === 0 ? () => router.push('/add-task') : hasFilters ? resetFilters : undefined}
      />
    );
  }

  return (
    <ScreenContainer style={styles.container}>
      <View style={styles.headingRow}>
        <View>
          <Text style={[styles.heading, { color: palette.text }]}>My Tasks</Text>
          <Text style={[styles.subheading, { color: palette.muted }]}>
            {filteredTasks.length} shown · {tasks.filter(task => !task.completed).length} open
          </Text>
        </View>
        <Pressable onPress={() => router.push('/add-task')} style={[styles.addButton, { backgroundColor: palette.primary }]} accessibilityRole="button">
          <MaterialCommunityIcons name="plus" size={17} color="#FFFFFF" />
          <Text style={styles.addText}>Add</Text>
        </Pressable>
      </View>

      <View style={[styles.searchBox, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <MaterialCommunityIcons name="magnify" size={20} color={palette.muted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search title, subject, or notes"
          placeholderTextColor={palette.muted}
          style={[styles.searchInput, { color: palette.text }]}
          returnKeyType="search"
          accessibilityLabel="Search tasks"
        />
        {hasFilters && (
          <Pressable onPress={resetFilters} hitSlop={8} accessibilityRole="button" accessibilityLabel="Clear search and filters">
            <MaterialCommunityIcons name="close-circle" size={18} color={palette.muted} />
          </Pressable>
        )}
      </View>

      <View style={styles.filterWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {statusOptions.map(item => (
            <Pressable
              key={item}
              onPress={() => setFilter(item)}
              style={[
                styles.filter,
                { backgroundColor: filter === item ? palette.primary : palette.chip },
              ]}
            >
              <Text style={[styles.filterText, { color: filter === item ? '#FFFFFF' : palette.text }]}>{item}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.filters, styles.typeFilters]}>
          {typeFilterItems.map(item => (
            <Pressable
              key={item.value}
              onPress={() => setTypeFilter(item.value)}
              style={[
                styles.filter,
                { backgroundColor: typeFilter === item.value ? palette.text : palette.chip },
              ]}
            >
              <Text style={[styles.filterText, { color: typeFilter === item.value ? palette.background : palette.text }]}>{item.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={loading ? [] : filteredTasks}
        keyExtractor={item => item.id}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={error && !loading && filteredTasks.length > 0 ? (
          <StatusView
            mode="error"
            compact
            title="Could not refresh tasks"
            message={error}
            actionLabel="Retry"
            onAction={() => { void refreshTasks(); }}
          />
        ) : undefined}
        ListEmptyComponent={emptyContent}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={5}
        refreshControl={(
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { void refreshTasks(); }}
            colors={[palette.primary]}
            tintColor={palette.primary}
          />
        )}
        renderItem={renderTaskItem}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { paddingTop: 20 },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  heading: { color: colors.text, fontSize: 22, fontWeight: '900' },
  subheading: { color: colors.muted, fontSize: 10, marginTop: 2 },
  addButton: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.primary, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8 },
  addText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  searchBox: { height: 42, borderWidth: 1, borderColor: colors.border, borderRadius: 20, backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 4 },
  searchInput: { flex: 1, fontSize: 12, paddingLeft: 4, color: colors.text },
  filterWrap: { flexGrow: 0 },
  filters: { flexDirection: 'row', gap: 7, paddingVertical: 10 },
  typeFilters: { paddingTop: 0, paddingBottom: 11 },
  filter: { paddingHorizontal: 13, paddingVertical: 7, borderRadius: 18, backgroundColor: '#E9EDF5' },
  activeFilter: { backgroundColor: colors.primary },
  activeTypeFilter: { backgroundColor: colors.text },
  filterText: { color: colors.text, fontSize: 10, fontWeight: '700' },
  activeFilterText: { color: '#FFFFFF' },
  listContent: { paddingBottom: 16 },
});

import React, { useMemo, useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import ScreenContainer from '../components/ScreenContainer';
import TaskCard from '../components/TaskCard';
import { useTasks } from '../context/TaskContext';
import { taskTypeOptions } from '../constants/taskTypes';
import { getTaskDateStatus } from '../utils/taskDates';
import colors from '../constants/colors';

const statusOptions = ['All', 'Today', 'Upcoming', 'Overdue', 'Completed'];

export default function TasksScreen() {
  const { tasks, toggleTask, deleteTask } = useTasks();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('all');

  const filteredTasks = useMemo(() => tasks.filter(task => {
    const query = search.trim().toLowerCase();
    const matchesSearch = !query || [task.title, task.subject, task.description].some(value => value?.toLowerCase().includes(query));
    const status = getTaskDateStatus(task);
    const matchesStatus = filter === 'All' || (filter === 'Completed' ? task.completed : !task.completed && status === filter.toLowerCase());
    return matchesSearch && matchesStatus && (typeFilter === 'all' || task.type === typeFilter);
  }).sort((first, second) => {
    if (first.completed !== second.completed) return Number(first.completed) - Number(second.completed);
    return (first.dueDate || '9999-99-99').localeCompare(second.dueDate || '9999-99-99');
  }), [tasks, search, filter, typeFilter]);

  function confirmDelete(id) {
    Alert.alert('Delete task', 'Are you sure you want to delete this task?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteTask(id) },
    ]);
  }

  return (
    <ScreenContainer style={styles.container}>
      <View style={styles.headingRow}>
        <View><Text style={styles.heading}>My Tasks</Text><Text style={styles.subheading}>{filteredTasks.length} shown · {tasks.filter(task => !task.completed).length} open</Text></View>
        <Pressable onPress={() => router.push('/add-task')} style={styles.addButton} accessibilityRole="button"><MaterialCommunityIcons name="plus" size={17} color="#FFFFFF"/><Text style={styles.addText}>Add</Text></Pressable>
      </View>
      <View style={styles.searchBox}>
        <MaterialCommunityIcons name="magnify" size={20} color={colors.muted}/>
        <TextInput value={search} onChangeText={setSearch} placeholder="Search title, subject, or notes" style={styles.searchInput} returnKeyType="search"/>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
        {statusOptions.map(item => <Pressable key={item} onPress={() => setFilter(item)} style={[styles.filter, filter === item && styles.activeFilter]}><Text style={[styles.filterText, filter === item && styles.activeFilterText]}>{item}</Text></Pressable>)}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.filters, styles.typeFilters]}>
        {[{ value: 'all', label: 'Every type' }, ...taskTypeOptions].map(item => <Pressable key={item.value} onPress={() => setTypeFilter(item.value)} style={[styles.filter, typeFilter === item.value && styles.activeTypeFilter]}><Text style={[styles.filterText, typeFilter === item.value && styles.activeFilterText]}>{item.label}</Text></Pressable>)}
      </ScrollView>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {filteredTasks.length === 0 ? <View style={styles.emptyState}>
          <MaterialCommunityIcons name={tasks.length === 0 ? 'notebook-outline' : 'magnify'} size={32} color={colors.primary}/>
          <Text style={styles.emptyTitle}>{tasks.length === 0 ? 'No study tasks yet' : 'No matching tasks'}</Text>
          <Text style={styles.empty}>{tasks.length === 0 ? 'Add an assignment, quiz, or study session to get started.' : 'Try another search or filter.'}</Text>
          {tasks.length === 0 && <Pressable accessibilityRole="button" onPress={() => router.push('/add-task')} style={styles.emptyButton}><Text style={styles.emptyButtonText}>Add your first task</Text></Pressable>}
        </View> : filteredTasks.map(task => <TaskCard key={task.id} task={task} onToggle={() => toggleTask(task.id)} onEdit={() => router.push({ pathname: '/add-task', params: { taskId: task.id } })} onDelete={() => confirmDelete(task.id)}/>)}
      </ScrollView>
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
  searchBox: { height: 42, borderWidth: 1, borderColor: colors.border, borderRadius: 20, backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12 },
  searchInput: { flex: 1, fontSize: 12, paddingLeft: 7, color: colors.text },
  filters: { flexDirection: 'row', gap: 7, paddingVertical: 10 },
  typeFilters: { paddingTop: 0, paddingBottom: 11 },
  filter: { paddingHorizontal: 13, paddingVertical: 7, borderRadius: 18, backgroundColor: '#E9EDF5' },
  activeFilter: { backgroundColor: colors.primary },
  activeTypeFilter: { backgroundColor: colors.text },
  filterText: { color: colors.text, fontSize: 10, fontWeight: '700' },
  activeFilterText: { color: '#FFFFFF' },
  emptyState: { alignItems: 'center', paddingHorizontal: 18, paddingVertical: 34 },
  emptyTitle: { color: colors.text, fontSize: 14, fontWeight: '800', marginTop: 11 },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 6, fontSize: 11, lineHeight: 16 },
  emptyButton: { marginTop: 15, backgroundColor: colors.primary, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 9 },
  emptyButtonText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
});

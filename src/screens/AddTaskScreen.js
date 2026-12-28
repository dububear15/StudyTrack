
import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  Modal,
  Platform,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { SafeAreaView } from 'react-native-safe-area-context';
import PrimaryButton from '../components/PrimaryButton';
import { useTasks } from '../context/TaskContext';
import { taskTypeOptions } from '../constants/taskTypes';
import colors from '../constants/colors';
import { formatLocalDate, parseLocalDate, formatShortDate } from '../utils/taskDates';

export default function AddTaskScreen({ taskId, initialDate }) {
  const { tasks, addTask, updateTask } = useTasks();
  const editingTask = useMemo(() => {
    return tasks.find(task => task.id === taskId);
  }, [taskId, tasks]);

  const [title, setTitle] = useState(editingTask?.title || '');
  const [subject, setSubject] = useState(editingTask?.subject || '');
  const [dueDate, setDueDate] = useState(editingTask?.dueDate || initialDate || '');
  const [description, setDescription] = useState(
    editingTask?.description || ''
  );
  const [priority, setPriority] = useState(
    editingTask?.priority || 'Urgent'
  );
  const [type, setType] = useState(editingTask?.type || 'assignment');
  const [durationMinutes, setDurationMinutes] = useState(
    editingTask?.durationMinutes ? String(editingTask.durationMinutes) : ''
  );
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [pickerDate, setPickerDate] = useState(() => parseLocalDate(editingTask?.dueDate || initialDate || ''));
  const [saving, setSaving] = useState(false);

  function openDatePicker() {
    const value = parseLocalDate(dueDate);
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value,
        mode: 'date',
        onValueChange: (_event, selectedDate) => {
          if (selectedDate) setDueDate(formatLocalDate(selectedDate));
        },
      });
      return;
    }
    setPickerDate(value);
    setDatePickerVisible(true);
  }

  async function saveTask() {
    if (saving) return;
    if (!title.trim() || !subject.trim()) {
      Alert.alert(
        'Required fields',
        'Please enter a task title and subject.'
      );
      return;
    }

    if (durationMinutes && (Number.parseInt(durationMinutes, 10) < 5 || Number.parseInt(durationMinutes, 10) > 720)) {
      Alert.alert('Check the study time', 'Enter a time between 5 and 720 minutes.');
      return;
    }

    if (dueDate.trim()) {
      const validFormat = /^\d{4}-\d{2}-\d{2}$/.test(dueDate.trim());
      const [year, month, day] = dueDate.trim().split('-').map(Number);
      const parsedDate = new Date(year, month - 1, day);
      if (!validFormat || parsedDate.getFullYear() !== year || parsedDate.getMonth() !== month - 1 || parsedDate.getDate() !== day) {
        Alert.alert('Check the due date', 'Enter a valid date in YYYY-MM-DD format.');
        return;
      }
    }

    const task = {
      id: editingTask?.id,
      title: title.trim(),
      subject: subject.trim(),
      dueDate: dueDate.trim(),
      description: description.trim(),
      priority,
      type,
      durationMinutes: durationMinutes ? Number.parseInt(durationMinutes, 10) : null,
      completed: editingTask?.completed || false,
      completedAt: editingTask?.completedAt,
    };

    setSaving(true);
    try {
      const saved = editingTask
        ? await updateTask(task)
        : await addTask(task);
      if (saved) router.back();
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Pressable onPress={() => router.back()}>
            <MaterialCommunityIcons
              name="arrow-left"
              size={23}
              color={colors.text}
            />
          </Pressable>

          <Text style={styles.heading}>
            {editingTask ? 'Edit Task' : 'Add Task'}
          </Text>
        </View>

        <Text style={styles.label}>Task Title</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Enter task title"
          style={styles.input}
        />

        <Text style={styles.label}>Subject / Course</Text>
        <TextInput
          value={subject}
          onChangeText={setSubject}
          placeholder="Enter Subject"
          style={styles.input}
        />

        <Text style={styles.label}>Activity Type</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.typeRow}>
          {taskTypeOptions.map(item => (
            <Pressable
              key={item.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: type === item.value }}
              onPress={() => setType(item.value)}
              style={[styles.typeChoice, type === item.value && styles.selected]}
            >
              <MaterialCommunityIcons name={item.icon} size={15} color={type === item.value ? colors.primary : colors.muted} />
              <Text style={[styles.typeText, type === item.value && styles.selectedText]}>{item.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <Text style={styles.label}>Due Date <Text style={styles.optional}>(optional)</Text></Text>
        {Platform.OS === 'web' ? (
          <TextInput value={dueDate} onChangeText={setDueDate} placeholder="YYYY-MM-DD" style={styles.input} keyboardType="numbers-and-punctuation" accessibilityLabel="Due date in year month day format" />
        ) : (
          <View style={styles.dateField}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Due date: ${dueDate ? formatShortDate(dueDate) : 'not selected'}. Open date picker`} onPress={openDatePicker} style={styles.dateChoice}>
              <MaterialCommunityIcons name="calendar-month-outline" size={19} color={colors.primary} />
              <Text style={[styles.dateValue, !dueDate && styles.datePlaceholder]}>{dueDate ? formatShortDate(dueDate) : 'Choose a due date'}</Text>
              <MaterialCommunityIcons name="chevron-down" size={19} color={colors.muted} />
            </Pressable>
            {!!dueDate && <Pressable accessibilityRole="button" accessibilityLabel="Clear due date" onPress={() => setDueDate('')} style={styles.clearDate}><MaterialCommunityIcons name="close-circle" size={18} color={colors.muted} /></Pressable>}
          </View>
        )}

        <Text style={styles.label}>Estimated Study Time <Text style={styles.optional}>(optional)</Text></Text>
        <View style={styles.durationField}>
          <MaterialCommunityIcons name="timer-outline" size={18} color={colors.muted} />
          <TextInput
            value={durationMinutes}
            onChangeText={value => setDurationMinutes(value.replace(/[^0-9]/g, '').slice(0, 3))}
            placeholder="e.g. 45"
            style={styles.durationInput}
            keyboardType="number-pad"
            accessibilityLabel="Estimated study time in minutes"
          />
          <Text style={styles.durationUnit}>minutes</Text>
        </View>

        <Text style={styles.label}>Priority</Text>

        <View style={styles.priorityRow}>
          {['Urgent', 'Medium', 'No Rush'].map(item => (
            <Pressable
              key={item}
              onPress={() => setPriority(item)}
              style={[
                styles.priorityChoice,
                priority === item && styles.selected,
              ]}
            >
              <Text
                style={[
                  styles.priorityText,
                  priority === item && styles.selectedText,
                ]}
              >
                {item}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Description</Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Add task description (optional)..."
          style={[styles.input, styles.textArea]}
          multiline
          textAlignVertical="top"
          maxLength={500}
        />

        <Text style={styles.counter}>
          {description.length}/500
        </Text>

        <PrimaryButton
          title={saving ? 'Saving…' : editingTask ? 'Update Task' : 'Save Task'}
          onPress={saveTask}
          style={styles.save}
          disabled={saving}
        />
      </ScrollView>
      {Platform.OS === 'ios' && (
        <Modal visible={datePickerVisible} transparent animationType="fade" onRequestClose={() => setDatePickerVisible(false)}>
          <View style={styles.modalOverlay}>
            <View style={styles.dateModal}>
              <Text style={styles.modalTitle}>Choose due date</Text>
              <DateTimePicker value={pickerDate} mode="date" display="spinner" themeVariant="light" onValueChange={(_event, selectedDate) => { if (selectedDate) setPickerDate(selectedDate); }} />
              <View style={styles.modalActions}>
                <Pressable onPress={() => setDatePickerVisible(false)} style={styles.modalButton}><Text style={styles.cancelText}>Cancel</Text></Pressable>
                <Pressable onPress={() => { setDueDate(formatLocalDate(pickerDate)); setDatePickerVisible(false); }} style={styles.modalButton}><Text style={styles.doneText}>Done</Text></Pressable>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    padding: 18,
    paddingBottom: 30,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 22,
  },
  heading: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '800',
  },
  label: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 7,
    marginTop: 12,
  },
  input: {
    height: 43,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    fontSize: 12,
  },
  optional: { color: colors.muted, fontWeight: '400' },
  typeRow: { flexDirection: 'row', gap: 7, paddingRight: 4 },
  typeChoice: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: colors.border, backgroundColor: '#FFFFFF', borderRadius: 18, paddingHorizontal: 10, paddingVertical: 8 },
  typeText: { color: colors.muted, fontSize: 10, fontWeight: '700' },
  dateField: { minHeight: 45, borderWidth: 1, borderColor: colors.border, borderRadius: 9, backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center' },
  dateChoice: { flex: 1, minHeight: 45, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 12 },
  dateValue: { flex: 1, color: colors.text, fontSize: 12 },
  datePlaceholder: { color: colors.muted },
  clearDate: { paddingHorizontal: 12, paddingVertical: 10 },
  durationField: { height: 43, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: colors.border, borderRadius: 9, backgroundColor: '#FFFFFF', paddingHorizontal: 12 },
  durationInput: { flex: 1, paddingVertical: 0, color: colors.text, fontSize: 12 },
  durationUnit: { color: colors.muted, fontSize: 11 },
  modalOverlay: { flex: 1, justifyContent: 'center', padding: 22, backgroundColor: 'rgba(16, 24, 40, 0.35)' },
  dateModal: { borderRadius: 16, backgroundColor: '#FFFFFF', padding: 16 },
  modalTitle: { color: colors.text, fontWeight: '800', fontSize: 16, textAlign: 'center', marginBottom: 6 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 8 },
  modalButton: { minWidth: 76, alignItems: 'center', paddingVertical: 11 },
  cancelText: { color: colors.muted, fontSize: 13, fontWeight: '700' },
  doneText: { color: colors.primary, fontSize: 13, fontWeight: '800' },
  priorityRow: {
    flexDirection: 'row',
    gap: 7,
  },
  priorityChoice: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 9,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  selected: {
    backgroundColor: colors.lightBlue,
    borderColor: colors.primary,
  },
  priorityText: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '700',
  },
  selectedText: {
    color: colors.primary,
  },
  textArea: {
    height: 125,
    paddingTop: 12,
  },
  counter: {
    textAlign: 'right',
    color: colors.muted,
    fontSize: 9,
    marginTop: 4,
  },
  save: {
    marginTop: 20,
  },
});

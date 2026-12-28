import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import DateTimePicker, {
  DateTimePickerAndroid,
  type DateTimePickerChangeEvent,
} from '@react-native-community/datetimepicker';
import { SafeAreaView } from 'react-native-safe-area-context';
import FormField from '@/components/FormField';
import PrimaryButton from '@/components/PrimaryButton';
import { useTasks } from '@/context/TaskContext';
import { useTheme } from '@/context/ThemeContext';
import { taskTypeOptions } from '@/constants/taskTypes';
import type { TaskFieldErrors, TaskPriority, TaskType } from '@/types/studytrack';
import { formatLocalDate, formatShortDate, parseLocalDate } from '@/utils/taskDates';
import { findDuplicateTask, validateTaskInput } from '@/utils/taskFilters';
import colors from '@/constants/colors';

const priorityOptions: readonly TaskPriority[] = ['Urgent', 'Medium', 'No Rush'];

export interface AddTaskScreenProps {
  taskId?: string;
  initialDate?: string;
}

export default function AddTaskScreen({ taskId, initialDate }: AddTaskScreenProps) {
  const { tasks, addTask, updateTask } = useTasks();
  const { isDark, palette } = useTheme();
  const editingTask = useMemo(
    () => tasks.find(task => task.id === taskId),
    [taskId, tasks],
  );

  const [title, setTitle] = useState(editingTask?.title || '');
  const [subject, setSubject] = useState(editingTask?.subject || '');
  const [dueDate, setDueDate] = useState(editingTask?.dueDate || initialDate || '');
  const [description, setDescription] = useState(editingTask?.description || '');
  const [priority, setPriority] = useState<TaskPriority>(editingTask?.priority || 'Urgent');
  const [type, setType] = useState<TaskType>(editingTask?.type || 'assignment');
  const [durationMinutes, setDurationMinutes] = useState(
    editingTask?.durationMinutes ? String(editingTask.durationMinutes) : '',
  );
  const [fieldErrors, setFieldErrors] = useState<TaskFieldErrors>({});
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [pickerDate, setPickerDate] = useState(() => parseLocalDate(editingTask?.dueDate || initialDate || ''));
  const [saving, setSaving] = useState(false);

  const duplicateTask = useMemo(
    () => findDuplicateTask({ id: editingTask?.id, title, subject, dueDate }, tasks),
    [dueDate, editingTask?.id, subject, tasks, title],
  );

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  }

  function clearFieldError(field: keyof TaskFieldErrors) {
    setFieldErrors(prev => (prev[field] ? { ...prev, [field]: undefined } : prev));
  }

  function openDatePicker() {
    const value = parseLocalDate(dueDate);
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value,
        mode: 'date',
        onValueChange: (_event: DateTimePickerChangeEvent, selectedDate: Date) => {
          setDueDate(formatLocalDate(selectedDate));
          clearFieldError('dueDate');
        },
      });
      return;
    }
    setPickerDate(value);
    setDatePickerVisible(true);
  }

  async function saveTask() {
    if (saving) return;

    const errors = validateTaskInput({
      title,
      subject,
      dueDate,
      durationMinutes,
      description,
    });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const taskPayload = {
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
        ? await updateTask({ ...taskPayload, id: editingTask.id })
        : await addTask(taskPayload);
      if (saved) goBack();
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <Pressable onPress={goBack} accessibilityRole="button" accessibilityLabel="Go back">
              <MaterialCommunityIcons
                name="arrow-left"
                size={23}
                color={palette.text}
              />
            </Pressable>

            <Text style={[styles.heading, { color: palette.text }]}>
              {editingTask ? 'Edit Task' : 'Add Task'}
            </Text>
          </View>

          {!!duplicateTask && (
            <View
              style={[
                styles.warningBanner,
                {
                  backgroundColor: isDark ? '#332914' : '#FFF8E6',
                  borderColor: isDark ? palette.orange : '#F4D382',
                },
              ]}
              accessibilityRole="alert"
            >
              <MaterialCommunityIcons name="alert-outline" size={18} color={isDark ? '#FDE68A' : '#9A6700'} />
              <Text style={[styles.warningText, { color: isDark ? '#FDE68A' : '#7A5200' }]}>
                You already have an open task named “{duplicateTask.title}” for {duplicateTask.subject}
                {duplicateTask.dueDate ? ` due ${formatShortDate(duplicateTask.dueDate)}` : ''}.
              </Text>
            </View>
          )}

          <FormField
            label="Task Title"
            value={title}
            onChangeText={value => { setTitle(value); clearFieldError('title'); }}
            placeholder="Enter task title"
            error={fieldErrors.title}
          />

          <FormField
            label="Subject / Course"
            value={subject}
            onChangeText={value => { setSubject(value); clearFieldError('subject'); }}
            placeholder="Enter Subject"
            error={fieldErrors.subject}
          />

          <Text style={[styles.label, { color: palette.text }]}>Activity Type</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.typeRow}>
            {taskTypeOptions.map(item => (
              <Pressable
                key={item.value}
                accessibilityRole="radio"
                accessibilityState={{ checked: type === item.value }}
                onPress={() => setType(item.value)}
                style={[
                  styles.typeChoice,
                  {
                    backgroundColor: type === item.value ? palette.lightBlue : palette.surface,
                    borderColor: type === item.value ? palette.primary : palette.border,
                  },
                ]}
              >
                <MaterialCommunityIcons name={item.icon} size={15} color={type === item.value ? palette.primary : palette.muted} />
                <Text style={[styles.typeText, { color: type === item.value ? palette.primary : palette.muted }]}>{item.label}</Text>
              </Pressable>
            ))}
          </ScrollView>

          <Text style={[styles.label, { color: palette.text }]}>Due Date <Text style={[styles.optional, { color: palette.muted }]}>(optional)</Text></Text>
          {Platform.OS === 'web' ? (
            <>
              <TextInput
                value={dueDate}
                onChangeText={value => { setDueDate(value); clearFieldError('dueDate'); }}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={palette.muted}
                style={[
                  styles.input,
                  {
                    backgroundColor: palette.surface,
                    borderColor: fieldErrors.dueDate ? palette.red : palette.border,
                    color: palette.text,
                  },
                ]}
                keyboardType="numbers-and-punctuation"
                accessibilityLabel="Due date in year month day format"
              />
              {!!fieldErrors.dueDate && <Text accessibilityRole="alert" style={[styles.error, { color: palette.red }]}>{fieldErrors.dueDate}</Text>}
            </>
          ) : (
            <View>
              <View
                style={[
                  styles.dateField,
                  {
                    backgroundColor: palette.surface,
                    borderColor: fieldErrors.dueDate ? palette.red : palette.border,
                  },
                ]}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Due date: ${dueDate ? formatShortDate(dueDate) : 'not selected'}. Open date picker`}
                  onPress={openDatePicker}
                  style={styles.dateChoice}
                >
                  <MaterialCommunityIcons name="calendar-month-outline" size={19} color={palette.primary} />
                  <Text style={[styles.dateValue, { color: dueDate ? palette.text : palette.muted }]}>
                    {dueDate ? formatShortDate(dueDate) : 'Choose a due date'}
                  </Text>
                  <MaterialCommunityIcons name="chevron-down" size={19} color={palette.muted} />
                </Pressable>
                {!!dueDate && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Clear due date"
                    onPress={() => { setDueDate(''); clearFieldError('dueDate'); }}
                    style={styles.clearDate}
                  >
                    <MaterialCommunityIcons name="close-circle" size={18} color={palette.muted} />
                  </Pressable>
                )}
              </View>
              {!!fieldErrors.dueDate && <Text accessibilityRole="alert" style={[styles.error, { color: palette.red }]}>{fieldErrors.dueDate}</Text>}
            </View>
          )}

          <Text style={[styles.label, { color: palette.text }]}>Estimated Study Time <Text style={[styles.optional, { color: palette.muted }]}>(optional)</Text></Text>
          <View
            style={[
              styles.durationField,
              {
                backgroundColor: palette.surface,
                borderColor: fieldErrors.durationMinutes ? palette.red : palette.border,
              },
            ]}
          >
            <MaterialCommunityIcons name="timer-outline" size={18} color={palette.muted} />
            <TextInput
              value={durationMinutes}
              onChangeText={value => {
                setDurationMinutes(value.replace(/[^0-9]/g, '').slice(0, 3));
                clearFieldError('durationMinutes');
              }}
              placeholder="e.g. 45"
              placeholderTextColor={palette.muted}
              style={[styles.durationInput, { color: palette.text }]}
              keyboardType="number-pad"
              accessibilityLabel="Estimated study time in minutes"
            />
            <Text style={[styles.durationUnit, { color: palette.muted }]}>minutes</Text>
          </View>
          {!!fieldErrors.durationMinutes && <Text accessibilityRole="alert" style={[styles.error, { color: palette.red }]}>{fieldErrors.durationMinutes}</Text>}

          <Text style={[styles.label, { color: palette.text }]}>Priority</Text>
          <View style={styles.priorityRow}>
            {priorityOptions.map(item => (
              <Pressable
                key={item}
                onPress={() => setPriority(item)}
                style={[
                  styles.priorityChoice,
                  {
                    backgroundColor: priority === item ? palette.lightBlue : palette.surface,
                    borderColor: priority === item ? palette.primary : palette.border,
                  },
                ]}
              >
                <Text style={[styles.priorityText, { color: priority === item ? palette.primary : palette.muted }]}>
                  {item}
                </Text>
              </Pressable>
            ))}
          </View>

          <FormField
            label="Description"
            optional
            value={description}
            onChangeText={value => { setDescription(value); clearFieldError('description'); }}
            placeholder="Add task description..."
            style={styles.textArea}
            multiline
            textAlignVertical="top"
            maxLength={500}
            error={fieldErrors.description}
          />

          <Text style={[styles.counter, { color: palette.muted }]}>{description.length}/500</Text>

          <PrimaryButton
            title={saving ? 'Saving…' : editingTask ? 'Update Task' : duplicateTask ? 'Save Anyway' : 'Save Task'}
            onPress={() => { void saveTask(); }}
            style={styles.save}
            disabled={saving}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      {Platform.OS === 'ios' && (
        <Modal visible={datePickerVisible} transparent animationType="fade" onRequestClose={() => setDatePickerVisible(false)}>
          <View style={styles.modalOverlay}>
            <View style={[styles.dateModal, { backgroundColor: palette.surface, borderColor: palette.border, borderWidth: 1 }]}>
              <Text style={[styles.modalTitle, { color: palette.text }]}>Choose due date</Text>
              <DateTimePicker
                value={pickerDate}
                mode="date"
                display="spinner"
                themeVariant={isDark ? 'dark' : 'light'}
                onValueChange={(_event: DateTimePickerChangeEvent, selectedDate: Date) => {
                  setPickerDate(selectedDate);
                }}
              />
              <View style={styles.modalActions}>
                <Pressable onPress={() => setDatePickerVisible(false)} style={styles.modalButton}>
                  <Text style={[styles.cancelText, { color: palette.muted }]}>Cancel</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setDueDate(formatLocalDate(pickerDate));
                    clearFieldError('dueDate');
                    setDatePickerVisible(false);
                  }}
                  style={styles.modalButton}
                >
                  <Text style={[styles.doneText, { color: palette.primary }]}>Done</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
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
    marginBottom: 14,
  },
  heading: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '800',
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#FFF8E6',
    borderWidth: 1,
    borderColor: '#F4D382',
    borderRadius: 10,
    padding: 10,
    marginBottom: 4,
  },
  warningText: {
    flex: 1,
    color: '#7A5200',
    fontSize: 11,
    lineHeight: 16,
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
    color: colors.text,
  },
  inputError: {
    borderColor: colors.red,
  },
  error: {
    color: colors.red,
    fontSize: 11,
    lineHeight: 15,
    marginTop: 4,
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

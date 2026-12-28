const taskTypes = [
  { value: 'assignment', label: 'Assignment', icon: 'file-document-outline' },
  { value: 'quiz', label: 'Quiz', icon: 'help-circle-outline' },
  { value: 'exam', label: 'Exam', icon: 'school-outline' },
  { value: 'reading', label: 'Reading', icon: 'book-open-page-variant-outline' },
  { value: 'study', label: 'Study session', icon: 'brain' },
];

export const taskTypeOptions = taskTypes;

export function getTaskType(value) {
  return taskTypes.find(type => type.value === value) || taskTypes[0];
}

export default taskTypes;

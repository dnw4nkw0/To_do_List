export interface PriorityOption {
  value: string;
  label: string;
  color: string;
  icon: string;
}

export const PRIORITY_OPTIONS: PriorityOption[] = [
  { value: 'low', label: 'Low', color: '#A855F7', icon: '⬇️' },
  { value: 'medium', label: 'Medium', color: '#3B82F6', icon: '➡️' },
  { value: 'high', label: 'High', color: '#F97316', icon: '⬆️' },
  { value: 'urgent', label: 'Urgent', color: '#EF4444', icon: '🚨' }
];

export const getPriorityOption = (value: string | null | undefined): PriorityOption | undefined => {
  if (!value) return undefined;
  return PRIORITY_OPTIONS.find(option => option.value === value);
};

export const STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending', color: '#F59E0B' },
  { value: 'in_progress', label: 'In Progress', color: '#3B82F6' },
  { value: 'completed', label: 'Completed', color: '#10B981' },
  { value: 'cancelled', label: 'Cancelled', color: '#6B7280' }
];

export const getStatusOption = (value: string) => {
  return STATUS_OPTIONS.find(option => option.value === value);
};

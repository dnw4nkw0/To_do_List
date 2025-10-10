/**
 * Color Utility Functions
 * ========================
 * Color schemes and styling utilities for tasks and calendar.
 */

import { TaskPriority, TaskStatus, PriorityColorScheme, StatusColorScheme } from '@/types';

/**
 * Color schemes for task priorities
 * Used for badges, dots, and highlights
 * Colors match the calendar dot colors exactly:
 * - Urgent: Red (#EF4444 / bg-red-500)
 * - High: Orange (#F97316 / bg-orange-500)
 * - Medium: Blue (#3B82F6 / bg-blue-500)
 * - Low: Purple (#A855F7 / bg-purple-500)
 */
export const priorityColors: PriorityColorScheme = {
  [TaskPriority.LOW]: {
    bg: 'bg-purple-100',
    text: 'text-purple-700',
    border: 'border-purple-300',
    dot: 'bg-purple-500' // #A855F7
  },
  [TaskPriority.MEDIUM]: {
    bg: 'bg-blue-100',
    text: 'text-blue-700',
    border: 'border-blue-300',
    dot: 'bg-blue-500' // #3B82F6
  },
  [TaskPriority.HIGH]: {
    bg: 'bg-orange-100',
    text: 'text-orange-700',
    border: 'border-orange-300',
    dot: 'bg-orange-500' // #F97316
  },
  [TaskPriority.URGENT]: {
    bg: 'bg-red-100',
    text: 'text-red-700',
    border: 'border-red-300',
    dot: 'bg-red-500' // #EF4444
  }
};

/**
 * Color schemes for task status
 */
export const statusColors: StatusColorScheme = {
  [TaskStatus.PENDING]: {
    bg: 'bg-gray-100',
    text: 'text-gray-700',
    border: 'border-gray-300'
  },
  [TaskStatus.IN_PROGRESS]: {
    bg: 'bg-yellow-100',
    text: 'text-yellow-700',
    border: 'border-yellow-300'
  },
  [TaskStatus.COMPLETED]: {
    bg: 'bg-green-100',
    text: 'text-green-700',
    border: 'border-green-300'
  },
  [TaskStatus.CANCELLED]: {
    bg: 'bg-gray-100',
    text: 'text-gray-500',
    border: 'border-gray-300'
  }
};

/**
 * Get color classes for priority
 */
export const getPriorityColor = (priority: TaskPriority) => {
  return priorityColors[priority];
};

/**
 * Get color classes for status
 */
export const getStatusColor = (status: TaskStatus) => {
  return statusColors[status];
};

/**
 * Get dot color for calendar (based on priority)
 */
export const getCalendarDotColor = (priority: TaskPriority): string => {
  return priorityColors[priority].dot;
};


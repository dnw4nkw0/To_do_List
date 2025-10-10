/**
 * Date Utility Functions
 * =======================
 * Date formatting, manipulation, and comparison utilities.
 */

import { format, parseISO, isToday, isPast, isFuture, startOfDay, addDays } from 'date-fns';

/**
 * Format date to display string
 * Example: "Jan 15, 2024"
 */
export const formatDate = (date: string | Date): string => {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return format(dateObj, 'MMM d, yyyy');
};

/**
 * Format date to short display string
 * Example: "Jan 15"
 */
export const formatDateShort = (date: string | Date): string => {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return format(dateObj, 'MMM d');
};

/**
 * Format date to ISO string for API (YYYY-MM-DD)
 */
export const formatDateISO = (date: Date): string => {
  return format(date, 'yyyy-MM-dd');
};

/**
 * Get day of week
 * Example: "Monday"
 */
export const getDayOfWeek = (date: string | Date): string => {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return format(dateObj, 'EEEE');
};

/**
 * Get short day of week
 * Example: "Mon"
 */
export const getDayOfWeekShort = (date: string | Date): string => {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return format(dateObj, 'EEE');
};

/**
 * Get day of month
 * Example: 15
 */
export const getDayOfMonth = (date: string | Date): number => {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return dateObj.getDate();
};

/**
 * Check if date is today
 */
export const checkIsToday = (date: string | Date): boolean => {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return isToday(dateObj);
};

/**
 * Check if date is in the past
 */
export const checkIsPast = (date: string | Date): boolean => {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return isPast(dateObj) && !isToday(dateObj);
};

/**
 * Check if date is in the future
 */
export const checkIsFuture = (date: string | Date): boolean => {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return isFuture(dateObj);
};

/**
 * Check if task is overdue
 */
export const isOverdue = (dueDate: string | undefined, completed: boolean): boolean => {
  if (!dueDate || completed) return false;
  return checkIsPast(dueDate);
};

/**
 * Get relative date text
 * Example: "Today", "Tomorrow", "Yesterday", or formatted date
 */
export const getRelativeDateText = (date: string | Date): string => {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  const today = startOfDay(new Date());
  const targetDate = startOfDay(dateObj);
  
  const daysDiff = Math.floor((targetDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  
  if (daysDiff === 0) return 'Today';
  if (daysDiff === 1) return 'Tomorrow';
  if (daysDiff === -1) return 'Yesterday';
  if (daysDiff > 1 && daysDiff <= 7) return `In ${daysDiff} days`;
  if (daysDiff < -1 && daysDiff >= -7) return `${Math.abs(daysDiff)} days ago`;
  
  return formatDate(dateObj);
};

/**
 * Generate array of dates for calendar range
 * Returns array of 14 dates starting from given date
 */
export const generateCalendarDates = (startDate: Date): Date[] => {
  const dates: Date[] = [];
  
  for (let i = 0; i < 14; i++) {
    dates.push(addDays(startDate, i));
  }
  
  return dates;
};

/**
 * Get today's date as ISO string
 */
export const getTodayISO = (): string => {
  return formatDateISO(new Date());
};

/**
 * Parse date string to Date object
 */
export const parseDate = (dateString: string): Date => {
  return parseISO(dateString);
};


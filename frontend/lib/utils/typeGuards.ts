/**
 * Type Guards & Runtime Validation
 * =================================
 * Runtime type checking utilities to ensure type safety at runtime.
 */

import { Todo, Label, User, TaskPriority, TaskStatus } from '@/types';

/**
 * Validates if a string is a valid hex color
 */
export function isValidHexColor(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  return /^#[0-9A-Fa-f]{6}$/.test(value);
}

/**
 * Validates if a string is a valid ISO date
 */
export function isValidISODate(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const date = new Date(value);
  return date instanceof Date && !isNaN(date.getTime());
}

/**
 * Validates if a string is a valid MongoDB ObjectId
 */
export function isValidObjectId(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  return /^[a-f\d]{24}$/i.test(value);
}

/**
 * Type guard for Todo
 */
export function isTodo(value: unknown): value is Todo {
  if (typeof value !== 'object' || value === null) return false;
  
  const obj = value as Record<string, unknown>;
  
  return (
    typeof obj.id === 'string' &&
    typeof obj.user_id === 'string' &&
    typeof obj.title === 'string' &&
    typeof obj.completed === 'boolean' &&
    (obj.status === null || typeof obj.status === 'string') &&
    typeof obj.created_at === 'string' &&
    typeof obj.updated_at === 'string'
  );
}

/**
 * Type guard for Label
 */
export function isLabel(value: unknown): value is Label {
  if (typeof value !== 'object' || value === null) return false;
  
  const obj = value as Record<string, unknown>;
  
  return (
    typeof obj.id === 'string' &&
    typeof obj.name === 'string' &&
    typeof obj.color === 'string' &&
    isValidHexColor(obj.color) &&
    typeof obj.user_id === 'string' &&
    typeof obj.created_at === 'string'
  );
}

/**
 * Type guard for User
 */
export function isUser(value: unknown): value is User {
  if (typeof value !== 'object' || value === null) return false;
  
  const obj = value as Record<string, unknown>;
  
  return (
    typeof obj._id === 'string' &&
    typeof obj.username === 'string' &&
    typeof obj.email === 'string' &&
    typeof obj.is_active === 'boolean'
  );
}

/**
 * Validates an array of Todos
 */
export function isTodoArray(value: unknown): value is Todo[] {
  return Array.isArray(value) && value.every(isTodo);
}

/**
 * Validates an array of Labels
 */
export function isLabelArray(value: unknown): value is Label[] {
  return Array.isArray(value) && value.every(isLabel);
}

/**
 * Safe type assertion with runtime check
 */
export function assertTodo(value: unknown): Todo {
  if (!isTodo(value)) {
    throw new TypeError('Value is not a valid Todo');
  }
  return value;
}

/**
 * Safe type assertion with runtime check
 */
export function assertLabel(value: unknown): Label {
  if (!isLabel(value)) {
    throw new TypeError('Value is not a valid Label');
  }
  return value;
}

/**
 * Safely parse API response
 */
export function parseApiResponse<T>(
  data: unknown,
  validator: (value: unknown) => value is T
): T | null {
  try {
    if (validator(data)) {
      return data;
    }
    return null;
  } catch {
    return null;
  }
}


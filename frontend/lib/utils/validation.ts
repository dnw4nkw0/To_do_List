/**
 * Validation Utilities
 * ====================
 * Comprehensive input validation for forms and user data.
 * FAANG-level validation with clear error messages.
 */

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

/**
 * Email validation
 */
export function validateEmail(email: string): ValidationResult {
  if (!email || email.trim().length === 0) {
    return { isValid: false, error: 'Email is required' };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { isValid: false, error: 'Please enter a valid email address (e.g., user@example.com)' };
  }

  if (email.length > 255) {
    return { isValid: false, error: 'Email is too long (maximum 255 characters)' };
  }

  return { isValid: true };
}

/**
 * Username validation
 */
export function validateUsername(username: string): ValidationResult {
  if (!username || username.trim().length === 0) {
    return { isValid: false, error: 'Username is required' };
  }

  if (username.length < 3) {
    return { isValid: false, error: 'Username must be at least 3 characters long' };
  }

  if (username.length > 50) {
    return { isValid: false, error: 'Username is too long (maximum 50 characters)' };
  }

  const usernameRegex = /^[a-zA-Z0-9_-]+$/;
  if (!usernameRegex.test(username)) {
    return { isValid: false, error: 'Username can only contain letters, numbers, hyphens, and underscores' };
  }

  return { isValid: true };
}

/**
 * Password validation
 * Updated requirement: Minimum 12 characters for enhanced security
 */
export function validatePassword(password: string): ValidationResult {
  if (!password || password.length === 0) {
    return { isValid: false, error: 'Password is required' };
  }

  if (password.length < 12) {
    return { isValid: false, error: 'Password must be at least 12 characters long for security' };
  }

  if (password.length > 128) {
    return { isValid: false, error: 'Password is too long (maximum 128 characters)' };
  }

  // Check for at least one letter and one number (basic strength)
  const hasLetter = /[a-zA-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  
  if (!hasLetter || !hasNumber) {
    return { isValid: false, error: 'Password must contain at least one letter and one number' };
  }

  return { isValid: true };
}

/**
 * Check if password meets minimum length (for legacy password checking)
 */
export function passwordMeetsMinimumLength(password: string, minLength: number = 12): boolean {
  return !!(password && password.length >= minLength);
}

/**
 * Task title validation
 */
export function validateTaskTitle(title: string): ValidationResult {
  if (!title || title.trim().length === 0) {
    return { isValid: false, error: 'Task title is required' };
  }

  if (title.length > 200) {
    return { isValid: false, error: 'Task title is too long (maximum 200 characters)' };
  }

  return { isValid: true };
}

/**
 * Task description validation
 */
export function validateTaskDescription(description: string): ValidationResult {
  if (description && description.length > 2000) {
    return { isValid: false, error: 'Task description is too long (maximum 2000 characters)' };
  }

  return { isValid: true };
}

/**
 * Date validation
 */
export function validateDate(date: string | Date): ValidationResult {
  if (!date) {
    return { isValid: false, error: 'Date is required' };
  }

  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  if (isNaN(dateObj.getTime())) {
    return { isValid: false, error: 'Invalid date format' };
  }

  // Check if date is too far in the past (before 1900)
  if (dateObj.getFullYear() < 1900) {
    return { isValid: false, error: 'Date is too far in the past' };
  }

  // Check if date is too far in the future (after 2100)
  if (dateObj.getFullYear() > 2100) {
    return { isValid: false, error: 'Date is too far in the future' };
  }

  return { isValid: true };
}

/**
 * Label name validation
 */
export function validateLabelName(name: string): ValidationResult {
  if (!name || name.trim().length === 0) {
    return { isValid: false, error: 'Label name is required' };
  }

  if (name.length < 2) {
    return { isValid: false, error: 'Label name must be at least 2 characters long' };
  }

  if (name.length > 50) {
    return { isValid: false, error: 'Label name is too long (maximum 50 characters)' };
  }

  return { isValid: true };
}

/**
 * Color hex validation
 */
export function validateColorHex(hex: string): ValidationResult {
  if (!hex) {
    return { isValid: false, error: 'Color is required' };
  }

  const hexRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
  if (!hexRegex.test(hex)) {
    return { isValid: false, error: 'Invalid color format (use #RRGGBB or #RGB)' };
  }

  return { isValid: true };
}

/**
 * Sanitize string input (prevent XSS)
 */
export function sanitizeInput(input: string): string {
  if (!input) return '';
  
  return input
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;')
    .trim();
}

/**
 * Validate all registration fields
 */
export function validateRegistration(data: {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
}): { isValid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};

  const usernameResult = validateUsername(data.username);
  if (!usernameResult.isValid) {
    errors.username = usernameResult.error!;
  }

  const emailResult = validateEmail(data.email);
  if (!emailResult.isValid) {
    errors.email = emailResult.error!;
  }

  const passwordResult = validatePassword(data.password);
  if (!passwordResult.isValid) {
    errors.password = passwordResult.error!;
  }

  if (data.password !== data.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Validate task creation data
 */
export function validateTaskData(data: {
  title: string;
  description?: string;
  due_date?: string;
}): { isValid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};

  const titleResult = validateTaskTitle(data.title);
  if (!titleResult.isValid) {
    errors.title = titleResult.error!;
  }

  if (data.description) {
    const descResult = validateTaskDescription(data.description);
    if (!descResult.isValid) {
      errors.description = descResult.error!;
    }
  }

  if (data.due_date) {
    const dateResult = validateDate(data.due_date);
    if (!dateResult.isValid) {
      errors.due_date = dateResult.error!;
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}


/**
 * Centralized Error Message System
 * =================================
 * Provides user-friendly, actionable error messages with solutions.
 * 
 * Design principles:
 * - Clear explanation of what went wrong
 * - Actionable steps to fix the issue
 * - No technical jargon
 * - Empathetic tone
 */

export interface ErrorMessage {
  title: string;
  message: string;
  solution: string;
}

/**
 * Error types that users might encounter
 */
export enum ErrorType {
  // Network errors
  NETWORK_ERROR = 'NETWORK_ERROR',
  TIMEOUT_ERROR = 'TIMEOUT_ERROR',
  SERVER_ERROR = 'SERVER_ERROR',
  
  // Authentication errors
  AUTH_EXPIRED = 'AUTH_EXPIRED',
  AUTH_INVALID = 'AUTH_INVALID',
  AUTH_REQUIRED = 'AUTH_REQUIRED',
  INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
  
  // Validation errors
  INVALID_INPUT = 'INVALID_INPUT',
  MISSING_FIELD = 'MISSING_FIELD',
  INVALID_EMAIL = 'INVALID_EMAIL',
  WEAK_PASSWORD = 'WEAK_PASSWORD',
  PASSWORD_MISMATCH = 'PASSWORD_MISMATCH',
  
  // Task errors
  TASK_NOT_FOUND = 'TASK_NOT_FOUND',
  TASK_UPDATE_FAILED = 'TASK_UPDATE_FAILED',
  TASK_DELETE_FAILED = 'TASK_DELETE_FAILED',
  TASK_CREATE_FAILED = 'TASK_CREATE_FAILED',
  
  // Label errors
  LABEL_NOT_FOUND = 'LABEL_NOT_FOUND',
  LABEL_UPDATE_FAILED = 'LABEL_UPDATE_FAILED',
  LABEL_DELETE_FAILED = 'LABEL_DELETE_FAILED',
  LABEL_CREATE_FAILED = 'LABEL_CREATE_FAILED',
  DUPLICATE_LABEL = 'DUPLICATE_LABEL',
  
  // User errors
  USER_NOT_FOUND = 'USER_NOT_FOUND',
  USER_UPDATE_FAILED = 'USER_UPDATE_FAILED',
  USERNAME_TAKEN = 'USERNAME_TAKEN',
  EMAIL_TAKEN = 'EMAIL_TAKEN',
  
  // Generic errors
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
  PERMISSION_DENIED = 'PERMISSION_DENIED',
}

/**
 * User-friendly error messages mapped to error types
 */
const errorMessages: Record<ErrorType, ErrorMessage> = {
  // Network errors
  [ErrorType.NETWORK_ERROR]: {
    title: 'Connection Problem',
    message: 'We\'re having trouble connecting to the server.',
    solution: 'Please check your internet connection and try again. If the problem persists, the server may be temporarily unavailable.',
  },
  [ErrorType.TIMEOUT_ERROR]: {
    title: 'Request Timed Out',
    message: 'The request took too long to complete.',
    solution: 'Your internet connection might be slow. Please try again in a moment.',
  },
  [ErrorType.SERVER_ERROR]: {
    title: 'Server Error',
    message: 'Something went wrong on our end.',
    solution: 'Please try again in a few moments. If the problem continues, contact support.',
  },
  
  // Authentication errors
  [ErrorType.AUTH_EXPIRED]: {
    title: 'Session Expired',
    message: 'Your session has expired for security reasons.',
    solution: 'Please log in again to continue using the app.',
  },
  [ErrorType.AUTH_INVALID]: {
    title: 'Authentication Error',
    message: 'Your session is no longer valid.',
    solution: 'Please log in again to continue.',
  },
  [ErrorType.AUTH_REQUIRED]: {
    title: 'Login Required',
    message: 'You need to be logged in to perform this action.',
    solution: 'Please log in or create an account to continue.',
  },
  [ErrorType.INVALID_CREDENTIALS]: {
    title: 'Login Failed',
    message: 'The username or password you entered is incorrect.',
    solution: 'Please double-check your credentials and try again. Make sure Caps Lock is off.',
  },
  
  // Validation errors
  [ErrorType.INVALID_INPUT]: {
    title: 'Invalid Input',
    message: 'The information you entered isn\'t valid.',
    solution: 'Please check your input and make sure all fields are filled out correctly.',
  },
  [ErrorType.MISSING_FIELD]: {
    title: 'Missing Information',
    message: 'Some required fields are empty.',
    solution: 'Please fill out all required fields marked with an asterisk (*).',
  },
  [ErrorType.INVALID_EMAIL]: {
    title: 'Invalid Email',
    message: 'The email address you entered doesn\'t look right.',
    solution: 'Please enter a valid email address (example: user@example.com).',
  },
  [ErrorType.WEAK_PASSWORD]: {
    title: 'Password Too Weak',
    message: 'Your password doesn\'t meet the security requirements.',
    solution: 'Use at least 12 characters with a mix of letters, numbers, and symbols for better security.',
  },
  [ErrorType.PASSWORD_MISMATCH]: {
    title: 'Passwords Don\'t Match',
    message: 'The passwords you entered don\'t match.',
    solution: 'Please make sure both password fields are identical.',
  },
  
  // Task errors
  [ErrorType.TASK_NOT_FOUND]: {
    title: 'Task Not Found',
    message: 'This task no longer exists or has been deleted.',
    solution: 'The page will refresh to show your current tasks.',
  },
  [ErrorType.TASK_UPDATE_FAILED]: {
    title: 'Couldn\'t Update Task',
    message: 'We couldn\'t save your changes to this task.',
    solution: 'Please try again. If the problem continues, try refreshing the page.',
  },
  [ErrorType.TASK_DELETE_FAILED]: {
    title: 'Couldn\'t Delete Task',
    message: 'We couldn\'t delete this task right now.',
    solution: 'Please try again in a moment. The task may have already been deleted.',
  },
  [ErrorType.TASK_CREATE_FAILED]: {
    title: 'Couldn\'t Create Task',
    message: 'We couldn\'t create your new task.',
    solution: 'Please check your input and try again. Make sure you\'ve filled out all required fields.',
  },
  
  // Label errors
  [ErrorType.LABEL_NOT_FOUND]: {
    title: 'Label Not Found',
    message: 'This label no longer exists or has been deleted.',
    solution: 'The page will refresh to show your current labels.',
  },
  [ErrorType.LABEL_UPDATE_FAILED]: {
    title: 'Couldn\'t Update Label',
    message: 'We couldn\'t save your changes to this label.',
    solution: 'Please try again. Make sure the label name is unique.',
  },
  [ErrorType.LABEL_DELETE_FAILED]: {
    title: 'Couldn\'t Delete Label',
    message: 'We couldn\'t delete this label right now.',
    solution: 'Tasks may still be using this label. Remove it from all tasks first, then try again.',
  },
  [ErrorType.LABEL_CREATE_FAILED]: {
    title: 'Couldn\'t Create Label',
    message: 'We couldn\'t create your new label.',
    solution: 'Please check that the label name is unique and try again.',
  },
  [ErrorType.DUPLICATE_LABEL]: {
    title: 'Duplicate Label',
    message: 'You already have a label with this name.',
    solution: 'Please choose a different name for your label.',
  },
  
  // User errors
  [ErrorType.USER_NOT_FOUND]: {
    title: 'User Not Found',
    message: 'We couldn\'t find your user account.',
    solution: 'Please try logging out and back in. If the problem persists, contact support.',
  },
  [ErrorType.USER_UPDATE_FAILED]: {
    title: 'Couldn\'t Update Profile',
    message: 'We couldn\'t save your profile changes.',
    solution: 'Please try again. Make sure your email and username aren\'t already taken.',
  },
  [ErrorType.USERNAME_TAKEN]: {
    title: 'Username Taken',
    message: 'This username is already in use.',
    solution: 'Please choose a different username.',
  },
  [ErrorType.EMAIL_TAKEN]: {
    title: 'Email Already Registered',
    message: 'An account with this email already exists.',
    solution: 'Please use a different email or try logging in if this is your account.',
  },
  
  // Generic errors
  [ErrorType.UNKNOWN_ERROR]: {
    title: 'Something Went Wrong',
    message: 'An unexpected error occurred.',
    solution: 'Please try again. If the problem continues, try refreshing the page.',
  },
  [ErrorType.PERMISSION_DENIED]: {
    title: 'Permission Denied',
    message: 'You don\'t have permission to perform this action.',
    solution: 'Make sure you\'re logged in with the correct account.',
  },
};

/**
 * Get user-friendly error message from error type
 */
export function getErrorMessage(errorType: ErrorType): ErrorMessage {
  return errorMessages[errorType] || errorMessages[ErrorType.UNKNOWN_ERROR];
}

/**
 * Parse API error response and return appropriate error type
 */
export function parseApiError(error: any): ErrorType {
  // Network errors
  if (!error.response) {
    if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
      return ErrorType.TIMEOUT_ERROR;
    }
    return ErrorType.NETWORK_ERROR;
  }

  const status = error.response?.status;
  const detail = error.response?.data?.detail?.toLowerCase() || '';

  // Authentication errors
  if (status === 401) {
    if (detail.includes('expired')) {
      return ErrorType.AUTH_EXPIRED;
    }
    if (detail.includes('invalid') || detail.includes('incorrect')) {
      return ErrorType.INVALID_CREDENTIALS;
    }
    return ErrorType.AUTH_INVALID;
  }

  // Permission errors
  if (status === 403) {
    return ErrorType.PERMISSION_DENIED;
  }

  // Not found errors
  if (status === 404) {
    if (detail.includes('task')) return ErrorType.TASK_NOT_FOUND;
    if (detail.includes('label')) return ErrorType.LABEL_NOT_FOUND;
    if (detail.includes('user')) return ErrorType.USER_NOT_FOUND;
    return ErrorType.UNKNOWN_ERROR;
  }

  // Validation errors
  if (status === 400 || status === 422) {
    if (detail.includes('email') && detail.includes('invalid')) {
      return ErrorType.INVALID_EMAIL;
    }
    if (detail.includes('password') && detail.includes('weak')) {
      return ErrorType.WEAK_PASSWORD;
    }
    if (detail.includes('username') && detail.includes('taken')) {
      return ErrorType.USERNAME_TAKEN;
    }
    if (detail.includes('email') && detail.includes('taken')) {
      return ErrorType.EMAIL_TAKEN;
    }
    if (detail.includes('duplicate') && detail.includes('label')) {
      return ErrorType.DUPLICATE_LABEL;
    }
    if (detail.includes('required') || detail.includes('missing')) {
      return ErrorType.MISSING_FIELD;
    }
    return ErrorType.INVALID_INPUT;
  }

  // Server errors
  if (status >= 500) {
    return ErrorType.SERVER_ERROR;
  }

  return ErrorType.UNKNOWN_ERROR;
}

/**
 * Format error message for display to user
 */
export function formatErrorMessage(error: any, context?: string): string {
  const errorType = parseApiError(error);
  const errorMsg = getErrorMessage(errorType);
  
  return `${errorMsg.title}\n\n${errorMsg.message}\n\n💡 ${errorMsg.solution}`;
}

/**
 * Show user-friendly error alert
 */
export function showErrorAlert(error: any, context?: string): void {
  const message = formatErrorMessage(error, context);
  alert(message);
}


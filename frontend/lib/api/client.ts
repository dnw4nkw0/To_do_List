/**
 * API Client Module
 * ==================
 * Centralized API client for all backend communication.
 * Handles authentication, request/response formatting, and error handling.
 * 
 * Features:
 * - Automatic JWT token injection
 * - Request/response interceptors
 * - Error handling and formatting
 * - Type-safe API calls
 */

import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';
import type {
  User,
  UserLogin,
  UserRegister,
  AuthToken,
  Todo,
  TodoCreate,
  TodoUpdate,
  CalendarRange,
  CalendarDay,
  UserStats,
  ApiError,
  TodoFilters,
  Label,
  LabelCreate,
  LabelUpdate
} from '@/types';

// ============================================================================
// CONFIGURATION
// ============================================================================

/**
 * Base URL for the API
 * Can be configured via environment variable
 */
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

/**
 * Token storage key in localStorage
 */
const TOKEN_KEY = 'auth_token';

// ============================================================================
// AXIOS INSTANCE
// ============================================================================

/**
 * Create axios instance with base configuration
 */
const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 second timeout
});

// ============================================================================
// REQUEST INTERCEPTOR
// ============================================================================

/**
 * Add JWT token to requests if available
 * This runs before every request
 */
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // Get token from localStorage
    const token = localStorage.getItem(TOKEN_KEY);
    
    // Add token to Authorization header if it exists
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// ============================================================================
// RESPONSE INTERCEPTOR
// ============================================================================

/**
 * Handle responses and errors globally
 */
apiClient.interceptors.response.use(
  (response) => {
    // Return successful response data
    return response;
  },
  (error: any) => {
    // Handle authentication errors
    if (error.response?.status === 401) {
      // Token expired or invalid
      // Clear token and redirect to login
      localStorage.removeItem(TOKEN_KEY);
      
      // Only redirect if not already on login page
      if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    
    // Format error for consistent handling
    const responseData: any = error.response?.data || {};
    const apiError: ApiError = {
      error: responseData.error || 'Request failed',
      message: responseData.message || error.message || 'An error occurred',
      detail: responseData.detail
    };
    
    return Promise.reject(apiError);
  }
);

// ============================================================================
// TOKEN MANAGEMENT
// ============================================================================

/**
 * Store JWT token in localStorage
 */
export const setAuthToken = (token: string): void => {
  localStorage.setItem(TOKEN_KEY, token);
};

/**
 * Get JWT token from localStorage
 */
export const getAuthToken = (): string | null => {
  return localStorage.getItem(TOKEN_KEY);
};

/**
 * Remove JWT token from localStorage
 */
export const removeAuthToken = (): void => {
  localStorage.removeItem(TOKEN_KEY);
};

/**
 * Check if user is authenticated (has valid token)
 */
export const isAuthenticated = (): boolean => {
  return !!getAuthToken();
};

// ============================================================================
// AUTHENTICATION API
// ============================================================================

/**
 * Register a new user
 */
export const register = async (userData: UserRegister): Promise<User> => {
  const response = await apiClient.post<User>('/api/auth/register', userData);
  return response.data;
};

/**
 * Login user and get JWT token
 */
export const login = async (credentials: UserLogin): Promise<AuthToken> => {
  // FastAPI OAuth2PasswordRequestForm expects form data, not JSON
  const formData = new URLSearchParams();
  formData.append('username', credentials.username);
  formData.append('password', credentials.password);
  
  const response = await apiClient.post<AuthToken>('/api/auth/login', formData, {
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
  });
  
  // Store token in localStorage
  setAuthToken(response.data.access_token);
  
  return response.data;
};

/**
 * Logout user (clear token)
 */
export const logout = (): void => {
  removeAuthToken();
};

/**
 * Get current user profile
 */
export const getCurrentUser = async (): Promise<User> => {
  const response = await apiClient.get<User>('/api/auth/me');
  return response.data;
};

/**
 * Check password strength
 */
export const checkPasswordStrength = async (password: string): Promise<any> => {
  const response = await apiClient.post('/api/auth/password-strength', null, {
    params: { password }
  });
  return response.data;
};

// ============================================================================
// TODO API
// ============================================================================

/**
 * Get all todos for current user
 */
export const getTodos = async (filters?: TodoFilters): Promise<Todo[]> => {
  const params: any = {};
  
  if (filters?.completed !== undefined) {
    params.completed = filters.completed;
  }
  if (filters?.label_ids && filters.label_ids.length > 0) {
    params.label_ids = filters.label_ids.join(',');
  }
  if (filters?.status) {
    params.status_filter = filters.status;
  }
  
  const response = await apiClient.get<Todo[]>('/api/todos', { params });
  return response.data;
};

/**
 * Get a single todo by ID
 */
export const getTodo = async (id: string): Promise<Todo> => {
  const response = await apiClient.get<Todo>(`/api/todos/${id}`);
  return response.data;
};

/**
 * Create a new todo
 */
export const createTodo = async (todo: TodoCreate): Promise<Todo> => {
  const response = await apiClient.post<Todo>('/api/todos', todo);
  return response.data;
};

/**
 * Update an existing todo
 */
export const updateTodo = async (id: string, updates: TodoUpdate): Promise<{ todo: Todo }> => {
  const response = await apiClient.put<{ todo: Todo }>(`/api/todos/${id}`, updates);
  return response.data;
};

/**
 * Delete a todo
 */
export const deleteTodo = async (id: string): Promise<void> => {
  await apiClient.delete(`/api/todos/${id}`);
};

/**
 * Toggle todo completion status
 */
export const toggleTodoComplete = async (id: string, currentStatus: boolean): Promise<{ todo: Todo }> => {
  const response = await apiClient.put<{ todo: Todo }>(`/api/todos/${id}`, {
    completed: !currentStatus
  });
  return response.data;
};

// ============================================================================
// CALENDAR API
// ============================================================================

/**
 * Get 14-day calendar view
 */
export const get14DayCalendar = async (startDate?: string): Promise<CalendarRange> => {
  const params: any = {};
  
  if (startDate) {
    params.start_date = startDate;
  }
  
  const response = await apiClient.get<CalendarRange>('/api/calendar/14-days', { params });
  return response.data;
};

/**
 * Get tasks for a specific day
 */
export const getDayTasks = async (date: string): Promise<CalendarDay> => {
  const response = await apiClient.get<CalendarDay>(`/api/calendar/day/${date}`);
  return response.data;
};

// ============================================================================
// LABEL API (Custom Priority Labels)
// ============================================================================

/**
 * Get all labels for current user
 */
export const getLabels = async (): Promise<Label[]> => {
  const response = await apiClient.get<Label[]>('/api/labels');
  return response.data;
};

/**
 * Get a single label by ID
 */
export const getLabel = async (id: string): Promise<Label> => {
  const response = await apiClient.get<Label>(`/api/labels/${id}`);
  return response.data;
};

/**
 * Create a new label
 */
export const createLabel = async (label: LabelCreate): Promise<Label> => {
  const response = await apiClient.post<Label>('/api/labels', label);
  return response.data;
};

/**
 * Update an existing label
 */
export const updateLabel = async (id: string, updates: LabelUpdate): Promise<Label> => {
  const response = await apiClient.put<Label>(`/api/labels/${id}`, updates);
  return response.data;
};

/**
 * Delete a label
 */
export const deleteLabel = async (id: string): Promise<void> => {
  await apiClient.delete(`/api/labels/${id}`);
};

// ============================================================================
// STATISTICS API
// ============================================================================

/**
 * Get user statistics
 */
export const getUserStats = async (): Promise<UserStats> => {
  const response = await apiClient.get<UserStats>('/api/stats/summary');
  return response.data;
};

// ============================================================================
// HEALTH CHECK API
// ============================================================================

/**
 * Check API health status
 */
export const checkHealth = async (): Promise<any> => {
  const response = await apiClient.get('/health');
  return response.data;
};

/**
 * Get API root info
 */
export const getApiInfo = async (): Promise<any> => {
  const response = await apiClient.get('/');
  return response.data;
};

// ============================================================================
// ERROR HANDLING UTILITIES
// ============================================================================

/**
 * Check if error is an API error
 */
export const isApiError = (error: any): error is ApiError => {
  return error && typeof error.error === 'string' && typeof error.message === 'string';
};

/**
 * Format error message for display
 */
export const formatErrorMessage = (error: any): string => {
  if (isApiError(error)) {
    return error.detail || error.message || 'An error occurred';
  }
  
  if (error instanceof Error) {
    return error.message;
  }
  
  return 'An unexpected error occurred';
};

/**
 * Check if user's password meets current requirements
 */
export const checkPasswordRequirements = async (): Promise<{
  needs_password_update: boolean;
  minimum_length: number;
  message: string;
}> => {
  const response = await apiClient.get('/api/auth/password-check');
  return response.data;
};

// Username Availability Check
export const checkUsernameAvailability = async (username: string): Promise<{
  available: boolean;
  username: string;
  message: string;
}> => {
  const response = await apiClient.get(`/api/auth/check-username/${encodeURIComponent(username)}`);
  return response.data;
};

// Password Reset
export const requestPasswordReset = async (email: string): Promise<{
  message: string;
  token?: string;
  expires_in?: string;
  demo_note?: string;
}> => {
  const response = await apiClient.post('/api/auth/forgot-password', { email });
  return response.data;
};

export const resetPasswordWithToken = async (
  token: string,
  newPassword: string
): Promise<{
  message: string;
  meets_requirements: boolean;
}> => {
  const response = await apiClient.post('/api/auth/reset-password', {
    token,
    new_password: newPassword
  });
  return response.data;
};

/**
 * 🎬 DEMO ONLY - Reset password without token
 * 
 * ⚠️ SECURITY WARNING: This bypasses token-based security
 * For demonstration purposes only when email service is unavailable
 * 
 * @param username - User's username
 * @param email - User's email (both must match)
 * @param newPassword - New password (min 12 characters)
 */
export const resetPasswordDemo = async (
  username: string,
  email: string,
  newPassword: string
): Promise<{
  message: string;
  username: string;
  demo_warning: string;
  meets_requirements: boolean;
}> => {
  const response = await apiClient.post('/api/auth/reset-password-demo', {
    username,
    email,
    new_password: newPassword
  });
  return response.data;
};

// Export the axios instance for advanced usage
export default apiClient;


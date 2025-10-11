/**
 * Type Definitions for To-Do List Application
 * ============================================
 * Central type definitions for the entire frontend application.
 * Ensures type safety across components and API calls.
 */

// ============================================================================
// ENUMERATIONS
// ============================================================================

/**
 * Task priority levels
 */
export enum TaskPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent'
}

/**
 * Task status options
 */
export enum TaskStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled'
}

// ============================================================================
// USER TYPES
// ============================================================================

/**
 * User registration data
 */
export interface UserRegister {
  username: string;
  email: string;
  password: string;
  full_name?: string;
}

/**
 * User login credentials
 */
export interface UserLogin {
  username: string;
  password: string;
}

/**
 * User profile data
 */
export interface User {
  _id: string;
  username: string;
  email: string;
  full_name?: string;
  created_at: string;
  is_active: boolean;
  password_updated_at?: string;
}

/**
 * Authentication token response
 */
export interface AuthToken {
  access_token: string;
  token_type: string;
  expires_in: number;
}

// ============================================================================
// TODO/TASK TYPES
// ============================================================================

/**
 * Todo item creation data
 */
export interface TodoCreate {
  title: string;
  description?: string;
  completed?: boolean;
  priority?: TaskPriority;
  status?: TaskStatus;
  due_date?: string; // ISO date string (YYYY-MM-DD)
  tags?: string[];
  label_ids?: string[]; // Custom label IDs
}

/**
 * Todo item update data (all fields optional)
 */
export interface TodoUpdate {
  title?: string;
  description?: string;
  completed?: boolean;
  priority?: TaskPriority;
  status?: TaskStatus;
  due_date?: string;
  tags?: string[];
  label_ids?: string[]; // Custom label IDs
}

/**
 * Complete todo item from API
 */
export interface Todo {
  id: string;
  user_id: string;
  title: string;
  description?: string | null;
  completed: boolean;
  priority: TaskPriority | null;
  status: TaskStatus;
  due_date?: string | null;
  tags: string[];
  label_ids?: string[] | null; // Custom label IDs
  created_at: string;
  updated_at: string;
}

// ============================================================================
// CALENDAR TYPES
// ============================================================================

/**
 * Single day in calendar with tasks
 */
export interface CalendarDay {
  date: string; // ISO date string
  tasks: Todo[];
  task_count: number;
  completed_count: number;
}

/**
 * 14-day calendar range data
 */
export interface CalendarRange {
  start_date: string;
  end_date: string;
  days: CalendarDay[];
  total_tasks: number;
}

// ============================================================================
// STATISTICS TYPES
// ============================================================================

/**
 * User task statistics
 */
export interface UserStats {
  total_tasks: number;
  completed_tasks: number;
  pending_tasks: number;
  total_labels: number;
  completion_rate: number;
  by_priority?: {
    [key in TaskPriority]: number;
  };
  by_status?: {
    [key in TaskStatus]: number;
  };
  overdue: number;
  due_today: number;
}

// ============================================================================
// API RESPONSE TYPES
// ============================================================================

/**
 * Generic API error response
 */
export interface ApiError {
  error: string;
  message: string;
  detail?: string;
}

/**
 * Generic success message
 */
export interface ApiMessage {
  message: string;
  detail?: string;
}

/**
 * Generic API response wrapper
 */
export interface ApiResponse<T> {
  data?: T;
  error?: ApiError;
  status: number;
}

// ============================================================================
// CONTEXT TYPES
// ============================================================================

/**
 * Authentication context state
 */
export interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: UserLogin) => Promise<void>;
  register: (userData: UserRegister) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

/**
 * Todo context state
 */
export interface TodoContextType {
  todos: Todo[];
  isLoading: boolean;
  error: string | null;
  fetchTodos: (filters?: TodoFilters) => Promise<void>;
  createTodo: (todo: TodoCreate) => Promise<Todo>;
  updateTodo: (id: string, updates: TodoUpdate) => Promise<Todo>;
  deleteTodo: (id: string) => Promise<void>;
  toggleComplete: (id: string) => Promise<void>;
}

// ============================================================================
// FILTER TYPES
// ============================================================================

/**
 * Todo list filtering options
 */
export interface TodoFilters {
  completed?: boolean;
  label_ids?: string[];
  status?: TaskStatus;
  search?: string;
}

// ============================================================================
// COMPONENT PROP TYPES
// ============================================================================

/**
 * Props for todo item component
 */
export interface TodoItemProps {
  todo: Todo;
  onUpdate: (id: string, updates: TodoUpdate) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onToggleComplete: (id: string) => Promise<void>;
}

/**
 * Props for calendar day component
 */
export interface CalendarDayProps {
  day: CalendarDay;
  isToday?: boolean;
  isSelected?: boolean;
  onSelect: (date: string) => void;
}

/**
 * Props for task form component
 */
export interface TaskFormProps {
  initialData?: TodoUpdate;
  onSubmit: (data: TodoCreate | TodoUpdate) => Promise<void>;
  onCancel: () => void;
  isEditing?: boolean;
}

// ============================================================================
// FORM TYPES
// ============================================================================

/**
 * Login form data
 */
export interface LoginFormData {
  username: string;
  password: string;
}

/**
 * Registration form data
 */
export interface RegisterFormData {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  full_name?: string;
}

// ============================================================================
// UTILITY TYPES
// ============================================================================

/**
 * Generic loading state
 */
export interface LoadingState {
  isLoading: boolean;
  error: string | null;
}

/**
 * Pagination info
 */
export interface PaginationInfo {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

/**
 * Sort options
 */
export interface SortOptions {
  field: keyof Todo;
  direction: 'asc' | 'desc';
}

/**
 * Color scheme for priority levels
 */
export type PriorityColorScheme = {
  [key in TaskPriority]: {
    bg: string;
    text: string;
    border: string;
    dot: string;
  };
};

/**
 * Color scheme for status
 */
export type StatusColorScheme = {
  [key in TaskStatus]: {
    bg: string;
    text: string;
    border: string;
  };
};

// ============================================================================
// LABEL TYPES (Custom Priority Labels)
// ============================================================================

/**
 * Custom label for task categorization
 * Replaces fixed priority levels with user-defined labels
 */
export interface Label {
  id: string;
  name: string;
  color: string; // Hex color code
  description?: string;
  user_id: string;
  created_at: string;
  updated_at?: string;
  task_count?: number;
}

/**
 * Label creation data
 */
export interface LabelCreate {
  name: string;
  color?: string;
  description?: string;
}

/**
 * Label update data
 */
export interface LabelUpdate {
  name?: string;
  color?: string;
  description?: string;
}

// ============================================================================
// TYPE GUARDS & UTILITIES
// ============================================================================

/**
 * Type guard to check if value is a valid TaskPriority
 */
export function isTaskPriority(value: unknown): value is TaskPriority {
  return typeof value === 'string' && Object.values(TaskPriority).includes(value as TaskPriority);
}

/**
 * Type guard to check if value is a valid TaskStatus
 */
export function isTaskStatus(value: unknown): value is TaskStatus {
  return typeof value === 'string' && Object.values(TaskStatus).includes(value as TaskStatus);
}

/**
 * Type guard to check if value is a Todo
 */
export function isTodo(value: unknown): value is Todo {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    'title' in value &&
    'completed' in value
  );
}

/**
 * Type guard to check if value is a Label
 */
export function isLabel(value: unknown): value is Label {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    'name' in value &&
    'color' in value
  );
}

/**
 * Utility type for readonly properties
 */
export type ReadonlyTodo = Readonly<Todo>;
export type ReadonlyLabel = Readonly<Label>;

/**
 * Utility type for partial updates with never for readonly fields
 */
export type TodoUpdateSafe = Omit<TodoUpdate, 'id' | 'user_id' | 'created_at'>;
export type LabelUpdateSafe = Omit<LabelUpdate, 'id' | 'user_id' | 'created_at'>;

/**
 * Utility type to extract keys of a specific type
 */
export type KeysOfType<T, V> = {
  [K in keyof T]-?: T[K] extends V ? K : never;
}[keyof T];

/**
 * Utility type for non-nullable fields
 */
export type NonNullableFields<T> = {
  [P in keyof T]: NonNullable<T[P]>;
};

/**
 * Strict Todo with all fields required (for validation)
 */
export type StrictTodo = Required<NonNullableFields<Todo>>;


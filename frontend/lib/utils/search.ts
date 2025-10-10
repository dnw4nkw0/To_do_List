/**
 * Search Utilities
 * ================
 * Secure client-side search implementation with sanitization.
 * Searches across multiple task fields with relevance scoring.
 */

import type { Todo, Label } from '@/types';

/**
 * Security: Escape special regex characters to prevent ReDoS attacks
 */
const escapeRegex = (str: string): string => {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

/**
 * Normalize string for case-insensitive comparison
 * Converts to lowercase and trims whitespace for consistent matching
 */
const normalize = (str: string | undefined | null): string => {
  if (!str) return '';
  return str.toLowerCase().trim();
};

/**
 * Status Aliases Mapping
 * Maps user-friendly search terms to internal status values
 * Supports case-insensitive matching for better UX
 */
const STATUS_ALIASES: Record<string, string[]> = {
  'completed': ['completed', 'done', 'finished', 'complete'],
  'pending': ['pending', 'todo', 'not started', 'waiting'],
  'in_progress': ['in_progress', 'in progress', 'working', 'active', 'started'],
  'cancelled': ['cancelled', 'canceled', 'stopped', 'abandoned']
};

/**
 * Check if query matches task status using aliases
 * Supports flexible status search with common English terms
 * 
 * @param taskStatus - The actual task status from database
 * @param query - The normalized search query
 * @returns True if query matches status or any of its aliases
 */
const matchesStatus = (taskStatus: string, query: string): boolean => {
  const normalizedStatus = normalize(taskStatus);
  
  // Direct status match
  if (normalizedStatus.includes(query)) {
    return true;
  }
  
  // Check aliases for each status type
  for (const [status, aliases] of Object.entries(STATUS_ALIASES)) {
    if (normalizedStatus === status) {
      // If task has this status, check if query matches any alias
      return aliases.some(alias => 
        alias.includes(query) || query.includes(alias)
      );
    }
  }
  
  return false;
};

/**
 * Search tasks by multiple criteria with robust matching
 * 
 * Performance: Uses compiled regex and optimized filtering
 * Security: Escapes regex special characters to prevent ReDoS
 * Consistency: Normalizes all comparisons for case-insensitive matching
 * Resilience: Fallback to string matching if regex fails
 * 
 * @param tasks - Array of tasks to search through
 * @param query - Search query string (pre-sanitized in SearchBar component)
 * @param labels - Array of available labels for label name matching
 * @returns Filtered array of tasks matching the search query
 */
export const searchTasks = (
  tasks: Todo[],
  query: string,
  labels: Label[]
): Todo[] => {
  // Empty query returns all tasks (optimization)
  if (!query || !query.trim()) {
    return tasks;
  }

  const normalizedQuery = normalize(query);
  const escapedQuery = escapeRegex(normalizedQuery);
  
  // Security: Compile regex once for performance and to prevent ReDoS attacks
  let searchRegex: RegExp;
  try {
    searchRegex = new RegExp(escapedQuery, 'i');
  } catch (e) {
    // Resilience: Invalid regex fallback to exact string matching
    if (process.env.NODE_ENV === 'development') {
      console.warn('Invalid search pattern, using fallback:', e);
    }
    return tasks.filter(task => 
      normalize(task.title).includes(normalizedQuery) ||
      normalize(task.description).includes(normalizedQuery)
    );
  }

  // Filter tasks using multiple search criteria
  return tasks.filter(task => {
    // 1. Search in title (highest priority)
    if (searchRegex.test(normalize(task.title))) {
      return true;
    }

    // 2. Search in description
    if (searchRegex.test(normalize(task.description))) {
      return true;
    }

    // 3. Search in status with alias support
    if (matchesStatus(task.status, normalizedQuery)) {
      return true;
    }

    // 4. Search in due date
    if (task.due_date && searchRegex.test(normalize(task.due_date))) {
      return true;
    }

    // 5. Search in label names
    if (task.label_ids && task.label_ids.length > 0) {
      const taskLabels = labels.filter(label => 
        task.label_ids!.includes(label.id)
      );
      
      for (const label of taskLabels) {
        if (searchRegex.test(normalize(label.name))) {
          return true;
        }
        if (searchRegex.test(normalize(label.description))) {
          return true;
        }
      }
    }

    // 6. Search in tags (legacy support)
    if (task.tags && task.tags.length > 0) {
      for (const tag of task.tags) {
        if (searchRegex.test(normalize(tag))) {
          return true;
        }
      }
    }

    return false;
  });
};

/**
 * Get search result statistics
 */
export const getSearchStats = (
  totalTasks: number,
  filteredTasks: number
): string => {
  if (totalTasks === filteredTasks) {
    return `Showing all ${totalTasks} task${totalTasks !== 1 ? 's' : ''}`;
  }
  
  return `Found ${filteredTasks} of ${totalTasks} task${totalTasks !== 1 ? 's' : ''}`;
};


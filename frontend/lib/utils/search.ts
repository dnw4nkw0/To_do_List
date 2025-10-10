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
 */
const normalize = (str: string | undefined | null): string => {
  if (!str) return '';
  return str.toLowerCase().trim();
};

/**
 * Search tasks by multiple criteria
 * 
 * @param tasks - Array of tasks to search
 * @param query - Search query string (pre-sanitized)
 * @param labels - Array of available labels for label name matching
 * @returns Filtered array of tasks matching the search query
 */
export const searchTasks = (
  tasks: Todo[],
  query: string,
  labels: Label[]
): Todo[] => {
  if (!query || !query.trim()) {
    return tasks;
  }

  const normalizedQuery = normalize(query);
  const escapedQuery = escapeRegex(normalizedQuery);
  
  // Security: Compile regex once for performance and safety
  let searchRegex: RegExp;
  try {
    searchRegex = new RegExp(escapedQuery, 'i');
  } catch (e) {
    // Invalid regex, fallback to exact string matching
    console.warn('Invalid search pattern:', e);
    return tasks.filter(task => 
      normalize(task.title).includes(normalizedQuery) ||
      normalize(task.description).includes(normalizedQuery)
    );
  }

  return tasks.filter(task => {
    // 1. Search in title
    if (searchRegex.test(normalize(task.title))) {
      return true;
    }

    // 2. Search in description
    if (searchRegex.test(normalize(task.description))) {
      return true;
    }

    // 3. Search in status
    if (searchRegex.test(normalize(task.status))) {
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


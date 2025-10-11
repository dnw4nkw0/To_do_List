/**
 * useTasks Hook
 * =============
 * A custom hook to fetch and manage all tasks.
 */

import { useState, useCallback, useEffect } from 'react';
import apiClient from '@/lib/api/client';
import type { Todo } from '@/types';

export function useTasks(refreshKey: number, viewMode: 'calendar' | 'list') {
  const [allTasks, setAllTasks] = useState<Todo[]>([]);
  const [tasksLoading, setTasksLoading] = useState(false);

  const fetchAllTasks = useCallback(async () => {
    try {
      setTasksLoading(true);
      const response = await apiClient.get('/api/todos');
      setAllTasks(response.data);
    } catch (error: any) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Failed to fetch tasks:', error.message);
      }
    } finally {
      setTasksLoading(false);
    }
  }, []);

  useEffect(() => {
    if (viewMode === 'calendar') {
      fetchAllTasks();
    }
  }, [refreshKey, viewMode, fetchAllTasks]);

  return { allTasks, tasksLoading, fetchAllTasks };
}

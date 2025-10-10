/**
 * List View Component
 * ===================
 * Displays tasks in chronological order grouped by days
 */

'use client';

import React, { useState, useEffect } from 'react';
import { format, parseISO, startOfToday, addDays } from 'date-fns';
import apiClient from '@/lib/api/client';
import EditTaskModal from '@/components/todo/EditTaskModal';
import type { Todo } from '@/types';

interface GroupedTasks {
  date: string;
  displayDate: string;
  tasks: Todo[];
  isToday: boolean;
  isPast: boolean;
}

export default function ListView() {
  const [groupedTasks, setGroupedTasks] = useState<GroupedTasks[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingTask, setEditingTask] = useState<Todo | null>(null);

  useEffect(() => {
    fetchAllTasks();
  }, []);

  const fetchAllTasks = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      const response = await apiClient.get('/api/todos');
      const tasks: Todo[] = response.data;
      
      // Group tasks by date
      const grouped = groupTasksByDate(tasks);
      setGroupedTasks(grouped);
    } catch (err: any) {
      setError(err.message || 'Failed to load tasks');
    } finally {
      setIsLoading(false);
    }
  };

  const groupTasksByDate = (tasks: Todo[]): GroupedTasks[] => {
    const today = startOfToday();
    const taskMap = new Map<string, Todo[]>();
    
    // Add tasks with due dates
    tasks.forEach(task => {
      if (task.due_date) {
        const dateKey = task.due_date;
        if (!taskMap.has(dateKey)) {
          taskMap.set(dateKey, []);
        }
        taskMap.get(dateKey)!.push(task);
      }
    });

    // Add tasks without due dates to "No Date" group
    const noDateTasks = tasks.filter(task => !task.due_date);
    if (noDateTasks.length > 0) {
      taskMap.set('no-date', noDateTasks);
    }

    // Convert to array and sort
    const grouped: GroupedTasks[] = [];
    
    // Sort dates
    const sortedDates = Array.from(taskMap.keys())
      .filter(key => key !== 'no-date')
      .sort();
    
    sortedDates.forEach(dateKey => {
      const date = parseISO(dateKey);
      const isToday = format(date, 'yyyy-MM-dd') === format(today, 'yyyy-MM-dd');
      const isPast = date < today && !isToday;
      
      grouped.push({
        date: dateKey,
        displayDate: format(date, 'EEEE, MMMM d, yyyy'),
        tasks: taskMap.get(dateKey)!,
        isToday,
        isPast
      });
    });

    // Add "No Date" group at the end
    if (taskMap.has('no-date')) {
      grouped.push({
        date: 'no-date',
        displayDate: 'No Due Date',
        tasks: taskMap.get('no-date')!,
        isToday: false,
        isPast: false
      });
    }

    return grouped;
  };

  const handleToggleComplete = async (task: Todo) => {
    try {
      const newStatus = task.status === 'completed' ? 'pending' : 'completed';
      await apiClient.put(`/api/todos/${task.id}`, {
        status: newStatus
      });
      fetchAllTasks(); // Refresh
    } catch (err) {
      console.error('Failed to update task:', err);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-red-500';
      case 'high': return 'bg-orange-500';
      case 'medium': return 'bg-blue-500';
      case 'low': return 'bg-gray-400';
      default: return 'bg-gray-400';
    }
  };

  const getPriorityTextColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'text-red-600 dark:text-red-400';
      case 'high': return 'text-orange-600 dark:text-orange-400';
      case 'medium': return 'text-blue-600 dark:text-blue-400';
      case 'low': return 'text-gray-600 dark:text-gray-400';
      default: return 'text-gray-600 dark:text-gray-400';
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-800">
        <div className="animate-pulse space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-20 bg-gray-200 dark:bg-gray-800 rounded"></div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-lg p-6 border border-gray-200 dark:border-gray-800">
        <div className="text-center text-red-600 dark:text-red-400">
          <p>Error: {error}</p>
        </div>
      </div>
    );
  }

  if (groupedTasks.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-lg p-12 text-center border border-gray-200 dark:border-gray-800">
        <svg className="w-16 h-16 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
        <h3 className="text-xl font-semibold text-gray-700 dark:text-gray-300 mb-2">No Tasks Yet</h3>
        <p className="text-gray-500 dark:text-gray-400">Click "Add Task" to create your first task</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {groupedTasks.map((group) => (
        <div 
          key={group.date} 
          className="bg-white dark:bg-gray-900 rounded-xl shadow-lg overflow-hidden border border-gray-200 dark:border-gray-800"
        >
          {/* Date Header */}
          <div className={`px-6 py-4 border-b border-gray-200 dark:border-gray-800 ${
            group.isToday 
              ? 'bg-blue-50 dark:bg-blue-950' 
              : group.isPast 
              ? 'bg-gray-50 dark:bg-gray-800' 
              : 'bg-white dark:bg-gray-900'
          }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h3 className="text-lg font-bold text-black dark:text-white">
                  {group.displayDate}
                </h3>
                {group.isToday && (
                  <span className="px-3 py-1 bg-blue-600 dark:bg-blue-500 text-white text-sm font-semibold rounded-full">
                    Today
                  </span>
                )}
                {group.isPast && (
                  <span className="px-3 py-1 bg-gray-400 dark:bg-gray-600 text-white text-sm font-semibold rounded-full">
                    Past
                  </span>
                )}
              </div>
              <span className="text-sm text-gray-600 dark:text-gray-400 font-medium">
                {group.tasks.length} task{group.tasks.length !== 1 ? 's' : ''}
              </span>
            </div>
          </div>

          {/* Tasks List */}
          <div className="divide-y divide-gray-200 dark:divide-gray-800">
            {group.tasks.map((task) => (
              <div
                key={task.id}
                className="px-6 py-4 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <div className="flex items-start gap-4">
                  {/* Checkbox */}
                  <button
                    onClick={() => handleToggleComplete(task)}
                    className="flex-shrink-0 mt-1"
                  >
                    <div className={`w-6 h-6 rounded border-2 flex items-center justify-center transition-all ${
                      task.status === 'completed'
                        ? 'bg-green-500 border-green-500'
                        : 'border-gray-300 dark:border-gray-600 hover:border-blue-500 dark:hover:border-blue-400'
                    }`}>
                      {task.status === 'completed' && (
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </div>
                  </button>

                  {/* Task Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      {/* Priority Dot */}
                      <div 
                        className={`w-3 h-3 rounded-full shadow-sm ${getPriorityColor(task.priority)}`}
                        title={`${task.priority} priority`}
                      />
                      
                      {/* Title */}
                      <h4 className={`font-semibold text-black dark:text-white ${
                        task.status === 'completed' ? 'line-through opacity-60' : ''
                      }`}>
                        {task.title}
                      </h4>

                      {/* Priority Badge */}
                      <span className={`px-2 py-0.5 text-xs font-semibold rounded ${getPriorityTextColor(task.priority)} uppercase`}>
                        {task.priority}
                      </span>
                    </div>

                    {/* Description */}
                    {task.description && (
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        {task.description}
                      </p>
                    )}

                    {/* Tags */}
                    {task.tags && task.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {task.tags.map((tag, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-xs rounded"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Status Badge & Edit Button */}
                  <div className="flex-shrink-0 flex items-center gap-2">
                    <span className={`inline-block px-3 py-1 text-xs font-semibold rounded-full ${
                      task.status === 'completed'
                        ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200'
                        : task.status === 'in_progress'
                        ? 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200'
                    }`}>
                      {task.status}
                    </span>
                    
                    {/* Edit Button */}
                    <button
                      onClick={() => setEditingTask(task)}
                      className="p-2 text-gray-500 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950 rounded-lg transition-all"
                      title="Edit task"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Edit Task Modal */}
      {editingTask && (
        <EditTaskModal
          isOpen={true}
          task={editingTask}
          onClose={() => setEditingTask(null)}
          onTaskUpdated={() => {
            fetchAllTasks();
            setEditingTask(null);
          }}
          onTaskDeleted={() => {
            fetchAllTasks();
            setEditingTask(null);
          }}
        />
      )}
    </div>
  );
}


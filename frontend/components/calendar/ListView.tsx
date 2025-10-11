/**
 * List View Component
 * ===================
 * Displays tasks in chronological order grouped by days
 */

'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { format, parseISO, startOfToday, addDays } from 'date-fns';
import apiClient from '@/lib/api/client';
import { getLabels } from '@/lib/api/client';
import EditTaskModal from '@/components/todo/EditTaskModal';
import SearchBar from '@/components/search/SearchBar';
import type { Todo, Label } from '@/types';
import { searchTasks, getSearchStats } from '@/lib/utils/search';
import { getPriorityOption } from '@/lib/constants/priorities';

interface GroupedTasks {
  date: string;
  displayDate: string;
  tasks: Todo[];
  isToday: boolean;
  isPast: boolean;
}

export type StatusFilter = 'all' | 'completed' | 'pending' | null;

export interface ListViewProps {
  onTaskUpdate?: () => void;
  statusFilter?: StatusFilter;
  onClearFilter?: () => void;
}

const ListView: React.FC<ListViewProps> = ({ onTaskUpdate, statusFilter = null, onClearFilter }) => {
  const [groupedTasks, setGroupedTasks] = useState<GroupedTasks[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingTask, setEditingTask] = useState<Todo | null>(null);
  const [labels, setLabels] = useState<Label[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [allTasks, setAllTasks] = useState<Todo[]>([]);

  useEffect(() => {
    fetchAllTasks();
    fetchLabels();
  }, []);

  const fetchLabels = async () => {
    try {
      const data = await getLabels();
      setLabels(data);
    } catch (err: any) {
      // Silently handle label loading failure
      if (process.env.NODE_ENV === 'development') {
        console.log('Label loading failed (non-critical):', err.message);
      }
    }
  };

  // Filter tasks based on search query and status filter
  const filteredTasks = useMemo(() => {
    let tasks = searchTasks(allTasks, searchQuery, labels);
    
    // Apply status filter
    if (statusFilter && statusFilter !== 'all') {
      if (statusFilter === 'completed') {
        tasks = tasks.filter(task => task.status === 'completed');
      } else if (statusFilter === 'pending') {
        tasks = tasks.filter(task => task.status === 'pending' || task.status === 'in_progress');
      }
    }
    
    return tasks;
  }, [allTasks, searchQuery, labels, statusFilter]);

  // Re-group tasks when filtered tasks change
  useEffect(() => {
    if (allTasks.length > 0) {
      const grouped = groupTasksByDate(filteredTasks);
      setGroupedTasks(grouped);
    }
  }, [filteredTasks]);

  // Search statistics
  const searchStats = useMemo(() => {
    return getSearchStats(allTasks.length, filteredTasks.length);
  }, [allTasks.length, filteredTasks.length]);

  const fetchAllTasks = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      const response = await apiClient.get('/api/todos');
      const tasks: Todo[] = response.data;
      setAllTasks(tasks);
      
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
      // Check if task has a valid ID
      const taskId = task.id || (task as any)._id;
      
      if (!taskId) {
        if (process.env.NODE_ENV === 'development') {
          console.warn('Task missing ID:', task);
        }
        alert('Failed to update task: Invalid task ID');
        return;
      }
      
      const newStatus = task.status === 'completed' ? 'pending' : 'completed';
      
      // Update the task
      await apiClient.put(`/api/todos/${taskId}`, {
        status: newStatus,
        completed: newStatus === 'completed'
      });
      
      // Refresh the task list
      await fetchAllTasks();
      
      // Notify parent component to refresh stats
      if (onTaskUpdate) {
        onTaskUpdate();
      }
    } catch (err: any) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Failed to update task:', {
          taskId: task.id || (task as any)._id,
          error: err.message,
          response: err?.response?.data,
          status: err?.response?.status
        });
      }
      alert(`Failed to toggle task status: ${err?.message || 'Please try again.'}`);
    }
  };


  if (isLoading) {
    return (
      <div className="rounded-xl shadow-lg p-6" style={{ background: 'var(--card-bg)', border: `1px solid var(--border)` }}>
        <div className="animate-pulse space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-20 rounded" style={{ background: 'var(--gray-200)' }}></div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl shadow-lg p-6" style={{ background: 'var(--card-bg)', border: `1px solid var(--border)` }}>
        <div className="text-center" style={{ color: 'var(--error)' }}>
          <p>Error: {error}</p>
        </div>
      </div>
    );
  }

  // Check if there are no tasks at all (not just filtered out)
  const hasNoTasksAtAll = allTasks.length === 0 && !isLoading;
  const hasNoSearchResults = allTasks.length > 0 && groupedTasks.length === 0 && searchQuery;

  // Show "No Tasks Yet" only when there are truly no tasks at all
  if (hasNoTasksAtAll) {
    return (
      <div className="rounded-xl shadow-lg p-12 text-center" style={{ background: 'var(--card-bg)', border: `1px solid var(--border)` }}>
        <svg className="w-16 h-16 mx-auto mb-4" fill="none" stroke="var(--gray-400)" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
        <h3 className="text-xl font-semibold mb-2" style={{ color: 'var(--foreground)' }}>No Tasks Yet</h3>
        <p style={{ color: 'var(--gray-600)' }}>Click "Add Task" to create your first task</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Search Bar - Always Visible */}
      <div>
        <SearchBar onSearchChange={setSearchQuery} />
        {searchQuery && (
          <p className="text-sm mt-2" style={{ color: 'var(--gray-600)' }}>
            {searchStats}
          </p>
        )}
      </div>

      {/* Active Filter Indicator */}
      {statusFilter && statusFilter !== 'all' && (
        <div 
          className="flex items-center justify-between p-4 rounded-lg"
          style={{ 
            background: statusFilter === 'completed' ? 'var(--success-light)' : 'var(--accent-light)',
            border: `2px solid ${statusFilter === 'completed' ? 'var(--success)' : 'var(--accent)'}`
          }}
        >
          <div className="flex items-center gap-3">
            <div 
              className="w-10 h-10 rounded-full flex items-center justify-center"
              style={{ 
                background: statusFilter === 'completed' ? 'var(--success)' : 'var(--accent)',
                color: 'white'
              }}
            >
              {statusFilter === 'completed' ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              )}
            </div>
            <div>
              <p className="font-semibold" style={{ color: 'var(--foreground)' }}>
                {statusFilter === 'completed' ? 'Completed Tasks' : 'Pending Tasks'}
              </p>
              <p className="text-sm" style={{ color: 'var(--gray-600)' }}>
                Showing {filteredTasks.length} {statusFilter} task{filteredTasks.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
          {onClearFilter && (
            <button
              onClick={onClearFilter}
              className="px-4 py-2 rounded-lg font-medium transition-all hover:opacity-80"
              style={{ 
                background: statusFilter === 'completed' ? 'var(--success)' : 'var(--accent)',
                color: 'white'
              }}
            >
              Clear Filter
            </button>
          )}
        </div>
      )}

      {statusFilter === 'all' && (
        <div 
          className="flex items-center justify-between p-4 rounded-lg"
          style={{ 
            background: 'var(--accent-light)',
            border: '2px solid var(--accent)'
          }}
        >
          <div className="flex items-center gap-3">
            <div 
              className="w-10 h-10 rounded-full flex items-center justify-center"
              style={{ 
                background: 'var(--accent)',
                color: 'white'
              }}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <div>
              <p className="font-semibold" style={{ color: 'var(--foreground)' }}>
                All Tasks
              </p>
              <p className="text-sm" style={{ color: 'var(--gray-600)' }}>
                Showing all {filteredTasks.length} task{filteredTasks.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
          {onClearFilter && (
            <button
              onClick={onClearFilter}
              className="px-4 py-2 rounded-lg font-medium transition-all hover:opacity-80"
              style={{ 
                background: 'var(--accent)',
                color: 'white'
              }}
            >
              Clear Filter
            </button>
          )}
        </div>
      )}

      {/* No Search Results Warning */}
      {hasNoSearchResults && (
        <div 
          className="rounded-xl shadow-lg p-8 text-center"
          style={{ 
            background: 'var(--card-bg)', 
            border: `2px solid var(--error)`,
          }}
        >
          <div className="flex flex-col items-center gap-4">
            <div 
              className="w-16 h-16 rounded-full flex items-center justify-center"
              style={{ background: 'var(--error-light)' }}
            >
              <svg 
                className="w-8 h-8" 
                fill="none" 
                stroke="var(--error)" 
                viewBox="0 0 24 24"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth={2} 
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" 
                />
              </svg>
            </div>
            
            <div>
              <h3 
                className="text-xl font-semibold mb-2" 
                style={{ color: 'var(--foreground)' }}
              >
                No Results Found
              </h3>
              <p 
                className="text-sm mb-4" 
                style={{ color: 'var(--gray-600)' }}
              >
                No tasks match your search query: <span className="font-semibold" style={{ color: 'var(--foreground)' }}>"{searchQuery}"</span>
              </p>
              <div 
                className="text-xs p-3 rounded-lg" 
                style={{ background: 'var(--gray-100)', color: 'var(--gray-700)' }}
              >
                <p className="font-semibold mb-2">💡 Search Tips:</p>
                <ul className="text-left space-y-1 ml-4">
                  <li>• Try different keywords</li>
                  <li>• Check spelling</li>
                  <li>• Use fewer words</li>
                  <li>• Search by label names or dates</li>
                  <li>• <span className="font-semibold">Status aliases:</span> "done", "finished" (completed); "todo", "waiting" (pending); "working", "active" (in progress)</li>
                </ul>
              </div>
            </div>
            
            <button
              onClick={() => setSearchQuery('')}
              className="px-4 py-2 rounded-lg font-medium transition-all hover:opacity-90"
              style={{
                background: 'var(--accent)',
                color: 'white'
              }}
            >
              Clear Search
            </button>
          </div>
        </div>
      )}

      {/* Task Groups */}
      {groupedTasks.map((group) => (
        <div 
          key={group.date} 
          className="rounded-xl shadow-lg overflow-hidden"
          style={{ 
            background: 'var(--card-bg)',
            border: `1px solid var(--border)`
          }}
        >
          {/* Date Header */}
          <div 
            className="px-6 py-4"
            style={{ 
              borderBottom: `1px solid var(--border)`,
              background: group.isToday ? 'var(--accent-light)' : group.isPast ? 'var(--gray-100)' : 'var(--card-bg)'
            }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h3 className="text-lg font-bold" style={{ color: 'var(--foreground)' }}>
                  {group.displayDate}
                </h3>
                {group.isToday && (
                  <span className="px-3 py-1 text-sm font-semibold rounded-full" 
                        style={{ 
                          background: 'var(--accent)',
                          color: 'var(--accent-foreground)'
                        }}>
                    Today
                  </span>
                )}
                {group.isPast && (
                  <span className="px-3 py-1 text-sm font-semibold rounded-full"
                        style={{
                          background: 'var(--gray-400)',
                          color: 'white'
                        }}>
                    Past
                  </span>
                )}
              </div>
              <span className="text-sm font-medium" style={{ color: 'var(--gray-600)' }}>
                {group.tasks.length} task{group.tasks.length !== 1 ? 's' : ''}
              </span>
            </div>
          </div>

          {/* Tasks List */}
          <div style={{ borderTop: `1px solid var(--border)` }}>
            {group.tasks.map((task, index) => (
              <div
                key={task.id}
                className="px-6 py-4 transition-colors"
                style={{ 
                  borderTop: index > 0 ? `1px solid var(--border)` : 'none'
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'var(--gray-100)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
              >
                <div className="flex items-start gap-4">
                  {/* Checkbox */}
                  <button
                    onClick={() => handleToggleComplete(task)}
                    className="flex-shrink-0 mt-1"
                  >
                    <div 
                      className="w-6 h-6 rounded border-2 flex items-center justify-center transition-all"
                      style={{
                        background: task.status === 'completed' ? 'var(--success)' : 'transparent',
                        borderColor: task.status === 'completed' ? 'var(--success)' : 'var(--border)'
                      }}
                      onMouseEnter={(e) => !task.completed && (e.currentTarget.style.borderColor = 'var(--accent)')}
                      onMouseLeave={(e) => !task.completed && (e.currentTarget.style.borderColor = 'var(--border)')}
                    >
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
                      {/* Label Dots */}
                      {task.label_ids && task.label_ids.length > 0 && (
                        <div className="flex items-center gap-1">
                          {task.label_ids.slice(0, 3).map((labelId) => {
                            const label = labels.find(l => l.id === labelId);
                            if (!label) return null;
                            return (
                              <div 
                                key={label.id}
                                className="w-3 h-3 rounded-full shadow-sm"
                                style={{ backgroundColor: label.color }}
                                title={label.name}
                              />
                            );
                          })}
                          {task.label_ids.length > 3 && (
                            <span className="text-xs" style={{ color: 'var(--gray-500)' }}>+{task.label_ids.length - 3}</span>
                          )}
                        </div>
                      )}
                      
                      {/* Title */}
                      <h4 
                        className={`font-semibold ${task.status === 'completed' ? 'line-through opacity-60' : ''}`}
                        style={{ color: 'var(--foreground)' }}
                      >
                        {task.title}
                      </h4>

                      {/* Priority Badge */}
                      {task.priority && (() => {
                        const priorityOption = getPriorityOption(task.priority);
                        if (!priorityOption) return null;
                        return (
                          <span 
                            className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-semibold border-2"
                            style={{
                              backgroundColor: 'transparent',
                              borderColor: priorityOption.color,
                              color: priorityOption.color
                            }}
                            title={`Priority: ${priorityOption.label}`}
                          >
                            <span>{priorityOption.icon}</span>
                            {priorityOption.label}
                          </span>
                        );
                      })()}
                      
                      {/* Label Badges */}
                      {task.label_ids && task.label_ids.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {task.label_ids.map((labelId) => {
                            const label = labels.find(l => l.id === labelId);
                            if (!label) return null;
                            return (
                              <span 
                                key={label.id}
                                className="px-2 py-0.5 text-xs font-semibold rounded"
                                style={{
                                  backgroundColor: label.color,
                                  color: '#FFFFFF'
                                }}
                              >
                                {label.name}
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Description */}
                    {task.description && (
                      <p className="text-sm mt-1" style={{ color: 'var(--gray-600)' }}>
                        {task.description}
                      </p>
                    )}

                    {/* Tags */}
                    {task.tags && task.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {task.tags.map((tag, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 text-xs rounded"
                            style={{ 
                              background: 'var(--gray-200)',
                              color: 'var(--foreground)'
                            }}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Status Badge & Edit Button */}
                  <div className="flex-shrink-0 flex items-center gap-2">
                    <span 
                      className="inline-block px-3 py-1 text-xs font-semibold rounded-full"
                      style={{
                        background: task.status === 'completed' 
                          ? 'var(--success-light)' 
                          : task.status === 'in_progress' 
                          ? 'var(--accent-light)' 
                          : 'var(--gray-200)',
                        color: task.status === 'completed' 
                          ? 'var(--success)' 
                          : task.status === 'in_progress' 
                          ? 'var(--accent)' 
                          : 'var(--foreground)'
                      }}
                    >
                      {task.status}
                    </span>
                    
                    {/* Edit Button */}
                    <button
                      onClick={() => setEditingTask(task)}
                      className="p-2 rounded-lg transition-all"
                      style={{ color: 'var(--gray-600)' }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.color = 'var(--accent)';
                        e.currentTarget.style.background = 'var(--accent-light)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.color = 'var(--gray-600)';
                        e.currentTarget.style.background = 'transparent';
                      }}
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
            // Notify parent component to refresh stats
            if (onTaskUpdate) {
              onTaskUpdate();
            }
          }}
          onTaskDeleted={() => {
            fetchAllTasks();
            setEditingTask(null);
            // Notify parent component to refresh stats
            if (onTaskUpdate) {
              onTaskUpdate();
            }
          }}
        />
      )}
    </div>
  );
};

export default ListView;


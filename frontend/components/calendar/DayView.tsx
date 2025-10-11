/**
 * Day View Component
 * ==================
 * Expandable view showing all tasks for a specific day.
 * Displays tasks with checkboxes for completion toggling.
 */

'use client';

import React, { useState, useEffect } from 'react';
import type { CalendarDay, Todo, TodoUpdate, Label } from '@/types';
import { formatDate, getRelativeDateText, isOverdue } from '@/lib/utils/dates';
import { getStatusColor } from '@/lib/utils/colors';
import { updateTodo, deleteTodo, getLabels } from '@/lib/api/client';
import { getPriorityOption } from '@/lib/constants/priorities';
import EditTaskModal from '@/components/todo/EditTaskModal';
import AddTaskModal from '@/components/todo/AddTaskModal';

/**
 * Props for DayView component
 */
interface DayViewProps {
  day: CalendarDay | null;
  onClose: () => void;
  onTaskUpdate: () => void;
}

/**
 * Day View Component
 */
export default function DayView({ day, onClose, onTaskUpdate }: DayViewProps) {
  // ========== STATE ==========
  const [updatingTasks, setUpdatingTasks] = useState<Set<string>>(new Set());
  const [editingTask, setEditingTask] = useState<Todo | null>(null);
  const [showAddTask, setShowAddTask] = useState(false);
  const [labels, setLabels] = useState<Label[]>([]);

  // ========== EFFECTS ==========
  useEffect(() => {
    if (day) {
      fetchLabels();
    }
  }, [day]);

  // ========== API CALLS ==========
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

  // ========== HANDLERS ==========

  /**
   * Toggle task completion
   */
  const handleToggleComplete = async (task: Todo) => {
    // Get task ID, handling both id and _id fields
    const taskId = task.id || (task as any)._id;
    
    if (!taskId) {
      if (process.env.NODE_ENV === 'development') {
        console.warn('Task missing ID:', task);
      }
      alert('Failed to update task: Invalid task ID');
      return;
    }
    
    try {
      setUpdatingTasks(prev => new Set(prev).add(taskId));
      
      const newCompleted = !task.completed;
      const newStatus = newCompleted ? 'completed' as any : 'pending' as any;
      
      await updateTodo(taskId, {
        completed: newCompleted,
        status: newStatus
      });
      
      // Refresh the calendar
      onTaskUpdate();
    } catch (error: any) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Failed to toggle task:', {
          taskId,
          error: error.message,
          response: error?.response?.data,
          status: error?.response?.status
        });
      }
      alert(`Failed to toggle task status: ${error?.message || 'Please try again.'}`);
    } finally {
      setUpdatingTasks(prev => {
        const newSet = new Set(prev);
        newSet.delete(taskId);
        return newSet;
      });
    }
  };

  /**
   * Delete task
   */
  const handleDeleteTask = async (taskId: string) => {
    if (!confirm('Are you sure you want to delete this task?')) {
      return;
    }

    try {
      await deleteTodo(taskId);
      onTaskUpdate();
    } catch (error: any) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Failed to delete task:', error.message);
      }
      // Silently fail - onTaskUpdate will refresh the view
    }
  };

  // ========== RENDER ==========

  if (!day) {
    return null;
  }

  const sortedTasks = [...day.tasks].sort((a, b) => {
    // Sort by: not completed first, then by creation time
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1;
    }
    
    return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
  });

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-2 sm:p-4 z-50">
      <div className="rounded-xl shadow-2xl max-w-2xl w-full max-h-[95vh] sm:max-h-[90vh] overflow-hidden flex flex-col" style={{ background: 'var(--card-bg)' }}>
        {/* Header */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                {formatDate(day.date)}
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                {getRelativeDateText(day.date)} • {day.task_count} task{day.task_count !== 1 ? 's' : ''}
              </p>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowAddTask(true)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium flex items-center gap-2 shadow-md"
                title="Add task for this day"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Add Task
              </button>
              
              <button
                onClick={onClose}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* Progress Bar */}
          {day.task_count > 0 && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
                <span>Progress</span>
                <span className="font-medium">
                  {day.completed_count} of {day.task_count} completed
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-green-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${(day.completed_count / day.task_count) * 100}%` }}
                ></div>
              </div>
            </div>
          )}
        </div>

        {/* Task List */}
        <div className="flex-1 overflow-y-auto p-6">
          {sortedTasks.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-gray-400 mb-4">
                <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <p className="text-gray-500 text-lg">No tasks for this day</p>
              <p className="text-gray-400 text-sm mt-2">Add a task to get started</p>
            </div>
          ) : (
            <div className="space-y-3">
              {sortedTasks.map((task) => {
                const isUpdating = updatingTasks.has(task.id);
                const statusColors = getStatusColor(task.status);
                const taskOverdue = isOverdue(task.due_date, task.completed);
                
                // Get labels for this task
                const taskLabels = task.label_ids 
                  ? labels.filter(label => task.label_ids!.includes(label.id))
                  : [];

                return (
                  <div
                    key={task.id}
                    className={`
                      p-4 rounded-lg border-2 transition-all
                      ${task.completed ? 'bg-gray-50 border-gray-200 opacity-75' : 'bg-white border-gray-300'}
                      ${taskOverdue ? 'border-red-300 bg-red-50' : ''}
                    `}
                  >
                    <div className="flex items-start gap-3">
                      {/* Checkbox */}
                      <button
                        onClick={() => handleToggleComplete(task)}
                        disabled={isUpdating}
                        className={`
                          flex-shrink-0 mt-1 w-5 h-5 rounded border-2 flex items-center justify-center
                          transition-all duration-200
                          ${task.completed 
                            ? 'bg-green-500 border-green-500' 
                            : 'border-gray-300 hover:border-green-500'
                          }
                          ${isUpdating ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                        `}
                      >
                        {task.completed && (
                          <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </button>

                      {/* Task Content */}
                      <div className="flex-1 min-w-0">
                        {/* Title */}
                        <h3 className={`font-medium ${task.completed ? 'line-through text-gray-500' : 'text-gray-900'}`}>
                          {task.title}
                        </h3>

                        {/* Description */}
                        {task.description && (
                          <p className={`text-sm mt-1 ${task.completed ? 'text-gray-400' : 'text-gray-600'}`}>
                            {task.description}
                          </p>
                        )}

                        {/* Badges */}
                        <div className="flex flex-wrap items-center gap-2 mt-2">
                          {/* Priority Badge */}
                          {task.priority && (() => {
                            const priorityOption = getPriorityOption(task.priority);
                            if (!priorityOption) return null;
                            return (
                              <span 
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border-2"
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
                          
                          {/* Custom Label Badges */}
                          {taskLabels.length > 0 ? (
                            taskLabels.map((label) => (
                              <span 
                                key={label.id}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium"
                                style={{
                                  backgroundColor: label.color,
                                  color: '#FFFFFF',
                                  border: `1px solid ${label.color}`
                                }}
                              >
                                <div 
                                  className="w-2 h-2 rounded-full"
                                  style={{ backgroundColor: 'rgba(255, 255, 255, 0.8)' }}
                                />
                                {label.name}
                              </span>
                            ))
                          ) : null}

                          {/* Status Badge */}
                          <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${statusColors.bg} ${statusColors.text} ${statusColors.border} border`}>
                            {task.status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                          </span>

                          {/* Overdue Badge */}
                          {taskOverdue && (
                            <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-red-100 text-red-700 border border-red-300">
                              Overdue
                            </span>
                          )}

                          {/* Tags */}
                          {task.tags && task.tags.length > 0 && task.tags.map((tag, index) => (
                            <span key={index} className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-purple-100 text-purple-700 border border-purple-300">
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex-shrink-0 flex gap-1">
                        {/* Edit Button */}
                        <button
                          onClick={() => setEditingTask(task)}
                          className="p-1 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                          title="Edit task"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        
                        {/* Delete Button */}
                        <button
                          onClick={() => handleDeleteTask(task.id)}
                          className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                          title="Delete task"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 bg-gray-50">
          <button
            onClick={onClose}
            className="w-full px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
          >
            Close
          </button>
        </div>
      </div>

      {/* Add Task Modal */}
      {showAddTask && (
        <AddTaskModal
          isOpen={true}
          onClose={() => setShowAddTask(false)}
          onTaskCreated={() => {
            onTaskUpdate();
            setShowAddTask(false);
          }}
          defaultDueDate={day.date}
        />
      )}

      {/* Edit Task Modal */}
      {editingTask && (
        <EditTaskModal
          isOpen={true}
          task={editingTask}
          onClose={() => setEditingTask(null)}
          onTaskUpdated={() => {
            onTaskUpdate();
            setEditingTask(null);
          }}
          onTaskDeleted={() => {
            onTaskUpdate();
            setEditingTask(null);
            onClose(); // Also close the day view
          }}
        />
      )}
    </div>
  );
}


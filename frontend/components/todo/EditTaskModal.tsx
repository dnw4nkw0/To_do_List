/**
 * Edit Task Modal Component
 * =========================
 * Modal for editing existing tasks with full CRUD capabilities
 * Themed with cosmic light/dark mode
 */

'use client';

import React, { useState, useEffect } from 'react';
import apiClient from '@/lib/api/client';
import { getLabels } from '@/lib/api/client';
import type { Todo, Label } from '@/types';
import RippleButton from '@/components/magicui/ripple-button';
import ShineBorder from '@/components/magicui/shine-border';
import { PRIORITY_OPTIONS } from '@/lib/constants/priorities';

interface EditTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTaskUpdated: () => void;
  onTaskDeleted?: () => void;
  task: Todo;
}

const STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending', icon: '⏳' },
  { value: 'in_progress', label: 'In Progress', icon: '🔄' },
  { value: 'completed', label: 'Completed', icon: '✅' }
];

const COLOR_OPTIONS = [
  { name: 'Red', value: '#EF4444' },
  { name: 'Orange', value: '#F97316' },
  { name: 'Yellow', value: '#EAB308' },
  { name: 'Green', value: '#22C55E' },
  { name: 'Blue', value: '#3B82F6' },
  { name: 'Purple', value: '#A855F7' },
  { name: 'Pink', value: '#EC4899' },
  { name: 'Gray', value: '#9CA3AF' },
];

export default function EditTaskModal({ 
  isOpen, 
  onClose, 
  onTaskUpdated, 
  onTaskDeleted,
  task 
}: EditTaskModalProps) {
  const [formData, setFormData] = useState({
    title: task.title,
    description: task.description || '',
    priority: task.priority,
    status: task.status,
    due_date: task.due_date || '',
    color: (task.tags && task.tags.length > 0) ? task.tags[0] : '#3B82F6'
  });
  const [labels, setLabels] = useState<Label[]>([]);
  const [selectedLabelIds, setSelectedLabelIds] = useState<string[]>(task.label_ids || []);
  const [isLoading, setIsLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [error, setError] = useState('');

  // Fetch labels when modal opens
  useEffect(() => {
    if (isOpen) {
      fetchLabels();
    }
  }, [isOpen]);

  // Update form when task changes
  useEffect(() => {
    setFormData({
      title: task.title,
      description: task.description || '',
      priority: task.priority,
      status: task.status,
      due_date: task.due_date || '',
      color: (task.tags && task.tags.length > 0) ? task.tags[0] : '#3B82F6'
    });
    setSelectedLabelIds(task.label_ids || []);
  }, [task]);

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

  const toggleLabel = (labelId: string) => {
    setSelectedLabelIds(prev => 
      prev.includes(labelId) 
        ? prev.filter(id => id !== labelId)
        : [...prev, labelId]
    );
  };

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const taskData: any = {
        title: formData.title,
        priority: formData.priority,
        status: formData.status,
        tags: [],
        label_ids: selectedLabelIds // Use custom labels
      };

      if (formData.description) {
        taskData.description = formData.description;
      }

      if (formData.due_date) {
        taskData.due_date = formData.due_date;
      }

      console.log('Updating task with data:', taskData);
      console.log('Label IDs being sent:', selectedLabelIds);

      const response = await apiClient.put(`/api/todos/${task.id || (task as any)._id}`, taskData);
      
      console.log('Task updated successfully:', response.data);
      
      onTaskUpdated();
      onClose();
    } catch (err: any) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Error updating task:', err.message, err.response?.data);
      }
      setError(err.response?.data?.detail || 'Failed to update task');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    const taskId = task.id || (task as any)._id;
    console.log('🗑️ Attempting to delete task:', taskId); // DEBUG
    try {
      await apiClient.delete(`/api/todos/${taskId}`);
      console.log('✅ Task deleted successfully'); // DEBUG
      if (onTaskDeleted) {
        onTaskDeleted();
      }
      onTaskUpdated();
      onClose();
    } catch (err: any) {
      console.error('❌ Delete failed:', err); // DEBUG
      setError(err.response?.data?.detail || err.message || 'Failed to delete task');
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm"
      style={{ background: 'rgba(0, 0, 0, 0.6)' }}
      onClick={(e) => {
        // Only close if clicking the backdrop itself
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <ShineBorder
        className="max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl"
        color="var(--gradient-stellar)"
        borderWidth={2}
        duration={14}
      >
        <div style={{ background: 'var(--card-bg)' }}>
          {/* Header */}
          <div 
            className="flex items-center justify-between p-6"
            style={{ borderBottom: `1px solid var(--border)` }}
          >
            <div className="flex items-center gap-3">
              <div 
                className="w-12 h-12 rounded-full flex items-center justify-center shadow-lg"
                style={{ background: 'var(--gradient-stellar)' }}
              >
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </div>
              <h2 
                className="text-2xl font-bold"
                style={{ color: 'var(--foreground)' }}
              >
                ✏️ Edit Task
              </h2>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg transition-all hover:scale-110"
              style={{ color: 'var(--gray-600)' }}
              aria-label="Close modal"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {error && (
              <div 
                className="px-4 py-3 rounded-lg border"
                style={{ 
                  background: 'var(--error-light)', 
                  borderColor: 'var(--error)',
                  color: 'var(--error)'
                }}
              >
                <p className="text-sm font-medium">{error}</p>
              </div>
            )}

            {/* Title */}
            <div>
              <label 
                className="block text-sm font-semibold mb-2"
                style={{ color: 'var(--foreground)' }}
              >
                Task Title *
              </label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-4 py-3 rounded-lg transition-all"
                style={{
                  border: `2px solid var(--border)`,
                  background: 'var(--input-bg)',
                  color: 'var(--foreground)'
                }}
                placeholder="Enter task title"
              />
            </div>

            {/* Description */}
            <div>
              <label 
                className="block text-sm font-semibold mb-2"
                style={{ color: 'var(--foreground)' }}
              >
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                className="w-full px-4 py-3 rounded-lg transition-all"
                style={{
                  border: `2px solid var(--border)`,
                  background: 'var(--input-bg)',
                  color: 'var(--foreground)'
                }}
                placeholder="Add task details..."
              />
            </div>

            {/* Due Date */}
            <div>
              <label 
                className="block text-sm font-semibold mb-2"
                style={{ color: 'var(--foreground)' }}
              >
                📅 Due Date
              </label>
              <input
                type="date"
                value={formData.due_date}
                onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                className="w-full px-4 py-3 rounded-lg transition-all"
                style={{
                  border: `2px solid var(--border)`,
                  background: 'var(--input-bg)',
                  color: 'var(--foreground)'
                }}
              />
            </div>

            {/* Status */}
            <div>
              <label 
                className="block text-sm font-semibold mb-3"
                style={{ color: 'var(--foreground)' }}
              >
                📊 Status
              </label>
              <div className="grid grid-cols-3 gap-3">
                {STATUS_OPTIONS.map((status) => (
                  <button
                    key={status.value}
                    type="button"
                    onClick={() => setFormData({ ...formData, status: status.value as any })}
                    className="px-4 py-3 rounded-lg font-medium transition-all hover:scale-105 active:scale-95"
                    style={{
                      border: formData.status === status.value 
                        ? `2px solid var(--accent)`
                        : `2px solid var(--border)`,
                      background: formData.status === status.value 
                        ? 'var(--accent-light)'
                        : 'var(--card-bg)',
                      color: 'var(--foreground)',
                      boxShadow: formData.status === status.value 
                        ? '0 4px 12px rgba(6, 182, 212, 0.3)'
                        : 'none'
                    }}
                  >
                    <div className="flex items-center justify-center gap-2">
                      <span className="text-lg">{status.icon}</span>
                      <span className="text-sm">{status.label}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Labels (Primary Categorization) */}
            <div>
              <label 
                className="block text-sm font-semibold mb-3"
                style={{ color: 'var(--foreground)' }}
              >
                🏷️ Labels (Select one or more)
              </label>
              
              {labels.length === 0 ? (
                <div 
                  className="p-4 rounded-lg border-2 border-dashed text-center"
                  style={{ 
                    borderColor: 'var(--border)',
                    color: 'var(--gray-600)'
                  }}
                >
                  <p className="text-sm">No labels yet. Create labels to organize your tasks!</p>
                  <p className="text-xs mt-1" style={{ color: 'var(--gray-500)' }}>
                    Go to Actions → Labels to create your first label
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {labels.map((label) => {
                      const isSelected = selectedLabelIds.includes(label.id);
                      return (
                        <button
                          key={label.id}
                          type="button"
                          onClick={() => toggleLabel(label.id)}
                          className="px-3 py-2 rounded-lg font-medium transition-all hover:scale-105"
                          style={{
                            backgroundColor: isSelected ? label.color : 'transparent',
                            border: `2px solid ${label.color}`,
                            color: isSelected ? '#FFFFFF' : 'var(--foreground)',
                            boxShadow: isSelected ? `0 4px 12px ${label.color}60` : 'none'
                          }}
                        >
                          <div className="flex items-center gap-2">
                            <div 
                              className="w-3 h-3 rounded-full"
                              style={{ 
                                backgroundColor: isSelected ? '#FFFFFF' : label.color,
                                border: isSelected ? '1px solid rgba(255,255,255,0.3)' : 'none'
                              }}
                            />
                            <span>{label.name}</span>
                            {isSelected && (
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                              </svg>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  
                  {/* Selected Labels Preview */}
                  {selectedLabelIds.length > 0 && (
                    <div 
                      className="p-3 rounded-lg"
                      style={{ 
                        background: 'var(--accent-light)',
                        border: '1px solid var(--border)'
                      }}
                    >
                      <p className="text-xs font-semibold mb-2" style={{ color: 'var(--gray-600)' }}>
                        Selected Labels ({selectedLabelIds.length}):
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {selectedLabelIds.map(labelId => {
                          const label = labels.find(l => l.id === labelId);
                          if (!label) return null;
                          return (
                            <span 
                              key={labelId}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium"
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
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Priority (Optional/Legacy) */}
            <details className="group">
              <summary 
                className="cursor-pointer list-none flex items-center gap-2 text-sm font-semibold mb-3"
                style={{ color: 'var(--gray-600)' }}
              >
                <svg 
                  className="w-4 h-4 transition-transform group-open:rotate-90" 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
                Advanced: Priority Level (Optional)
              </summary>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-2">
                {PRIORITY_OPTIONS.map((priority) => {
                  const isSelected = formData.priority === priority.value;
                  return (
                    <button
                      key={priority.value}
                      type="button"
                      onClick={() => setFormData({ 
                        ...formData, 
                        priority: isSelected ? null : priority.value as any 
                      })}
                      className="px-4 py-2 rounded-lg font-medium transition-all text-sm hover:scale-105 active:scale-95"
                      style={{
                        border: isSelected 
                          ? `2px solid ${priority.color}`
                          : `2px solid var(--border)`,
                        background: isSelected 
                          ? `${priority.color}15`
                          : 'var(--card-bg)',
                        color: 'var(--foreground)',
                        opacity: 0.7
                      }}
                    >
                      <div className="flex items-center justify-center gap-1.5">
                        <span>{priority.icon}</span>
                        {priority.label}
                        {isSelected && (
                          <span className="ml-1 text-xs">✓</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs mt-2" style={{ color: 'var(--gray-500)' }}>
                💡 Click a selected priority to unselect it
              </p>
            </details>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4">
              {/* Delete Button */}
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="px-6 py-3 rounded-lg font-semibold flex items-center gap-2 transition-all hover:scale-105 active:scale-95"
                style={{
                  border: '2px solid var(--error)',
                  background: 'var(--card-bg)',
                  color: 'var(--error)'
                }}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Delete
              </button>

              {/* Cancel Button */}
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-6 py-3 rounded-lg font-semibold transition-all hover:scale-105 active:scale-95"
                style={{
                  border: `2px solid var(--border)`,
                  background: 'var(--card-bg)',
                  color: 'var(--gray-600)'
                }}
              >
                Cancel
              </button>

              {/* Save Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 px-6 py-3 rounded-lg font-semibold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:scale-105 active:scale-95"
                style={{
                  background: 'var(--gradient-stellar)',
                  color: '#FFFFFF',
                  boxShadow: '0 4px 14px rgba(6, 182, 212, 0.5)'
                }}
              >
                {isLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Saving...
                  </span>
                ) : (
                  '💾 Save Changes'
                )}
              </button>
            </div>
          </form>
        </div>
      </ShineBorder>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div 
          className="fixed inset-0 z-[60] flex items-center justify-center backdrop-blur-sm"
          style={{ background: 'rgba(0, 0, 0, 0.7)' }}
          onClick={(e) => {
            console.log('🔴 Delete confirmation backdrop clicked', e.target, e.currentTarget);
            // Only close if clicking the backdrop itself, not the modal content
            if (e.target === e.currentTarget) {
              console.log('✅ Closing delete confirmation (clicked backdrop)');
              setShowDeleteConfirm(false);
            } else {
              console.log('⏸️ Not closing (clicked modal content)');
            }
          }}
        >
          <div
            onClick={(e) => {
              console.log('🛑 Modal content clicked - stopping propagation');
              e.stopPropagation();
            }}
            className="max-w-md w-full mx-4"
          >
            <ShineBorder
              className="rounded-xl shadow-2xl"
              color="#EF4444"
              borderWidth={2}
              duration={10}
            >
              <div 
                className="p-6"
                style={{ background: 'var(--card-bg)' }}
              >
              <div className="text-center">
                <div 
                  className="w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center"
                  style={{ background: 'var(--error-light)' }}
                >
                  <svg className="w-8 h-8" style={{ color: 'var(--error)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <h3 
                  className="text-xl font-bold mb-2"
                  style={{ color: 'var(--foreground)' }}
                >
                  Delete Task?
                </h3>
                <p 
                  className="mb-6"
                  style={{ color: 'var(--gray-600)' }}
                >
                  Are you sure you want to delete "{task.title}"? This action cannot be undone.
                </p>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(false)}
                    disabled={isDeleting}
                    className="flex-1 px-4 py-2 rounded-lg font-semibold transition-all hover:scale-105 active:scale-95"
                    style={{
                      border: `2px solid var(--border)`,
                      background: 'var(--card-bg)',
                      color: 'var(--gray-600)'
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={isDeleting}
                    className="flex-1 px-4 py-2 rounded-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:scale-105 active:scale-95"
                    style={{
                      background: 'var(--error)',
                      color: '#FFFFFF',
                      boxShadow: '0 4px 12px rgba(239, 68, 68, 0.4)'
                    }}
                  >
                    {isDeleting ? (
                      <span className="flex items-center justify-center gap-2">
                        <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Deleting...
                      </span>
                    ) : (
                      'Delete'
                    )}
                  </button>
                </div>
              </div>
              </div>
            </ShineBorder>
          </div>
        </div>
      )}
    </div>
  );
}


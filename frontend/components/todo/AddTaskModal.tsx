/**
 * Add Task Modal Component
 * ========================
 * Modal for creating new tasks with custom date, priority, and dot color
 */

'use client';

import React, { useState, useEffect } from 'react';
import apiClient from '@/lib/api/client';

interface AddTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTaskCreated: () => void;
  defaultDueDate?: string;
}

const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low', color: '#9CA3AF' },
  { value: 'medium', label: 'Medium', color: '#3B82F6' },
  { value: 'high', label: 'High', color: '#F97316' },
  { value: 'urgent', label: 'Urgent', color: '#EF4444' }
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

export default function AddTaskModal({ isOpen, onClose, onTaskCreated, defaultDueDate }: AddTaskModalProps) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'medium',
    due_date: defaultDueDate || '',
    color: '#3B82F6'
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // Update due_date when defaultDueDate prop changes
  useEffect(() => {
    if (defaultDueDate) {
      setFormData(prev => ({ ...prev, due_date: defaultDueDate }));
    }
  }, [defaultDueDate]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const taskData: any = {
        title: formData.title,
        priority: formData.priority,
        status: 'pending',
        tags: [formData.color] // Store color as a tag for now
      };

      if (formData.description) {
        taskData.description = formData.description;
      }

      if (formData.due_date) {
        taskData.due_date = formData.due_date;
      }

      await apiClient.post('/api/todos', taskData);
      
      // Reset form
      setFormData({
        title: '',
        description: '',
        priority: 'medium',
        due_date: '',
        color: '#3B82F6'
      });
      
      onTaskCreated();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to create task');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm" onClick={onClose}>
      <div 
        className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto border-2 border-blue-800 dark:border-blue-600"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-800 dark:bg-blue-600 rounded-full flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-black dark:text-white">Add New Task</h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg">
              <p className="text-sm">{error}</p>
            </div>
          )}

          {/* Title */}
          <div>
            <label className="block text-sm font-semibold text-black dark:text-white mb-2">
              Task Title *
            </label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-800 dark:focus:ring-blue-600 focus:border-blue-800 dark:focus:border-blue-600 text-black dark:text-white bg-white dark:bg-gray-800 transition"
              placeholder="Enter task title"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-semibold text-black dark:text-white mb-2">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-800 dark:focus:ring-blue-600 focus:border-blue-800 dark:focus:border-blue-600 text-black dark:text-white bg-white dark:bg-gray-800 transition"
              placeholder="Add task details..."
            />
          </div>

          {/* Due Date */}
          <div>
            <label className="block text-sm font-semibold text-black dark:text-white mb-2">
              Due Date
            </label>
            <input
              type="date"
              value={formData.due_date}
              onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
              className="w-full px-4 py-3 border-2 border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-800 dark:focus:ring-blue-600 focus:border-blue-800 dark:focus:border-blue-600 text-black dark:text-white bg-white dark:bg-gray-800 transition"
            />
          </div>

          {/* Priority */}
          <div>
            <label className="block text-sm font-semibold text-black dark:text-white mb-3">
              Priority Level
            </label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {PRIORITY_OPTIONS.map((priority) => (
                <button
                  key={priority.value}
                  type="button"
                  onClick={() => setFormData({ ...formData, priority: priority.value })}
                  className={`px-4 py-3 rounded-lg font-medium transition-all border-2 ${
                    formData.priority === priority.value
                      ? 'border-blue-800 dark:border-blue-600 bg-blue-50 dark:bg-blue-950 text-black dark:text-white shadow-lg'
                      : 'border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:border-blue-400'
                  }`}
                >
                  <div className="flex items-center justify-center gap-2">
                    <div 
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: priority.color }}
                    />
                    <span>{priority.label}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Color Picker */}
          <div>
            <label className="block text-sm font-semibold text-black dark:text-white mb-3">
              Dot Color (for calendar)
            </label>
            <div className="grid grid-cols-4 md:grid-cols-8 gap-3">
              {COLOR_OPTIONS.map((color) => (
                <button
                  key={color.value}
                  type="button"
                  onClick={() => setFormData({ ...formData, color: color.value })}
                  className={`relative w-full aspect-square rounded-lg transition-all ${
                    formData.color === color.value
                      ? 'ring-4 ring-blue-800 dark:ring-blue-600 ring-offset-2 dark:ring-offset-gray-900 scale-110'
                      : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: color.value }}
                  title={color.name}
                >
                  {formData.color === color.value && (
                    <svg className="w-full h-full text-white p-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </button>
              ))}
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
              Selected color will appear as a dot on the calendar
            </p>
          </div>

          {/* Buttons */}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 border-2 border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 px-6 py-3 bg-blue-800 dark:bg-blue-600 text-white rounded-lg hover:bg-blue-900 dark:hover:bg-blue-500 transition font-semibold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Creating...' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/**
 * Add Task Modal Component
 * ========================
 * Modal for creating new tasks with custom date, priority, and dot color
 * Themed with cosmic light/dark mode
 */

'use client';

import React, { useState, useEffect } from 'react';
import apiClient from '@/lib/api/client';
import RippleButton from '@/components/magicui/ripple-button';
import ShineBorder from '@/components/magicui/shine-border';

interface AddTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTaskCreated: () => void;
  defaultDueDate?: string;
}

const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low', color: '#A855F7' },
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
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm" 
      style={{ background: 'rgba(0, 0, 0, 0.6)' }}
      onClick={onClose}
    >
      <ShineBorder
        className="max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl"
        color="var(--gradient-cosmic)"
        borderWidth={2}
        duration={14}
        onClick={(e: React.MouseEvent) => e.stopPropagation()}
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
                style={{ background: 'var(--gradient-cosmic)' }}
              >
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <h2 
                className="text-2xl font-bold"
                style={{ color: 'var(--foreground)' }}
              >
                ✨ Add New Task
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

            {/* Priority */}
            <div>
              <label 
                className="block text-sm font-semibold mb-3"
                style={{ color: 'var(--foreground)' }}
              >
                ⚡ Priority Level
              </label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {PRIORITY_OPTIONS.map((priority) => (
                  <RippleButton
                    key={priority.value}
                    onClick={() => setFormData({ ...formData, priority: priority.value })}
                    className="px-4 py-3 rounded-lg font-medium transition-all"
                    style={{
                      border: formData.priority === priority.value 
                        ? `2px solid ${priority.color}`
                        : `2px solid var(--border)`,
                      background: formData.priority === priority.value 
                        ? `${priority.color}15`
                        : 'var(--card-bg)',
                      color: 'var(--foreground)',
                      boxShadow: formData.priority === priority.value 
                        ? `0 4px 12px ${priority.color}40`
                        : 'none'
                    }}
                    rippleColor={`${priority.color}60`}
                  >
                    <div className="flex items-center justify-center gap-2">
                      <div 
                        className="w-3 h-3 rounded-full shadow-md"
                        style={{ backgroundColor: priority.color }}
                      />
                      <span>{priority.label}</span>
                    </div>
                  </RippleButton>
                ))}
              </div>
            </div>

            {/* Color Picker */}
            <div>
              <label 
                className="block text-sm font-semibold mb-3"
                style={{ color: 'var(--foreground)' }}
              >
                🎨 Dot Color (for calendar)
              </label>
              <div className="grid grid-cols-4 md:grid-cols-8 gap-3">
                {COLOR_OPTIONS.map((color) => (
                  <button
                    key={color.value}
                    type="button"
                    onClick={() => setFormData({ ...formData, color: color.value })}
                    className="relative w-full aspect-square rounded-lg transition-all hover:scale-105"
                    style={{ 
                      backgroundColor: color.value,
                      boxShadow: formData.color === color.value 
                        ? `0 0 0 4px var(--accent), 0 4px 12px ${color.value}60`
                        : '0 2px 4px rgba(0,0,0,0.1)',
                      transform: formData.color === color.value ? 'scale(1.1)' : 'scale(1)'
                    }}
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
              <p 
                className="text-sm mt-2"
                style={{ color: 'var(--gray-600)' }}
              >
                ✨ Selected color will appear as a dot on the calendar
              </p>
            </div>

            {/* Buttons */}
            <div className="flex gap-3 pt-4">
              <RippleButton
                onClick={onClose}
                className="flex-1 px-6 py-3 rounded-lg font-semibold transition-all"
                style={{
                  border: `2px solid var(--border)`,
                  background: 'var(--card-bg)',
                  color: 'var(--gray-600)'
                }}
                rippleColor="rgba(128, 128, 128, 0.3)"
              >
                Cancel
              </RippleButton>
              <RippleButton
                onClick={handleSubmit}
                disabled={isLoading}
                className="flex-1 px-6 py-3 rounded-lg font-semibold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                style={{
                  background: 'var(--gradient-cosmic)',
                  color: '#FFFFFF',
                  boxShadow: '0 4px 14px rgba(59, 130, 246, 0.5)'
                }}
                rippleColor="rgba(255, 255, 255, 0.6)"
              >
                {isLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Creating...
                  </span>
                ) : (
                  '✨ Create Task'
                )}
              </RippleButton>
            </div>
          </form>
        </div>
      </ShineBorder>
    </div>
  );
}

/**
 * Label Manager Component
 * ========================
 * Allows users to create, edit, and delete custom labels/priority tags
 */

'use client';

import React, { useState, useEffect } from 'react';
import type { Label, LabelCreate } from '@/types';
import { getLabels, createLabel, updateLabel, deleteLabel } from '@/lib/api/client';

interface LabelManagerProps {
  isOpen: boolean;
  onClose: () => void;
  onLabelsUpdated?: () => void;
}

// Preset color palette for labels
const COLOR_PALETTE = [
  '#EF4444', // Red
  '#F97316', // Orange
  '#F59E0B', // Amber
  '#EAB308', // Yellow
  '#84CC16', // Lime
  '#22C55E', // Green
  '#10B981', // Emerald
  '#14B8A6', // Teal
  '#06B6D4', // Cyan
  '#0EA5E9', // Sky
  '#3B82F6', // Blue
  '#6366F1', // Indigo
  '#8B5CF6', // Violet
  '#A855F7', // Purple
  '#D946EF', // Fuchsia
  '#EC4899', // Pink
];

export default function LabelManager({ isOpen, onClose, onLabelsUpdated }: LabelManagerProps) {
  const [labels, setLabels] = useState<Label[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingLabel, setEditingLabel] = useState<Label | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Form state
  const [formName, setFormName] = useState('');
  const [formColor, setFormColor] = useState('#3B82F6');
  const [formDescription, setFormDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchLabels();
    }
  }, [isOpen]);

  const fetchLabels = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await getLabels();
      setLabels(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load labels');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateLabel = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formName.trim()) {
      alert('Label name is required');
      return;
    }

    try {
      setIsSubmitting(true);
      const labelData: LabelCreate = {
        name: formName.trim(),
        color: formColor,
        description: formDescription.trim() || undefined,
      };

      await createLabel(labelData);
      
      // Reset form
      setFormName('');
      setFormColor('#3B82F6');
      setFormDescription('');
      setShowCreateForm(false);
      
      // Refresh labels
      await fetchLabels();
      onLabelsUpdated?.();
    } catch (err: any) {
      alert(err.message || 'Failed to create label');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateLabel = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!editingLabel) return;

    try {
      setIsSubmitting(true);
      await updateLabel(editingLabel.id, {
        name: formName.trim() || undefined,
        color: formColor,
        description: formDescription.trim() || undefined,
      });
      
      // Reset form
      setEditingLabel(null);
      setFormName('');
      setFormColor('#3B82F6');
      setFormDescription('');
      
      // Refresh labels
      await fetchLabels();
      onLabelsUpdated?.();
    } catch (err: any) {
      alert(err.message || 'Failed to update label');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteLabel = async (labelId: string) => {
    if (!confirm('Are you sure you want to delete this label? Tasks using this label will not be affected.')) {
      return;
    }

    try {
      await deleteLabel(labelId);
      await fetchLabels();
      onLabelsUpdated?.();
    } catch (err: any) {
      alert(err.message || 'Failed to delete label');
    }
  };

  const startEditLabel = (label: Label) => {
    setEditingLabel(label);
    setFormName(label.name);
    setFormColor(label.color);
    setFormDescription(label.description || '');
    setShowCreateForm(false);
  };

  const cancelEdit = () => {
    setEditingLabel(null);
    setFormName('');
    setFormColor('#3B82F6');
    setFormDescription('');
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 flex items-center justify-center p-4 z-50 backdrop-blur-sm"
      style={{ background: 'rgba(0, 0, 0, 0.6)' }}
    >
      <div 
        className="rounded-xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col"
        style={{ background: 'var(--card-bg)' }}
      >
        {/* Header */}
        <div 
          className="p-6"
          style={{ borderBottom: '1px solid var(--border)' }}
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 
                className="text-2xl font-bold"
                style={{ color: 'var(--foreground)' }}
              >
                Manage Labels
              </h2>
              <p 
                className="text-sm mt-1"
                style={{ color: 'var(--gray-600)' }}
              >
                Create custom labels to organize your tasks
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg transition-colors"
              style={{ color: 'var(--foreground)' }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'var(--gray-200)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Create/Edit Form */}
          {(showCreateForm || editingLabel) && (
            <div 
              className="mb-6 p-4 rounded-lg"
              style={{ 
                border: '2px solid var(--accent)',
                background: 'var(--accent-light)'
              }}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 
                  className="text-lg font-semibold"
                  style={{ color: 'var(--foreground)' }}
                >
                  {editingLabel ? 'Edit Label' : 'Create New Label'}
                </h3>
                
                {/* Live Preview */}
                {formName && (
                  <div 
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg shadow-sm"
                    style={{ 
                      background: 'var(--background)',
                      border: '1px solid var(--border)'
                    }}
                  >
                    <div
                      className="w-4 h-4 rounded-full"
                      style={{ 
                        backgroundColor: formColor,
                        border: '1px solid var(--border)'
                      }}
                    />
                    <span 
                      className="text-sm font-medium"
                      style={{ color: 'var(--foreground)' }}
                    >
                      {formName}
                    </span>
                    <span 
                      className="text-xs"
                      style={{ color: 'var(--gray-500)' }}
                    >
                      Preview
                    </span>
                  </div>
                )}
              </div>
              
              <form onSubmit={editingLabel ? handleUpdateLabel : handleCreateLabel}>
                {/* Label Name */}
                <div className="mb-4">
                  <label 
                    className="block text-sm font-medium mb-1"
                    style={{ color: 'var(--foreground)' }}
                  >
                    Label Name *
                  </label>
                  <input
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g., Work, Personal, Urgent"
                    className="w-full px-3 py-2 rounded-lg focus:ring-2 transition-all"
                    style={{
                      border: '1px solid var(--border)',
                      background: 'var(--input-bg)',
                      color: 'var(--foreground)'
                    }}
                    maxLength={50}
                    required
                  />
                </div>

                {/* Color Picker */}
                <div className="mb-4">
                  <label 
                    className="block text-sm font-medium mb-2"
                    style={{ color: 'var(--foreground)' }}
                  >
                    Color
                  </label>
                  <div className="flex items-center gap-3 mb-2">
                    <input
                      type="color"
                      value={formColor}
                      onChange={(e) => setFormColor(e.target.value)}
                      className="w-12 h-12 rounded cursor-pointer"
                      style={{ border: '2px solid var(--border)' }}
                    />
                    <input
                      type="text"
                      value={formColor}
                      onChange={(e) => {
                        const val = e.target.value;
                        // Allow typing # and hex characters
                        if (/^#[0-9A-Fa-f]{0,6}$/.test(val) || val === '#') {
                          setFormColor(val);
                        }
                      }}
                      placeholder="#3B82F6"
                      className="flex-1 px-3 py-2 rounded-lg focus:ring-2 transition-all font-mono text-sm"
                      style={{
                        border: '1px solid var(--border)',
                        background: 'var(--input-bg)',
                        color: 'var(--foreground)'
                      }}
                      pattern="^#[0-9A-Fa-f]{6}$"
                    />
                    {/* Live color preview */}
                    <div 
                      className="w-12 h-12 rounded-lg shadow-inner"
                      style={{ 
                        backgroundColor: /^#[0-9A-Fa-f]{6}$/.test(formColor) ? formColor : '#CCCCCC',
                        border: '2px solid var(--border)'
                      }}
                    />
                  </div>
                  
                  {/* Color Palette */}
                  <div className="grid grid-cols-8 gap-2">
                    {COLOR_PALETTE.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setFormColor(color)}
                        className={`w-8 h-8 rounded border-2 transition-all ${
                          formColor === color ? 'border-gray-800 scale-110' : 'border-gray-300'
                        }`}
                        style={{ backgroundColor: color }}
                        title={color}
                      />
                    ))}
                  </div>
                </div>

                {/* Description */}
                <div className="mb-4">
                  <label 
                    className="block text-sm font-medium mb-1"
                    style={{ color: 'var(--foreground)' }}
                  >
                    Description (Optional)
                  </label>
                  <textarea
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Brief description of this label"
                    className="w-full px-3 py-2 rounded-lg focus:ring-2 transition-all"
                    style={{
                      border: '1px solid var(--border)',
                      background: 'var(--input-bg)',
                      color: 'var(--foreground)'
                    }}
                    rows={2}
                    maxLength={200}
                  />
                </div>

                {/* Form Actions */}
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 rounded-lg transition-colors font-medium disabled:opacity-50 shadow-md"
                    style={{
                      background: 'var(--gradient-cosmic)',
                      color: '#FFFFFF'
                    }}
                  >
                    {isSubmitting ? 'Saving...' : editingLabel ? 'Update Label' : 'Create Label'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (editingLabel) {
                        cancelEdit();
                      } else {
                        setShowCreateForm(false);
                        setFormName('');
                        setFormColor('#3B82F6');
                        setFormDescription('');
                      }
                    }}
                    className="px-4 py-2 rounded-lg transition-colors font-medium"
                    style={{
                      background: 'var(--gray-200)',
                      color: 'var(--gray-700)'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = 'var(--gray-300)'}
                    onMouseLeave={(e) => e.currentTarget.style.background = 'var(--gray-200)'}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Create Button */}
          {!showCreateForm && !editingLabel && (
            <button
              onClick={() => setShowCreateForm(true)}
              className="w-full mb-6 px-4 py-3 rounded-lg transition-colors font-medium flex items-center justify-center gap-2 shadow-md"
              style={{
                background: 'var(--gradient-cosmic)',
                color: '#FFFFFF'
              }}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Create New Label
            </button>
          )}

          {/* Labels List */}
          {isLoading ? (
            <div className="text-center py-8">
              <div 
                className="animate-spin rounded-full h-10 w-10 mx-auto"
                style={{ 
                  borderWidth: '2px',
                  borderStyle: 'solid',
                  borderColor: 'var(--accent)',
                  borderTopColor: 'transparent'
                }}
              ></div>
              <p 
                className="mt-3"
                style={{ color: 'var(--gray-500)' }}
              >
                Loading labels...
              </p>
            </div>
          ) : error ? (
            <div className="text-center py-8">
              <p style={{ color: 'var(--error)' }}>{error}</p>
              <button
                onClick={fetchLabels}
                className="mt-3 px-4 py-2 rounded-lg transition-colors"
                style={{
                  background: 'var(--error-light)',
                  color: 'var(--error)'
                }}
              >
                Retry
              </button>
            </div>
          ) : labels.length === 0 ? (
            <div className="text-center py-12">
              <div className="mb-4" style={{ color: 'var(--gray-400)' }}>
                <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                </svg>
              </div>
              <p 
                className="text-lg"
                style={{ color: 'var(--gray-500)' }}
              >
                No labels yet
              </p>
              <p 
                className="text-sm mt-2"
                style={{ color: 'var(--gray-400)' }}
              >
                Create your first label to get started
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <h3 
                className="text-sm font-semibold uppercase mb-3"
                style={{ color: 'var(--gray-600)' }}
              >
                Your Labels
              </h3>
              {labels.map((label) => (
                <div
                  key={label.id}
                  className="p-4 rounded-lg hover:shadow-md transition-shadow"
                  style={{
                    border: '1px solid var(--border)',
                    background: 'var(--background)'
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 flex-1">
                      {/* Color Indicator */}
                      <div
                        className="w-8 h-8 rounded-full flex-shrink-0"
                        style={{ 
                          backgroundColor: label.color,
                          border: '2px solid var(--border)'
                        }}
                      />
                      
                      {/* Label Info */}
                      <div className="flex-1 min-w-0">
                        <h4 
                          className="font-semibold flex items-center gap-2"
                          style={{ color: 'var(--foreground)' }}
                        >
                          {label.name}
                          {label.task_count !== undefined && label.task_count > 0 && (
                            <span 
                              className="text-xs px-2 py-0.5 rounded-full"
                              style={{
                                background: 'var(--gray-200)',
                                color: 'var(--gray-600)'
                              }}
                            >
                              {label.task_count} task{label.task_count !== 1 ? 's' : ''}
                            </span>
                          )}
                        </h4>
                        {label.description && (
                          <p 
                            className="text-sm mt-0.5"
                            style={{ color: 'var(--gray-500)' }}
                          >
                            {label.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-1 ml-2">
                      <button
                        onClick={() => startEditLabel(label)}
                        className="p-2 rounded-lg transition-colors"
                        style={{ color: 'var(--accent)' }}
                        onMouseEnter={(e) => e.currentTarget.style.background = 'var(--accent-light)'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                        title="Edit label"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleDeleteLabel(label.id)}
                        className="p-2 rounded-lg transition-colors"
                        style={{ color: 'var(--error)' }}
                        onMouseEnter={(e) => e.currentTarget.style.background = 'var(--error-light)'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                        title="Delete label"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div 
          className="p-4"
          style={{ 
            borderTop: '1px solid var(--border)',
            background: 'var(--gray-100)'
          }}
        >
          <button
            onClick={onClose}
            className="w-full px-4 py-2 rounded-lg transition-colors font-medium"
            style={{
              background: 'var(--gray-200)',
              color: 'var(--gray-700)'
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = 'var(--gray-300)'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'var(--gray-200)'}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}


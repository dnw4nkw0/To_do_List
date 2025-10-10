/**
 * Task Filters Component
 * =====================
 * Elegant filtering and sorting controls for tasks.
 * Supports multi-label filtering and multiple sort options.
 */

'use client';

import React, { useState, useRef, useEffect } from 'react';
import type { Label } from '@/types';

export type SortOption = 'created_asc' | 'created_desc' | 'due_date_asc' | 'due_date_desc' | 'title_asc' | 'title_desc';

interface TaskFiltersProps {
  labels: Label[];
  selectedLabelIds: string[];
  onLabelFilterChange: (labelIds: string[]) => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  showCompletedTasks: boolean;
  onToggleCompleted: (show: boolean) => void;
}

export default function TaskFilters({
  labels,
  selectedLabelIds,
  onLabelFilterChange,
  sortBy,
  onSortChange,
  showCompletedTasks,
  onToggleCompleted
}: TaskFiltersProps) {
  const [showLabelDropdown, setShowLabelDropdown] = useState(false);
  const [showSortDropdown, setShowSortDropdown] = useState(false);
  const labelDropdownRef = useRef<HTMLDivElement>(null);
  const sortDropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (labelDropdownRef.current && !labelDropdownRef.current.contains(event.target as Node)) {
        setShowLabelDropdown(false);
      }
      if (sortDropdownRef.current && !sortDropdownRef.current.contains(event.target as Node)) {
        setShowSortDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleLabel = (labelId: string) => {
    if (selectedLabelIds.includes(labelId)) {
      onLabelFilterChange(selectedLabelIds.filter(id => id !== labelId));
    } else {
      onLabelFilterChange([...selectedLabelIds, labelId]);
    }
  };

  const clearAllFilters = () => {
    onLabelFilterChange([]);
  };

  const sortOptions = [
    { value: 'created_desc' as SortOption, label: 'Newest First', icon: '↓' },
    { value: 'created_asc' as SortOption, label: 'Oldest First', icon: '↑' },
    { value: 'due_date_asc' as SortOption, label: 'Due Date (Earliest)', icon: '📅↑' },
    { value: 'due_date_desc' as SortOption, label: 'Due Date (Latest)', icon: '📅↓' },
    { value: 'title_asc' as SortOption, label: 'Title (A-Z)', icon: '🔤↑' },
    { value: 'title_desc' as SortOption, label: 'Title (Z-A)', icon: '🔤↓' }
  ];

  const activeSortOption = sortOptions.find(opt => opt.value === sortBy);

  return (
    <div className="flex flex-wrap items-center gap-3 mb-4">
      {/* Label Filter */}
      <div className="relative" ref={labelDropdownRef}>
        <button
          onClick={() => setShowLabelDropdown(!showLabelDropdown)}
          className="px-4 py-2 rounded-lg border transition-all duration-200 flex items-center gap-2"
          style={{
            background: selectedLabelIds.length > 0 ? 'var(--accent)' : 'var(--card-bg)',
            borderColor: selectedLabelIds.length > 0 ? 'var(--accent)' : 'var(--border)',
            color: selectedLabelIds.length > 0 ? '#FFFFFF' : 'var(--foreground)'
          }}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
          </svg>
          <span className="font-medium text-sm">
            Labels {selectedLabelIds.length > 0 && `(${selectedLabelIds.length})`}
          </span>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {showLabelDropdown && (
          <div 
            className="absolute top-full left-0 mt-2 w-64 rounded-lg shadow-xl z-50 overflow-hidden"
            style={{
              background: 'var(--card-bg)',
              border: '1px solid var(--border)'
            }}
          >
            {/* Header */}
            <div className="px-4 py-3 border-b flex items-center justify-between" style={{ borderColor: 'var(--border)' }}>
              <span className="font-semibold text-sm" style={{ color: 'var(--foreground)' }}>Filter by Labels</span>
              {selectedLabelIds.length > 0 && (
                <button
                  onClick={clearAllFilters}
                  className="text-xs font-medium transition-colors"
                  style={{ color: 'var(--accent)' }}
                >
                  Clear All
                </button>
              )}
            </div>

            {/* Label List */}
            <div className="max-h-64 overflow-y-auto">
              {labels.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm" style={{ color: 'var(--gray-500)' }}>
                  No labels available
                </div>
              ) : (
                labels.map(label => (
                  <button
                    key={label.id}
                    onClick={() => toggleLabel(label.id)}
                    className="w-full px-4 py-3 flex items-center gap-3 transition-all duration-150 hover:opacity-80"
                    style={{
                      background: selectedLabelIds.includes(label.id) ? 'var(--accent-light)' : 'transparent'
                    }}
                  >
                    {/* Checkbox */}
                    <div 
                      className="w-5 h-5 rounded border-2 flex items-center justify-center transition-all"
                      style={{
                        borderColor: selectedLabelIds.includes(label.id) ? label.color : 'var(--border)',
                        background: selectedLabelIds.includes(label.id) ? label.color : 'transparent'
                      }}
                    >
                      {selectedLabelIds.includes(label.id) && (
                        <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </div>

                    {/* Label */}
                    <div className="flex items-center gap-2 flex-1">
                      <div 
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: label.color }}
                      />
                      <span className="text-sm font-medium" style={{ color: 'var(--foreground)' }}>
                        {label.name}
                      </span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Sort Dropdown */}
      <div className="relative" ref={sortDropdownRef}>
        <button
          onClick={() => setShowSortDropdown(!showSortDropdown)}
          className="px-4 py-2 rounded-lg border transition-all duration-200 flex items-center gap-2"
          style={{
            background: 'var(--card-bg)',
            borderColor: 'var(--border)',
            color: 'var(--foreground)'
          }}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
          </svg>
          <span className="font-medium text-sm">
            {activeSortOption?.label || 'Sort'}
          </span>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {showSortDropdown && (
          <div 
            className="absolute top-full left-0 mt-2 w-56 rounded-lg shadow-xl z-50 overflow-hidden"
            style={{
              background: 'var(--card-bg)',
              border: '1px solid var(--border)'
            }}
          >
            {sortOptions.map(option => (
              <button
                key={option.value}
                onClick={() => {
                  onSortChange(option.value);
                  setShowSortDropdown(false);
                }}
                className="w-full px-4 py-3 flex items-center gap-3 transition-all duration-150 hover:opacity-80"
                style={{
                  background: sortBy === option.value ? 'var(--accent-light)' : 'transparent',
                  color: 'var(--foreground)'
                }}
              >
                <span className="text-lg">{option.icon}</span>
                <span className="text-sm font-medium flex-1 text-left">{option.label}</span>
                {sortBy === option.value && (
                  <svg className="w-4 h-4" style={{ color: 'var(--accent)' }} fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Show Completed Toggle */}
      <button
        onClick={() => onToggleCompleted(!showCompletedTasks)}
        className="px-4 py-2 rounded-lg border transition-all duration-200 flex items-center gap-2"
        style={{
          background: showCompletedTasks ? 'var(--accent)' : 'var(--card-bg)',
          borderColor: showCompletedTasks ? 'var(--accent)' : 'var(--border)',
          color: showCompletedTasks ? '#FFFFFF' : 'var(--foreground)'
        }}
      >
        <div className="w-4 h-4 rounded border-2 flex items-center justify-center" style={{ borderColor: 'currentColor' }}>
          {showCompletedTasks && (
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
          )}
        </div>
        <span className="font-medium text-sm">Show Completed</span>
      </button>

      {/* Active Filters Badge */}
      {selectedLabelIds.length > 0 && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg" style={{ background: 'var(--accent-light)' }}>
          <span className="text-xs font-medium" style={{ color: 'var(--accent)' }}>
            {selectedLabelIds.length} label{selectedLabelIds.length !== 1 ? 's' : ''} active
          </span>
          <button
            onClick={clearAllFilters}
            className="w-4 h-4 rounded-full flex items-center justify-center transition-colors"
            style={{ background: 'var(--accent)', color: '#FFFFFF' }}
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}


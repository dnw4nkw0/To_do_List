/**
 * SearchBar Component
 * ===================
 * Secure search functionality with XSS prevention and input sanitization.
 * Searches across task titles, descriptions, labels, due dates, and status.
 * 
 * Security Features:
 * - Input sanitization to prevent XSS
 * - Debounced search to prevent abuse
 * - Maximum length validation
 * - HTML entity encoding
 */

'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useDebounce } from '@/hooks/useDebounce';

interface SearchBarProps {
  onSearchChange: (query: string) => void;
  placeholder?: string;
  className?: string;
}

// Security: Maximum search query length to prevent abuse
const MAX_SEARCH_LENGTH = 100;

// Security: Sanitize input to prevent XSS attacks
const sanitizeInput = (input: string): string => {
  if (!input) return '';
  
  // Remove any HTML tags and dangerous characters
  let sanitized = input
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;')
    .trim();
  
  // Limit length
  sanitized = sanitized.substring(0, MAX_SEARCH_LENGTH);
  
  return sanitized;
};

export default function SearchBar({ 
  onSearchChange, 
  placeholder = 'Search tasks by title, description, label, date, or status...', 
  className = '' 
}: SearchBarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  
  // Security: Debounce search to prevent excessive API calls
  const debouncedQuery = useDebounce(searchQuery, 300);

  useEffect(() => {
    // Pass sanitized query to parent
    const sanitized = sanitizeInput(debouncedQuery);
    onSearchChange(sanitized);
  }, [debouncedQuery, onSearchChange]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    
    // Security: Enforce maximum length
    if (value.length > MAX_SEARCH_LENGTH) {
      return;
    }
    
    setSearchQuery(value);
  };

  const handleClear = () => {
    setSearchQuery('');
    onSearchChange('');
    inputRef.current?.focus();
  };

  // Keyboard shortcut: Cmd/Ctrl + K to focus search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className={`relative ${className}`}>
      <div 
        className={`
          flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2 sm:py-3 rounded-lg border-2 transition-all duration-200
          ${isFocused ? 'ring-2' : ''}
        `}
        style={{
          background: 'var(--input-bg)',
          borderColor: isFocused ? 'var(--accent)' : 'var(--border)',
          boxShadow: isFocused ? '0 0 0 3px var(--accent-light)' : 'none'
        }}
      >
        {/* Search Icon */}
        <svg 
          className="w-5 h-5 flex-shrink-0" 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
          style={{ color: isFocused ? 'var(--accent)' : 'var(--gray-500)' }}
        >
          <path 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            strokeWidth={2} 
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" 
          />
        </svg>

        {/* Input Field */}
        <input
          ref={inputRef}
          type="text"
          value={searchQuery}
          onChange={handleChange}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder={placeholder}
          maxLength={MAX_SEARCH_LENGTH}
          className="flex-1 bg-transparent border-none outline-none text-sm"
          style={{ color: 'var(--foreground)' }}
          aria-label="Search tasks"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck="false"
        />

        {/* Character Count (when near limit) */}
        {searchQuery.length > MAX_SEARCH_LENGTH * 0.8 && (
          <span 
            className="text-xs font-medium"
            style={{ 
              color: searchQuery.length >= MAX_SEARCH_LENGTH ? 'var(--error)' : 'var(--gray-500)' 
            }}
          >
            {searchQuery.length}/{MAX_SEARCH_LENGTH}
          </span>
        )}

        {/* Clear Button */}
        {searchQuery && (
          <button
            onClick={handleClear}
            className="flex-shrink-0 p-1 rounded-full hover:bg-opacity-10 transition-all"
            style={{ color: 'var(--gray-500)' }}
            aria-label="Clear search"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}

        {/* Keyboard Shortcut Hint */}
        {!isFocused && !searchQuery && (
          <div 
            className="hidden md:flex items-center gap-1 px-2 py-1 rounded text-xs font-medium"
            style={{ 
              background: 'var(--gray-200)', 
              color: 'var(--gray-600)' 
            }}
          >
            <span>⌘</span>
            <span>K</span>
          </div>
        )}
      </div>

      {/* Search Tips (when focused and no query) */}
      {isFocused && !searchQuery && (
        <div 
          className="absolute top-full left-0 right-0 mt-2 p-4 rounded-lg shadow-xl z-50"
          style={{
            background: 'var(--card-bg)',
            border: '1px solid var(--border)'
          }}
        >
          <p className="text-xs font-semibold mb-2" style={{ color: 'var(--foreground)' }}>
            Search Tips:
          </p>
          <ul className="space-y-1 text-xs" style={{ color: 'var(--gray-600)' }}>
            <li>• Search by task title or description</li>
            <li>• Search by label name</li>
            <li>• Search by date (e.g., "2024-01-15")</li>
            <li>• Search by status: "done", "todo", "working" (aliases supported)</li>
          </ul>
        </div>
      )}
    </div>
  );
}


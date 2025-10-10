/**
 * Error Dialog Component
 * ======================
 * Beautiful, user-friendly error dialog with actionable solutions.
 * Theme-compliant for both light and dark modes.
 */

'use client';

import React, { useEffect } from 'react';
import type { ErrorMessage } from '@/lib/utils/errorMessages';

interface ErrorDialogProps {
  error: ErrorMessage | null;
  onClose: () => void;
  onRetry?: () => void;
}

export const ErrorDialog: React.FC<ErrorDialogProps> = ({ error, onClose, onRetry }) => {
  // Close on Escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    
    if (error) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [error, onClose]);

  if (!error) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn">
      {/* Dialog */}
      <div 
        className="relative w-full max-w-md rounded-2xl shadow-2xl animate-slideUp"
        style={{
          background: 'var(--card-bg)',
          border: '2px solid var(--border)',
        }}
      >
        {/* Error Icon */}
        <div className="flex justify-center pt-8">
          <div 
            className="flex items-center justify-center w-16 h-16 rounded-full"
            style={{
              background: 'linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%)',
            }}
          >
            <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
        </div>

        {/* Title */}
        <div className="px-6 pt-4">
          <h2 
            className="text-2xl font-bold text-center"
            style={{ color: 'var(--foreground)' }}
          >
            {error.title}
          </h2>
        </div>

        {/* Message */}
        <div className="px-6 pt-3">
          <p 
            className="text-center text-base leading-relaxed"
            style={{ color: 'var(--foreground)' }}
          >
            {error.message}
          </p>
        </div>

        {/* Solution */}
        <div 
          className="mx-6 mt-4 p-4 rounded-lg"
          style={{ 
            backgroundColor: 'var(--accent-light)',
            border: '1px solid var(--accent)',
          }}
        >
          <div className="flex items-start gap-2">
            <svg className="w-5 h-5 mt-0.5 flex-shrink-0" style={{ color: 'var(--accent)' }} fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            <div className="flex-1">
              <p className="text-sm font-medium" style={{ color: 'var(--accent)' }}>
                How to fix this:
              </p>
              <p className="text-sm mt-1" style={{ color: 'var(--foreground)' }}>
                {error.solution}
              </p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 px-6 py-6">
          {onRetry && (
            <button
              onClick={() => {
                onClose();
                onRetry();
              }}
              className="flex-1 px-4 py-3 rounded-lg font-medium transition-all duration-200 hover:scale-105 active:scale-95"
              style={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
              }}
            >
              Try Again
            </button>
          )}
          <button
            onClick={onClose}
            className="flex-1 px-4 py-3 rounded-lg font-medium transition-all duration-200 hover:scale-105 active:scale-95"
            style={{
              backgroundColor: 'var(--input-bg)',
              color: 'var(--foreground)',
              border: '1px solid var(--border)',
            }}
          >
            {onRetry ? 'Cancel' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};

// Add animations to global CSS if not already present
const styles = `
@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-fadeIn {
  animation: fadeIn 0.2s ease-out;
}

.animate-slideUp {
  animation: slideUp 0.3s ease-out;
}
`;


/**
 * Weak Password Prompt Component
 * ===============================
 * Prompts users with passwords below the minimum requirement to update their password.
 * Displays a non-intrusive banner at the top of the dashboard.
 */

'use client';

import React, { useState, useEffect } from 'react';

interface WeakPasswordPromptProps {
  onUpdatePassword: () => void;
}

export const WeakPasswordPrompt: React.FC<WeakPasswordPromptProps> = ({ onUpdatePassword }) => {
  const [isDismissed, setIsDismissed] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Check if user has dismissed this prompt in this session
    const dismissed = sessionStorage.getItem('weakPasswordPromptDismissed');
    if (!dismissed) {
      setIsVisible(true);
    }
  }, []);

  const handleDismiss = () => {
    setIsVisible(false);
    setTimeout(() => setIsDismissed(true), 300); // Wait for animation
    sessionStorage.setItem('weakPasswordPromptDismissed', 'true');
  };

  const handleUpdate = () => {
    setIsVisible(false);
    setTimeout(() => {
      setIsDismissed(true);
      onUpdatePassword();
    }, 300);
  };

  if (isDismissed) return null;

  return (
    <div 
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
        isVisible ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'
      }`}
      style={{
        background: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1">
            {/* Warning Icon */}
            <div className="flex-shrink-0">
              <svg 
                className="w-6 h-6 text-amber-900" 
                fill="currentColor" 
                viewBox="0 0 20 20"
              >
                <path 
                  fillRule="evenodd" 
                  d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" 
                  clipRule="evenodd" 
                />
              </svg>
            </div>

            {/* Message */}
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-amber-900">
                Password Security Update Required
              </h3>
              <p className="text-xs text-amber-800 mt-0.5">
                For your security, please update your password to meet the new minimum requirement of 12 characters.
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={handleUpdate}
              className="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 hover:scale-105 active:scale-95 shadow-sm"
              style={{
                background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                color: 'white',
              }}
            >
              Update Now
            </button>
            <button
              onClick={handleDismiss}
              className="px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 hover:bg-amber-200 text-amber-900"
              aria-label="Dismiss notification"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};


/**
 * Header Menu Component
 * ======================
 * Dropdown menu for header actions to save space
 * Combines Add Task, Manage Labels, and Logout into one menu
 */

'use client';

import React, { useState, useRef, useEffect } from 'react';
import RippleButton from '@/components/magicui/ripple-button';

interface HeaderMenuProps {
  onAddTask: () => void;
  onManageLabels: () => void;
  onMyProfile: () => void;
  onLogout: () => void;
}

export default function HeaderMenu({ onAddTask, onManageLabels, onMyProfile, onLogout }: HeaderMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Close menu on escape key
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  const handleAction = (callback: () => void) => {
    callback();
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={menuRef}>
      {/* Menu Button */}
      <RippleButton
        onClick={() => setIsOpen(!isOpen)}
        className="px-4 py-2.5 rounded-lg transition-all duration-300 font-semibold shadow-lg hover:shadow-xl flex items-center gap-2"
        style={{
          background: 'var(--gradient-cosmic)',
          color: '#FFFFFF',
          boxShadow: '0 4px 14px rgba(59, 130, 246, 0.5)',
        }}
        rippleColor="rgba(255, 255, 255, 0.7)"
        aria-label="Actions menu"
        aria-expanded={isOpen}
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
        Actions
        <svg 
          className={`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
        </svg>
      </RippleButton>

      {/* Dropdown Menu */}
      {isOpen && (
        <div 
          className="absolute right-0 mt-2 w-56 rounded-lg shadow-2xl overflow-hidden z-50"
          style={{
            background: 'var(--card-bg)',
            border: '2px solid var(--border)',
            boxShadow: '0 10px 40px rgba(0, 0, 0, 0.2)'
          }}
        >
          {/* Add Task */}
          <button
            onClick={() => handleAction(onAddTask)}
            className="w-full px-4 py-3 flex items-center gap-3 transition-all hover:scale-[1.02]"
            style={{
              color: 'var(--foreground)',
              borderBottom: '1px solid var(--border)'
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = 'var(--accent-light)'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
          >
            <div 
              className="w-10 h-10 rounded-lg flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #3B82F6, #8B5CF6)' }}
            >
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
              </svg>
            </div>
            <div className="text-left flex-1">
              <div className="font-semibold">Add Task</div>
              <div className="text-xs opacity-70">Create a new task</div>
            </div>
          </button>

          {/* Manage Labels */}
          <button
            onClick={() => handleAction(onManageLabels)}
            className="w-full px-4 py-3 flex items-center gap-3 transition-all hover:scale-[1.02]"
            style={{
              color: 'var(--foreground)',
              borderBottom: '1px solid var(--border)'
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = 'var(--accent-light)'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
          >
            <div 
              className="w-10 h-10 rounded-lg flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #06B6D4, #14B8A6)' }}
            >
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
              </svg>
            </div>
            <div className="text-left flex-1">
              <div className="font-semibold">Labels</div>
              <div className="text-xs opacity-70">Manage custom labels</div>
            </div>
          </button>

          {/* My Profile */}
          <button
            onClick={() => handleAction(onMyProfile)}
            className="w-full px-4 py-3 flex items-center gap-3 transition-all hover:scale-[1.02]"
            style={{
              color: 'var(--foreground)',
              borderBottom: '1px solid var(--border)'
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = 'var(--accent-light)'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
          >
            <div 
              className="w-10 h-10 rounded-lg flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #8B5CF6, #EC4899)' }}
            >
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <div className="text-left flex-1">
              <div className="font-semibold">My Profile</div>
              <div className="text-xs opacity-70">Edit account settings</div>
            </div>
          </button>

          {/* Logout */}
          <button
            onClick={() => handleAction(onLogout)}
            className="w-full px-4 py-3 flex items-center gap-3 transition-all hover:scale-[1.02]"
            style={{
              color: 'var(--foreground)'
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(236, 72, 153, 0.1)'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
          >
            <div 
              className="w-10 h-10 rounded-lg flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #EC4899, #F43F5E)' }}
            >
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </div>
            <div className="text-left flex-1">
              <div className="font-semibold">Logout</div>
              <div className="text-xs opacity-70">Sign out of account</div>
            </div>
          </button>
        </div>
      )}
    </div>
  );
}


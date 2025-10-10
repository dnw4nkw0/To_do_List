/**
 * Dashboard Page
 * ==============
 * Main application page with calendar view and task management.
 */

'use client';

import React, { useState } from 'react';
import { useAuth, withAuth } from '@/contexts/AuthContext';
import Calendar14Day from '@/components/calendar/Calendar14Day';
import DayView from '@/components/calendar/DayView';
import ListView from '@/components/calendar/ListView';
import ThemeToggle from '@/components/layout/ThemeToggle';
import AddTaskModal from '@/components/todo/AddTaskModal';
import RippleButton from '@/components/magicui/ripple-button';
import ShineBorder from '@/components/magicui/shine-border';
import TextHighlighter from '@/components/magicui/text-highlighter';
import Terminal from '@/components/magicui/terminal';
import type { CalendarDay } from '@/types';

type ViewMode = 'calendar' | 'list';

function DashboardPage() {
  // ========== STATE ==========
  const [selectedDay, setSelectedDay] = useState<CalendarDay | null>(null);
  const [showAddTask, setShowAddTask] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [viewMode, setViewMode] = useState<ViewMode>('calendar');
  
  const { user, logout } = useAuth();

  // ========== HANDLERS ==========

  /**
   * Handle day selection from calendar
   */
  const handleDaySelect = (day: CalendarDay) => {
    setSelectedDay(day);
  };

  /**
   * Close day view
   */
  const handleCloseDayView = () => {
    setSelectedDay(null);
  };

  /**
   * Refresh calendar after task update
   */
  const handleTaskUpdate = () => {
    setRefreshKey(prev => prev + 1);
    setSelectedDay(null);
  };

  // ========== RENDER ==========

  return (
    <div className="min-h-screen bg-white dark:bg-black transition-colors duration-200">
      {/* Header */}
      <header className="bg-white dark:bg-gray-900 shadow-sm border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-black dark:text-white">
                📝 <TextHighlighter text="To-Do List" words={['To-Do', 'List']} duration={1500} />
              </h1>
              <p className="text-gray-700 dark:text-gray-300 mt-1">
                <TextHighlighter 
                  text={`Welcome back, ${user?.full_name || user?.username}!`} 
                  words={[user?.full_name || user?.username || '']}
                  highlightClassName="text-blue-600 dark:text-blue-400 font-semibold"
                  duration={1200}
                />
              </p>
            </div>
            
            <div className="flex items-center gap-3">
              {/* View Toggle */}
              <div className="flex bg-gray-200 dark:bg-gray-800 rounded-lg p-1">
                <RippleButton
                  onClick={() => setViewMode('calendar')}
                  className={`px-4 py-2 rounded-md transition-all font-medium flex items-center gap-2 ${
                    viewMode === 'calendar'
                      ? 'bg-white dark:bg-gray-700 text-blue-800 dark:text-blue-400 shadow'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                  }`}
                  rippleColor={viewMode === 'calendar' ? 'rgba(59, 130, 246, 0.4)' : 'rgba(156, 163, 175, 0.4)'}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  Calendar
                </RippleButton>
                <RippleButton
                  onClick={() => setViewMode('list')}
                  className={`px-4 py-2 rounded-md transition-all font-medium flex items-center gap-2 ${
                    viewMode === 'list'
                      ? 'bg-white dark:bg-gray-700 text-blue-800 dark:text-blue-400 shadow'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                  }`}
                  rippleColor={viewMode === 'list' ? 'rgba(59, 130, 246, 0.4)' : 'rgba(156, 163, 175, 0.4)'}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                  </svg>
                  List
                </RippleButton>
              </div>

              {/* Add Task Button */}
              <RippleButton
                onClick={() => setShowAddTask(true)}
                className="px-6 py-3 bg-blue-800 dark:bg-blue-600 text-white rounded-lg hover:bg-blue-900 dark:hover:bg-blue-500 transition-all font-semibold shadow-lg flex items-center gap-2"
                rippleColor="rgba(255, 255, 255, 0.5)"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Add Task
              </RippleButton>

              {/* Theme Toggle */}
              <ThemeToggle />
              
              {/* Logout Button */}
              <RippleButton
                onClick={logout}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
                rippleColor="rgba(255, 255, 255, 0.4)"
              >
                Logout
              </RippleButton>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-8">
          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <ShineBorder
              className="rounded-xl shadow-lg"
              color="rgba(59, 130, 246, 0.6)"
              borderWidth={2}
              duration={10}
            >
              <div className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 dark:text-gray-400 text-sm">Total Tasks</p>
                    <p className="text-3xl font-bold text-black dark:text-white mt-1">
                      {/* This would come from stats API */}
                      -
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                  </div>
                </div>
              </div>
            </ShineBorder>

            <ShineBorder
              className="rounded-xl shadow-lg"
              color="rgba(34, 197, 94, 0.6)"
              borderWidth={2}
              duration={12}
            >
              <div className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 dark:text-gray-400 text-sm">Completed</p>
                    <p className="text-3xl font-bold text-green-600 dark:text-green-400 mt-1">
                      -
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                </div>
              </div>
            </ShineBorder>

            <ShineBorder
              className="rounded-xl shadow-lg"
              color="rgba(249, 115, 22, 0.6)"
              borderWidth={2}
              duration={14}
            >
              <div className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 dark:text-gray-400 text-sm">Pending</p>
                    <p className="text-3xl font-bold text-orange-600 dark:text-orange-400 mt-1">
                      -
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-orange-600 dark:text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>
              </div>
            </ShineBorder>
          </div>

          {/* Calendar/List Section */}
          <div>
            {viewMode === 'calendar' ? (
              <Calendar14Day 
                key={refreshKey}
                onDaySelect={handleDaySelect}
                selectedDate={selectedDay?.date}
              />
            ) : (
              <ListView key={refreshKey} />
            )}
          </div>

          {/* Quick Start Guide - Terminal Component */}
          <div className="max-w-4xl mx-auto">
            <Terminal title="Quick Start Guide" collapsible={true} defaultCollapsed={false}>
{`# Welcome to your To-Do List Application! 🎉

## Quick Actions:
✓ Click "Add Task" button to create a new task
✓ Toggle between Calendar and List views
✓ Click any calendar day to see tasks for that date
✓ Use ✏️ Edit button to modify tasks
✓ Check boxes to mark tasks complete

## Keyboard Shortcuts:
Esc         - Close modals
Click       - Ripple effect on buttons!

## Features:
→ Animated text highlighting
→ Shine border effects on stat cards
→ Dark mode support (toggle with theme button)
→ Real-time task synchronization
→ Priority levels: Low, Medium, High, Urgent
→ Custom color dots for calendar view

## Tips:
• Set due dates to see tasks in calendar view
• Use priorities to organize your workflow
• Tags help categorize related tasks
• Edit tasks anytime to update details

Happy organizing! 📝✨`}
            </Terminal>
          </div>
        </div>
      </main>

      {/* Day View Modal */}
      {selectedDay && (
        <DayView
          day={selectedDay}
          onClose={handleCloseDayView}
          onTaskUpdate={handleTaskUpdate}
        />
      )}

      {/* Add Task Modal */}
      <AddTaskModal
        isOpen={showAddTask}
        onClose={() => setShowAddTask(false)}
        onTaskCreated={handleTaskUpdate}
      />
    </div>
  );
}

export default withAuth(DashboardPage);


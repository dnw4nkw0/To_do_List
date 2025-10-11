/**
 * Dashboard Page
 * ==============
 * Main application page with calendar view and task management.
 */

'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth, withAuth } from '@/contexts/AuthContext';
import Calendar14Day from '@/components/calendar/Calendar14Day';
import DayView from '@/components/calendar/DayView';
import ListView from '@/components/calendar/ListView';
import ThemeToggle from '@/components/layout/ThemeToggle';
import HeaderMenu from '@/components/layout/HeaderMenu';
import AddTaskModal from '@/components/todo/AddTaskModal';
import EditTaskModal from '@/components/todo/EditTaskModal';
import LabelManager from '@/components/label/LabelManager';
import { UserProfileModal } from '@/components/user/UserProfileModal';
import { WeakPasswordPrompt } from '@/components/user/WeakPasswordPrompt';
import SearchBar from '@/components/search/SearchBar';
import RippleButton from '@/components/magicui/ripple-button';
import ShineBorder from '@/components/magicui/shine-border';
import Terminal from '@/components/magicui/terminal';
import Highlighter from '@/components/magicui/highlighter';
import type { CalendarDay, UserStats, Todo, Label } from '@/types';
import { getUserStats, getLabels, checkPasswordRequirements } from '@/lib/api/client';
import apiClient from '@/lib/api/client';
import { searchTasks, getSearchStats } from '@/lib/utils/search';

type ViewMode = 'calendar' | 'list';
type StatusFilter = 'all' | 'completed' | 'pending' | null;

function DashboardPage() {
  // ========== STATE ==========
  const [selectedDay, setSelectedDay] = useState<CalendarDay | null>(null);
  const [showAddTask, setShowAddTask] = useState(false);
  const [showLabelManager, setShowLabelManager] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showWeakPasswordPrompt, setShowWeakPasswordPrompt] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [viewMode, setViewMode] = useState<ViewMode>('calendar');
  const [stats, setStats] = useState<UserStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [allTasks, setAllTasks] = useState<Todo[]>([]);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [editingTask, setEditingTask] = useState<Todo | null>(null);
  const [labels, setLabels] = useState<Label[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(null);
  
  const { user, logout } = useAuth();

  // ========== API CALLS ==========

  /**
   * Fetch user statistics
   * Memoized with useCallback to prevent recreation on every render
   */
  const fetchStats = useCallback(async () => {
    try {
      setStatsLoading(true);
      const data = await getUserStats();
      setStats(data);
    } catch (error: any) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Failed to fetch stats:', error.message);
      }
      // Silently fail - stats are non-critical
    } finally {
      setStatsLoading(false);
    }
  }, []);

  /**
   * Fetch all tasks for the to-do list below calendar
   * Memoized with useCallback to prevent recreation on every render
   */
  const fetchAllTasks = useCallback(async () => {
    try {
      setTasksLoading(true);
      const response = await apiClient.get('/api/todos');
      setAllTasks(response.data);
    } catch (error: any) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Failed to fetch tasks:', error.message);
      }
      // Silently fail - will show empty state
    } finally {
      setTasksLoading(false);
    }
  }, []);

  /**
   * Fetch labels
   */
  const fetchLabels = useCallback(async () => {
    try {
      const data = await getLabels();
      setLabels(data);
    } catch (error: any) {
      // Silently handle label loading failure
      if (process.env.NODE_ENV === 'development') {
        console.log('Label loading failed (non-critical):', error.message);
      }
    }
  }, []);

  /**
   * Check if password needs update
   */
  const checkPasswordStatus = useCallback(async () => {
    try {
      const result = await checkPasswordRequirements();
      setShowWeakPasswordPrompt(result.needs_password_update);
    } catch (error: any) {
      // Silently handle check failure
      if (process.env.NODE_ENV === 'development') {
        console.log('Password check failed (non-critical):', error.message);
      }
    }
  }, []);

  // ========== EFFECTS ==========

  /**
   * Fetch user statistics on mount and when tasks change
   * Optimized to reduce unnecessary API calls
   */
  useEffect(() => {
    fetchStats();
  }, [refreshKey, fetchStats]);

  /**
   * Fetch tasks only when in calendar view
   * Prevents unnecessary fetches in list view
   */
  useEffect(() => {
    if (viewMode === 'calendar') {
      fetchAllTasks();
      fetchLabels();
    }
  }, [refreshKey, viewMode, fetchAllTasks, fetchLabels]);

  /**
   * Check password requirements on mount
   */
  useEffect(() => {
    checkPasswordStatus();
  }, [checkPasswordStatus]);

  // ========== HANDLERS ==========

  /**
   * Handle day selection from calendar
   * Memoized to prevent child component re-renders
   */
  const handleDaySelect = useCallback((day: CalendarDay) => {
    setSelectedDay(day);
  }, []);

  /**
   * Close day view
   * Memoized to prevent child component re-renders
   */
  const handleCloseDayView = useCallback(() => {
    setSelectedDay(null);
  }, []);

  /**
   * Refresh calendar after task update
   * Not memoized to avoid circular dependency
   */
  const handleTaskUpdate = () => {
    setRefreshKey(prev => prev + 1);
    setSelectedDay(null);
  };

  /**
   * Handle stat card click - switch to list view and apply filter
   */
  const handleStatCardClick = (filter: StatusFilter) => {
    setViewMode('list');
    setStatusFilter(filter);
  };

  /**
   * Toggle task completion status
   * Extracted to avoid code duplication
   */
  const handleToggleTaskComplete = async (task: Todo) => {
    try {
      const newStatus = task.status === 'completed' ? 'pending' : 'completed';
      await apiClient.put(`/api/todos/${task.id}`, {
        status: newStatus,
        completed: newStatus === 'completed'
      });
      handleTaskUpdate();
    } catch (err: any) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Failed to update task:', err.message);
      }
      alert('Failed to update task status');
    }
  };

  // ========== MEMOIZED VALUES ==========

  /**
   * Filter tasks based on search query
   * Security: searchQuery is pre-sanitized in SearchBar component
   */
  const filteredTasks = useMemo(() => {
    return searchTasks(allTasks, searchQuery, labels);
  }, [allTasks, searchQuery, labels]);

  /**
   * Separate tasks with and without due dates
   * Memoized to prevent recalculation on every render
   */
  const { tasksWithDueDates, tasksWithoutDueDates } = useMemo(() => {
    const withDates = filteredTasks
      .filter(t => t.due_date)
      .sort((a, b) => new Date(a.due_date!).getTime() - new Date(b.due_date!).getTime());
    const withoutDates = filteredTasks.filter(t => !t.due_date);
    
    return {
      tasksWithDueDates: withDates,
      tasksWithoutDueDates: withoutDates
    };
  }, [filteredTasks]);

  /**
   * Search statistics for display
   */
  const searchStats = useMemo(() => {
    return getSearchStats(allTasks.length, filteredTasks.length);
  }, [allTasks.length, filteredTasks.length]);

  // ========== RENDER HELPERS ==========

  /**
   * Render a task card - extracted to avoid duplication
   * Stable function that doesn't cause re-renders
   */
  const renderTaskCard = (task: Todo, showDueDate: boolean = true) => (
    <div
      key={task.id}
      className="p-4 rounded-lg border-2 transition-all hover:shadow-md"
      style={{
        background: task.status === 'completed' ? 'var(--gray-100)' : 'var(--card-bg)',
        borderColor: task.status === 'completed' ? 'var(--gray-300)' : 'var(--border)',
        opacity: task.status === 'completed' ? 0.7 : 1
      }}
    >
      <div className="flex items-start gap-3">
        {/* Checkbox */}
        <button
          onClick={() => handleToggleTaskComplete(task)}
          className="flex-shrink-0 mt-1"
          aria-label={`Mark task ${task.status === 'completed' ? 'incomplete' : 'complete'}`}
        >
          <div
            className="w-5 h-5 rounded border-2 flex items-center justify-center transition-all"
            style={{
              background: task.status === 'completed' ? 'var(--success)' : 'transparent',
              borderColor: task.status === 'completed' ? 'var(--success)' : 'var(--border)'
            }}
          >
            {task.status === 'completed' && (
              <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            )}
          </div>
        </button>

        {/* Task Content */}
        <div className="flex-1 min-w-0">
          {/* Title with Label Dots */}
          <div className="flex items-center gap-2 mb-1">
            {/* Label Dots */}
            {task.label_ids && task.label_ids.length > 0 && (
              <div className="flex items-center gap-1">
                {task.label_ids.slice(0, 3).map((labelId) => {
                  const label = labels.find(l => l.id === labelId);
                  if (!label) return null;
                  return (
                    <div 
                      key={label.id}
                      className="w-3 h-3 rounded-full shadow-sm"
                      style={{ backgroundColor: label.color }}
                      title={label.name}
                    />
                  );
                })}
                {task.label_ids.length > 3 && (
                  <span className="text-xs font-medium" style={{ color: 'var(--gray-500)' }}>
                    +{task.label_ids.length - 3}
                  </span>
                )}
              </div>
            )}
            
            {/* Title */}
            <h4
              className={`font-semibold ${task.status === 'completed' ? 'line-through' : ''}`}
              style={{ color: 'var(--foreground)' }}
            >
              {task.title}
            </h4>

            {/* Status Badge */}
            <span 
              className="text-xs px-2 py-0.5 rounded font-medium"
              style={{ 
                background: task.status === 'completed' ? 'var(--success-light)' : 'var(--gray-200)', 
                color: task.status === 'completed' ? 'var(--success)' : 'var(--gray-600)'
              }}
            >
              {task.status === 'completed' ? '✓ Done' : 'Pending'}
            </span>
          </div>
          
          {/* Description */}
          {task.description && (
            <p className="text-sm mt-1" style={{ color: 'var(--gray-600)' }}>
              {task.description}
            </p>
          )}
          
          {/* Labels and Metadata */}
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            {showDueDate && task.due_date && (
              <span className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded" style={{ background: 'var(--gray-200)', color: 'var(--foreground)' }}>
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                {task.due_date}
              </span>
            )}
            
            {/* Label Badges */}
            {task.label_ids && task.label_ids.length > 0 && (
              task.label_ids.map((labelId) => {
                const label = labels.find(l => l.id === labelId);
                if (!label) return null;
                return (
                  <span 
                    key={label.id}
                    className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full font-medium shadow-sm"
                    style={{
                      backgroundColor: label.color,
                      color: '#FFFFFF'
                    }}
                  >
                    <div 
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: 'rgba(255, 255, 255, 0.9)' }}
                    />
                    {label.name}
                  </span>
                );
              })
            )}
          </div>
        </div>

        {/* Edit Button */}
        <button
          onClick={() => setEditingTask(task)}
          className="p-2 rounded-lg transition-all hover:bg-opacity-10"
          style={{ color: 'var(--gray-600)' }}
          aria-label="Edit task"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
        </button>
      </div>
    </div>
  );

  // ========== RENDER ==========

  return (
    <div className="min-h-screen transition-colors duration-300" style={{ background: 'var(--background)' }}>
      {/* Weak Password Prompt */}
      {showWeakPasswordPrompt && (
        <WeakPasswordPrompt
          onUpdatePassword={() => {
            setShowWeakPasswordPrompt(false);
            setShowProfile(true);
          }}
        />
      )}

      {/* Header - Cosmic Design */}
      <header className="shadow-lg" style={{ 
        background: 'var(--card-bg)', 
        borderBottom: `2px solid var(--border)`,
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
      }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <div className="flex flex-col gap-4">
            {/* Title Section */}
            <div>
              <h1 className="text-3xl sm:text-4xl font-modak" style={{ color: 'var(--foreground)', fontFamily: 'var(--font-modak)' }}>
                🌌 To-Do List
              </h1>
              <p className="mt-1 text-lg sm:text-xl font-modak" style={{ color: 'var(--foreground)', fontFamily: 'var(--font-modak)' }}>
                <Highlighter action="highlight" color="var(--primary)">
                  Welcome back
                </Highlighter>, <span style={{ color: 'var(--primary)' }}>
                  {user?.full_name || user?.username}
                </span>! ✨
              </p>
            </div>
            
            {/* Actions Section */}
            <div className="flex items-center justify-between gap-3 flex-wrap">
              {/* View Toggle - Cosmic Style */}
              <div className="flex rounded-lg p-1" 
                   style={{ 
                     background: 'var(--gray-100)',
                     border: '1px solid var(--border)'
                   }}>
                <RippleButton
                  onClick={() => setViewMode('calendar')}
                  className="px-4 py-2 rounded-md transition-all duration-300 font-semibold flex items-center gap-2"
                  style={{
                    background: viewMode === 'calendar' ? 'var(--gradient-stellar)' : 'transparent',
                    color: viewMode === 'calendar' ? '#FFFFFF' : 'var(--gray-600)',
                    boxShadow: viewMode === 'calendar' ? '0 4px 12px rgba(6, 182, 212, 0.4)' : 'none',
                    transform: viewMode === 'calendar' ? 'scale(1.02)' : 'scale(1)'
                  }}
                  rippleColor={viewMode === 'calendar' ? "rgba(255, 255, 255, 0.6)" : "rgba(6, 182, 212, 0.3)"}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  Calendar
                </RippleButton>
                <RippleButton
                  onClick={() => setViewMode('list')}
                  className="px-4 py-2 rounded-md transition-all duration-300 font-semibold flex items-center gap-2"
                  style={{
                    background: viewMode === 'list' ? 'var(--gradient-stellar)' : 'transparent',
                    color: viewMode === 'list' ? '#FFFFFF' : 'var(--gray-600)',
                    boxShadow: viewMode === 'list' ? '0 4px 12px rgba(6, 182, 212, 0.4)' : 'none',
                    transform: viewMode === 'list' ? 'scale(1.02)' : 'scale(1)'
                  }}
                  rippleColor={viewMode === 'list' ? "rgba(255, 255, 255, 0.6)" : "rgba(6, 182, 212, 0.3)"}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                  </svg>
                  List
                </RippleButton>
              </div>

              {/* Right side controls */}
              <div className="flex items-center gap-3">
                {/* Actions Menu - Combines Add Task, Labels, Profile, and Logout */}
                <HeaderMenu
                  onAddTask={() => setShowAddTask(true)}
                  onManageLabels={() => setShowLabelManager(true)}
                  onMyProfile={() => setShowProfile(true)}
                  onLogout={logout}
                />

                {/* Theme Toggle */}
                <ThemeToggle />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content - Responsive padding */}
      <main className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8 py-4 sm:py-6 md:py-8">
        <div className="space-y-4 sm:space-y-6 md:space-y-8">
          {/* Search Bar - Only in Calendar View */}
          {viewMode === 'calendar' && (
            <div className="max-w-4xl mx-auto">
              <SearchBar onSearchChange={setSearchQuery} />
              {searchQuery && (
                <p className="text-sm mt-2 text-center" style={{ color: 'var(--gray-600)' }}>
                  {searchStats}
                </p>
              )}
            </div>
          )}

          {/* Quick Start Guide - Terminal Component */}
          <div className="max-w-4xl mx-auto">
            <Terminal title="Quick Start Guide" collapsible={true} defaultCollapsed={true}>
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

          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <ShineBorder
              className="rounded-xl shadow-lg"
              color="var(--accent)"
              borderWidth={2}
              duration={10}
            >
              <button
                onClick={() => handleStatCardClick('all')}
                className="w-full p-6 text-left transition-transform hover:scale-[1.02] active:scale-[0.98]"
                style={{ background: 'var(--card-bg)' }}
                title="Click to view all tasks"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm" style={{ color: 'var(--gray-600)' }}>Total Tasks</p>
                    <p className="text-3xl font-bold mt-1" style={{ color: 'var(--foreground)' }}>
                      {statsLoading ? (
                        <span className="animate-pulse">...</span>
                      ) : (
                        stats?.total ?? 0
                      )}
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-lg flex items-center justify-center" 
                       style={{ background: 'var(--accent-light)' }}>
                    <svg className="w-6 h-6" fill="none" stroke="var(--accent)" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                  </div>
                </div>
              </button>
            </ShineBorder>

            <ShineBorder
              className="rounded-xl shadow-lg"
              color="var(--success)"
              borderWidth={2}
              duration={12}
            >
              <button
                onClick={() => handleStatCardClick('completed')}
                className="w-full p-6 text-left transition-transform hover:scale-[1.02] active:scale-[0.98]"
                style={{ background: 'var(--card-bg)' }}
                title="Click to view completed tasks"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm" style={{ color: 'var(--gray-600)' }}>Completed</p>
                    <p className="text-3xl font-bold mt-1" style={{ color: 'var(--success)' }}>
                      {statsLoading ? (
                        <span className="animate-pulse">...</span>
                      ) : (
                        stats?.completed ?? 0
                      )}
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-lg flex items-center justify-center" 
                       style={{ background: 'var(--success-light)' }}>
                    <svg className="w-6 h-6" fill="none" stroke="var(--success)" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                </div>
              </button>
            </ShineBorder>

            <ShineBorder
              className="rounded-xl shadow-lg"
              color="#FFB800"
              borderWidth={3}
              duration={10}
            >
              <button
                onClick={() => handleStatCardClick('pending')}
                className="w-full p-6 text-left transition-transform hover:scale-[1.02] active:scale-[0.98]"
                style={{ background: 'var(--card-bg)' }}
                title="Click to view pending tasks"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm" style={{ color: 'var(--gray-600)' }}>Pending</p>
                    <p className="text-3xl font-bold mt-1" style={{ color: '#FFB800' }}>
                      {statsLoading ? (
                        <span className="animate-pulse">...</span>
                      ) : (
                        stats?.pending ?? 0
                      )}
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-lg flex items-center justify-center" 
                       style={{ background: 'rgba(255, 184, 0, 0.1)' }}>
                    <svg className="w-6 h-6" fill="none" stroke="#FFB800" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>
              </button>
            </ShineBorder>
          </div>

          {/* Calendar/List Section */}
          <div>
            {viewMode === 'calendar' ? (
              <>
                <Calendar14Day 
                  key={refreshKey}
                  refreshKey={refreshKey}
                  onDaySelect={handleDaySelect}
                  selectedDate={selectedDay?.date}
                />
                
                {/* To-Do List below Calendar */}
                <div style={{ marginTop: '25px' }}>
                  <ShineBorder
                    className="rounded-xl shadow-lg"
                    color="var(--accent)"
                    borderWidth={2}
                    duration={15}
                  >
                    <div style={{ background: 'var(--card-bg)' }}>
                      {/* Header */}
                      <div className="px-6 py-4 border-b" style={{ borderColor: 'var(--border)' }}>
                        <h2 className="text-2xl font-modak" style={{ color: 'var(--foreground)', fontFamily: 'var(--font-modak)' }}>
                          📋 To-Do List
                        </h2>
                        <p className="text-sm mt-1" style={{ color: 'var(--gray-600)' }}>
                          All your tasks organized by due date
                        </p>
                      </div>

                      {/* Tasks List */}
                      <div className="p-6">
                        {tasksLoading ? (
                          <div className="animate-pulse space-y-4">
                            {[...Array(3)].map((_, i) => (
                              <div key={i} className="h-20 rounded" style={{ background: 'var(--gray-200)' }}></div>
                            ))}
                          </div>
                        ) : allTasks.length === 0 ? (
                          <div className="text-center py-12">
                            <svg className="w-16 h-16 mx-auto mb-4" fill="none" stroke="var(--gray-400)" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                            </svg>
                            <p className="text-lg" style={{ color: 'var(--foreground)' }}>No tasks yet</p>
                            <p className="text-sm mt-2" style={{ color: 'var(--gray-600)' }}>Click "Add Task" to create your first task</p>
                          </div>
                        ) : (
                          <div className="space-y-6">
                            {/* Tasks with due dates */}
                            {tasksWithDueDates.length > 0 && (
                              <div>
                                <h3 className="text-lg font-semibold mb-3" style={{ color: 'var(--foreground)' }}>
                                  📅 With Due Dates ({tasksWithDueDates.length})
                                </h3>
                                <div className="space-y-3">
                                  {tasksWithDueDates.map(task => renderTaskCard(task, true))}
                                </div>
                              </div>
                            )}

                            {/* Tasks without due dates */}
                            {tasksWithoutDueDates.length > 0 && (
                              <div>
                                <h3 className="text-lg font-semibold mb-3" style={{ color: 'var(--foreground)' }}>
                                  📝 Without Due Dates ({tasksWithoutDueDates.length})
                                </h3>
                                <div className="space-y-3">
                                  {tasksWithoutDueDates.map(task => renderTaskCard(task, false))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </ShineBorder>
                </div>
              </>
            ) : (
              <ListView 
                key={refreshKey} 
                onTaskUpdate={handleTaskUpdate}
                statusFilter={statusFilter}
                onClearFilter={() => setStatusFilter(null)}
              />
            )}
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

      {/* Edit Task Modal */}
      {editingTask && (
        <EditTaskModal
          isOpen={true}
          task={editingTask}
          onClose={() => setEditingTask(null)}
          onTaskUpdated={() => {
            handleTaskUpdate();
            setEditingTask(null);
          }}
          onTaskDeleted={() => {
            handleTaskUpdate();
            setEditingTask(null);
          }}
        />
      )}

      {/* Label Manager Modal */}
      <LabelManager
        isOpen={showLabelManager}
        onClose={() => setShowLabelManager(false)}
        onLabelsUpdated={handleTaskUpdate}
      />

      {/* User Profile Modal */}
      <UserProfileModal
        isOpen={showProfile}
        onClose={() => setShowProfile(false)}
      />
    </div>
  );
}

export default withAuth(DashboardPage);


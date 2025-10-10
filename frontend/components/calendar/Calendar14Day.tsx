/**
 * 14-Day Calendar Component
 * ==========================
 * Displays a 14-day calendar view with colored dots representing tasks.
 * Each day shows task count and priority indicators.
 */

'use client';

import React, { useState, useEffect } from 'react';
import { format, startOfToday } from 'date-fns';
import type { CalendarRange, CalendarDay, TaskPriority } from '@/types';
import { get14DayCalendar } from '@/lib/api/client';
import { formatDateISO, getDayOfMonth, getDayOfWeekShort, checkIsToday } from '@/lib/utils/dates';
import { getCalendarDotColor } from '@/lib/utils/colors';

/**
 * Props for Calendar14Day component
 */
interface Calendar14DayProps {
  onDaySelect: (day: CalendarDay) => void;
  selectedDate?: string;
}

/**
 * 14-Day Calendar Component
 */
export default function Calendar14Day({ onDaySelect, selectedDate }: Calendar14DayProps) {
  // ========== STATE ==========
  const [calendarData, setCalendarData] = useState<CalendarRange | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [startDate, setStartDate] = useState<Date>(startOfToday());

  // ========== EFFECTS ==========

  /**
   * Fetch calendar data when component mounts or date changes
   */
  useEffect(() => {
    fetchCalendarData();
  }, [startDate]);

  // ========== API CALLS ==========

  /**
   * Fetch 14-day calendar data from API
   */
  const fetchCalendarData = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      const data = await get14DayCalendar(formatDateISO(startDate));
      setCalendarData(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load calendar');
    } finally {
      setIsLoading(false);
    }
  };

  // ========== HANDLERS ==========

  /**
   * Handle day click
   */
  const handleDayClick = (day: CalendarDay) => {
    onDaySelect(day);
  };

  /**
   * Navigate to previous 14 days
   */
  const handlePrevious = () => {
    const newDate = new Date(startDate);
    newDate.setDate(newDate.getDate() - 14);
    setStartDate(newDate);
  };

  /**
   * Navigate to next 14 days
   */
  const handleNext = () => {
    const newDate = new Date(startDate);
    newDate.setDate(newDate.getDate() + 14);
    setStartDate(newDate);
  };

  /**
   * Navigate to today
   */
  const handleToday = () => {
    setStartDate(startOfToday());
  };

  // ========== RENDER HELPERS ==========

  /**
   * Render colored dots for tasks on a day
   */
  const renderTaskDots = (day: CalendarDay) => {
    if (day.task_count === 0) return null;

    // Group tasks by priority and get unique priorities
    const priorityCounts = new Map<TaskPriority, number>();
    
    day.tasks.forEach(task => {
      const count = priorityCounts.get(task.priority) || 0;
      priorityCounts.set(task.priority, count + 1);
    });

    // Sort priorities by importance (urgent > high > medium > low)
    const priorityOrder = ['urgent', 'high', 'medium', 'low'];
    const sortedPriorities = Array.from(priorityCounts.keys()).sort(
      (a, b) => priorityOrder.indexOf(a) - priorityOrder.indexOf(b)
    );

    // Show up to 4 dots
    const dotsToShow = sortedPriorities.slice(0, 4);

    return (
      <div className="absolute top-10 right-2 flex flex-col gap-1">
        {dotsToShow.map((priority, index) => (
          <div
            key={index}
            className={`w-2 h-2 rounded-full shadow-sm ${getCalendarDotColor(priority)}`}
            title={`${priorityCounts.get(priority)} ${priority} priority task(s)`}
          />
        ))}
        {day.task_count > 4 && (
          <div className="w-2 h-2 rounded-full bg-gray-400 shadow-sm" title={`+${day.task_count - 4} more`} />
        )}
      </div>
    );
  };

  // ========== RENDER ==========

  if (isLoading) {
    return (
      <div className="rounded-xl shadow-lg p-6" style={{ background: 'var(--card-bg)' }}>
        <div className="animate-pulse space-y-4">
          <div className="h-8 rounded w-1/3" style={{ background: 'var(--gray-200)' }}></div>
          <div className="grid grid-cols-7 gap-2">
            {[...Array(14)].map((_, i) => (
              <div key={i} className="h-20 rounded" style={{ background: 'var(--gray-200)' }}></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl shadow-lg p-6" style={{ background: 'var(--card-bg)' }}>
        <div className="text-center" style={{ color: 'var(--error)' }}>
          <p>Error loading calendar: {error}</p>
          <button
            onClick={fetchCalendarData}
            className="mt-4 px-4 py-2 rounded-lg transition-colors"
            style={{ 
              background: 'linear-gradient(135deg, var(--primary), var(--accent))',
              color: 'white'
            }}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!calendarData) {
    return null;
  }

  return (
    <div className="rounded-xl shadow-lg p-6" style={{ background: 'var(--card-bg)' }}>
      {/* Header with Navigation */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold" style={{ color: 'var(--foreground)' }}>
          14-Day Calendar
        </h2>
        
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrevious}
            className="p-2 rounded-lg transition-colors"
            style={{ 
              color: 'var(--foreground)',
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = 'var(--gray-200)'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
            title="Previous 14 days"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          
          <button
            onClick={handleToday}
            className="px-4 py-2 text-sm font-medium rounded-lg transition-colors"
            style={{
              background: 'linear-gradient(135deg, var(--primary), var(--accent))',
              color: 'white'
            }}
          >
            Today
          </button>
          
          <button
            onClick={handleNext}
            className="p-2 rounded-lg transition-colors"
            style={{ 
              color: 'var(--foreground)',
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = 'var(--gray-200)'}
            onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
            title="Next 14 days"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3">
        {calendarData.days.map((day) => {
          const isToday = checkIsToday(day.date);
          const isSelected = selectedDate === day.date;
          const dayOfWeek = getDayOfWeekShort(day.date);
          const dayOfMonth = getDayOfMonth(day.date);

          return (
            <button
              key={day.date}
              onClick={() => handleDayClick(day)}
              className="relative p-4 rounded-lg border-2 transition-all duration-200 hover:shadow-md hover:scale-105"
              style={{
                background: isSelected || isToday ? 'var(--accent-light)' : 'var(--background)',
                borderColor: isSelected ? 'var(--accent)' : isToday ? 'var(--accent)' : '#e5e7eb'
              }}
            >
              {/* Day of Week */}
              <div className="text-xs font-medium mb-1" style={{ 
                color: isToday ? 'var(--accent)' : 'var(--gray-600)'
              }}>
                {dayOfWeek}
              </div>

              {/* Day of Month */}
              <div className="text-2xl font-bold mb-1" style={{ 
                color: isToday ? 'var(--accent)' : 'var(--foreground)'
              }}>
                {dayOfMonth}
              </div>

              {/* Task Count Badge */}
              {day.task_count > 0 && (
                <div className="absolute top-2 right-2">
                  <span className="inline-flex items-center justify-center w-6 h-6 text-xs font-semibold rounded-full" 
                        style={{ 
                          background: 'var(--accent)',
                          color: 'var(--accent-foreground)'
                        }}>
                    {day.task_count}
                  </span>
                </div>
              )}

              {/* Colored Dots */}
              {renderTaskDots(day)}

              {/* Completion Indicator */}
              {day.completed_count > 0 && day.completed_count === day.task_count && (
                <div className="mt-2">
                  <span className="text-xs font-medium" style={{ color: 'var(--success)' }}>✓ Complete</span>
                </div>
              )}

              {/* Partial Completion */}
              {day.completed_count > 0 && day.completed_count < day.task_count && (
                <div className="mt-2">
                  <span className="text-xs" style={{ color: 'var(--gray-600)' }}>
                    {day.completed_count}/{day.task_count}
                  </span>
                </div>
              )}

              {/* Today Indicator */}
              {isToday && (
                <div className="absolute bottom-1 left-1/2 transform -translate-x-1/2">
                  <div className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--accent)' }}></div>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Summary */}
      <div className="mt-6 pt-4" style={{ borderTop: `1px solid var(--border)` }}>
        <div className="flex items-center justify-between text-sm">
          <span style={{ color: 'var(--gray-600)' }}>
            Total Tasks: <span className="font-semibold" style={{ color: 'var(--foreground)' }}>{calendarData.total_tasks}</span>
          </span>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-red-500"></div>
              <span style={{ color: 'var(--gray-600)' }}>Urgent</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-orange-500"></div>
              <span style={{ color: 'var(--gray-600)' }}>High</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-blue-500"></div>
              <span style={{ color: 'var(--gray-600)' }}>Medium</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-purple-500"></div>
              <span style={{ color: 'var(--gray-600)' }}>Low</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


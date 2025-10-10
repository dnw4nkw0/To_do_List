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
      <div className="flex justify-center gap-1.5 mt-2">
        {dotsToShow.map((priority, index) => (
          <div
            key={index}
            className={`w-3 h-3 rounded-full shadow-sm ${getCalendarDotColor(priority)}`}
            title={`${priorityCounts.get(priority)} ${priority} priority task(s)`}
          />
        ))}
        {day.task_count > 4 && (
          <div className="w-3 h-3 rounded-full bg-gray-400 shadow-sm" title={`+${day.task_count - 4} more`} />
        )}
      </div>
    );
  };

  // ========== RENDER ==========

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="grid grid-cols-7 gap-2">
            {[...Array(14)].map((_, i) => (
              <div key={i} className="h-20 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="text-center text-red-600">
          <p>Error loading calendar: {error}</p>
          <button
            onClick={fetchCalendarData}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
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
    <div className="bg-white rounded-xl shadow-lg p-6">
      {/* Header with Navigation */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">
          14-Day Calendar
        </h2>
        
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrevious}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            title="Previous 14 days"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          
          <button
            onClick={handleToday}
            className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
          >
            Today
          </button>
          
          <button
            onClick={handleNext}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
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
              className={`
                relative p-4 rounded-lg border-2 transition-all duration-200
                hover:shadow-md hover:scale-105
                ${isSelected ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-blue-300'}
                ${isToday ? 'bg-blue-50 border-blue-400' : 'bg-white'}
              `}
            >
              {/* Day of Week */}
              <div className={`text-xs font-medium mb-1 ${isToday ? 'text-blue-600' : 'text-gray-500'}`}>
                {dayOfWeek}
              </div>

              {/* Day of Month */}
              <div className={`text-2xl font-bold mb-1 ${isToday ? 'text-blue-600' : 'text-gray-900'}`}>
                {dayOfMonth}
              </div>

              {/* Task Count Badge */}
              {day.task_count > 0 && (
                <div className="absolute top-2 right-2">
                  <span className="inline-flex items-center justify-center w-6 h-6 text-xs font-semibold text-white bg-blue-600 rounded-full">
                    {day.task_count}
                  </span>
                </div>
              )}

              {/* Colored Dots */}
              {renderTaskDots(day)}

              {/* Completion Indicator */}
              {day.completed_count > 0 && day.completed_count === day.task_count && (
                <div className="mt-2">
                  <span className="text-xs text-green-600 font-medium">✓ Complete</span>
                </div>
              )}

              {/* Partial Completion */}
              {day.completed_count > 0 && day.completed_count < day.task_count && (
                <div className="mt-2">
                  <span className="text-xs text-gray-500">
                    {day.completed_count}/{day.task_count}
                  </span>
                </div>
              )}

              {/* Today Indicator */}
              {isToday && (
                <div className="absolute bottom-1 left-1/2 transform -translate-x-1/2">
                  <div className="w-1.5 h-1.5 bg-blue-600 rounded-full"></div>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Summary */}
      <div className="mt-6 pt-4 border-t border-gray-200">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">
            Total Tasks: <span className="font-semibold text-gray-900">{calendarData.total_tasks}</span>
          </span>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-red-500"></div>
              <span className="text-gray-600">Urgent</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-orange-500"></div>
              <span className="text-gray-600">High</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-blue-500"></div>
              <span className="text-gray-600">Medium</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-gray-400"></div>
              <span className="text-gray-600">Low</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


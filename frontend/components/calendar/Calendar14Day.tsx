/**
 * 14-Day Calendar Component
 * ==========================
 * Displays a 14-day calendar view with colored dots representing tasks.
 * Each day shows task count and priority indicators.
 */

'use client';

import React, { useState, useEffect } from 'react';
import { format, startOfToday, addDays } from 'date-fns';
import type { CalendarRange, CalendarDay, TaskPriority, Label } from '@/types';
import { get14DayCalendar, getLabels } from '@/lib/api/client';
import { formatDateISO, getDayOfMonth, getDayOfWeekShort, checkIsToday } from '@/lib/utils/dates';
import { getCalendarDotColor } from '@/lib/utils/colors';

/**
 * Props for Calendar14Day component
 */
interface Calendar14DayProps {
  onDaySelect: (day: CalendarDay) => void;
  selectedDate?: string;
  refreshKey?: number; // Used to force refresh when labels change
}

/**
 * 14-Day Calendar Component
 */
export default function Calendar14Day({ onDaySelect, selectedDate, refreshKey }: Calendar14DayProps) {
  // ========== STATE ==========
  const [calendarData, setCalendarData] = useState<CalendarRange | null>(null);
  const [labels, setLabels] = useState<Label[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [startDate, setStartDate] = useState<Date>(startOfToday());

  // ========== EFFECTS ==========

  /**
   * Fetch calendar data and labels when component mounts or date changes
   * Also refetch when refreshKey changes (e.g., when labels are updated)
   */
  useEffect(() => {
    fetchCalendarData();
    fetchLabels();
  }, [startDate, refreshKey]);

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

  /**
   * Fetch user's custom labels
   */
  const fetchLabels = async () => {
    try {
      const data = await getLabels();
      setLabels(data);
    } catch (err: any) {
      // Silently handle label loading failure - graceful degradation
      if (process.env.NODE_ENV === 'development') {
        console.log('Label loading failed (non-critical):', err.message);
      }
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
   * Get formatted date range for header
   * Returns format like "Oct 1st - Oct 14th, 2025"
   */
  const getDateRangeDisplay = (): string => {
    const endDate = addDays(startDate, 13);
    const startMonth = format(startDate, 'MMM');
    const endMonth = format(endDate, 'MMM');
    const startDay = format(startDate, 'do');
    const endDay = format(endDate, 'do');
    const year = format(endDate, 'yyyy');

    // If same month, show: "Oct 1st - 14th, 2025"
    if (startMonth === endMonth) {
      return `${startMonth} ${startDay} - ${endMonth} ${endDay}, ${year}`;
    }
    // If different months, show: "Sep 25th - Oct 8th, 2025"
    return `${startMonth} ${startDay} - ${endMonth} ${endDay}, ${year}`;
  };

  /**
   * Render colored dots for tasks on a day
   * Now uses custom user labels instead of hardcoded priorities
   */
  const renderTaskDots = (day: CalendarDay) => {
    if (day.task_count === 0) return null;

    // Create a map of label_id to label info for quick lookup
    const labelMap = new Map(labels.map(label => [label.id, label]));

    // Collect all unique labels from tasks
    const labelCounts = new Map<string, { label: Label, count: number }>();
    
    day.tasks.forEach(task => {
      // Check for custom labels first
      if (task.label_ids && task.label_ids.length > 0) {
        task.label_ids.forEach(labelId => {
          const label = labelMap.get(labelId);
          if (label) {
            const existing = labelCounts.get(labelId);
            if (existing) {
              existing.count++;
            } else {
              labelCounts.set(labelId, { label, count: 1 });
            }
          }
        });
      }
    });

    // If no custom labels, show nothing (no fallback to priorities)
    if (labelCounts.size === 0) return null;

    // Get up to 5 labels to display
    const labelsToShow = Array.from(labelCounts.values()).slice(0, 5);

    return (
      <div className="absolute top-8 sm:top-10 right-2.25 sm:right-3.75 flex flex-col gap-1 items-center">
        {labelsToShow.map(({ label, count }, index) => (
          <div
            key={`${label.id}-${index}`}
            className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full shadow-sm border border-white/40"
            style={{ backgroundColor: label.color }}
            title={`${count} ${label.name} task${count > 1 ? 's' : ''}`}
          />
        ))}
        {labelCounts.size > 5 && (
          <div 
            className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full shadow-sm border border-white/40" 
            style={{ background: 'var(--gray-500)' }}
            title={`+${labelCounts.size - 5} more label${labelCounts.size - 5 > 1 ? 's' : ''}`} 
          />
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
      {/* Header with Date Range Navigation */}
      <div className="flex items-center justify-end gap-2 sm:gap-3 mb-6">
        {/* Previous Button */}
        <button
          onClick={handlePrevious}
          className="p-2 sm:p-2.5 rounded-lg transition-colors flex-shrink-0"
          style={{ 
            color: 'var(--foreground)',
          }}
          onMouseEnter={(e) => e.currentTarget.style.background = 'var(--gray-200)'}
          onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
          title="Previous 14 days"
        >
          <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        
        {/* Date Range Button - Click to return to Today */}
        <button
          onClick={handleToday}
          className="px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg transition-all hover:opacity-90 hover:scale-105 flex-shrink-0"
          style={{
            background: 'linear-gradient(135deg, var(--primary), var(--accent))',
            color: 'white',
            boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)'
          }}
          title="Click to jump to today"
        >
          <div className="flex flex-col items-center">
            <span className="text-sm sm:text-base font-bold tracking-wide">
              {getDateRangeDisplay()}
            </span>
            <span className="text-[10px] sm:text-xs font-normal opacity-90 mt-0.5">
              Click for Today
            </span>
          </div>
        </button>
        
        {/* Next Button */}
        <button
          onClick={handleNext}
          className="p-2 sm:p-2.5 rounded-lg transition-colors flex-shrink-0"
          style={{ 
            color: 'var(--foreground)',
          }}
          onMouseEnter={(e) => e.currentTarget.style.background = 'var(--gray-200)'}
          onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
          title="Next 14 days"
        >
          <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      {/* Calendar Grid - Responsive: 2 cols mobile, 3 tablet, 4 md, 7 desktop */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-2 sm:gap-3">
        {calendarData.days.map((day) => {
          const isToday = checkIsToday(day.date);
          const isSelected = selectedDate === day.date;
          const dayOfWeek = getDayOfWeekShort(day.date);
          const dayOfMonth = getDayOfMonth(day.date);

          return (
            <button
              key={day.date}
              onClick={() => handleDayClick(day)}
              className="relative p-3 sm:p-4 rounded-lg border-2 transition-all duration-200 hover:shadow-md hover:scale-105 min-h-[100px] sm:min-h-[120px]"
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

              {/* Day of Month - Responsive text size */}
              <div className="text-xl sm:text-2xl font-bold mb-1" style={{ 
                color: isToday ? 'var(--accent)' : 'var(--foreground)'
              }}>
                {dayOfMonth}
              </div>

              {/* Task Count Badge - Responsive sizing */}
              {day.task_count > 0 && (
                <div className="absolute top-1 sm:top-2 right-1 sm:right-2">
                  <span className="inline-flex items-center justify-center w-5 h-5 sm:w-6 sm:h-6 text-xs font-semibold rounded-full" 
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

      {/* Summary - Now shows custom user labels */}
      <div className="mt-6 pt-4" style={{ borderTop: `1px solid var(--border)` }}>
        <div className="flex items-center justify-between text-sm flex-wrap gap-3">
          <span style={{ color: 'var(--gray-600)' }}>
            Total Tasks: <span className="font-semibold" style={{ color: 'var(--foreground)' }}>{calendarData.total_tasks}</span>
          </span>
          {labels.length > 0 ? (
            <div className="flex items-center gap-3 flex-wrap">
              {labels.slice(0, 6).map((label) => (
                <div key={label.id} className="flex items-center gap-1">
                  <div 
                    className="w-2 h-2 rounded-full" 
                    style={{ backgroundColor: label.color }}
                  ></div>
                  <span style={{ color: 'var(--gray-600)' }}>{label.name}</span>
                </div>
              ))}
              {labels.length > 6 && (
                <span style={{ color: 'var(--gray-500)' }} className="text-xs">
                  +{labels.length - 6} more
                </span>
              )}
            </div>
          ) : (
            <span style={{ color: 'var(--gray-500)' }} className="text-xs italic">
              No labels yet. Create labels to organize your tasks!
            </span>
          )}
        </div>
      </div>
    </div>
  );
}


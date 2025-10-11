'use client';

import { Todo, Label } from '@/types';
import { formatDate } from '@/lib/utils/dates';
import { PRIORITY_OPTIONS, getPriorityOption } from '@/lib/constants/priorities';

interface TaskCardProps {
  task: Todo;
  labels: Label[];
  onToggleComplete?: (task: Todo) => void;
  onEdit?: (task: Todo) => void;
  onDelete?: (task: Todo) => void;
  compact?: boolean;
}

export default function TaskCard({
  task,
  labels,
  onToggleComplete,
  onEdit,
  onDelete,
  compact = false
}: TaskCardProps) {
  const taskLabels = labels.filter(label => task.label_ids?.includes(label.id));
  const priorityOption = getPriorityOption(task.priority);

  return (
    <div
      className={`
        p-4 rounded-lg border
        ${task.completed ? 'bg-gray-50 dark:bg-gray-800/50 opacity-75' : 'bg-white dark:bg-gray-800'}
        border-gray-200 dark:border-gray-700
        hover:shadow-md transition-all
        ${compact ? 'p-3' : 'p-4'}
      `}
    >
      <div className="flex items-start gap-3">
        {/* Checkbox */}
        {onToggleComplete && (
          <input
            type="checkbox"
            checked={task.completed}
            onChange={() => onToggleComplete(task)}
            className="mt-1 w-4 h-4 cursor-pointer"
          />
        )}

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Title */}
          <h3
            className={`
              font-semibold text-lg
              ${task.completed ? 'line-through text-gray-500 dark:text-gray-400' : 'text-gray-900 dark:text-gray-100'}
              ${compact ? 'text-base' : 'text-lg'}
            `}
          >
            {task.title}
          </h3>

          {/* Description */}
          {!compact && task.description && (
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 line-clamp-2">
              {task.description}
            </p>
          )}

          {/* Labels & Metadata */}
          <div className="flex flex-wrap items-center gap-2 mt-2">
            {/* Label Badges */}
            {taskLabels.map(label => (
              <span
                key={label.id}
                className="px-2 py-1 rounded-full text-xs font-medium"
                style={{
                  backgroundColor: `${label.color}20`,
                  color: label.color,
                  border: `1px solid ${label.color}40`
                }}
              >
                {label.name}
              </span>
            ))}

            {/* Priority Badge */}
            {priorityOption && (
              <span
                className="px-2 py-1 rounded-full text-xs font-medium"
                style={{
                  backgroundColor: `${priorityOption.color}20`,
                  color: priorityOption.color,
                  border: `1px solid ${priorityOption.color}40`
                }}
              >
                {priorityOption.icon} {priorityOption.label}
              </span>
            )}

            {/* Status */}
            <span
              className={`
                px-2 py-1 rounded-full text-xs font-medium
                ${task.status === 'completed' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' :
                  task.status === 'in_progress' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300' :
                  task.status === 'cancelled' ? 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300' :
                  'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
                }
              `}
            >
              {task.status?.replace('_', ' ').toUpperCase()}
            </span>

            {/* Due Date */}
            {task.due_date && (
              <span className="text-xs text-gray-500 dark:text-gray-400">
                📅 {formatDate(task.due_date, 'MMM d, yyyy')}
              </span>
            )}
          </div>
        </div>

        {/* Actions */}
        {(onEdit || onDelete) && (
          <div className="flex gap-2">
            {onEdit && (
              <button
                onClick={() => onEdit(task)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                title="Edit task"
              >
                ✏️
              </button>
            )}
            {onDelete && (
              <button
                onClick={() => onDelete(task)}
                className="p-2 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                title="Delete task"
              >
                🗑️
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}


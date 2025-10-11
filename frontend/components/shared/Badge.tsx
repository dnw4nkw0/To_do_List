'use client';

interface BadgeProps {
  label: string;
  color?: string;
  icon?: string;
  variant?: 'solid' | 'outline' | 'subtle';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  onClick?: () => void;
}

export default function Badge({
  label,
  color = '#3B82F6',
  icon,
  variant = 'subtle',
  size = 'md',
  className = '',
  onClick
}: BadgeProps) {
  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-1 text-sm',
    lg: 'px-3 py-1.5 text-base'
  };

  const getStyles = () => {
    switch (variant) {
      case 'solid':
        return {
          backgroundColor: color,
          color: '#FFFFFF',
          border: 'none'
        };
      case 'outline':
        return {
          backgroundColor: 'transparent',
          color: color,
          border: `2px solid ${color}`
        };
      case 'subtle':
      default:
        return {
          backgroundColor: `${color}20`,
          color: color,
          border: `1px solid ${color}40`
        };
    }
  };

  return (
    <span
      className={`
        inline-flex items-center gap-1
        rounded-full font-medium
        transition-all
        ${sizeClasses[size]}
        ${onClick ? 'cursor-pointer hover:opacity-80' : ''}
        ${className}
      `}
      style={getStyles()}
      onClick={onClick}
    >
      {icon && <span>{icon}</span>}
      <span>{label}</span>
    </span>
  );
}

// Specialized badge components for common use cases
export function LabelBadge({ label, onClick }: { label: { name: string; color: string }; onClick?: () => void }) {
  return <Badge label={label.name} color={label.color} variant="subtle" size="sm" onClick={onClick} />;
}

export function PriorityBadge({ priority, onClick }: { priority: { label: string; color: string; icon: string }; onClick?: () => void }) {
  return <Badge label={priority.label} color={priority.color} icon={priority.icon} variant="subtle" size="sm" onClick={onClick} />;
}

export function StatusBadge({ status }: { status: string }) {
  const statusColors: Record<string, string> = {
    pending: '#F59E0B',
    in_progress: '#3B82F6',
    completed: '#10B981',
    cancelled: '#6B7280'
  };

  return (
    <Badge
      label={status.replace('_', ' ').toUpperCase()}
      color={statusColors[status] || statusColors.pending}
      variant="subtle"
      size="sm"
    />
  );
}


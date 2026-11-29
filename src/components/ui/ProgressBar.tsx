import React from 'react';
import { cn } from '@/lib/utils';

export type ProgressBarColor = 'primary' | 'success' | 'warning' | 'danger' | 'auto';
export type ProgressBarSize = 'sm' | 'md' | 'lg';

export interface ProgressBarProps extends React.HTMLAttributes<HTMLDivElement> {
  value: number;
  max?: number;
  color?: ProgressBarColor | string;
  size?: ProgressBarSize;
  showLabel?: boolean;
  label?: string;
}

const colorClasses: Record<Exclude<ProgressBarColor, 'auto'>, string> = {
  primary: 'bg-primary-500',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
};

const sizeClasses: Record<ProgressBarSize, string> = {
  sm: 'h-1.5',
  md: 'h-2.5',
  lg: 'h-3.5',
};

function resolveFillColor(color: ProgressBarProps['color'], percentage: number): {
  className?: string;
  style?: React.CSSProperties;
} {
  if (!color || color === 'primary') {
    return { className: colorClasses.primary };
  }
  if (color === 'auto') {
    if (percentage > 50) return { className: colorClasses.success };
    if (percentage >= 20) return { className: colorClasses.warning };
    return { className: colorClasses.danger };
  }
  if (color in colorClasses) {
    return { className: colorClasses[color as Exclude<ProgressBarColor, 'auto'>] };
  }
  if (color.startsWith('bg-')) {
    return { className: color };
  }
  return { style: { backgroundColor: color } };
}

export function ProgressBar({
  value,
  max = 100,
  color = 'primary',
  size = 'md',
  showLabel = false,
  label,
  className,
  ...props
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 100;
  const clampedValue = Math.min(Math.max(value, 0), safeMax);
  const percentage = Math.round((clampedValue / safeMax) * 100);
  const fill = resolveFillColor(color, percentage);

  return (
    <div className={cn('w-full', className)} {...props}>
      {label || showLabel ? (
        <div className="mb-1 flex items-center justify-between text-xs">
          {label ? <span className="font-medium text-gray-700">{label}</span> : <span />}
          {showLabel ? <span className="font-semibold text-gray-700">{percentage}%</span> : null}
        </div>
      ) : null}

      <div
        role="progressbar"
        aria-valuenow={clampedValue}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-label={label ?? 'Progress'}
        className={cn('w-full overflow-hidden rounded-full bg-gray-200', sizeClasses[size])}
      >
        <div
          className={cn('h-full rounded-full transition-all duration-500 ease-out', fill.className)}
          style={{ width: `${percentage}%`, ...fill.style }}
        />
      </div>
    </div>
  );
}

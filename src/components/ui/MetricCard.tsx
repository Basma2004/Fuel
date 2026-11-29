import React from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { cn, formatPercent } from '@/lib/utils';

export type MetricCardColor = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'navy';

export interface MetricCardTrend {
  value: number;
  direction: 'up' | 'down';
  label?: string;
}

export interface MetricCardProps {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ReactNode;
  color?: MetricCardColor;
  trend?: MetricCardTrend;
  className?: string;
}

const iconColorClasses: Record<MetricCardColor, string> = {
  primary: 'bg-primary-50 text-ocean-strong ring-1 ring-ocean/15',
  success: 'bg-success-light text-success-dark ring-1 ring-success/25',
  warning: 'bg-warning-light text-warning-dark ring-1 ring-warning/25',
  danger: 'bg-danger-light text-danger-dark ring-1 ring-danger/25',
  info: 'bg-[#E6F4F5] text-turquoise-deep ring-1 ring-turquoise/30',
  navy: 'bg-navy/10 text-navy ring-1 ring-navy/15',
};

export function MetricCard({
  title,
  value,
  subtitle,
  icon,
  color = 'primary',
  trend,
  className,
}: MetricCardProps) {
  return (
    <div
      className={cn(
        'group flex min-h-[164px] flex-col justify-between rounded-card border border-line/80 bg-white p-6 shadow-card transition-all duration-200 hover:shadow-card-hover',
        className
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div
          aria-hidden="true"
          className={cn(
            'flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-transform duration-200 group-hover:scale-105',
            iconColorClasses[color]
          )}
        >
          {icon}
        </div>

        {trend ? (
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold',
              trend.direction === 'up'
                ? 'bg-success-light text-success-dark'
                : 'bg-danger-light text-danger-dark'
            )}
          >
            {trend.direction === 'up' ? (
              <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{formatPercent(trend.value)}</span>
            {trend.label ? <span className="font-normal opacity-80">{trend.label}</span> : null}
          </span>
        ) : null}
      </div>

      <div className="mt-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">{title}</p>
        <p className="mt-1.5 text-3xl font-bold tracking-tight text-ink">{value}</p>
        <p className="mt-1 text-xs text-ink-muted">{subtitle}</p>
      </div>
    </div>
  );
}

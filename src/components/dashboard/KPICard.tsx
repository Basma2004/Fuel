import React from 'react';
import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { cn, formatPercent } from '@/lib/utils';

export interface KPICardProps {
  title: string;
  value: string;
  changePercent: number;
  changeDirection: 'up' | 'down' | 'neutral';
  icon: React.ReactNode;
  subtitle: string;
  iconContainerClassName?: string;
  positiveIsGood?: boolean;
  className?: string;
}

export function KPICard({
  title,
  value,
  changePercent,
  changeDirection,
  icon,
  subtitle,
  iconContainerClassName = 'bg-primary-50 text-ocean-strong',
  positiveIsGood = true,
  className,
}: KPICardProps) {
  const isFavorable =
    changeDirection === 'neutral'
      ? null
      : positiveIsGood
        ? changeDirection === 'up'
        : changeDirection === 'down';

  const trendColorClass =
    isFavorable === null
      ? 'bg-mist text-ink-muted'
      : isFavorable
        ? 'bg-success-light text-success-dark'
        : 'bg-danger-light text-danger-dark';

  return (
    <div
      className={cn(
        'group flex flex-col justify-between rounded-card border border-line/80 bg-white p-5 shadow-card transition-all duration-200 hover:shadow-card-hover',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">{title}</p>
        <div
          aria-hidden="true"
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105',
            iconContainerClassName
          )}
        >
          {icon}
        </div>
      </div>

      <div className="mt-3">
        <p className="text-2xl font-bold tracking-tight text-ink">{value}</p>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold',
            trendColorClass
          )}
        >
          {changeDirection === 'up' ? (
            <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : changeDirection === 'down' ? (
            <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{changeDirection === 'neutral' ? '0.0%' : formatPercent(changePercent)}</span>
        </span>
        <span className="text-xs text-ink-muted">{subtitle}</span>
      </div>
    </div>
  );
}

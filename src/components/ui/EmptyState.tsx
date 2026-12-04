'use client';

import React from 'react';
import { Inbox } from 'lucide-react';
import { useTranslation } from '@/components/providers/LanguageProvider';
import { cn } from '@/lib/utils';

export interface EmptyStateProps {
  title?: string;
  message?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  compact?: boolean;
  className?: string;
}

export function EmptyState({
  title,
  message,
  icon,
  action,
  compact = false,
  className,
}: EmptyStateProps) {
  const { t } = useTranslation();
  const resolvedTitle = title ?? t.common.noDataTitle;
  const resolvedMessage = message ?? t.common.noDataMessage;

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center',
        compact ? 'px-4 py-8' : 'px-6 py-12',
        className
      )}
    >
      <span
        aria-hidden="true"
        className="flex h-12 w-12 items-center justify-center rounded-full bg-mist text-ink-muted"
      >
        {icon ?? <Inbox className="h-6 w-6" />}
      </span>
      <h3 className="mt-3.5 text-base font-semibold text-ink">{resolvedTitle}</h3>
      <p className="mt-1 max-w-sm text-sm text-ink-muted">{resolvedMessage}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

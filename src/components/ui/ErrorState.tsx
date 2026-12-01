'use client';

import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { useTranslation } from '@/components/providers/LanguageProvider';
import { cn } from '@/lib/utils';
import { Button } from './Button';

export interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  retryLabel?: string;
  compact?: boolean;
  className?: string;
}

export function ErrorState({
  title,
  message,
  onRetry,
  retryLabel,
  compact = false,
  className,
}: ErrorStateProps) {
  const { t } = useTranslation();

  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center rounded-card border border-danger/20 bg-white text-center shadow-card',
        compact ? 'px-5 py-6' : 'px-6 py-12',
        className
      )}
    >
      <span
        aria-hidden="true"
        className="flex h-12 w-12 items-center justify-center rounded-full bg-danger-light text-danger"
      >
        <AlertCircle className="h-6 w-6" />
      </span>
      <h3 className="mt-3.5 text-base font-semibold text-ink">
        {title ?? t.common.errorTitle}
      </h3>
      <p className="mt-1 max-w-md text-sm text-ink-muted">
        {message ?? t.common.errorMessage}
      </p>
      {onRetry ? (
        <div className="mt-5">
          <Button
            variant="secondary"
            size="sm"
            onClick={onRetry}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            {retryLabel ?? t.common.retry}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

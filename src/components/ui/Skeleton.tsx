import React from 'react';
import { cn } from '@/lib/utils';

export type SkeletonVariant = 'text' | 'card' | 'chart' | 'table-row';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: SkeletonVariant;
  count?: number;
}

function SkeletonItem({
  variant,
  className,
}: {
  variant: SkeletonVariant;
  className?: string;
}) {
  switch (variant) {
    case 'card':
      return (
        <div
          className={cn(
            'rounded-card border border-gray-100 bg-white p-5 shadow-card animate-pulse',
            className
          )}
        >
          <div className="flex items-center justify-between">
            <div className="h-4 w-28 rounded bg-gray-200" />
            <div className="h-9 w-9 rounded-full bg-gray-200" />
          </div>
          <div className="mt-4 h-7 w-36 rounded bg-gray-200" />
          <div className="mt-3 h-3 w-24 rounded bg-gray-100" />
        </div>
      );

    case 'chart':
      return (
        <div
          className={cn(
            'rounded-card border border-gray-100 bg-white p-5 shadow-card animate-pulse',
            className
          )}
        >
          <div className="flex items-center justify-between">
            <div className="h-5 w-44 rounded bg-gray-200" />
            <div className="h-7 w-28 rounded-btn bg-gray-100" />
          </div>
          <div className="mt-6 flex h-56 items-end gap-3 px-2">
            <div className="h-2/5 flex-1 rounded-t bg-gray-200" />
            <div className="h-3/5 flex-1 rounded-t bg-gray-200" />
            <div className="h-4/5 flex-1 rounded-t bg-gray-200" />
            <div className="h-1/2 flex-1 rounded-t bg-gray-200" />
            <div className="h-3/4 flex-1 rounded-t bg-gray-200" />
            <div className="h-2/3 flex-1 rounded-t bg-gray-200" />
            <div className="h-5/6 flex-1 rounded-t bg-gray-200" />
          </div>
        </div>
      );

    case 'table-row':
      return (
        <div
          className={cn(
            'flex items-center gap-4 border-b border-gray-100 bg-white px-4 py-3.5 animate-pulse',
            className
          )}
        >
          <div className="h-4 w-10 rounded bg-gray-200" />
          <div className="h-4 flex-1 rounded bg-gray-200" />
          <div className="h-4 w-24 rounded bg-gray-200" />
          <div className="h-4 w-20 rounded bg-gray-200" />
          <div className="h-4 w-24 rounded bg-gray-100" />
        </div>
      );

    case 'text':
    default:
      return <div className={cn('h-4 w-full rounded bg-gray-200 animate-pulse', className)} />;
  }
}

export function Skeleton({
  variant = 'text',
  count = 1,
  className,
  ...props
}: SkeletonProps) {
  const safeCount = Math.max(1, count);

  if (safeCount === 1) {
    return (
      <div role="status" aria-label="Loading" {...props}>
        <SkeletonItem variant={variant} className={className} />
        <span className="sr-only">Loading...</span>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-label="Loading"
      className={cn(variant === 'text' ? 'space-y-2.5' : variant === 'table-row' ? '' : 'space-y-4')}
      {...props}
    >
      {Array.from({ length: safeCount }).map((_, idx) => (
        <SkeletonItem key={idx} variant={variant} className={className} />
      ))}
      <span className="sr-only">Loading...</span>
    </div>
  );
}

'use client';

import React from 'react';
import { Card, Skeleton, Tabs, type TabItem } from '@/components/ui';
import { cn } from '@/lib/utils';

export interface ChartCardProps {
  title: string;
  subtitle?: string;
  tabs?: TabItem[];
  activeTab?: string;
  onTabChange?: (key: string) => void;
  action?: React.ReactNode;
  loading?: boolean;
  ariaLabel?: string;
  className?: string;
  children: React.ReactNode;
}

export function ChartCard({
  title,
  subtitle,
  tabs,
  activeTab,
  onTabChange,
  action,
  loading = false,
  ariaLabel,
  className,
  children,
}: ChartCardProps) {
  if (loading) {
    return <Skeleton variant="chart" className={className} />;
  }

  const headerAction =
    tabs && activeTab && onTabChange ? (
      <Tabs
        tabs={tabs}
        activeKey={activeTab}
        onChange={onTabChange}
        variant="pill"
        ariaLabel={`${title} timeframe`}
      />
    ) : (
      action
    );

  return (
    <Card
      title={title}
      subtitle={subtitle}
      action={headerAction}
      className={cn('flex flex-col', className)}
    >
      <div
        role="img"
        aria-label={ariaLabel ?? title}
        className="min-h-[290px] w-full"
      >
        {children}
      </div>
    </Card>
  );
}

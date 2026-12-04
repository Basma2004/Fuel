'use client';

import React from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  Award,
  Banknote,
  Bell,
  CalendarCheck,
  CalendarDays,
  CalendarRange,
  Fuel,
  Smartphone,
  Truck,
  type LucideIcon,
} from 'lucide-react';
import type { NavIconName } from '@/lib/constants';
import { cn } from '@/lib/utils';

const ICON_MAP: Record<NavIconName, LucideIcon> = {
  CalendarDays,
  CalendarRange,
  CalendarCheck,
  Truck,
  Activity,
  Bell,
  Banknote,
  Fuel,
  AlertTriangle,
  Smartphone,
  Award,
};

export interface SidebarItemProps {
  icon: NavIconName;
  label: string;
  href: string;
  isActive: boolean;
  isCollapsed: boolean;
  notificationCount?: number;
  notificationLabel?: string;
  onClick?: () => void;
}

export function SidebarItem({
  icon,
  label,
  href,
  isActive,
  isCollapsed,
  notificationCount = 0,
  notificationLabel,
  onClick,
}: SidebarItemProps) {
  const IconComponent = ICON_MAP[icon] ?? Activity;
  const hasNotifications = notificationCount > 0;
  const formattedCount = notificationCount > 99 ? '99+' : String(notificationCount);
  const collapsedTitle =
    hasNotifications && notificationLabel ? `${label} — ${notificationLabel}` : label;

  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={isActive ? 'page' : undefined}
      aria-label={isCollapsed ? collapsedTitle : undefined}
      title={isCollapsed ? collapsedTitle : undefined}
      className={cn(
        'group relative flex items-center gap-3 px-4 py-2.5 text-sm transition-colors duration-150',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500',
        isCollapsed && 'justify-center px-2',
        isActive
          ? 'border-e-2 border-ocean bg-primary-50 font-semibold text-ocean-strong'
          : 'border-e-2 border-transparent font-medium text-ink-muted hover:bg-offwhite hover:text-ink'
      )}
    >
      <span className="relative inline-flex shrink-0">
        <IconComponent
          className={cn(
            'h-5 w-5 shrink-0 transition-colors duration-150',
            isActive ? 'text-ocean-strong' : 'text-slate group-hover:text-ink'
          )}
          aria-hidden="true"
        />
        {isCollapsed && hasNotifications ? (
          <span
            aria-hidden="true"
            className="absolute -end-1.5 -top-1.5 inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-danger px-1 text-[9px] font-bold leading-none text-white ring-2 ring-white"
          >
            {formattedCount}
          </span>
        ) : null}
      </span>

      {!isCollapsed ? (
        <>
          <span className="min-w-0 flex-1 truncate">{label}</span>
          {hasNotifications ? (
            <span
              className="ms-auto inline-flex h-5 min-w-[1.25rem] shrink-0 items-center justify-center rounded-full bg-danger px-1.5 text-[10px] font-bold leading-none text-white shadow-sm"
              aria-label={notificationLabel}
              title={notificationLabel}
            >
              {formattedCount}
            </span>
          ) : null}
        </>
      ) : null}
    </Link>
  );
}

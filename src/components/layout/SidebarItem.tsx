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
  onClick?: () => void;
}

export function SidebarItem({
  icon,
  label,
  href,
  isActive,
  isCollapsed,
  onClick,
}: SidebarItemProps) {
  const IconComponent = ICON_MAP[icon] ?? Activity;

  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={isActive ? 'page' : undefined}
      aria-label={isCollapsed ? label : undefined}
      title={isCollapsed ? label : undefined}
      className={cn(
        'group relative flex items-center gap-3 px-4 py-2.5 text-sm transition-colors duration-150',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500',
        isCollapsed && 'justify-center px-2',
        isActive
          ? 'border-e-2 border-ocean bg-primary-50 font-semibold text-ocean-strong'
          : 'border-e-2 border-transparent font-medium text-ink-muted hover:bg-offwhite hover:text-ink'
      )}
    >
      <IconComponent
        className={cn(
          'h-5 w-5 shrink-0 transition-colors duration-150',
          isActive ? 'text-ocean-strong' : 'text-slate group-hover:text-ink'
        )}
        aria-hidden="true"
      />
      {!isCollapsed ? <span className="truncate">{label}</span> : null}
    </Link>
  );
}

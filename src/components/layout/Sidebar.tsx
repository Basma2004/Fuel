'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ChevronLeft,
  ChevronRight,
  Fuel,
  TrendingUp,
  X,
} from 'lucide-react';
import { NAV_ITEMS, ROUTES } from '@/lib/constants';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/lib/utils';
import { SidebarItem } from './SidebarItem';

function isRouteActive(pathname: string, itemPath: string): boolean {
  if (itemPath === ROUTES.DASHBOARD) {
    return pathname === ROUTES.DASHBOARD;
  }
  return pathname === itemPath || pathname.startsWith(`${itemPath}/`);
}

interface SidebarContentProps {
  isCollapsed: boolean;
  isMobile?: boolean;
  onItemClick?: () => void;
  onToggleCollapse?: () => void;
  onCloseMobile?: () => void;
}

function SidebarContent({
  isCollapsed,
  isMobile = false,
  onItemClick,
  onToggleCollapse,
  onCloseMobile,
}: SidebarContentProps) {
  const pathname = usePathname() ?? '/';

  return (
    <div className="flex h-full flex-col bg-white">
      {/* Brand header */}
      <div
        className={cn(
          'flex h-16 shrink-0 items-center border-b border-line px-4',
          isCollapsed && !isMobile ? 'justify-center px-2' : 'justify-between'
        )}
      >
        <Link
          href={ROUTES.LIVE_MONITORING}
          onClick={onItemClick}
          className={cn(
            'flex items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean',
            isCollapsed && !isMobile && 'justify-center'
          )}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-navy via-royal to-ocean text-white shadow-sm">
            <Fuel className="h-5 w-5" aria-hidden="true" />
          </span>
          {!isCollapsed || isMobile ? (
            <div className="min-w-0">
              <span className="block truncate text-base font-bold leading-tight text-ink">
                Fuel Analytics
              </span>
              <span className="block truncate text-[11px] font-medium text-ink-muted">
                AWA Fleet Guards
              </span>
            </div>
          ) : null}
        </Link>

        {isMobile && onCloseMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-btn text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {/* Navigation items */}
      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto py-3">
        <ul className="space-y-0.5">
          {NAV_ITEMS.map((item) => (
            <li key={item.path}>
              <SidebarItem
                icon={item.icon}
                label={item.label}
                href={item.path}
                isActive={isRouteActive(pathname, item.path)}
                isCollapsed={isCollapsed && !isMobile}
                onClick={onItemClick}
              />
            </li>
          ))}
        </ul>
      </nav>

      {/* Bottom promotional / status card */}
      <div className={cn('shrink-0 border-t border-line/70 p-3', isCollapsed && !isMobile && 'px-2')}>
        {!isCollapsed || isMobile ? (
          <div className="rounded-card bg-gradient-to-br from-navy via-royal to-ocean p-4 text-white shadow-panel">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-turquoise/20 text-turquoise">
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
            </div>
            <p className="mt-3 text-sm font-semibold leading-snug">
              Optimize Fuel, Reduce Cost, Increase Profit
            </p>
            <p className="mt-1 text-xs text-white/75">
              Real-time fleet efficiency &amp; anomaly insights
            </p>
          </div>
        ) : (
          <div
            title="Optimize Fuel, Reduce Cost, Increase Profit"
            className="mx-auto flex h-10 w-10 items-center justify-center rounded-card bg-gradient-to-br from-navy via-royal to-ocean text-turquoise shadow-sm"
          >
            <TrendingUp className="h-4 w-4" aria-hidden="true" />
          </div>
        )}

        {/* Desktop collapse toggle */}
        {!isMobile && onToggleCollapse ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!isCollapsed}
            className={cn(
              'mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-line bg-offwhite text-xs font-medium text-ink-muted',
              'transition-colors hover:bg-mist hover:text-ink',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean'
            )}
          >
            {isCollapsed ? (
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            ) : (
              <>
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Collapse</span>
              </>
            )}
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function Sidebar() {
  const pathname = usePathname() ?? '/';
  const sidebarCollapsed = useAppStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const mobileSidebarOpen = useAppStore((s) => s.mobileSidebarOpen);
  const setMobileSidebarOpen = useAppStore((s) => s.setMobileSidebarOpen);

  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [pathname, setMobileSidebarOpen]);

  useEffect(() => {
    if (!mobileSidebarOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileSidebarOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileSidebarOpen, setMobileSidebarOpen]);

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        aria-label="Sidebar"
        className={cn(
          'hidden md:flex md:flex-col md:shrink-0 border-r border-line bg-white transition-all duration-300 ease-in-out',
          sidebarCollapsed ? 'w-16' : 'w-64'
        )}
      >
        <SidebarContent
          isCollapsed={sidebarCollapsed}
          onToggleCollapse={toggleSidebar}
        />
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileSidebarOpen ? (
        <div
          className="fixed inset-0 z-40 flex md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-navy-950/60 backdrop-blur-[1px] transition-opacity"
            onClick={() => setMobileSidebarOpen(false)}
            aria-hidden="true"
          />

          {/* Drawer panel */}
          <aside className="relative z-50 flex w-64 max-w-[80vw] flex-col border-r border-line bg-white shadow-lift animate-fadeIn">
            <SidebarContent
              isCollapsed={false}
              isMobile
              onItemClick={() => setMobileSidebarOpen(false)}
              onCloseMobile={() => setMobileSidebarOpen(false)}
            />
          </aside>
        </div>
      ) : null}
    </>
  );
}

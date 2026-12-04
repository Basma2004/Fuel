'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { useTranslation } from '@/components/providers/LanguageProvider';
import { NAV_ITEMS, ROUTES } from '@/lib/constants';
import { getNavLabelByPath } from '@/lib/i18n';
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
  const { lang, isRTL, t } = useTranslation();
  const isAr = lang === 'ar';
  const sectionNotifications = useAppStore((s) => s.sectionNotifications);

  const getNotificationForPath = (path: string): { count: number; label?: string } => {
    if (path === ROUTES.ALERTS) {
      const count = sectionNotifications.alerts;
      return {
        count,
        label:
          count > 0
            ? isAr
              ? `${count} تنبيهات غير مقروءة`
              : `${count} unread ${count === 1 ? 'alert' : 'alerts'}`
            : undefined,
      };
    }
    if (path === ROUTES.REFUEL_REPORT) {
      const count = sectionNotifications.refuels;
      return {
        count,
        label:
          count > 0
            ? isAr
              ? `${count} عمليات تزود نشطة`
              : `${count} active ${count === 1 ? 'refuel alert' : 'refuel alerts'}`
            : undefined,
      };
    }
    if (path === ROUTES.LEAK_REPORT) {
      const count = sectionNotifications.leaks;
      return {
        count,
        label:
          count > 0
            ? isAr
              ? `${count} تسريبات نشطة`
              : `${count} active ${count === 1 ? 'leak alert' : 'leak alerts'}`
            : undefined,
      };
    }
    return { count: 0 };
  };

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
          <span
            className={cn(
              'flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line/70 bg-white px-1 py-0.5 shadow-sm',
              isCollapsed && !isMobile ? 'h-9 w-11' : 'h-10 w-14'
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/live-monitoring-dashboard/fox-logo.png"
              alt={t.brand.name}
              className="h-full w-full object-contain"
            />
          </span>
          {!isCollapsed || isMobile ? (
            <div className="min-w-0">
              <span className="block truncate text-base font-bold leading-tight text-ink">
                {t.brand.name}
              </span>
              <span className="block truncate text-[11px] font-medium text-ink-muted">
                {t.brand.subtitle}
              </span>
            </div>
          ) : null}
        </Link>

        {isMobile && onCloseMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label={t.brand.closeMenu}
            className="inline-flex h-8 w-8 items-center justify-center rounded-btn text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {/* Navigation items */}
      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto py-3">
        <ul className="space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const notification = getNotificationForPath(item.path);
            return (
              <li key={item.path}>
                <SidebarItem
                  icon={item.icon}
                  label={getNavLabelByPath(item.path, lang)}
                  href={item.path}
                  isActive={isRouteActive(pathname, item.path)}
                  isCollapsed={isCollapsed && !isMobile}
                  notificationCount={notification.count}
                  notificationLabel={notification.label}
                  onClick={onItemClick}
                />
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Desktop collapse toggle */}
      {!isMobile && onToggleCollapse ? (
        <div className={cn('shrink-0 border-t border-line/70 p-3', isCollapsed && 'px-2')}>
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={isCollapsed ? t.brand.expandSidebar : t.brand.collapseSidebar}
            aria-expanded={!isCollapsed}
            className={cn(
              'flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-line bg-offwhite text-xs font-medium text-ink-muted',
              'transition-colors hover:bg-mist hover:text-ink',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean'
            )}
          >
            {isCollapsed ? (
              isRTL ? (
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              )
            ) : (
              <>
                {isRTL ? (
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{t.brand.collapse}</span>
              </>
            )}
          </button>
        </div>
      ) : null}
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
          'hidden md:flex md:flex-col md:shrink-0 border-e border-line bg-white transition-all duration-300 ease-in-out',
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
          <aside className="relative z-50 flex w-64 max-w-[80vw] flex-col border-e border-line bg-white shadow-lift animate-fadeIn">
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

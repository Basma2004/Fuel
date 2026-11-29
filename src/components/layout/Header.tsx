'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, Menu } from 'lucide-react';
import { NAV_ITEMS, ROUTES } from '@/lib/constants';
import { useAppStore } from '@/store/useAppStore';

function getPageTitle(pathname: string): string {
  if (pathname === ROUTES.DASHBOARD) {
    return 'Dashboard';
  }
  const match = NAV_ITEMS.find(
    (item) => item.path !== ROUTES.DASHBOARD && (pathname === item.path || pathname.startsWith(`${item.path}/`))
  );
  if (match) {
    return match.label;
  }
  if (pathname === '/test-ui') {
    return 'Atomic UI Showcase';
  }
  return 'Fuel Analytics';
}

export function Header() {
  const pathname = usePathname() ?? '/';
  const mobileSidebarOpen = useAppStore((s) => s.mobileSidebarOpen);
  const toggleMobileSidebar = useAppStore((s) => s.toggleMobileSidebar);

  const pageTitle = getPageTitle(pathname);

  return (
    <header className="sticky top-0 z-10 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-line bg-white px-4 sm:px-6">
      {/* Left: Mobile menu button + dynamic page title */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={toggleMobileSidebar}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileSidebarOpen}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-white text-ink-muted transition-colors hover:bg-mist hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean md:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <h1 className="truncate text-lg font-semibold text-ink sm:text-xl">
          {pageTitle}
        </h1>
      </div>

      {/* Right: Notifications & user profile */}
      <div className="flex shrink-0 items-center gap-3">
        <Link
          href={ROUTES.ALERTS}
          aria-label="View alerts and notifications"
          className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-mist hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean"
        >
          <Bell className="h-5 w-5" aria-hidden="true" />
          <span
            aria-hidden="true"
            className="absolute right-2 top-2 h-2 w-2 rounded-full bg-danger ring-2 ring-white"
          />
        </Link>

        <div className="flex items-center gap-2.5 border-l border-line pl-3">
          <div
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-navy text-xs font-semibold text-white ring-2 ring-ocean/20"
          >
            FM
          </div>
          <div className="hidden text-left sm:block">
            <p className="text-sm font-medium leading-none text-ink">Fleet Manager</p>
            <p className="mt-1 text-xs leading-none text-ink-muted">AWA Operations</p>
          </div>
        </div>
      </div>
    </header>
  );
}

'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, Globe, Menu, Settings } from 'lucide-react';
import { useTranslation } from '@/components/providers/LanguageProvider';
import { ROUTES } from '@/lib/constants';
import { getNavLabelByPath } from '@/lib/i18n';
import { useAppStore } from '@/store/useAppStore';
import { cn } from '@/lib/utils';

export function Header() {
  const pathname = usePathname() ?? '/';
  const mobileSidebarOpen = useAppStore((s) => s.mobileSidebarOpen);
  const toggleMobileSidebar = useAppStore((s) => s.toggleMobileSidebar);
  const unreadAlertsCount = useAppStore((s) => s.sectionNotifications.alerts);
  const { lang, setLanguage, t } = useTranslation();
  const isAr = lang === 'ar';

  const pageTitle = getNavLabelByPath(pathname, lang);

  return (
    <header className="sticky top-0 z-10 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-line bg-white px-4 sm:px-6">
      {/* Start: Mobile menu button + dynamic page title */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={toggleMobileSidebar}
          aria-label={t.brand.toggleMenu}
          aria-expanded={mobileSidebarOpen}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-white text-ink-muted transition-colors hover:bg-mist hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean md:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <Link
          href={ROUTES.LIVE_MONITORING}
          aria-label={t.brand.name}
          className="flex h-8 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line/70 bg-white px-1 py-0.5 shadow-sm md:hidden"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/live-monitoring-dashboard/fox-logo.png"
            alt={t.brand.name}
            className="h-full w-full object-contain"
          />
        </Link>

        <h1 className="truncate text-lg font-semibold text-ink sm:text-xl">
          {pageTitle}
        </h1>
      </div>

      {/* End: Language Switcher, Notifications & User Profile */}
      <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
        {/* Global EN / AR Language Switcher */}
        <div
          role="group"
          aria-label="Language switcher"
          className="inline-flex items-center rounded-full border border-line bg-offwhite p-0.5 shadow-sm"
        >
          <Globe className="mx-2 hidden h-3.5 w-3.5 text-ocean-strong sm:block" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setLanguage('en')}
            aria-pressed={lang === 'en'}
            className={cn(
              'rounded-full px-2.5 py-1 text-xs font-semibold transition-all duration-150',
              lang === 'en'
                ? 'bg-ocean-strong text-white shadow-sm'
                : 'text-ink-muted hover:text-ink'
            )}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => setLanguage('ar')}
            aria-pressed={lang === 'ar'}
            className={cn(
              'rounded-full px-2.5 py-1 text-xs font-semibold transition-all duration-150',
              lang === 'ar'
                ? 'bg-ocean-strong text-white shadow-sm'
                : 'text-ink-muted hover:text-ink'
            )}
          >
            AR
          </button>
        </div>

        <Link
          href={ROUTES.ALERTS}
          aria-label={
            unreadAlertsCount > 0
              ? `${t.brand.viewAlerts} (${
                  isAr
                    ? `${unreadAlertsCount} غير مقروءة`
                    : `${unreadAlertsCount} unread`
                })`
              : t.brand.viewAlerts
          }
          title={t.brand.viewAlerts}
          className={cn(
            'relative inline-flex h-9 w-9 items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean',
            pathname === ROUTES.ALERTS
              ? 'bg-primary-50 text-ocean-strong'
              : 'text-ink-muted hover:bg-mist hover:text-ink'
          )}
        >
          <Bell className="h-5 w-5" aria-hidden="true" />
          {unreadAlertsCount > 0 ? (
            <span
              aria-hidden="true"
              className="absolute -end-0.5 -top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white"
            >
              {unreadAlertsCount > 99 ? '99+' : unreadAlertsCount}
            </span>
          ) : null}
        </Link>

        <Link
          href={ROUTES.SETTINGS}
          aria-label={isAr ? 'الإعدادات' : 'Settings'}
          title={isAr ? 'الإعدادات' : 'Settings'}
          aria-current={pathname === ROUTES.SETTINGS ? 'page' : undefined}
          className={cn(
            'inline-flex h-9 w-9 items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean',
            pathname === ROUTES.SETTINGS
              ? 'bg-primary-50 text-ocean-strong'
              : 'text-ink-muted hover:bg-mist hover:text-ink'
          )}
        >
          <Settings className="h-5 w-5" aria-hidden="true" />
        </Link>

        <div className="flex items-center gap-2.5 border-s border-line ps-3">
          <div className="flex h-9 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line/70 bg-white px-1 py-0.5 shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/live-monitoring-dashboard/fox-logo.png"
              alt={t.brand.name}
              className="h-full w-full object-contain"
            />
          </div>
          <div className="hidden text-start sm:block">
            <p className="text-sm font-medium leading-none text-ink">{t.brand.fleetManager}</p>
            <p className="mt-1 text-xs leading-none text-ink-muted">{t.brand.operations}</p>
          </div>
        </div>
      </div>
    </header>
  );
}

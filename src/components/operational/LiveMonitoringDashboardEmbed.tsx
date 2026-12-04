'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ExternalLink,
  Maximize2,
  Minimize2,
  RefreshCw,
  Terminal,
} from 'lucide-react';
import { Badge, Button } from '@/components/ui';
import { useTranslation } from '@/components/providers/LanguageProvider';
import { cn } from '@/lib/utils';

type DashboardLang = 'en' | 'ar';
export type EmbedSourceMode = 'checking' | 'bundle' | 'dev' | 'custom' | 'unavailable';

export interface LiveDashboardStatusInfo {
  sourceMode: EmbedSourceMode;
  iframeLoaded: boolean;
  dashboardReady: boolean;
  externalOpenUrl: string;
}

export interface LiveMonitoringDashboardEmbedProps {
  /** When true, omits the outer card chrome and header bar so it blends directly into a parent container. */
  seamless?: boolean;
  /** When true, stretches to fill the remaining height of a flex parent (e.g. unified fullscreen mode). */
  fillParent?: boolean;
  /** Increment to trigger an iframe reload from a parent toolbar. */
  reloadSignal?: number;
  /** Controlled fullscreen expansion state (optional). */
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** Reports connection/load status and external URL up to a unified parent toolbar. */
  onStatusChange?: (status: LiveDashboardStatusInfo) => void;
  className?: string;
}

const BUILT_BUNDLE_PATH = '/live-monitoring-dashboard/index.html';
const DEFAULT_DEV_SERVER_URL = 'http://localhost:5173';
const CONFIGURED_URL = process.env.NEXT_PUBLIC_GPS_DASHBOARD_URL?.trim() || '';

function buildIframeUrl(
  baseUrl: string,
  lang: DashboardLang,
  options?: { hideHeader?: boolean }
): string {
  try {
    const resolved = new URL(baseUrl, window.location.origin);
    resolved.searchParams.set('lang', lang);
    if (options?.hideHeader) {
      resolved.searchParams.set('hideHeader', '1');
    } else {
      resolved.searchParams.delete('hideHeader');
    }
    return resolved.toString();
  } catch {
    const sep = baseUrl.includes('?') ? '&' : '?';
    const extra = options?.hideHeader ? '&hideHeader=1' : '';
    return `${baseUrl}${sep}lang=${lang}${extra}`;
  }
}

export function LiveMonitoringDashboardEmbed({
  seamless = false,
  fillParent = false,
  reloadSignal = 0,
  expanded,
  onExpandedChange,
  onStatusChange,
  className,
}: LiveMonitoringDashboardEmbedProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const { lang: appLang } = useTranslation();

  const lang: DashboardLang = appLang === 'ar' ? 'ar' : 'en';
  const [sourceMode, setSourceMode] = useState<EmbedSourceMode>(
    CONFIGURED_URL ? 'custom' : 'checking'
  );
  const [resolvedBaseUrl, setResolvedBaseUrl] = useState<string>(CONFIGURED_URL);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [dashboardReady, setDashboardReady] = useState(false);
  const [internalReloadCounter, setInternalReloadCounter] = useState(0);
  const [internalExpanded, setInternalExpanded] = useState(false);

  const isExpanded = expanded ?? internalExpanded;
  const setIsExpanded = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      const value = typeof next === 'function' ? next(isExpanded) : next;
      if (onExpandedChange) {
        onExpandedChange(value);
      } else {
        setInternalExpanded(value);
      }
    },
    [isExpanded, onExpandedChange]
  );

  const initialLangRef = useRef<DashboardLang>(lang);

  const detectAvailableSource = useCallback(async () => {
    if (CONFIGURED_URL) {
      setSourceMode('custom');
      setResolvedBaseUrl(CONFIGURED_URL);
      return;
    }

    setSourceMode('checking');
    setIframeLoaded(false);
    setDashboardReady(false);

    try {
      const bundleRes = await fetch(BUILT_BUNDLE_PATH, {
        method: 'HEAD',
        cache: 'no-store',
      });
      if (bundleRes.ok) {
        setResolvedBaseUrl(BUILT_BUNDLE_PATH);
        setSourceMode('bundle');
        return;
      }
    } catch {
      // Bundle not built yet; fall through to Vite dev server probe
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1500);
      await fetch(DEFAULT_DEV_SERVER_URL, {
        method: 'GET',
        mode: 'no-cors',
        cache: 'no-store',
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      setResolvedBaseUrl(DEFAULT_DEV_SERVER_URL);
      setSourceMode('dev');
      return;
    } catch {
      // Neither built bundle nor local Vite dev server is reachable
    }

    setResolvedBaseUrl('');
    setSourceMode('unavailable');
  }, []);

  useEffect(() => {
    detectAvailableSource();
  }, [detectAvailableSource]);

  // Respond to parent reload trigger
  useEffect(() => {
    if (reloadSignal === 0) return;
    initialLangRef.current = lang;
    setIframeLoaded(false);
    setDashboardReady(false);
    setInternalReloadCounter((prev) => prev + 1);
  }, [reloadSignal, lang]);

  // Keep iframe src stable on language switches so EN/AR syncs via postMessage with zero reload
  const iframeSrc = useMemo(() => {
    if (!resolvedBaseUrl || typeof window === 'undefined') return '';
    return buildIframeUrl(resolvedBaseUrl, initialLangRef.current, { hideHeader: true });
  }, [resolvedBaseUrl]);

  const externalOpenUrl = useMemo(() => {
    if (!resolvedBaseUrl || typeof window === 'undefined') return '';
    return buildIframeUrl(resolvedBaseUrl, lang, { hideHeader: false });
  }, [resolvedBaseUrl, lang]);

  const expectedOrigin = useMemo(() => {
    if (!resolvedBaseUrl || typeof window === 'undefined') return '';
    try {
      return new URL(resolvedBaseUrl, window.location.origin).origin;
    } catch {
      return window.location.origin;
    }
  }, [resolvedBaseUrl]);

  const syncLanguageToIframe = useCallback(
    (targetLang: DashboardLang) => {
      const targetWindow = iframeRef.current?.contentWindow;
      if (!targetWindow || !expectedOrigin) return;
      targetWindow.postMessage(
        { type: 'awa-language-sync', lang: targetLang },
        expectedOrigin
      );
    },
    [expectedOrigin]
  );

  const hideEmbeddedNavbar = useCallback(() => {
    try {
      const iframeWindow = iframeRef.current?.contentWindow;
      const iframeDoc = iframeRef.current?.contentDocument;
      if (!iframeDoc || !iframeWindow) return;

      iframeDoc.documentElement.classList.add('ts-hide-top-bar');
      if (!iframeDoc.getElementById('awa-hide-embedded-navbar')) {
        const styleEl = iframeDoc.createElement('style');
        styleEl.id = 'awa-hide-embedded-navbar';
        styleEl.textContent = `
          .ts-navbar-header { display: none !important; }
          .ts-monitor-body.fleet-layout { height: 100vh !important; }
        `;
        iframeDoc.head.appendChild(styleEl);
      }
      iframeWindow.dispatchEvent(new Event('resize'));
    } catch {
      // Cross-origin iframe (e.g. :5173) handles ?hideHeader=1 via index.html style
    }
  }, []);

  // Strict-origin postMessage handshake with the embedded Vue GPS Dashboard
  useEffect(() => {
    if (!expectedOrigin) return;

    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== expectedOrigin) return;
      if (iframeRef.current && event.source !== iframeRef.current.contentWindow) return;

      if (
        event.data &&
        typeof event.data === 'object' &&
        (event.data as { type?: string }).type === 'awa-gps-ready'
      ) {
        setDashboardReady(true);
        hideEmbeddedNavbar();
        syncLanguageToIframe(lang);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [expectedOrigin, lang, syncLanguageToIframe, hideEmbeddedNavbar]);

  // Automatically sync global parent language changes to the embedded GPS dashboard without reload
  useEffect(() => {
    if (iframeLoaded || dashboardReady) {
      syncLanguageToIframe(lang);
    }
  }, [lang, iframeLoaded, dashboardReady, syncLanguageToIframe]);

  // Report live status up to the unified parent toolbar
  useEffect(() => {
    onStatusChange?.({
      sourceMode,
      iframeLoaded,
      dashboardReady,
      externalOpenUrl,
    });
  }, [onStatusChange, sourceMode, iframeLoaded, dashboardReady, externalOpenUrl]);

  // Notify Leaflet inside same-origin iframe to recalculate map size when parent toggles fullscreen
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        iframeRef.current?.contentWindow?.dispatchEvent(new Event('resize'));
      } catch {
        // Cross-origin iframe resizes natively with viewport
      }
    }, 60);
    return () => clearTimeout(timer);
  }, [fillParent, isExpanded]);

  // Close fullscreen expanded view on Escape
  useEffect(() => {
    if (!isExpanded) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsExpanded(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isExpanded, setIsExpanded]);

  const handleReload = () => {
    initialLangRef.current = lang;
    setIframeLoaded(false);
    setDashboardReady(false);
    setInternalReloadCounter((prev) => prev + 1);
  };

  const handleUseDevServer = () => {
    initialLangRef.current = lang;
    setIframeLoaded(false);
    setDashboardReady(false);
    setResolvedBaseUrl(DEFAULT_DEV_SERVER_URL);
    setSourceMode('dev');
    setInternalReloadCounter((prev) => prev + 1);
  };

  const isAr = lang === 'ar';
  const isActiveEmbed =
    sourceMode === 'bundle' || sourceMode === 'dev' || sourceMode === 'custom';

  return (
    <>
      {isExpanded ? (
        <div
          className="fixed inset-0 z-40 bg-navy-950/60 backdrop-blur-[1px]"
          onClick={() => setIsExpanded(false)}
          aria-hidden="true"
        />
      ) : null}

      <div
        aria-label={isAr ? 'لوحة خريطة GPS للمراقبة المباشرة' : 'Live Monitoring GPS Dashboard'}
        className={cn(
          'flex flex-col overflow-hidden bg-white',
          isExpanded
            ? 'fixed inset-4 z-50 rounded-card border border-line shadow-lift'
            : fillParent
              ? 'min-h-0 w-full flex-1'
              : seamless
                ? 'w-full'
                : 'w-full rounded-card border border-line/80 shadow-card',
          className
        )}
      >
        {/* Minimal floating header only when expanded fullscreen or in non-seamless standalone mode */}
        {isExpanded || !seamless ? (
          <div className="flex items-center justify-between gap-3 border-b border-line/80 bg-offwhite/70 px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                {isAr ? 'مساحة عمل خريطة GPS المباشرة' : 'Live GPS Map Workspace'}
              </span>
              {isActiveEmbed ? (
                <Badge
                  variant={dashboardReady || iframeLoaded ? 'success' : 'info'}
                  size="sm"
                  dot
                  pulse={dashboardReady || iframeLoaded}
                >
                  {dashboardReady
                    ? isAr
                      ? 'متزامن'
                      : 'Synced'
                    : iframeLoaded
                      ? isAr
                        ? 'تم التحميل'
                        : 'Loaded'
                      : isAr
                        ? 'جارٍ التحميل...'
                        : 'Loading...'}
                </Badge>
              ) : null}
            </div>

            <div className="flex items-center gap-1.5">
              {isActiveEmbed ? (
                <>
                  <button
                    type="button"
                    onClick={handleReload}
                    title={isAr ? 'إعادة تحميل الخريطة' : 'Reload map'}
                    aria-label={isAr ? 'إعادة تحميل الخريطة' : 'Reload map'}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-ink-muted transition-colors hover:bg-mist hover:text-ink"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  {externalOpenUrl ? (
                    <a
                      href={externalOpenUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={isAr ? 'فتح في نافذة جديدة' : 'Open in new tab'}
                      aria-label={isAr ? 'فتح في نافذة جديدة' : 'Open in new tab'}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-ink-muted transition-colors hover:bg-mist hover:text-ink"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  ) : null}
                </>
              ) : null}

              <button
                type="button"
                onClick={() => setIsExpanded((prev) => !prev)}
                title={
                  isExpanded
                    ? isAr
                      ? 'الخروج من ملء الشاشة (Esc)'
                      : 'Exit fullscreen (Esc)'
                    : isAr
                      ? 'توسيع مساحة العمل'
                      : 'Expand workspace'
                }
                aria-label={
                  isExpanded
                    ? isAr
                      ? 'الخروج من ملء الشاشة'
                      : 'Exit fullscreen'
                    : isAr
                      ? 'توسيع مساحة العمل'
                      : 'Expand workspace'
                }
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 text-xs font-semibold text-ink transition-colors hover:bg-mist"
              >
                {isExpanded ? (
                  <>
                    <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isAr ? 'إنهاء ملء الشاشة' : 'Exit Fullscreen'}</span>
                  </>
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        ) : null}

        {/* Embedded Dashboard Canvas */}
        <div
          className={cn(
            'relative w-full bg-offwhite',
            isExpanded
              ? 'min-h-0 flex-1'
              : fillParent
                ? 'min-h-[420px] flex-1 xl:min-h-0'
                : 'h-[calc(100vh-19rem)] min-h-[600px]'
          )}
        >
          {sourceMode === 'checking' ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-ocean-strong" />
              <p className="text-sm font-medium text-ink-muted">
                {isAr
                  ? 'جارٍ الاتصال بلوحة المراقبة المباشرة...'
                  : 'Connecting to Live Monitoring Dashboard...'}
              </p>
            </div>
          ) : isActiveEmbed && iframeSrc ? (
            <>
              {!iframeLoaded ? (
                <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-offwhite/90">
                  <div className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-ocean-strong" />
                  <p className="text-sm font-medium text-ink-muted">
                    {isAr
                      ? 'جارٍ تحميل خريطة GPS وعناصر تحكم الأسطول...'
                      : 'Loading GPS Map & Fleet Controls...'}
                  </p>
                </div>
              ) : null}

              <iframe
                key={`${resolvedBaseUrl}-${internalReloadCounter}`}
                ref={iframeRef}
                id="awa-gps-frame"
                src={iframeSrc}
                title={
                  isAr
                    ? 'لوحة GPS للمراقبة المباشرة — شركة فوكس'
                    : 'Fox Company Live Monitoring GPS Dashboard'
                }
                onLoad={() => {
                  setIframeLoaded(true);
                  hideEmbeddedNavbar();
                  syncLanguageToIframe(lang);
                }}
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                referrerPolicy="strict-origin-when-cross-origin"
                className="block h-full w-full border-0 bg-white"
              />
            </>
          ) : (
            <div className="flex h-full flex-col items-center justify-center p-6 text-center">
              <div className="max-w-lg rounded-card border border-line bg-white p-6 shadow-card">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-50 text-ocean-strong">
                  <Terminal className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-base font-bold text-ink">
                  {isAr
                    ? 'قم ببناء أو تشغيل لوحة المراقبة المباشرة'
                    : 'Build or Start the Live Monitoring Dashboard'}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                  {isAr ? (
                    <>
                      وحدة{' '}
                      <code className="rounded bg-mist px-1.5 py-0.5 font-mono text-ink">
                        Live Monitoring Dashboard
                      </code>{' '}
                      مربوطة بهذه الصفحة، ولكن لم يتم بناء الحزمة الثابتة بعد وخادم Vite التطويري لا
                      يعمل على المنفذ 5173.
                    </>
                  ) : (
                    <>
                      The{' '}
                      <code className="rounded bg-mist px-1.5 py-0.5 font-mono text-ink">
                        Live Monitoring Dashboard
                      </code>{' '}
                      module is wired into this page, but its static bundle has not been built yet
                      and its Vite dev server is not running on port 5173.
                    </>
                  )}
                </p>

                <div
                  dir="ltr"
                  className="mt-4 rounded-xl border border-line bg-navy p-3.5 text-left font-mono text-xs text-white"
                >
                  <p className="text-white/60">
                    {isAr
                      ? '# 1. تثبيت وبناء الحزمة مرة واحدة داخل مجلد public/'
                      : '# 1. Install & build once into Next.js public/'}
                  </p>
                  <p className="mt-1 text-turquoise">npm run setup:live-dashboard</p>
                  <p className="text-turquoise">npm run build:live-dashboard</p>
                  <p className="mt-3 text-white/60">
                    {isAr
                      ? '# أو تشغيل خادم Vite المباشر على المنفذ 5173'
                      : '# Or run Vite live dev server (port 5173)'}
                  </p>
                  <p className="mt-1 text-mint">npm run dev:live-dashboard</p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={detectAvailableSource}
                    leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                  >
                    {isAr ? 'إعادة المحاولة' : 'Retry Connection'}
                  </Button>
                  <Button variant="secondary" size="sm" onClick={handleUseDevServer}>
                    {isAr ? 'الاتصال بـ localhost:5173' : 'Connect to localhost:5173'}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

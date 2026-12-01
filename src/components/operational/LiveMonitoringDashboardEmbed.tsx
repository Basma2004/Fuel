'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ExternalLink,
  Globe,
  Map as MapIcon,
  Maximize2,
  Minimize2,
  RefreshCw,
  Terminal,
} from 'lucide-react';
import { useTranslation } from '@/components/providers/LanguageProvider';
import { Badge, Button } from '@/components/ui';
import { cn } from '@/lib/utils';

type DashboardLang = 'en' | 'ar';
type EmbedSourceMode = 'checking' | 'bundle' | 'dev' | 'custom' | 'unavailable';

const BUILT_BUNDLE_PATH = '/live-monitoring-dashboard/index.html';
const DEFAULT_DEV_SERVER_URL = 'http://localhost:5173';
const CONFIGURED_URL = process.env.NEXT_PUBLIC_GPS_DASHBOARD_URL?.trim() || '';

function buildIframeUrl(baseUrl: string, lang: DashboardLang): string {
  try {
    const resolved = new URL(baseUrl, window.location.origin);
    resolved.searchParams.set('lang', lang);
    return resolved.toString();
  } catch {
    const sep = baseUrl.includes('?') ? '&' : '?';
    return `${baseUrl}${sep}lang=${lang}`;
  }
}

export function LiveMonitoringDashboardEmbed() {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const { lang: appLang, setLanguage } = useTranslation();

  const lang: DashboardLang = appLang === 'ar' ? 'ar' : 'en';
  const [sourceMode, setSourceMode] = useState<EmbedSourceMode>(
    CONFIGURED_URL ? 'custom' : 'checking'
  );
  const [resolvedBaseUrl, setResolvedBaseUrl] = useState<string>(CONFIGURED_URL);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [dashboardReady, setDashboardReady] = useState(false);
  const [reloadCounter, setReloadCounter] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);

  const detectAvailableSource = useCallback(async () => {
    if (CONFIGURED_URL) {
      setSourceMode('custom');
      setResolvedBaseUrl(CONFIGURED_URL);
      return;
    }

    setSourceMode('checking');
    setIframeLoaded(false);
    setDashboardReady(false);

    // 1. Prefer the same-origin static production bundle built into public/live-monitoring-dashboard/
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
      // Bundle not built yet; fall through to local Vite dev server probe
    }

    // 2. Fallback: probe local Vite dev server (port 5173)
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
      // Neither built bundle nor local Vite server is reachable
    }

    setResolvedBaseUrl('');
    setSourceMode('unavailable');
  }, []);

  useEffect(() => {
    detectAvailableSource();
  }, [detectAvailableSource]);

  const initialLangRef = useRef<DashboardLang>(lang);

  // Keep iframe src stable on language switches so EN/AR toggles sync via postMessage without reloading
  const iframeSrc = useMemo(() => {
    if (!resolvedBaseUrl || typeof window === 'undefined') return '';
    return buildIframeUrl(resolvedBaseUrl, initialLangRef.current);
  }, [resolvedBaseUrl]);

  const externalOpenUrl = useMemo(() => {
    if (!resolvedBaseUrl || typeof window === 'undefined') return '';
    return buildIframeUrl(resolvedBaseUrl, lang);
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
        syncLanguageToIframe(lang);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [expectedOrigin, lang, syncLanguageToIframe]);

  // Automatically sync global parent language changes to the embedded GPS dashboard without reload
  useEffect(() => {
    if (iframeLoaded || dashboardReady) {
      syncLanguageToIframe(lang);
    }
  }, [lang, iframeLoaded, dashboardReady, syncLanguageToIframe]);

  // Sync language whenever toggled without reloading the iframe
  const handleLanguageChange = (nextLang: DashboardLang) => {
    setLanguage(nextLang);
    syncLanguageToIframe(nextLang);
  };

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
  }, [isExpanded]);

  const handleReload = () => {
    initialLangRef.current = lang;
    setIframeLoaded(false);
    setDashboardReady(false);
    setReloadCounter((prev) => prev + 1);
  };

  const handleUseDevServer = () => {
    setIframeLoaded(false);
    setDashboardReady(false);
    setResolvedBaseUrl(DEFAULT_DEV_SERVER_URL);
    setSourceMode('dev');
    setReloadCounter((prev) => prev + 1);
  };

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

      <section
        aria-label="Live Monitoring GPS Dashboard"
        className={cn(
          'flex flex-col overflow-hidden rounded-card border border-line/80 bg-white shadow-card',
          isExpanded ? 'fixed inset-4 z-50 shadow-lift' : 'w-full'
        )}
      >
        {/* Integrated Workspace Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/80 bg-white px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-ocean-strong">
              <MapIcon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-sm font-semibold text-ink sm:text-base">
                  Live GPS Fleet Tracking Dashboard
                </h2>
                {sourceMode === 'checking' ? (
                  <Badge variant="neutral" size="sm">
                    Detecting...
                  </Badge>
                ) : isActiveEmbed ? (
                  <Badge
                    variant={dashboardReady || iframeLoaded ? 'success' : 'info'}
                    size="sm"
                    dot
                    pulse={dashboardReady || iframeLoaded}
                  >
                    {dashboardReady
                      ? 'Live Synced'
                      : iframeLoaded
                        ? 'Loaded'
                        : 'Loading...'}
                  </Badge>
                ) : (
                  <Badge variant="warning" size="sm">
                    Setup Required
                  </Badge>
                )}
              </div>
              <p className="truncate text-xs text-ink-muted">
                Real-time Leaflet map, Egypt overlays, vehicle hierarchy, fuel indicators, and
                historical tracks
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Bilingual Language Switcher (syncs via strict-origin postMessage without reload) */}
            {isActiveEmbed ? (
              <div
                role="group"
                aria-label="GPS Dashboard Language"
                className="inline-flex h-8 items-center rounded-lg border border-line bg-mist p-0.5"
              >
                <span className="px-1.5 text-ink-muted" aria-hidden="true">
                  <Globe className="h-3.5 w-3.5" />
                </span>
                <button
                  type="button"
                  onClick={() => handleLanguageChange('en')}
                  className={cn(
                    'rounded-md px-2 py-1 text-xs font-semibold transition-colors',
                    lang === 'en'
                      ? 'bg-white text-ocean-strong shadow-sm'
                      : 'text-ink-muted hover:text-ink'
                  )}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => handleLanguageChange('ar')}
                  className={cn(
                    'rounded-md px-2 py-1 text-xs font-semibold transition-colors',
                    lang === 'ar'
                      ? 'bg-white text-ocean-strong shadow-sm'
                      : 'text-ink-muted hover:text-ink'
                  )}
                >
                  العربية
                </button>
              </div>
            ) : null}

            {isActiveEmbed ? (
              <>
                <button
                  type="button"
                  onClick={handleReload}
                  title="Reload GPS Dashboard"
                  aria-label="Reload GPS Dashboard"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-ink-muted transition-colors hover:bg-offwhite hover:text-ink"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                </button>

                {externalOpenUrl ? (
                  <a
                    href={externalOpenUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Open GPS Dashboard in new tab"
                    aria-label="Open GPS Dashboard in new tab"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-ink-muted transition-colors hover:bg-offwhite hover:text-ink"
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                ) : null}

                <button
                  type="button"
                  onClick={() => setIsExpanded((prev) => !prev)}
                  title={isExpanded ? 'Exit fullscreen' : 'Expand dashboard'}
                  aria-label={isExpanded ? 'Exit fullscreen' : 'Expand dashboard'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-ink-muted transition-colors hover:bg-offwhite hover:text-ink"
                >
                  {isExpanded ? (
                    <Minimize2 className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Maximize2 className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </>
            ) : null}
          </div>
        </div>

        {/* Embedded Dashboard Body */}
        <div
          className={cn(
            'relative w-full bg-offwhite',
            isExpanded ? 'flex-1' : 'h-[760px] min-h-[620px]'
          )}
        >
          {sourceMode === 'checking' ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
              <div className="h-9 w-9 animate-spin rounded-full border-2 border-line border-t-ocean-strong" />
              <p className="text-sm font-medium text-ink">
                Connecting to Live Monitoring Dashboard...
              </p>
            </div>
          ) : isActiveEmbed && iframeSrc ? (
            <>
              {!iframeLoaded ? (
                <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-offwhite/90">
                  <div className="h-9 w-9 animate-spin rounded-full border-2 border-line border-t-ocean-strong" />
                  <p className="text-sm font-medium text-ink">
                    Loading GPS Map &amp; Fleet Controls...
                  </p>
                </div>
              ) : null}

              <iframe
                key={`${resolvedBaseUrl}-${reloadCounter}`}
                ref={iframeRef}
                id="awa-gps-frame"
                src={iframeSrc}
                title="Fox Company Live Monitoring GPS Dashboard"
                onLoad={() => {
                  setIframeLoaded(true);
                  syncLanguageToIframe(lang);
                }}
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                referrerPolicy="strict-origin-when-cross-origin"
                className="h-full w-full border-0 bg-white"
              />
            </>
          ) : (
            <div className="flex h-full flex-col items-center justify-center p-6 text-center">
              <div className="max-w-lg rounded-card border border-line bg-white p-6 shadow-card">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-50 text-ocean-strong">
                  <Terminal className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-base font-bold text-ink">
                  Build or Start the Live Monitoring Dashboard
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                  The <code className="rounded bg-mist px-1.5 py-0.5 font-mono text-ink">Live Monitoring Dashboard</code>{' '}
                  module is wired into this page, but its static bundle has not been built yet and
                  its Vite dev server is not running on port 5173.
                </p>

                <div className="mt-4 rounded-xl border border-line bg-navy p-3.5 text-left font-mono text-xs text-white">
                  <p className="text-white/60"># 1. Install &amp; build once into Next.js public/</p>
                  <p className="mt-1 text-turquoise">npm run setup:live-dashboard</p>
                  <p className="text-turquoise">npm run build:live-dashboard</p>
                  <p className="mt-3 text-white/60"># Or run Vite live dev server (port 5173)</p>
                  <p className="mt-1 text-mint">npm run dev:live-dashboard</p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={detectAvailableSource}
                    leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                  >
                    Retry Connection
                  </Button>
                  <Button variant="secondary" size="sm" onClick={handleUseDevServer}>
                    Connect to localhost:5173
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

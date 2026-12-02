'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import {
  Banknote,
  CalendarClock,
  Check,
  Download,
  Droplets,
  ExternalLink,
  Fuel,
  Gauge,
  Maximize2,
  Minus,
  RefreshCw,
  Route,
  TrendingDown,
  TrendingUp,
  Truck,
} from 'lucide-react';
import { useTranslation } from '@/components/providers/LanguageProvider';
import { Badge, Button, ErrorState, Select, toast } from '@/components/ui';
import { useSimulatedFetch } from '@/hooks/useSimulatedFetch';
import {
  translateFleetGroup,
  translateKpiSubtitle,
  translateKpiTitle,
  translateKpiValue,
} from '@/lib/i18n';
import { cn, formatPercent } from '@/lib/utils';
import { api } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';
import type { KPICard as KPICardData } from '@/types';
import {
  LiveMonitoringDashboardEmbed,
  type LiveDashboardStatusInfo,
} from './LiveMonitoringDashboardEmbed';

interface LiveKPIVisual {
  icon: React.ReactNode;
  iconBg: string;
  positiveIsGood: boolean;
}

const LIVE_KPI_VISUAL_MAP: Record<string, LiveKPIVisual> = {
  'total-refuel-cost': {
    icon: <Banknote className="h-4 w-4" />,
    iconBg: 'bg-primary-50 text-ocean-strong',
    positiveIsGood: false,
  },
  'total-fuel-consumption': {
    icon: <Fuel className="h-4 w-4" />,
    iconBg: 'bg-[#E6F4F5] text-turquoise-deep',
    positiveIsGood: false,
  },
  'fuel-consumption-rate': {
    icon: <Gauge className="h-4 w-4" />,
    iconBg: 'bg-success-light text-success-dark',
    positiveIsGood: true,
  },
  'total-distance': {
    icon: <Route className="h-4 w-4" />,
    iconBg: 'bg-[#E8F4FA] text-ocean',
    positiveIsGood: true,
  },
  'total-refuels': {
    icon: <Droplets className="h-4 w-4" />,
    iconBg: 'bg-[#ECEFFA] text-royal',
    positiveIsGood: true,
  },
};

function getCurrentLocalDateTime(): string {
  return format(new Date(), "yyyy-MM-dd'T'HH:mm");
}

function formatEgp(value: number): string {
  return `EGP ${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value)}`;
}

function formatKm(value: number): string {
  return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value)} km`;
}

function formatLiters(value: number): string {
  return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value)} Ltr`;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function LiveMonitoringView() {
  const filters = useAppStore((s) => s.filters);
  const setVehicleGroup = useAppStore((s) => s.setVehicleGroup);
  const { lang, t } = useTranslation();

  const [selectedDateTime, setSelectedDateTime] = useState<string>('');
  const [exporting, setExporting] = useState(false);
  const [exportedRecently, setExportedRecently] = useState(false);

  // Unified map workspace controls (eliminating duplicate second header bar)
  const [mapReloadSignal, setMapReloadSignal] = useState(0);
  const [mapExpanded, setMapExpanded] = useState(false);
  const [mapStatus, setMapStatus] = useState<LiveDashboardStatusInfo>({
    sourceMode: 'checking',
    iframeLoaded: false,
    dashboardReady: false,
    externalOpenUrl: '',
  });

  useEffect(() => {
    setSelectedDateTime(getCurrentLocalDateTime());
  }, []);

  const handleMapStatusChange = useCallback((next: LiveDashboardStatusInfo) => {
    setMapStatus(next);
  }, []);

  const vehicleGroupOptions = useMemo(
    () => [
      { value: 'all', label: t.common.allVehicles },
      { value: 'Group A', label: translateFleetGroup('Group A', lang) },
      { value: 'Group B', label: translateFleetGroup('Group B', lang) },
      { value: 'Heavy Vehicles', label: translateFleetGroup('Heavy Vehicles', lang) },
      { value: 'Light Vehicles', label: translateFleetGroup('Light Vehicles', lang) },
    ],
    [lang, t]
  );

  // Fetch top summary KPI metrics
  const {
    data: kpiData,
    loading: kpiLoading,
    error: kpiError,
    refetch: refetchKpis,
  } = useSimulatedFetch(async () => {
    const [kpis, movingFuel, liveStatus] = await Promise.all([
      api.getKPIs(filters),
      api.getMovingFuelData(filters),
      api.getLiveMonitoring(),
    ]);
    return {
      kpis,
      totalDistance: movingFuel.totalDistance,
      totalActiveVehicles: liveStatus.totalActiveVehicles,
    };
  }, [selectedDateTime, filters.vehicleGroup]);

  const activeVehiclesCount = useMemo(() => {
    if (kpiData?.totalActiveVehicles) return kpiData.totalActiveVehicles;
    const vehiclesKpi = kpiData?.kpis.find((k) => k.id === 'total-vehicles');
    return vehiclesKpi?.value ?? 120;
  }, [kpiData]);

  const liveKpis = useMemo<KPICardData[]>(() => {
    if (!kpiData) return [];

    const cards: KPICardData[] = [];
    const consumptionKpi = kpiData.kpis.find((item) => item.id === 'total-fuel-consumption');
    const totalRefueledLiters = Math.round((consumptionKpi?.value ?? 91246) * 1.039);

    for (const kpi of kpiData.kpis) {
      if (kpi.id === 'total-vehicles') {
        continue;
      }

      if (kpi.id === 'total-fuel-cost') {
        cards.push({
          ...kpi,
          id: 'total-refuel-cost',
          title: 'Total Refuel Cost',
          unit: 'EGP',
          formattedValue: formatEgp(kpi.value),
        });
      } else if (kpi.id === 'average-mileage') {
        cards.push({
          ...kpi,
          id: 'fuel-consumption-rate',
          title: 'Fuel Consumption Rate',
        });
        cards.push({
          id: 'total-distance',
          title: t.liveMonitoring.totalDistance,
          value: kpiData.totalDistance,
          formattedValue: formatKm(kpiData.totalDistance),
          unit: 'km',
          changePercent: 6.1,
          changeDirection: 'up',
          comparedTo: 'vs last month',
        });
      } else if (kpi.id === 'total-fuel-entries') {
        cards.push({
          ...kpi,
          id: 'total-refuels',
          title: t.liveMonitoring.totalRefuels,
          value: totalRefueledLiters,
          formattedValue: formatLiters(totalRefueledLiters),
          unit: 'Ltr',
        });
      } else {
        cards.push(kpi);
      }
    }

    return cards;
  }, [kpiData, t]);

  const handleResetToNow = () => {
    setSelectedDateTime(getCurrentLocalDateTime());
    toast.info(t.common.dateTimeResetToast);
  };

  const handleExportReport = () => {
    if (liveKpis.length === 0) return;
    setExporting(true);
    setTimeout(() => {
      const dateStamp = selectedDateTime ? selectedDateTime.replace(':', '-') : 'current';
      const lines: string[] = [
        `Snapshot Date & Time,${escapeCsvCell(selectedDateTime || 'Current')}`,
        `Total Active Vehicles,${activeVehiclesCount}`,
        '',
        'Metric,Value,Change (%),Comparison',
      ];
      liveKpis.forEach((kpi) => {
        lines.push(
          [
            escapeCsvCell(translateKpiTitle(kpi.id, kpi.title, lang)),
            escapeCsvCell(translateKpiValue(kpi.id, kpi.formattedValue, lang)),
            escapeCsvCell(`${kpi.changePercent}%`),
            escapeCsvCell(translateKpiSubtitle(kpi.comparedTo, lang)),
          ].join(',')
        );
      });

      const blob = new Blob([`\uFEFF${lines.join('\n')}`], {
        type: 'text/csv;charset=utf-8;',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `live-monitoring-report-${dateStamp}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setExporting(false);
      setExportedRecently(true);
      toast.success(t.liveMonitoring.exportSuccessToast);
      setTimeout(() => setExportedRecently(false), 2500);
    }, 300);
  };

  const isMapActive =
    mapStatus.sourceMode === 'bundle' ||
    mapStatus.sourceMode === 'dev' ||
    mapStatus.sourceMode === 'custom';

  return (
    <div className="overflow-hidden rounded-card border border-line/80 bg-white shadow-card">
      {/* 1. Unified Command Bar (Date/Time, Fleet Scope, Active Vehicles, Map Actions & Export) */}
      <section
        aria-label="Live monitoring controls and fleet status"
        className="flex flex-wrap items-center justify-between gap-2.5 border-b border-line/70 bg-offwhite/60 px-4 py-3"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex h-9 items-center gap-2 rounded-xl border border-line bg-white px-2.5 shadow-sm transition-colors hover:border-slate focus-within:border-ocean focus-within:ring-2 focus-within:ring-ocean/20">
            <CalendarClock className="h-4 w-4 shrink-0 text-ocean-strong" aria-hidden="true" />
            <label htmlFor="live-datetime" className="sr-only">
              {t.liveMonitoring.selectDateTime}
            </label>
            <input
              id="live-datetime"
              type="datetime-local"
              value={selectedDateTime}
              onChange={(e) => setSelectedDateTime(e.target.value)}
              className="bg-transparent text-xs font-medium text-ink focus:outline-none focus-visible:ring-0 sm:text-sm"
            />
            <button
              type="button"
              onClick={handleResetToNow}
              className="rounded-lg bg-primary-50 px-2 py-0.5 text-xs font-semibold text-ocean-strong transition-colors hover:bg-primary-100"
            >
              {t.common.now}
            </button>
          </div>

          <Select
            aria-label="Vehicle Group"
            value={filters.vehicleGroup}
            onChange={(e) => setVehicleGroup(e.target.value)}
            options={vehicleGroupOptions}
            className="h-9 text-xs sm:text-sm"
            wrapperClassName="w-full sm:w-44"
          />

          <div
            aria-label={`${t.common.activeVehicles} ${activeVehiclesCount}`}
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-ocean/20 bg-primary-50/80 px-3"
          >
            <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-success-dark" />
            </span>
            <Truck className="h-3.5 w-3.5 shrink-0 text-ocean-strong" aria-hidden="true" />
            <span className="text-xs font-medium text-ink-muted">{t.common.activeVehicles}</span>
            <span className="text-sm font-bold text-ink">{activeVehiclesCount}</span>
          </div>
        </div>

        {/* Right: Unified Map Sync Status, Map Utility Controls & Report Export */}
        <div className="flex flex-wrap items-center gap-2">
          {isMapActive ? (
            <Badge
              variant={mapStatus.dashboardReady || mapStatus.iframeLoaded ? 'success' : 'info'}
              size="sm"
              dot
              pulse={mapStatus.dashboardReady || mapStatus.iframeLoaded}
              className="border border-line/60 px-2.5 py-1"
            >
              {mapStatus.dashboardReady
                ? 'GPS Live'
                : mapStatus.iframeLoaded
                  ? 'Map Ready'
                  : 'Syncing...'}
            </Badge>
          ) : null}

          {isMapActive ? (
            <div className="inline-flex items-center gap-1 border-e border-line/80 pe-2">
              <button
                type="button"
                onClick={() => setMapReloadSignal((prev) => prev + 1)}
                title="Reload GPS map"
                aria-label="Reload GPS map"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-ink-muted transition-colors hover:bg-mist hover:text-ink"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              {mapStatus.externalOpenUrl ? (
                <a
                  href={mapStatus.externalOpenUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Open GPS dashboard in new tab"
                  aria-label="Open GPS dashboard in new tab"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-ink-muted transition-colors hover:bg-mist hover:text-ink"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              ) : null}

              <button
                type="button"
                onClick={() => setMapExpanded(true)}
                title="Expand GPS dashboard fullscreen"
                aria-label="Expand GPS dashboard fullscreen"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-ink-muted transition-colors hover:bg-mist hover:text-ink"
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : null}

          <Button
            variant="primary"
            size="sm"
            loading={exporting}
            onClick={handleExportReport}
            className="h-9 px-4"
            leftIcon={
              exportedRecently ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )
            }
          >
            {exportedRecently ? t.common.reportExported : t.common.exportReport}
          </Button>
        </div>
      </section>

      {/* 2. Seamless 5-Metric Summary Band (directly connected to the Live Map below) */}
      {kpiLoading ? (
        <section
          aria-label="Live Monitoring Key Performance Indicators"
          className="grid grid-cols-1 divide-y divide-line/70 border-b border-line/80 bg-white sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-5 lg:divide-x rtl:lg:divide-x-reverse"
        >
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="space-y-2.5 p-4">
              <div className="flex items-center justify-between">
                <div className="h-3 w-24 animate-pulse rounded bg-mist" />
                <div className="h-8 w-8 animate-pulse rounded-lg bg-mist" />
              </div>
              <div className="h-6 w-28 animate-pulse rounded bg-mist" />
              <div className="h-4 w-20 animate-pulse rounded-full bg-mist" />
            </div>
          ))}
        </section>
      ) : kpiError || liveKpis.length === 0 ? (
        <div className="border-b border-line/80 p-4">
          <ErrorState
            compact
            title={t.liveMonitoring.loadError}
            message={kpiError ?? t.common.errorMessage}
            onRetry={refetchKpis}
            className="border-0 shadow-none"
          />
        </div>
      ) : (
        <section
          aria-label="Live Monitoring Key Performance Indicators"
          className="grid grid-cols-1 divide-y divide-line/70 border-b border-line/80 bg-white sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-5 lg:divide-x rtl:lg:divide-x-reverse"
        >
          {liveKpis.map((kpi) => {
            const visual = LIVE_KPI_VISUAL_MAP[kpi.id] ?? {
              icon: <Fuel className="h-4 w-4" />,
              iconBg: 'bg-primary-50 text-ocean-strong',
              positiveIsGood: true,
            };

            const isFavorable =
              kpi.changeDirection === 'neutral'
                ? null
                : visual.positiveIsGood
                  ? kpi.changeDirection === 'up'
                  : kpi.changeDirection === 'down';

            const trendColorClass =
              isFavorable === null
                ? 'bg-mist text-ink-muted'
                : isFavorable
                  ? 'bg-success-light text-success-dark'
                  : 'bg-danger-light text-danger-dark';

            return (
              <div
                key={kpi.id}
                className="group flex min-w-0 flex-col justify-between px-4 py-3.5 transition-colors duration-150 hover:bg-offwhite/60"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                    {translateKpiTitle(kpi.id, kpi.title, lang)}
                  </p>
                  <span
                    aria-hidden="true"
                    className={cn(
                      'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-transform duration-150 group-hover:scale-105',
                      visual.iconBg
                    )}
                  >
                    {visual.icon}
                  </span>
                </div>

                <p className="mt-2 truncate text-xl font-bold tracking-tight text-ink 2xl:text-2xl">
                  {translateKpiValue(kpi.id, kpi.formattedValue, lang)}
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span
                    className={cn(
                      'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold',
                      trendColorClass
                    )}
                  >
                    {kpi.changeDirection === 'up' ? (
                      <TrendingUp className="h-3 w-3" aria-hidden="true" />
                    ) : kpi.changeDirection === 'down' ? (
                      <TrendingDown className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <Minus className="h-3 w-3" aria-hidden="true" />
                    )}
                    <span>
                      {kpi.changeDirection === 'neutral'
                        ? '0.0%'
                        : formatPercent(kpi.changePercent)}
                    </span>
                  </span>
                  <span className="truncate text-[11px] text-ink-muted">
                    {translateKpiSubtitle(kpi.comparedTo, lang)}
                  </span>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* 3. Seamless Integrated Live Monitoring GPS Dashboard (zero duplicate container/header) */}
      <LiveMonitoringDashboardEmbed
        seamless
        reloadSignal={mapReloadSignal}
        expanded={mapExpanded}
        onExpandedChange={setMapExpanded}
        onStatusChange={handleMapStatusChange}
      />
    </div>
  );
}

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
  Minimize2,
  Minus,
  RefreshCw,
  Route,
  Timer,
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
import {
  LiveMonitoringDashboardEmbed,
  type LiveDashboardStatusInfo,
} from './LiveMonitoringDashboardEmbed';

interface GroupedMetricItem {
  id: string;
  titleEn: string;
  titleAr: string;
  value: number;
  formattedValue: string;
  changePercent: number;
  changeDirection: 'up' | 'down' | 'neutral';
  comparedTo: string;
  positiveIsGood: boolean;
  icon: React.ReactNode;
}

interface SummaryGroupCardConfig {
  id: string;
  titleEn: string;
  titleAr: string;
  badgeText?: string;
  headerIcon: React.ReactNode;
  accentTopBorder: string;
  headerBg: string;
  headerIconBg: string;
  metricIconBg: string;
  colSpanClass: string;
  metrics: GroupedMetricItem[];
}

function getCurrentLocalDateTime(): string {
  return format(new Date(), "yyyy-MM-dd'T'HH:mm");
}

function formatEgp(value: number): string {
  return `EGP ${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value)}`;
}

function formatKm(value: number): string {
  return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value)} km`;
}

function formatHours(value: number): string {
  return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value)} hrs`;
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

  // Unified live monitoring workspace controls (command bar + summary cards + GPS map)
  const [mapReloadSignal, setMapReloadSignal] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mapStatus, setMapStatus] = useState<LiveDashboardStatusInfo>({
    sourceMode: 'checking',
    iframeLoaded: false,
    dashboardReady: false,
    externalOpenUrl: '',
  });

  useEffect(() => {
    setSelectedDateTime(getCurrentLocalDateTime());
  }, []);

  // Allow Escape to exit unified fullscreen and lock body scroll while fullscreen is active
  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullscreen]);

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
      totalOperatingHours: movingFuel.totalOperatingHours,
      efficiencyRatio: movingFuel.efficiencyRatio,
      totalActiveVehicles: liveStatus.totalActiveVehicles,
    };
  }, [selectedDateTime, filters.vehicleGroup]);

  const activeVehiclesCount = useMemo(() => {
    if (kpiData?.totalActiveVehicles) return kpiData.totalActiveVehicles;
    const vehiclesKpi = kpiData?.kpis.find((k) => k.id === 'total-vehicles');
    return vehiclesKpi?.value ?? 120;
  }, [kpiData]);

  // 3 Grouped High-Contrast Summary Cards
  const summaryGroups = useMemo<SummaryGroupCardConfig[]>(() => {
    if (!kpiData) return [];

    const costKpi = kpiData.kpis.find((item) => item.id === 'total-fuel-cost');
    const consumptionKpi = kpiData.kpis.find((item) => item.id === 'total-fuel-consumption');
    const entriesKpi = kpiData.kpis.find((item) => item.id === 'total-fuel-entries');
    const mileageKpi = kpiData.kpis.find((item) => item.id === 'average-mileage');

    const totalRefuelCostEgp = costKpi?.value ?? 2865430;
    const totalConsumptionLiters = consumptionKpi?.value ?? 91246;
    const totalRefueledLiters = Math.round(totalConsumptionLiters * 1.039);
    const fuelConsumptionCostEgp = Math.round(
      totalRefuelCostEgp * (totalConsumptionLiters / Math.max(1, totalRefueledLiters))
    );
    const consumptionRateKmPerL = mileageKpi?.value ?? kpiData.efficiencyRatio;

    return [
      {
        id: 'refueling-summary',
        titleEn: 'Refueling Summary',
        titleAr: 'ملخص التزود بالوقود',
        headerIcon: <Droplets className="h-4 w-4" />,
        accentTopBorder: 'border-t-royal',
        headerBg: 'bg-[#ECEFFA]/75',
        headerIconBg: 'bg-royal text-white',
        metricIconBg: 'bg-[#ECEFFA] text-royal',
        colSpanClass: 'xl:col-span-2',
        metrics: [
          {
            id: 'total-refuel-cost',
            titleEn: 'Total Refuel Cost',
            titleAr: 'إجمالي تكلفة التزود',
            value: totalRefuelCostEgp,
            formattedValue: formatEgp(totalRefuelCostEgp),
            changePercent: costKpi?.changePercent ?? 3.2,
            changeDirection: costKpi?.changeDirection ?? 'up',
            comparedTo: costKpi?.comparedTo ?? 'vs last month',
            positiveIsGood: false,
            icon: <Banknote className="h-4 w-4" />,
          },
          {
            id: 'total-refuels',
            titleEn: 'Total Refuels',
            titleAr: 'إجمالي كمية التزود',
            value: totalRefueledLiters,
            formattedValue: formatLiters(totalRefueledLiters),
            changePercent: entriesKpi?.changePercent ?? 5.6,
            changeDirection: entriesKpi?.changeDirection ?? 'up',
            comparedTo: entriesKpi?.comparedTo ?? 'vs last month',
            positiveIsGood: true,
            icon: <Droplets className="h-4 w-4" />,
          },
        ],
      },
      {
        id: 'fuel-consumption-summary',
        titleEn: 'Fuel Consumption Summary',
        titleAr: 'ملخص استهلاك الوقود',
        headerIcon: <Fuel className="h-4 w-4" />,
        accentTopBorder: 'border-t-ocean-strong',
        headerBg: 'bg-primary-50/85',
        headerIconBg: 'bg-ocean-strong text-white',
        metricIconBg: 'bg-[#E6F4F5] text-turquoise-deep',
        colSpanClass: 'xl:col-span-3',
        metrics: [
          {
            id: 'fuel-consumption-cost',
            titleEn: 'Fuel Consumption Cost',
            titleAr: 'تكلفة استهلاك الوقود',
            value: fuelConsumptionCostEgp,
            formattedValue: formatEgp(fuelConsumptionCostEgp),
            changePercent: consumptionKpi?.changePercent ?? -1.8,
            changeDirection: consumptionKpi?.changeDirection ?? 'down',
            comparedTo: consumptionKpi?.comparedTo ?? 'vs last month',
            positiveIsGood: false,
            icon: <Banknote className="h-4 w-4" />,
          },
          {
            id: 'total-fuel-consumption',
            titleEn: 'Total Fuel Consumption',
            titleAr: 'إجمالي استهلاك الوقود',
            value: totalConsumptionLiters,
            formattedValue: formatLiters(totalConsumptionLiters),
            changePercent: consumptionKpi?.changePercent ?? -1.8,
            changeDirection: consumptionKpi?.changeDirection ?? 'down',
            comparedTo: consumptionKpi?.comparedTo ?? 'vs last month',
            positiveIsGood: false,
            icon: <Fuel className="h-4 w-4" />,
          },
          {
            id: 'fuel-consumption-rate',
            titleEn: 'Fuel Consumption Rate (km/L)',
            titleAr: 'معدل استهلاك الوقود (كم/لتر)',
            value: consumptionRateKmPerL,
            formattedValue: `${consumptionRateKmPerL.toFixed(2)} km/L`,
            changePercent: mileageKpi?.changePercent ?? 2.4,
            changeDirection: mileageKpi?.changeDirection ?? 'up',
            comparedTo: mileageKpi?.comparedTo ?? 'vs last month',
            positiveIsGood: true,
            icon: <Gauge className="h-4 w-4" />,
          },
        ],
      },
      {
        id: 'distance-operating-hours',
        titleEn: 'Distance & Operating Hours',
        titleAr: 'المسافة وساعات التشغيل',
        headerIcon: <Route className="h-4 w-4" />,
        accentTopBorder: 'border-t-success-dark',
        headerBg: 'bg-success-light/65',
        headerIconBg: 'bg-success-dark text-white',
        metricIconBg: 'bg-success-light text-success-dark',
        colSpanClass: 'xl:col-span-2',
        metrics: [
          {
            id: 'total-distance',
            titleEn: 'Total Distance',
            titleAr: 'إجمالي المسافة',
            value: kpiData.totalDistance,
            formattedValue: formatKm(kpiData.totalDistance),
            changePercent: 6.1,
            changeDirection: 'up',
            comparedTo: 'vs last month',
            positiveIsGood: true,
            icon: <Route className="h-4 w-4" />,
          },
          {
            id: 'operating-hours',
            titleEn: 'Operating Hours',
            titleAr: 'ساعات التشغيل',
            value: kpiData.totalOperatingHours,
            formattedValue: formatHours(kpiData.totalOperatingHours),
            changePercent: 4.2,
            changeDirection: 'up',
            comparedTo: 'vs last month',
            positiveIsGood: true,
            icon: <Timer className="h-4 w-4" />,
          },
        ],
      },
    ];
  }, [kpiData]);

  const handleResetToNow = () => {
    setSelectedDateTime(getCurrentLocalDateTime());
    toast.info(t.common.dateTimeResetToast);
  };

  const handleExportReport = () => {
    if (summaryGroups.length === 0) return;
    setExporting(true);
    setTimeout(() => {
      const isAr = lang === 'ar';
      const dateStamp = selectedDateTime ? selectedDateTime.replace(':', '-') : 'current';
      const lines: string[] = [
        `${isAr ? 'التاريخ والوقت' : 'Snapshot Date & Time'},${escapeCsvCell(selectedDateTime || (isAr ? 'الحالي' : 'Current'))}`,
        `${isAr ? 'إجمالي المركبات النشطة' : 'Total Active Vehicles'},${activeVehiclesCount}`,
        '',
        isAr
          ? 'الفئة,المؤشر,القيمة,نسبة التغيير (%),المقارنة'
          : 'Category,Metric,Value,Change (%),Comparison',
      ];
      summaryGroups.forEach((group) => {
        const groupTitle = isAr ? group.titleAr : group.titleEn;
        group.metrics.forEach((metric) => {
          const metricTitle = isAr ? metric.titleAr : metric.titleEn;
          const displayVal = isAr
            ? translateKpiValue(metric.id, metric.formattedValue, lang).replace(' hrs', ' ساعة')
            : metric.formattedValue;
          lines.push(
            [
              escapeCsvCell(groupTitle),
              escapeCsvCell(translateKpiTitle(metric.id, metricTitle, lang)),
              escapeCsvCell(displayVal),
              escapeCsvCell(`${metric.changePercent}%`),
              escapeCsvCell(translateKpiSubtitle(metric.comparedTo, lang)),
            ].join(',')
          );
        });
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

  const isAr = lang === 'ar';
  const isMapActive =
    mapStatus.sourceMode === 'bundle' ||
    mapStatus.sourceMode === 'dev' ||
    mapStatus.sourceMode === 'custom';

  return (
    <div
      className={cn(
        'flex flex-col bg-white',
        isFullscreen
          ? 'fixed inset-0 z-50 h-screen w-screen overflow-y-auto rounded-none border-0 shadow-none xl:overflow-hidden'
          : 'overflow-hidden rounded-card border border-line/80 shadow-card'
      )}
    >
      {/* 1. Unified Command Bar (Date/Time, Fleet Scope, Active Vehicles, Map Actions & Export) */}
      <section
        aria-label={isAr ? 'عناصر تحكم المراقبة المباشرة وحالة الأسطول' : 'Live monitoring controls and fleet status'}
        className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-line/70 bg-offwhite/60 px-4 py-3"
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
            aria-label={isAr ? 'مجموعة المركبات' : 'Vehicle Group'}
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
                ? isAr
                  ? 'GPS مباشر'
                  : 'GPS Live'
                : mapStatus.iframeLoaded
                  ? isAr
                    ? 'الخريطة جاهزة'
                    : 'Map Ready'
                  : t.liveMonitoring.syncing}
            </Badge>
          ) : null}

          <div className="inline-flex items-center gap-1 border-e border-line/80 pe-2">
            {isMapActive ? (
              <>
                <button
                  type="button"
                  onClick={() => setMapReloadSignal((prev) => prev + 1)}
                  title={isAr ? 'إعادة تحميل خريطة GPS' : 'Reload GPS map'}
                  aria-label={isAr ? 'إعادة تحميل خريطة GPS' : 'Reload GPS map'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-ink-muted transition-colors hover:bg-mist hover:text-ink"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                {mapStatus.externalOpenUrl ? (
                  <a
                    href={mapStatus.externalOpenUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={isAr ? 'فتح لوحة GPS في نافذة جديدة' : 'Open GPS dashboard in new tab'}
                    aria-label={isAr ? 'فتح لوحة GPS في نافذة جديدة' : 'Open GPS dashboard in new tab'}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-ink-muted transition-colors hover:bg-mist hover:text-ink"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                ) : null}
              </>
            ) : null}

            <button
              type="button"
              onClick={() => setIsFullscreen((prev) => !prev)}
              title={
                isFullscreen
                  ? isAr
                    ? 'الخروج من وضع ملء الشاشة (Esc)'
                    : 'Exit fullscreen (Esc)'
                  : isAr
                    ? 'توسيع البطاقات وخريطة GPS بملء الشاشة'
                    : 'Expand cards and GPS map fullscreen'
              }
              aria-label={
                isFullscreen
                  ? isAr
                    ? 'الخروج من وضع ملء الشاشة'
                    : 'Exit fullscreen'
                  : isAr
                    ? 'توسيع البطاقات وخريطة GPS بملء الشاشة'
                    : 'Expand cards and GPS map fullscreen'
              }
              aria-pressed={isFullscreen}
              className={cn(
                'inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border transition-colors',
                isFullscreen
                  ? 'border-ocean/40 bg-primary-50 px-2.5 text-xs font-semibold text-ocean-strong hover:bg-primary-100'
                  : 'w-8 border-line bg-white text-ink-muted hover:bg-mist hover:text-ink'
              )}
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isAr ? 'إنهاء ملء الشاشة' : 'Exit Fullscreen'}</span>
                </>
              ) : (
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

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

      {/* 2. Three High-Contrast Grouped Summary Cards */}
      {kpiLoading ? (
        <section
          aria-label={isAr ? 'بطاقات ملخص المراقبة المباشرة' : 'Live Monitoring Summary Cards'}
          className={cn(
            'grid shrink-0 grid-cols-1 gap-4 border-b border-line/80 bg-offwhite/50 xl:grid-cols-7',
            isFullscreen ? 'p-3' : 'p-4'
          )}
        >
          {[2, 3, 2].map((metricCount, idx) => (
            <div
              key={idx}
              className={cn(
                'overflow-hidden rounded-card border border-line/80 bg-white shadow-card',
                metricCount === 3 ? 'xl:col-span-3' : 'xl:col-span-2'
              )}
            >
              <div className="flex items-center gap-2.5 border-b border-line/70 bg-mist/60 px-4 py-3">
                <div className="h-7 w-7 animate-pulse rounded-lg bg-line/70" />
                <div className="h-4 w-40 animate-pulse rounded bg-line/70" />
              </div>
              <div
                className={cn(
                  'grid divide-x divide-line/60 p-4 rtl:divide-x-reverse',
                  metricCount === 3 ? 'grid-cols-3' : 'grid-cols-2'
                )}
              >
                {Array.from({ length: metricCount }).map((_, mIdx) => (
                  <div
                    key={mIdx}
                    className={cn(
                      'space-y-2',
                      mIdx > 0 && 'ps-3',
                      mIdx < metricCount - 1 && 'pe-3'
                    )}
                  >
                    <div className="h-3 w-24 animate-pulse rounded bg-mist" />
                    <div className="h-6 w-28 animate-pulse rounded bg-mist" />
                    <div className="h-4 w-20 animate-pulse rounded-full bg-mist" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>
      ) : kpiError || summaryGroups.length === 0 ? (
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
          aria-label={isAr ? 'بطاقات ملخص المراقبة المباشرة' : 'Live Monitoring Summary Cards'}
          className={cn(
            'grid shrink-0 grid-cols-1 border-b border-line/80 bg-offwhite/50 xl:grid-cols-7',
            isFullscreen ? 'gap-3 p-3' : 'gap-4 p-4'
          )}
        >
          {summaryGroups.map((group) => (
            <article
              key={group.id}
              aria-label={lang === 'ar' ? group.titleAr : group.titleEn}
              className={cn(
                'flex flex-col overflow-hidden rounded-card border border-line/80 border-t-4 bg-white shadow-card transition-shadow duration-200 hover:shadow-card-hover',
                group.accentTopBorder,
                group.colSpanClass
              )}
            >
              {/* Colored Card Header */}
              <div
                className={cn(
                  'flex items-center justify-between gap-2 border-b border-line/70 px-4 py-2.5',
                  group.headerBg
                )}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className={cn(
                      'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg shadow-sm',
                      group.headerIconBg
                    )}
                  >
                    {group.headerIcon}
                  </span>
                  <h2 className="truncate text-sm font-bold text-ink">
                    {lang === 'ar' ? group.titleAr : group.titleEn}
                  </h2>
                </div>

                {group.badgeText ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-ocean/20 bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-ocean-strong shadow-sm">
                    <Gauge className="h-3 w-3" aria-hidden="true" />
                    <span>{group.badgeText}</span>
                  </span>
                ) : null}
              </div>

              {/* Side-by-Side Metrics (2 or 3 equal columns) */}
              <div
                className={cn(
                  'grid flex-1 grid-cols-1 divide-y divide-line/70 sm:divide-x sm:divide-y-0 rtl:sm:divide-x-reverse',
                  group.metrics.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
                )}
              >
                {group.metrics.map((metric) => {
                  const isFavorable =
                    metric.changeDirection === 'neutral'
                      ? null
                      : metric.positiveIsGood
                        ? metric.changeDirection === 'up'
                        : metric.changeDirection === 'down';

                  const trendColorClass =
                    isFavorable === null
                      ? 'bg-mist text-ink-muted'
                      : isFavorable
                        ? 'bg-success-light text-success-dark'
                        : 'bg-danger-light text-danger-dark';

                  const displayValue =
                    lang === 'ar'
                      ? translateKpiValue(metric.id, metric.formattedValue, lang).replace(
                          ' hrs',
                          ' ساعة'
                        )
                      : metric.formattedValue;

                  return (
                    <div
                      key={metric.id}
                      className="group/metric flex min-w-0 flex-col justify-between p-4 transition-colors duration-150 hover:bg-offwhite/50"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                          {lang === 'ar' ? metric.titleAr : metric.titleEn}
                        </p>
                        <span
                          aria-hidden="true"
                          className={cn(
                            'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-transform duration-150 group-hover/metric:scale-105',
                            group.metricIconBg
                          )}
                        >
                          {metric.icon}
                        </span>
                      </div>

                      <p className="mt-2.5 truncate text-lg font-bold tracking-tight text-ink 2xl:text-xl">
                        {displayValue}
                      </p>

                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <span
                          className={cn(
                            'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold',
                            trendColorClass
                          )}
                        >
                          {metric.changeDirection === 'up' ? (
                            <TrendingUp className="h-3 w-3" aria-hidden="true" />
                          ) : metric.changeDirection === 'down' ? (
                            <TrendingDown className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <Minus className="h-3 w-3" aria-hidden="true" />
                          )}
                          <span>
                            {metric.changeDirection === 'neutral'
                              ? '0.0%'
                              : formatPercent(metric.changePercent)}
                          </span>
                        </span>
                        <span className="truncate text-[11px] text-ink-muted">
                          {translateKpiSubtitle(metric.comparedTo, lang)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </article>
          ))}
        </section>
      )}

      {/* 3. Seamless Integrated Live Monitoring GPS Dashboard */}
      <LiveMonitoringDashboardEmbed
        seamless
        fillParent={isFullscreen}
        reloadSignal={mapReloadSignal}
        onStatusChange={handleMapStatusChange}
      />
    </div>
  );
}

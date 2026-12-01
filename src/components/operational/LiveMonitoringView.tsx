'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import {
  Banknote,
  CalendarClock,
  Check,
  Download,
  Droplets,
  Fuel,
  Gauge,
  Route,
  Truck,
} from 'lucide-react';
import { KPICard } from '@/components/dashboard';
import { useTranslation } from '@/components/providers/LanguageProvider';
import { Button, ErrorState, Select, Skeleton, toast } from '@/components/ui';
import { useSimulatedFetch } from '@/hooks/useSimulatedFetch';
import {
  translateFleetGroup,
  translateKpiSubtitle,
  translateKpiTitle,
  translateKpiValue,
} from '@/lib/i18n';
import { api } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';
import type { KPICard as KPICardData } from '@/types';
import { LiveMonitoringDashboardEmbed } from './LiveMonitoringDashboardEmbed';

interface LiveKPIVisual {
  icon: React.ReactNode;
  iconBg: string;
  positiveIsGood: boolean;
}

const LIVE_KPI_VISUAL_MAP: Record<string, LiveKPIVisual> = {
  'total-fuel-cost': {
    icon: <Banknote className="h-5 w-5" />,
    iconBg: 'bg-primary-50 text-ocean-strong',
    positiveIsGood: false,
  },
  'total-fuel-consumption': {
    icon: <Fuel className="h-5 w-5" />,
    iconBg: 'bg-[#E6F4F5] text-turquoise-deep',
    positiveIsGood: false,
  },
  'average-mileage': {
    icon: <Gauge className="h-5 w-5" />,
    iconBg: 'bg-success-light text-success-dark',
    positiveIsGood: true,
  },
  'total-distance': {
    icon: <Route className="h-5 w-5" />,
    iconBg: 'bg-[#E8F4FA] text-ocean',
    positiveIsGood: true,
  },
  'total-refuels': {
    icon: <Droplets className="h-5 w-5" />,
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

  useEffect(() => {
    setSelectedDateTime(getCurrentLocalDateTime());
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

    for (const kpi of kpiData.kpis) {
      if (kpi.id === 'total-vehicles') {
        continue;
      }

      if (kpi.id === 'total-fuel-cost') {
        cards.push({
          ...kpi,
          unit: 'EGP',
          formattedValue: formatEgp(kpi.value),
        });
      } else if (kpi.id === 'average-mileage') {
        cards.push(kpi);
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
          unit: 'Refuels',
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

  return (
    <div className="space-y-6">
      {/* 1. Top Control Bar */}
      <section
        aria-label="Live monitoring controls and fleet status"
        className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line/80 bg-white p-4 shadow-card"
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex h-10 items-center gap-2 rounded-xl border border-line bg-white px-3 shadow-sm focus-within:border-ocean focus-within:ring-2 focus-within:ring-ocean/20">
            <CalendarClock className="h-4 w-4 shrink-0 text-ocean-strong" aria-hidden="true" />
            <label htmlFor="live-datetime" className="sr-only">
              {t.liveMonitoring.selectDateTime}
            </label>
            <input
              id="live-datetime"
              type="datetime-local"
              value={selectedDateTime}
              onChange={(e) => setSelectedDateTime(e.target.value)}
              className="bg-transparent text-sm font-medium text-ink focus:outline-none focus-visible:ring-0"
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
            wrapperClassName="w-full sm:w-44"
          />

          <div
            aria-label={`${t.common.activeVehicles} ${activeVehiclesCount}`}
            className="inline-flex h-10 items-center gap-2.5 rounded-xl border border-ocean/20 bg-primary-50/70 px-3.5"
          >
            <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-success" />
            </span>
            <Truck className="h-4 w-4 shrink-0 text-ocean-strong" aria-hidden="true" />
            <span className="text-xs font-medium text-ink-muted">{t.common.activeVehicles}</span>
            <span className="text-sm font-bold text-ink">{activeVehiclesCount}</span>
          </div>
        </div>

        <Button
          variant="primary"
          loading={exporting}
          onClick={handleExportReport}
          leftIcon={
            exportedRecently ? (
              <Check className="h-4 w-4" />
            ) : (
              <Download className="h-4 w-4" />
            )
          }
        >
          {exportedRecently ? t.common.reportExported : t.common.exportReport}
        </Button>
      </section>

      {/* 2. 5 Summary KPI Cards Side-by-Side */}
      {kpiLoading ? (
        <section
          aria-label="Live Monitoring Key Performance Indicators"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5"
        >
          {Array.from({ length: 5 }).map((_, idx) => (
            <Skeleton key={idx} variant="card" />
          ))}
        </section>
      ) : kpiError || liveKpis.length === 0 ? (
        <ErrorState
          compact
          title={t.liveMonitoring.loadError}
          message={kpiError ?? t.common.errorMessage}
          onRetry={refetchKpis}
        />
      ) : (
        <section
          aria-label="Live Monitoring Key Performance Indicators"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5"
        >
          {liveKpis.map((kpi) => {
            const visual = LIVE_KPI_VISUAL_MAP[kpi.id] ?? {
              icon: <Fuel className="h-5 w-5" />,
              iconBg: 'bg-primary-50 text-ocean-strong',
              positiveIsGood: true,
            };

            return (
              <KPICard
                key={kpi.id}
                title={translateKpiTitle(kpi.id, kpi.title, lang)}
                value={translateKpiValue(kpi.id, kpi.formattedValue, lang)}
                changePercent={kpi.changePercent}
                changeDirection={kpi.changeDirection}
                subtitle={translateKpiSubtitle(kpi.comparedTo, lang)}
                icon={visual.icon}
                iconContainerClassName={visual.iconBg}
                positiveIsGood={visual.positiveIsGood}
                className="p-4"
              />
            );
          })}
        </section>
      )}

      {/* 3. Integrated Live Monitoring Dashboard (Vue 3 + Leaflet GPS Module) */}
      <LiveMonitoringDashboardEmbed />
    </div>
  );
}

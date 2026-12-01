'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Banknote,
  Calendar,
  Clock,
  Droplets,
  Fuel,
  Gauge,
  RotateCcw,
  Route,
  Truck,
} from 'lucide-react';
import { KPICard } from '@/components/dashboard';
import { Button, ErrorState, Skeleton } from '@/components/ui';
import { useSimulatedFetch } from '@/hooks/useSimulatedFetch';
import { api } from '@/services/api';
import type { KPICard as KPICardData } from '@/types';
import {
  VehicleScopeSelector,
  type SelectableVehicle,
  type VehicleScopeSelection,
} from './VehicleScopeSelector';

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

function getCurrentDateAndTime(): { date: string; time: string } {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const time = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  return { date, time };
}

function formatEgp(value: number): string {
  return `EGP ${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value)}`;
}

function formatLiters(value: number): string {
  return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(value)} Ltr`;
}

function formatKm(value: number): string {
  return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value)} km`;
}

export function LiveMonitoringView() {
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [isCustomDateTime, setIsCustomDateTime] = useState(false);
  const [vehicleScope, setVehicleScope] = useState<VehicleScopeSelection>({ mode: 'all' });

  useEffect(() => {
    const { date, time } = getCurrentDateAndTime();
    setSelectedDate(date);
    setSelectedTime(time);
  }, []);

  const { data, loading, error, refetch } = useSimulatedFetch(async () => {
    const liveFilters = {
      dateRange: {
        start: selectedDate,
        end: selectedDate,
      },
      vehicleGroup: 'all',
      customFilter: 'none',
    };

    const [kpis, movingFuel, liveStatus, vehicleSummaries] = await Promise.all([
      api.getKPIs(liveFilters),
      api.getMovingFuelData(liveFilters),
      api.getLiveMonitoring({
        date: selectedDate || undefined,
        time: selectedTime || undefined,
      }),
      api.getVehicleSummary(liveFilters),
    ]);

    const totalVehiclesKpi = kpis.find((item) => item.id === 'total-vehicles');
    const totalActiveVehicles = liveStatus.totalActiveVehicles ?? totalVehiclesKpi?.value ?? 0;

    return {
      kpis,
      totalDistance: movingFuel.totalDistance,
      totalActiveVehicles,
      liveVehicles: liveStatus.vehicles,
      vehicleSummaries,
    };
  }, [selectedDate, selectedTime]);

  const selectableVehicles = useMemo<SelectableVehicle[]>(() => {
    if (!data) return [];

    const liveByNo = new Map(data.liveVehicles.map((v) => [v.vehicleNo, v]));
    const summaryByNo = new Map(data.vehicleSummaries.map((v) => [v.vehicleNo, v]));
    const allVehicleNos = Array.from(
      new Set([
        ...data.vehicleSummaries.map((v) => v.vehicleNo),
        ...data.liveVehicles.map((v) => v.vehicleNo),
      ])
    );

    return allVehicleNos.map((vehicleNo) => {
      const live = liveByNo.get(vehicleNo);
      const summary = summaryByNo.get(vehicleNo);
      return {
        vehicleNo,
        fleetGroup: summary?.fleetGroup ?? 'Unassigned',
        assignedDriver: live?.assignedDriver,
        isOnline: live?.isOnline ?? true,
      };
    });
  }, [data]);

  const matchedVehicles = useMemo(() => {
    if (!data) return [];

    const liveByNo = new Map(data.liveVehicles.map((v) => [v.vehicleNo, v]));

    return data.vehicleSummaries.filter((summary) => {
      const live = liveByNo.get(summary.vehicleNo);
      const isOnline = live?.isOnline ?? true;

      if (vehicleScope.mode === 'all') return true;
      if (vehicleScope.mode === 'group') {
        return (summary.fleetGroup ?? 'Unassigned') === vehicleScope.group;
      }
      if (vehicleScope.mode === 'status') {
        return vehicleScope.status === 'online' ? isOnline : !isOnline;
      }
      return vehicleScope.vehicleNos.includes(summary.vehicleNo);
    });
  }, [data, vehicleScope]);

  const activeVehiclesInfo = useMemo(() => {
    if (!data) return { active: 0, total: null as number | null };

    if (vehicleScope.mode === 'all') {
      return { active: data.totalActiveVehicles, total: null };
    }

    const liveByNo = new Map(data.liveVehicles.map((v) => [v.vehicleNo, v]));
    const onlineCount = matchedVehicles.filter(
      (v) => liveByNo.get(v.vehicleNo)?.isOnline ?? true
    ).length;

    return { active: onlineCount, total: matchedVehicles.length };
  }, [data, matchedVehicles, vehicleScope.mode]);

  const liveKpis = useMemo<KPICardData[]>(() => {
    if (!data) return [];

    if (vehicleScope.mode === 'all') {
      const cards: KPICardData[] = [];

      for (const kpi of data.kpis) {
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
            title: 'Total Distance',
            value: data.totalDistance,
            formattedValue: formatKm(data.totalDistance),
            unit: 'km',
            changePercent: 6.1,
            changeDirection: 'up',
            comparedTo: 'vs last month',
          });
        } else if (kpi.id === 'total-fuel-entries') {
          cards.push({
            ...kpi,
            id: 'total-refuels',
            title: 'Total Refuels',
            unit: 'Refuels',
          });
        } else {
          cards.push(kpi);
        }
      }

      return cards;
    }

    const totalCost = matchedVehicles.reduce((sum, v) => sum + v.fuelCost, 0);
    const totalFuel = matchedVehicles.reduce((sum, v) => sum + v.fuel, 0);
    const totalDistance = matchedVehicles.reduce((sum, v) => sum + v.distance, 0);
    const avgMileage = totalFuel > 0 ? totalDistance / totalFuel : 0;
    const totalRefuels =
      matchedVehicles.length === 0 ? 0 : Math.max(matchedVehicles.length, Math.round(totalFuel / 45));

    const scopeLabel =
      vehicleScope.mode === 'group'
        ? vehicleScope.group
        : vehicleScope.mode === 'status'
          ? vehicleScope.status === 'online'
            ? 'online vehicles'
            : 'offline vehicles'
          : vehicleScope.vehicleNos.length === 1
            ? vehicleScope.vehicleNos[0]
            : `${vehicleScope.vehicleNos.length} selected vehicles`;

    const costBase = data.kpis.find((k) => k.id === 'total-fuel-cost');
    const fuelBase = data.kpis.find((k) => k.id === 'total-fuel-consumption');
    const mileageBase = data.kpis.find((k) => k.id === 'average-mileage');
    const refuelsBase = data.kpis.find((k) => k.id === 'total-fuel-entries');

    return [
      {
        id: 'total-fuel-cost',
        title: 'Total Fuel Cost',
        value: totalCost,
        formattedValue: formatEgp(totalCost),
        unit: 'EGP',
        changePercent: costBase?.changePercent ?? 0,
        changeDirection: costBase?.changeDirection ?? 'neutral',
        comparedTo: scopeLabel,
      },
      {
        id: 'total-fuel-consumption',
        title: 'Total Fuel Consumption',
        value: totalFuel,
        formattedValue: formatLiters(totalFuel),
        unit: 'Ltr',
        changePercent: fuelBase?.changePercent ?? 0,
        changeDirection: fuelBase?.changeDirection ?? 'neutral',
        comparedTo: scopeLabel,
      },
      {
        id: 'average-mileage',
        title: 'Average Mileage',
        value: avgMileage,
        formattedValue: `${avgMileage.toFixed(2)} km/l`,
        unit: 'km/l',
        changePercent: mileageBase?.changePercent ?? 0,
        changeDirection: mileageBase?.changeDirection ?? 'neutral',
        comparedTo: scopeLabel,
      },
      {
        id: 'total-distance',
        title: 'Total Distance',
        value: totalDistance,
        formattedValue: formatKm(totalDistance),
        unit: 'km',
        changePercent: 6.1,
        changeDirection: totalDistance > 0 ? 'up' : 'neutral',
        comparedTo: scopeLabel,
      },
      {
        id: 'total-refuels',
        title: 'Total Refuels',
        value: totalRefuels,
        formattedValue: `${new Intl.NumberFormat('en-US').format(totalRefuels)} Refuels`,
        unit: 'Refuels',
        changePercent: refuelsBase?.changePercent ?? 0,
        changeDirection: refuelsBase?.changeDirection ?? 'neutral',
        comparedTo: scopeLabel,
      },
    ];
  }, [data, matchedVehicles, vehicleScope]);

  const handleResetToNow = () => {
    const { date, time } = getCurrentDateAndTime();
    setSelectedDate(date);
    setSelectedTime(time);
    setIsCustomDateTime(false);
  };

  return (
    <div className="space-y-6">
      {/* Controls & Fleet Active Info Bar */}
      <section
        aria-label="Live monitoring date, time, vehicle selection, and fleet status"
        className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line/80 bg-white p-4 shadow-card"
      >
        <div className="flex flex-wrap items-center gap-3">
          {/* Date Picker */}
          <label className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white px-3 text-sm font-medium text-ink shadow-sm transition-colors hover:border-slate focus-within:border-ocean focus-within:ring-2 focus-within:ring-ocean/20">
            <Calendar className="h-4 w-4 shrink-0 text-primary-500" aria-hidden="true" />
            <span className="sr-only">Monitoring Date</span>
            <input
              type="date"
              aria-label="Monitoring Date"
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                setIsCustomDateTime(true);
              }}
              className="bg-transparent text-sm font-medium text-ink focus:outline-none"
            />
          </label>

          {/* Time Picker */}
          <label className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white px-3 text-sm font-medium text-ink shadow-sm transition-colors hover:border-slate focus-within:border-ocean focus-within:ring-2 focus-within:ring-ocean/20">
            <Clock className="h-4 w-4 shrink-0 text-primary-500" aria-hidden="true" />
            <span className="sr-only">Monitoring Time</span>
            <input
              type="time"
              aria-label="Monitoring Time"
              value={selectedTime}
              onChange={(e) => {
                setSelectedTime(e.target.value);
                setIsCustomDateTime(true);
              }}
              className="bg-transparent text-sm font-medium text-ink focus:outline-none"
            />
          </label>

          {isCustomDateTime ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetToNow}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              Now
            </Button>
          ) : null}

          {/* Flexible Vehicle Selector: All, Fleet Groups, Online/Offline, or Specific Vehicle(s) */}
          <VehicleScopeSelector
            value={vehicleScope}
            onChange={setVehicleScope}
            vehicles={selectableVehicles}
          />
        </div>

        {/* Total Active Vehicles Informational Pill */}
        <div
          aria-label="Total Active Vehicles"
          className="inline-flex h-10 items-center gap-2.5 rounded-xl border border-success/40 bg-success-light/60 px-3.5 text-sm text-ink"
        >
          <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-success-dark" />
          </span>
          <Truck className="h-4 w-4 shrink-0 text-success-dark" aria-hidden="true" />
          <span className="text-xs font-medium text-ink-muted">Total Active Vehicles:</span>
          {loading && !data ? (
            <span className="inline-block h-4 w-8 animate-pulse rounded bg-success/30" />
          ) : (
            <span className="font-bold text-ink">
              {new Intl.NumberFormat('en-US').format(activeVehiclesInfo.active)}
              {activeVehiclesInfo.total !== null ? (
                <span className="ml-1 text-xs font-medium text-ink-muted">
                  / {new Intl.NumberFormat('en-US').format(activeVehiclesInfo.total)}
                </span>
              ) : null}
            </span>
          )}
        </div>
      </section>

      {/* Top KPI Cards Row (5 cards side-by-side for future sections below) */}
      {loading ? (
        <section
          aria-label="Live Monitoring Key Performance Indicators"
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5"
        >
          {Array.from({ length: 5 }).map((_, idx) => (
            <Skeleton key={idx} variant="card" />
          ))}
        </section>
      ) : error || liveKpis.length === 0 ? (
        <ErrorState
          compact
          title="Unable to load live monitoring metrics"
          message={error ?? 'Failed to fetch live monitoring KPIs.'}
          onRetry={refetch}
        />
      ) : (
        <section
          aria-label="Live Monitoring Key Performance Indicators"
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5"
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
                title={kpi.title}
                value={kpi.formattedValue}
                changePercent={kpi.changePercent}
                changeDirection={kpi.changeDirection}
                subtitle={kpi.comparedTo}
                icon={visual.icon}
                iconContainerClassName={visual.iconBg}
                positiveIsGood={visual.positiveIsGood}
                compact
              />
            );
          })}
        </section>
      )}
    </div>
  );
}

'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Check,
  Download,
  Gauge,
  PiggyBank,
  RotateCcw,
  Search,
  Timer,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { AreaChart } from '@/components/charts';
import {
  Badge,
  Button,
  Card,
  DataTable,
  ErrorState,
  Input,
  Pagination,
  Select,
  Skeleton,
  Tooltip,
  type DataTableColumn,
} from '@/components/ui';
import { useExport, type ExportColumn } from '@/hooks/useExport';
import { useSimulatedFetch } from '@/hooks/useSimulatedFetch';
import { cn, formatEgp, formatNumber } from '@/lib/utils';
import { api } from '@/services/api';
import type { TimeSeriesDataPoint, VehicleCostEfficiencyRow } from '@/types';

const PAGE_SIZE = 10;

const PERIOD_OPTIONS = [
  { value: 'full_year', label: 'Full Year 2025' },
  { value: 'h1', label: 'H1 2025 (Jan – Jun)' },
  { value: 'h2', label: 'H2 2025 (Jul – Dec)' },
  { value: 'q2', label: 'Q2 2025 (Apr – Jun)' },
  { value: 'may', label: 'May 2025' },
];

const VEHICLE_GROUP_OPTIONS = [
  { value: 'all', label: 'All Vehicle Groups' },
  { value: 'Heavy Vehicles', label: 'Heavy Vehicles' },
  { value: 'Light Vehicles', label: 'Light Vehicles' },
  { value: 'Group A', label: 'Group A' },
  { value: 'Group B', label: 'Group B' },
];

function getPeriodMonthRange(period: string): { start: number; end: number; scale: number } {
  switch (period) {
    case 'h1':
      return { start: 1, end: 6, scale: 0.5 };
    case 'h2':
      return { start: 7, end: 12, scale: 0.5 };
    case 'q2':
      return { start: 4, end: 6, scale: 0.25 };
    case 'may':
      return { start: 5, end: 5, scale: 1 / 12 };
    default:
      return { start: 1, end: 12, scale: 1 };
  }
}

const EXPORT_COLUMNS: ExportColumn<VehicleCostEfficiencyRow>[] = [
  { key: 'vehicleNo', header: 'Vehicle' },
  { key: 'fleetGroup', header: 'Vehicle Group' },
  { key: 'distanceKm', header: 'Distance (km)' },
  { key: 'operatingHours', header: 'Operating Hours (hrs)' },
  { key: 'totalFuelCostEgp', header: 'Total Fuel Cost (EGP)' },
  {
    key: 'costPerKmEgp',
    header: 'Cost per km (EGP/km)',
    format: (val) => Number(val).toFixed(2),
  },
  {
    key: 'costPerOperatingHourEgp',
    header: 'Cost per Operating Hour (EGP/hr)',
    format: (val) => Number(val).toFixed(2),
  },
  { key: 'idleHours', header: 'Idle Hours' },
  { key: 'idleWasteCostEgp', header: 'Idle Fuel Waste Cost (EGP)' },
  { key: 'leakLossCostEgp', header: 'Fuel Leak Loss (EGP)' },
  { key: 'potentialSavingsEgp', header: 'Potential Savings (EGP)' },
];

export function CostAnalysisView() {
  const [selectedPeriod, setSelectedPeriod] = useState('full_year');
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [selectedVehicle, setSelectedVehicle] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const { data, loading, error, refetch } = useSimulatedFetch(() => api.getCostAnalysis(), []);

  const periodMeta = useMemo(() => getPeriodMonthRange(selectedPeriod), [selectedPeriod]);

  // Scale vehicle rows cleanly to match the chosen period
  const periodScaledVehicles = useMemo<VehicleCostEfficiencyRow[]>(() => {
    if (!data) return [];
    const scale = periodMeta.scale;
    return data.vehicles.map((v) => {
      const distanceKm = Math.round(v.distanceKm * scale);
      const operatingHours = Math.max(1, Math.round(v.operatingHours * scale));
      const totalFuelCostEgp = Math.round(v.totalFuelCostEgp * scale);
      return {
        ...v,
        distanceKm,
        operatingHours,
        fuelConsumedLiters: Number((v.fuelConsumedLiters * scale).toFixed(1)),
        totalFuelCostEgp,
        plannedBudgetEgp: Math.round(v.plannedBudgetEgp * scale),
        costPerKmEgp: distanceKm > 0 ? Number((totalFuelCostEgp / distanceKm).toFixed(2)) : 0,
        costPerOperatingHourEgp:
          operatingHours > 0 ? Number((totalFuelCostEgp / operatingHours).toFixed(2)) : 0,
        idleHours: Number((v.idleHours * scale).toFixed(1)),
        idleFuelLiters: Number((v.idleFuelLiters * scale).toFixed(1)),
        idleWasteCostEgp: Math.round(v.idleWasteCostEgp * scale),
        leakedLiters: Number((v.leakedLiters * scale).toFixed(1)),
        leakLossCostEgp: Math.round(v.leakLossCostEgp * scale),
        potentialSavingsEgp: Math.round(v.potentialSavingsEgp * scale),
      };
    });
  }, [data, periodMeta.scale]);

  const vehicleOptions = useMemo(() => {
    const pool =
      selectedGroup === 'all'
        ? periodScaledVehicles
        : periodScaledVehicles.filter((v) => v.fleetGroup === selectedGroup);
    return [
      {
        value: 'all',
        label: selectedGroup === 'all' ? 'All Vehicles' : `All in ${selectedGroup}`,
      },
      ...pool
        .map((v) => v.vehicleNo)
        .sort()
        .map((vehicleNo) => ({ value: vehicleNo, label: vehicleNo })),
    ];
  }, [periodScaledVehicles, selectedGroup]);

  const scopedVehicles = useMemo(() => {
    return periodScaledVehicles.filter((v) => {
      if (selectedGroup !== 'all' && v.fleetGroup !== selectedGroup) return false;
      if (selectedVehicle !== 'all' && v.vehicleNo !== selectedVehicle) return false;
      return true;
    });
  }, [periodScaledVehicles, selectedGroup, selectedVehicle]);

  const tableRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return scopedVehicles;
    return scopedVehicles.filter(
      (v) =>
        v.vehicleNo.toLowerCase().includes(q) ||
        v.fleetGroup.toLowerCase().includes(q)
    );
  }, [scopedVehicles, searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedPeriod, selectedGroup, selectedVehicle, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(tableRows.length / PAGE_SIZE));
  const paginatedRows = useMemo(() => {
    const startIdx = (currentPage - 1) * PAGE_SIZE;
    return tableRows.slice(startIdx, startIdx + PAGE_SIZE);
  }, [tableRows, currentPage]);

  // Share of fleet represented by current group/vehicle filter (used to scale monthly trends accurately)
  const fleetCostShare = useMemo(() => {
    if (!data || periodScaledVehicles.length === 0) return 1;
    if (selectedGroup === 'all' && selectedVehicle === 'all') return 1;
    const totalAll = periodScaledVehicles.reduce((sum, v) => sum + v.totalFuelCostEgp, 0);
    const totalScoped = scopedVehicles.reduce((sum, v) => sum + v.totalFuelCostEgp, 0);
    return totalAll > 0 ? totalScoped / totalAll : 0;
  }, [data, periodScaledVehicles, scopedVehicles, selectedGroup, selectedVehicle]);

  const fleetDistanceShare = useMemo(() => {
    if (!data || periodScaledVehicles.length === 0) return 1;
    if (selectedGroup === 'all' && selectedVehicle === 'all') return 1;
    const totalAll = periodScaledVehicles.reduce((sum, v) => sum + v.distanceKm, 0);
    const totalScoped = scopedVehicles.reduce((sum, v) => sum + v.distanceKm, 0);
    return totalAll > 0 ? totalScoped / totalAll : 0;
  }, [data, periodScaledVehicles, scopedVehicles, selectedGroup, selectedVehicle]);

  const fleetHoursShare = useMemo(() => {
    if (!data || periodScaledVehicles.length === 0) return 1;
    if (selectedGroup === 'all' && selectedVehicle === 'all') return 1;
    const totalAll = periodScaledVehicles.reduce((sum, v) => sum + v.operatingHours, 0);
    const totalScoped = scopedVehicles.reduce((sum, v) => sum + v.operatingHours, 0);
    return totalAll > 0 ? totalScoped / totalAll : 0;
  }, [data, periodScaledVehicles, scopedVehicles, selectedGroup, selectedVehicle]);

  const fleetLeakShare = useMemo(() => {
    if (!data || periodScaledVehicles.length === 0) return 1;
    if (selectedGroup === 'all' && selectedVehicle === 'all') return 1;
    const totalAll = periodScaledVehicles.reduce((sum, v) => sum + v.leakLossCostEgp, 0);
    const totalScoped = scopedVehicles.reduce((sum, v) => sum + v.leakLossCostEgp, 0);
    return totalAll > 0 ? totalScoped / totalAll : 0;
  }, [data, periodScaledVehicles, scopedVehicles, selectedGroup, selectedVehicle]);

  // ---- Four Trend Figures Data ----
  const costTrendSeries = useMemo(() => {
    if (!data) {
      return {
        totalFuelCost: [] as TimeSeriesDataPoint[],
        costPerKm: [] as TimeSeriesDataPoint[],
        leakLoss: [] as TimeSeriesDataPoint[],
        costPerOperatingHour: [] as TimeSeriesDataPoint[],
      };
    }

    const filteredMonths = data.monthlyTrends.filter(
      (m) => m.monthIndex >= periodMeta.start && m.monthIndex <= periodMeta.end
    );

    const points =
      filteredMonths.length === 1
        ? [
            { factor: 0.24, rateOffset: 0.98, leakFactor: 0.22, label: `${filteredMonths[0].month} W1` },
            { factor: 0.26, rateOffset: 1.01, leakFactor: 0.30, label: `${filteredMonths[0].month} W2` },
            { factor: 0.25, rateOffset: 0.99, leakFactor: 0.20, label: `${filteredMonths[0].month} W3` },
            { factor: 0.25, rateOffset: 1.02, leakFactor: 0.28, label: `${filteredMonths[0].month} W4` },
          ].map((w) => {
            const m = filteredMonths[0];
            const costEgp = Math.round(m.actualSpendEgp * fleetCostShare * w.factor);
            const distKm = Math.round(m.distanceKm * fleetDistanceShare * w.factor / w.rateOffset);
            const opHours = Math.round(m.operatingHours * fleetHoursShare * w.factor / w.rateOffset);
            const leakEgp = Math.round(m.leakLossEgp * fleetLeakShare * w.leakFactor);
            return {
              label: w.label,
              costEgp,
              costPerKm: distKm > 0 ? Number((costEgp / distKm).toFixed(2)) : 0,
              leakEgp,
              costPerHr: opHours > 0 ? Number((costEgp / opHours).toFixed(2)) : 0,
            };
          })
        : filteredMonths.map((m) => {
            const costEgp = Math.round(m.actualSpendEgp * fleetCostShare);
            const distKm = Math.round(m.distanceKm * fleetDistanceShare);
            const opHours = Math.round(m.operatingHours * fleetHoursShare);
            const leakEgp = Math.round(m.leakLossEgp * fleetLeakShare);
            return {
              label: m.month,
              costEgp,
              costPerKm: distKm > 0 ? Number((costEgp / distKm).toFixed(2)) : 0,
              leakEgp,
              costPerHr: opHours > 0 ? Number((costEgp / opHours).toFixed(2)) : 0,
            };
          });

    return {
      totalFuelCost: points.map((p) => ({ date: p.label, value: p.costEgp })),
      costPerKm: points.map((p) => ({ date: p.label, value: p.costPerKm })),
      leakLoss: points.map((p) => ({ date: p.label, value: p.leakEgp })),
      costPerOperatingHour: points.map((p) => ({ date: p.label, value: p.costPerHr })),
    };
  }, [
    data,
    periodMeta.start,
    periodMeta.end,
    fleetCostShare,
    fleetDistanceShare,
    fleetHoursShare,
    fleetLeakShare,
  ]);

  // ---- Summary KPI Cards Calculations ----
  const kpis = useMemo(() => {
    const totalFuelCostEgp = scopedVehicles.reduce((sum, v) => sum + v.totalFuelCostEgp, 0);
    const totalDistanceKm = scopedVehicles.reduce((sum, v) => sum + v.distanceKm, 0);
    const totalOperatingHours = scopedVehicles.reduce((sum, v) => sum + v.operatingHours, 0);
    const totalLiters = scopedVehicles.reduce((sum, v) => sum + v.fuelConsumedLiters, 0);
    const totalLeakLossEgp = scopedVehicles.reduce((sum, v) => sum + v.leakLossCostEgp, 0);
    const totalLeakedLiters = scopedVehicles.reduce((sum, v) => sum + v.leakedLiters, 0);
    const vehiclesWithLeaks = scopedVehicles.filter((v) => v.leakLossCostEgp > 0).length;
    const totalIdleWasteEgp = scopedVehicles.reduce((sum, v) => sum + v.idleWasteCostEgp, 0);
    const totalPotentialSavingsEgp = scopedVehicles.reduce(
      (sum, v) => sum + v.potentialSavingsEgp,
      0
    );

    const costPerKmEgp = totalDistanceKm > 0 ? totalFuelCostEgp / totalDistanceKm : 0;
    const costPerOperatingHourEgp =
      totalOperatingHours > 0 ? totalFuelCostEgp / totalOperatingHours : 0;

    return {
      totalFuelCostEgp,
      totalDistanceKm,
      totalOperatingHours,
      totalLiters,
      costPerKmEgp,
      costPerOperatingHourEgp,
      totalLeakLossEgp,
      totalLeakedLiters,
      vehiclesWithLeaks,
      totalIdleWasteEgp,
      totalPotentialSavingsEgp,
    };
  }, [scopedVehicles]);

  const { exportCSV, exporting, exportedFormat } = useExport(
    tableRows,
    `fuel-cost-analysis-${selectedPeriod}.csv`,
    EXPORT_COLUMNS
  );

  const handleGroupChange = (group: string) => {
    setSelectedGroup(group);
    setSelectedVehicle('all');
  };

  const handleResetFilters = () => {
    setSelectedPeriod('full_year');
    setSelectedGroup('all');
    setSelectedVehicle('all');
    setSearchQuery('');
  };

  const hasActiveFilters =
    selectedPeriod !== 'full_year' ||
    selectedGroup !== 'all' ||
    selectedVehicle !== 'all' ||
    searchQuery.trim() !== '';

  const targetCostPerKm = data?.targetCostPerKmEgp ?? 2.35;
  const targetCostPerHour = data?.targetCostPerHourEgp ?? 54.0;

  const scopeSubtitle = useMemo(() => {
    const periodLabel =
      PERIOD_OPTIONS.find((opt) => opt.value === selectedPeriod)?.label ?? 'Full Year 2025';
    if (selectedVehicle !== 'all') return `${selectedVehicle} · ${periodLabel}`;
    if (selectedGroup !== 'all') return `${selectedGroup} · ${periodLabel}`;
    return `All Vehicles · ${periodLabel}`;
  }, [selectedPeriod, selectedGroup, selectedVehicle]);

  const columns = useMemo<DataTableColumn<VehicleCostEfficiencyRow>[]>(
    () => [
      {
        key: 'vehicleNo',
        header: 'Vehicle',
        sortable: true,
        render: (val, row) => {
          const status =
            row.costPerKmEgp <= targetCostPerKm
              ? { label: 'Optimal', variant: 'success' as const }
              : row.costPerKmEgp <= targetCostPerKm + 0.2
                ? { label: 'Watch', variant: 'warning' as const }
                : { label: 'High Cost', variant: 'danger' as const };
          return (
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold text-ink">{String(val)}</span>
              <Badge variant={status.variant} size="sm">
                {status.label}
              </Badge>
            </div>
          );
        },
      },
      {
        key: 'fleetGroup',
        header: 'Vehicle Group',
        sortable: true,
        render: (val) => (
          <Badge variant="neutral" size="sm">
            {String(val)}
          </Badge>
        ),
      },
      {
        key: 'distanceKm',
        header: 'Distance (km)',
        align: 'right',
        sortable: true,
        render: (val) => `${formatNumber(Number(val), 0)} km`,
      },
      {
        key: 'totalFuelCostEgp',
        header: 'Total Fuel Cost (EGP)',
        align: 'right',
        sortable: true,
        render: (val) => (
          <span className="font-semibold text-ink">{formatEgp(Number(val))}</span>
        ),
      },
      {
        key: 'costPerKmEgp',
        header: 'Cost per km',
        align: 'right',
        sortable: true,
        render: (val) => {
          const rate = Number(val);
          const colorClass =
            rate <= targetCostPerKm
              ? 'text-success-dark'
              : rate <= targetCostPerKm + 0.2
                ? 'text-warning-dark'
                : 'text-danger-dark';
          return (
            <span className={cn('font-semibold', colorClass)}>
              EGP {rate.toFixed(2)}/km
            </span>
          );
        },
      },
      {
        key: 'costPerOperatingHourEgp',
        header: 'Cost / Operating Hr',
        align: 'right',
        sortable: true,
        render: (val, row) => {
          const rate = Number(val);
          const colorClass =
            rate <= targetCostPerHour
              ? 'text-success-dark'
              : rate <= targetCostPerHour + 4
                ? 'text-warning-dark'
                : 'text-danger-dark';
          return (
            <div className="text-right">
              <span className={cn('font-semibold', colorClass)}>
                EGP {rate.toFixed(2)}/hr
              </span>
              <p className="text-[11px] text-ink-muted">
                {formatNumber(row.operatingHours, 0)} hrs
              </p>
            </div>
          );
        },
      },
      {
        key: 'idleWasteCostEgp',
        header: 'Idle Fuel Waste Cost',
        align: 'right',
        sortable: true,
        render: (val, row) => (
          <div className="text-right">
            <span className="font-semibold text-warning-dark">{formatEgp(Number(val))}</span>
            <p className="text-[11px] text-ink-muted">
              {formatNumber(row.idleHours, 1)} hrs · {formatNumber(row.idleFuelLiters, 1)} Ltr
            </p>
          </div>
        ),
      },
      {
        key: 'leakLossCostEgp',
        header: 'Fuel Leak Loss',
        align: 'right',
        sortable: true,
        render: (val, row) => {
          const loss = Number(val);
          if (loss > 0) {
            return (
              <Badge variant="danger" size="sm" icon={<AlertTriangle className="h-3 w-3" />}>
                {formatEgp(loss)} ({formatNumber(row.leakedLiters, 1)} L)
              </Badge>
            );
          }
          return <span className="text-ink-muted">EGP 0</span>;
        },
      },
      {
        key: 'potentialSavingsEgp',
        header: 'Potential Savings',
        align: 'right',
        sortable: true,
        render: (val, row) => (
          <Tooltip
            content={`Estimated savings from curbing idle waste (${formatEgp(row.idleWasteCostEgp)}), preventing leaks (${formatEgp(row.leakLossCostEgp)}), and optimizing route efficiency.`}
            position="left"
          >
            <div className="inline-flex cursor-help">
              <Badge variant="success" size="sm" icon={<PiggyBank className="h-3 w-3" />}>
                {formatEgp(Number(val))}
              </Badge>
            </div>
          </Tooltip>
        ),
      },
    ],
    [targetCostPerKm, targetCostPerHour]
  );

  const isAboveTargetCostPerKm = kpis.costPerKmEgp > targetCostPerKm;
  const isAboveTargetCostPerHour = kpis.costPerOperatingHourEgp > targetCostPerHour;

  return (
    <div className="space-y-6">
      {/* Page Header & Financial Scope Bar */}
      <section
        aria-label="Fuel cost analysis filters and actions"
        className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line/80 bg-white p-4 shadow-card"
      >
        <div className="flex flex-wrap items-center gap-3">
          <Select
            aria-label="Select financial period"
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            options={PERIOD_OPTIONS}
            wrapperClassName="w-full sm:w-48"
          />

          <Select
            aria-label="Filter by vehicle group"
            value={selectedGroup}
            onChange={(e) => handleGroupChange(e.target.value)}
            options={VEHICLE_GROUP_OPTIONS}
            wrapperClassName="w-full sm:w-48"
          />

          <Select
            aria-label="Filter by specific vehicle"
            value={selectedVehicle}
            onChange={(e) => setSelectedVehicle(e.target.value)}
            options={vehicleOptions}
            wrapperClassName="w-full sm:w-44"
          />

          {hasActiveFilters ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              Reset
            </Button>
          ) : null}
        </div>

        <Button
          variant="primary"
          loading={exporting}
          disabled={loading || tableRows.length === 0}
          onClick={exportCSV}
          leftIcon={
            exportedFormat === 'csv' ? (
              <Check className="h-4 w-4" />
            ) : (
              <Download className="h-4 w-4" />
            )
          }
        >
          {exportedFormat === 'csv' ? 'Report Exported' : 'Export Cost Report'}
        </Button>
      </section>

      {/* 1. Summary Financial KPI Cards */}
      {loading ? (
        <section
          aria-label="Financial KPI summary"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <Skeleton variant="card" />
          <Skeleton variant="card" />
          <Skeleton variant="card" />
          <Skeleton variant="card" />
        </section>
      ) : error || !data ? (
        <ErrorState
          compact
          title="Unable to load fuel cost analysis data"
          message={error ?? 'Failed to fetch fleet financial cost metrics.'}
          onRetry={refetch}
        />
      ) : (
        <>
          <section
            aria-label="Financial KPI summary"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            {/* Card 1: Total Fuel Cost */}
            <div className="flex flex-col justify-between rounded-card border border-line/80 bg-white p-5 shadow-card transition-shadow duration-200 hover:shadow-card-hover">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  Total Fuel Cost
                </p>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-ocean-strong">
                  <Banknote className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-ink">
                {formatEgp(kpis.totalFuelCostEgp)}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                <span className="font-semibold text-ink">
                  {formatNumber(kpis.totalLiters, 0)} Ltr
                </span>
                <span>·</span>
                <span>Avg EGP {data.fuelUnitPriceEgp.toFixed(2)}/L</span>
              </div>
            </div>

            {/* Card 2: Cost per Kilometer (EGP/km) */}
            <div className="flex flex-col justify-between rounded-card border border-line/80 bg-white p-5 shadow-card transition-shadow duration-200 hover:shadow-card-hover">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  Cost per Kilometer
                </p>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E6F4F5] text-turquoise-deep">
                  <Gauge className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-ink">
                EGP {kpis.costPerKmEgp.toFixed(2)}
                <span className="ml-1 text-sm font-semibold text-ink-muted">/km</span>
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold',
                    isAboveTargetCostPerKm
                      ? 'bg-warning-light text-warning-dark'
                      : 'bg-success-light text-success-dark'
                  )}
                >
                  {isAboveTargetCostPerKm ? (
                    <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {isAboveTargetCostPerKm ? 'Above' : 'Within'} target
                </span>
                <span className="text-xs text-ink-muted">
                  Target: EGP {targetCostPerKm.toFixed(2)}/km
                </span>
              </div>
            </div>

            {/* Card 3: Estimated Fuel Leak Loss (EGP) */}
            <div className="flex flex-col justify-between rounded-card border border-line/80 bg-white p-5 shadow-card transition-shadow duration-200 hover:shadow-card-hover">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  Estimated Fuel Leak Loss
                </p>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-danger-light text-danger-dark">
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-danger-dark">
                {formatEgp(kpis.totalLeakLossEgp)}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                <Badge variant={kpis.vehiclesWithLeaks > 0 ? 'danger' : 'success'} size="sm">
                  {formatNumber(kpis.totalLeakedLiters, 1)} Ltr lost
                </Badge>
                <span>
                  {kpis.vehiclesWithLeaks}{' '}
                  {kpis.vehiclesWithLeaks === 1 ? 'vehicle' : 'vehicles'} impacted
                </span>
              </div>
            </div>

            {/* Card 4: Cost per Operating Hour (EGP/hr) */}
            <div className="flex flex-col justify-between rounded-card border border-line/80 bg-white p-5 shadow-card transition-shadow duration-200 hover:shadow-card-hover">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  Cost per Operating Hour
                </p>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ECEFFA] text-royal">
                  <Timer className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-ink">
                EGP {kpis.costPerOperatingHourEgp.toFixed(2)}
                <span className="ml-1 text-sm font-semibold text-ink-muted">/hr</span>
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold',
                    isAboveTargetCostPerHour
                      ? 'bg-warning-light text-warning-dark'
                      : 'bg-success-light text-success-dark'
                  )}
                >
                  {isAboveTargetCostPerHour ? (
                    <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {isAboveTargetCostPerHour ? 'Above' : 'Within'} target
                </span>
                <span className="text-xs text-ink-muted">
                  {formatNumber(kpis.totalOperatingHours, 0)} hrs total
                </span>
              </div>
            </div>
          </section>

          {/* 2. Four Cost Analysis Trend Figures */}
          <section
            aria-label="Total fuel cost, cost per kilometer, estimated fuel leak loss, and cost per operating hour figures"
            className="grid grid-cols-1 gap-6 lg:grid-cols-2"
          >
            <AreaChart
              title="Total Fuel Cost"
              subtitle={scopeSubtitle}
              data={costTrendSeries.totalFuelCost}
              color="#2A7EBD"
              valueType="egp"
              showTimeframeToggle={false}
            />
            <AreaChart
              title="Cost per Kilometer"
              subtitle={scopeSubtitle}
              data={costTrendSeries.costPerKm}
              color="#48B0B8"
              valueType="egpPerKm"
              showTimeframeToggle={false}
            />
            <AreaChart
              title="Estimated Fuel Leak Loss"
              subtitle={scopeSubtitle}
              data={costTrendSeries.leakLoss}
              color="#C2413A"
              valueType="egp"
              showTimeframeToggle={false}
            />
            <AreaChart
              title="Cost per Operating Hour"
              subtitle={scopeSubtitle}
              data={costTrendSeries.costPerOperatingHour}
              color="#283A88"
              valueType="egpPerHr"
              showTimeframeToggle={false}
            />
          </section>

          {/* 3. Cost Efficiency Table */}
          <Card noPadding>
            <Card.Header>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="text-base font-semibold leading-snug text-ink">
                    Vehicle Cost Efficiency Breakdown
                  </h3>
                  <Badge variant="success" size="md" icon={<PiggyBank className="h-3.5 w-3.5" />}>
                    Potential Savings: {formatEgp(kpis.totalPotentialSavingsEgp)}
                  </Badge>
                </div>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Total fuel cost, cost per kilometer (target EGP {targetCostPerKm.toFixed(2)}/km),
                  cost per operating hour (target EGP {targetCostPerHour.toFixed(2)}/hr), idle fuel
                  waste ({formatEgp(kpis.totalIdleWasteEgp)} total), and recoverable savings per
                  vehicle.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-3">
                <Input
                  aria-label="Search vehicles in cost efficiency table"
                  placeholder="Search vehicle or group..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  leftIcon={<Search className="h-4 w-4" />}
                  wrapperClassName="w-full sm:w-56"
                />
              </div>
            </Card.Header>
            <Card.Body noPadding>
              <DataTable
                columns={columns}
                data={paginatedRows}
                rowKey={(row) => row.vehicleNo}
                caption="Vehicle fuel cost efficiency breakdown in EGP"
                emptyMessage="No vehicles match your current fuel cost analysis filters."
              />
            </Card.Body>
            {tableRows.length > 0 ? (
              <Card.Footer className="bg-offwhite/60">
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={tableRows.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={setCurrentPage}
                  className="w-full"
                />
              </Card.Footer>
            ) : null}
          </Card>
        </>
      )}
    </div>
  );
}

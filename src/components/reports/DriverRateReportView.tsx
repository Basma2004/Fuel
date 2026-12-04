'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Banknote,
  Check,
  Download,
  FileJson,
  Gauge,
  RotateCcw,
  Search,
  TrendingDown,
  Trophy,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartCard } from '@/components/charts';
import { useTranslation } from '@/components/providers/LanguageProvider';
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
  type DataTableColumn,
} from '@/components/ui';
import { useExport, type ExportColumn } from '@/hooks/useExport';
import { useSimulatedFetch } from '@/hooks/useSimulatedFetch';
import { translateFleetGroup } from '@/lib/i18n';
import { cn, formatEgp, formatNumber } from '@/lib/utils';
import { api } from '@/services/api';
import type { DriverRateRow } from '@/types';

const PAGE_SIZE = 15;

interface RankedDriverRow extends DriverRateRow {
  rank: number;
  shortName: string;
}

function getShortDriverName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) return fullName;
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
}

function getEfficiencyBarColor(rank: number, total: number): string {
  if (rank <= 3) return '#1E6A4C'; // Top performers (green)
  if (total > 3 && rank > total - 3) return '#C2413A'; // Lowest efficiency (red)
  return '#2A7EBD'; // Mid-tier (ocean blue)
}

interface DriverChartTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload?: RankedDriverRow;
  }>;
}

function EfficiencyChartTooltip({ active, payload }: DriverChartTooltipProps) {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-xl border border-line bg-white px-3.5 py-2.5 shadow-panel">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-bold text-ink">
          #{row.rank} · {row.driverName}
        </p>
        <span className="font-mono text-[11px] text-ink-muted">{row.vehicleNo}</span>
      </div>
      <div className="mt-1.5 space-y-1 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="text-ink-muted">Fuel Efficiency</span>
          <span className="font-bold text-success-dark">
            {row.efficiencyKmPerL.toFixed(2)} km/L
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-ink-muted">Distance Traveled</span>
          <span className="font-semibold text-ink">
            {formatNumber(row.totalDistanceKm, 0)} km
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-ink-muted">Fuel Consumed</span>
          <span className="font-semibold text-ink">
            {formatNumber(row.totalFuelConsumedLiters, 1)} Ltr
          </span>
        </div>
      </div>
    </div>
  );
}

function DistanceFuelTooltip({ active, payload }: DriverChartTooltipProps) {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-xl border border-line bg-white px-3.5 py-2.5 shadow-panel">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-bold text-ink">
          #{row.rank} · {row.driverName}
        </p>
        <span className="font-mono text-[11px] text-ink-muted">{row.vehicleNo}</span>
      </div>
      <div className="mt-1.5 space-y-1 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-ink-muted">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-ocean" aria-hidden="true" />
            Distance Traveled
          </span>
          <span className="font-semibold text-ink">
            {formatNumber(row.totalDistanceKm, 0)} km
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-ink-muted">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-warn" aria-hidden="true" />
            Fuel Consumed
          </span>
          <span className="font-semibold text-ink">
            {formatNumber(row.totalFuelConsumedLiters, 1)} Ltr
          </span>
        </div>
        <div className="mt-1 flex items-center justify-between gap-4 border-t border-line/70 pt-1">
          <span className="text-ink-muted">Efficiency Rate</span>
          <span className="font-bold text-success-dark">
            {row.efficiencyKmPerL.toFixed(2)} km/L
          </span>
        </div>
      </div>
    </div>
  );
}

function FuelSpendTooltip({ active, payload }: DriverChartTooltipProps) {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) return null;
  const row = payload[0].payload;
  const costPerKm = row.totalDistanceKm > 0 ? row.totalFuelCostEgp / row.totalDistanceKm : 0;
  return (
    <div className="rounded-xl border border-line bg-white px-3.5 py-2.5 shadow-panel">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-bold text-ink">
          #{row.rank} · {row.driverName}
        </p>
        <span className="font-mono text-[11px] text-ink-muted">{row.vehicleNo}</span>
      </div>
      <div className="mt-1.5 space-y-1 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="text-ink-muted">Total Fuel Cost</span>
          <span className="font-bold text-ink">{formatEgp(row.totalFuelCostEgp)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-ink-muted">Cost per km</span>
          <span className="font-semibold text-ocean-strong">EGP {costPerKm.toFixed(2)}/km</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-ink-muted">Efficiency Rate</span>
          <span className="font-semibold text-success-dark">
            {row.efficiencyKmPerL.toFixed(2)} km/L
          </span>
        </div>
      </div>
    </div>
  );
}

const EXPORT_COLUMNS: ExportColumn<RankedDriverRow>[] = [
  { key: 'rank', header: 'Rank' },
  { key: 'driverName', header: 'Driver Name' },
  { key: 'driverId', header: 'Driver ID' },
  { key: 'vehicleNo', header: 'Vehicle No.' },
  { key: 'fleetGroup', header: 'Fleet Group' },
  { key: 'totalDistanceKm', header: 'Total Distance Traveled (km)' },
  {
    key: 'totalFuelConsumedLiters',
    header: 'Total Fuel Consumed (Liters)',
    format: (val) => Number(val).toFixed(1),
  },
  {
    key: 'efficiencyKmPerL',
    header: 'Fuel Efficiency Rate (km/L)',
    format: (val) => Number(val).toFixed(2),
  },
  { key: 'totalFuelCostEgp', header: 'Total Fuel Cost (EGP)' },
];

export function DriverRateReportView() {
  const { lang } = useTranslation();
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const { data, loading, error, refetch } = useSimulatedFetch(
    () => api.getDriverRateReport(),
    []
  );

  const groupOptions = useMemo(
    () => [
      { value: 'all', label: 'All Vehicle Groups' },
      { value: 'Heavy Vehicles', label: translateFleetGroup('Heavy Vehicles', lang) },
      { value: 'Light Vehicles', label: translateFleetGroup('Light Vehicles', lang) },
      { value: 'Group A', label: translateFleetGroup('Group A', lang) },
      { value: 'Group B', label: translateFleetGroup('Group B', lang) },
    ],
    [lang]
  );

  // Rank drivers from most fuel-efficient (highest km/L, then longest distance) to least efficient
  const rankedDrivers = useMemo<RankedDriverRow[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = (data ?? []).filter((row) => {
      if (selectedGroup !== 'all' && row.fleetGroup !== selectedGroup) return false;
      if (q) {
        const matches =
          row.driverName.toLowerCase().includes(q) ||
          row.driverId.toLowerCase().includes(q) ||
          row.vehicleNo.toLowerCase().includes(q) ||
          row.fleetGroup.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      const rateA =
        a.totalFuelConsumedLiters > 0 ? a.totalDistanceKm / a.totalFuelConsumedLiters : a.efficiencyKmPerL;
      const rateB =
        b.totalFuelConsumedLiters > 0 ? b.totalDistanceKm / b.totalFuelConsumedLiters : b.efficiencyKmPerL;
      if (rateB !== rateA) return rateB - rateA;
      return b.totalDistanceKm - a.totalDistanceKm;
    });

    return sorted.map((row, idx) => ({
      ...row,
      efficiencyKmPerL:
        row.totalFuelConsumedLiters > 0
          ? Number((row.totalDistanceKm / row.totalFuelConsumedLiters).toFixed(2))
          : row.efficiencyKmPerL,
      rank: idx + 1,
      shortName: getShortDriverName(row.driverName),
    }));
  }, [data, selectedGroup, searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedGroup, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(rankedDrivers.length / PAGE_SIZE));
  const paginatedRows = useMemo(() => {
    const startIdx = (currentPage - 1) * PAGE_SIZE;
    return rankedDrivers.slice(startIdx, startIdx + PAGE_SIZE);
  }, [rankedDrivers, currentPage]);

  const kpis = useMemo(() => {
    if (rankedDrivers.length === 0) {
      return {
        bestDriver: null as RankedDriverRow | null,
        worstDriver: null as RankedDriverRow | null,
        fleetAvgEfficiency: 0,
        totalDistanceKm: 0,
        totalFuelLiters: 0,
      };
    }

    const bestDriver = rankedDrivers[0];
    const worstDriver = rankedDrivers[rankedDrivers.length - 1];
    const totalDistanceKm = rankedDrivers.reduce((sum, r) => sum + r.totalDistanceKm, 0);
    const totalFuelLiters = rankedDrivers.reduce((sum, r) => sum + r.totalFuelConsumedLiters, 0);
    const fleetAvgEfficiency = totalFuelLiters > 0 ? totalDistanceKm / totalFuelLiters : 0;

    return {
      bestDriver,
      worstDriver,
      fleetAvgEfficiency,
      totalDistanceKm,
      totalFuelLiters,
    };
  }, [rankedDrivers]);

  const { exportCSV, exportJSON, exporting, exportedFormat } = useExport(
    rankedDrivers,
    'driver-rate-report.csv',
    EXPORT_COLUMNS
  );

  const hasActiveFilters = selectedGroup !== 'all' || searchQuery.trim() !== '';

  const handleResetFilters = () => {
    setSelectedGroup('all');
    setSearchQuery('');
  };

  const columns = useMemo<DataTableColumn<RankedDriverRow>[]>(
    () => [
      {
        key: 'rank',
        header: 'Rank',
        width: '84px',
        align: 'center',
        sortable: true,
        render: (val) => {
          const rankNum = Number(val);
          const total = rankedDrivers.length;
          if (rankNum === 1) {
            return (
              <Badge variant="success" size="sm" icon={<Trophy className="h-3 w-3" />}>
                #1
              </Badge>
            );
          }
          if (rankNum <= 3) {
            return (
              <Badge variant="info" size="sm" icon={<Award className="h-3 w-3" />}>
                #{rankNum}
              </Badge>
            );
          }
          if (total > 3 && rankNum === total) {
            return (
              <Badge variant="danger" size="sm">
                #{rankNum}
              </Badge>
            );
          }
          return (
            <span className="font-mono text-xs font-semibold text-ink-muted">#{rankNum}</span>
          );
        },
      },
      {
        key: 'driverName',
        header: 'Driver Name',
        sortable: true,
        render: (val, row) => (
          <div>
            <p className="text-xs font-semibold text-ink">{String(val)}</p>
            <div className="mt-0.5 flex items-center gap-2">
              <span className="font-mono text-[11px] text-ink-muted">{row.vehicleNo}</span>
              <Badge variant="neutral" size="sm">
                {translateFleetGroup(row.fleetGroup, lang)}
              </Badge>
            </div>
          </div>
        ),
      },
      {
        key: 'totalDistanceKm',
        header: 'Total Distance Traveled (km)',
        align: 'right',
        sortable: true,
        render: (val) => (
          <span className="font-medium text-ink">{formatNumber(Number(val), 0)} km</span>
        ),
      },
      {
        key: 'totalFuelConsumedLiters',
        header: 'Total Fuel Consumed (Liters)',
        align: 'right',
        sortable: true,
        render: (val) => (
          <span className="font-medium text-ink">{formatNumber(Number(val), 1)} Ltr</span>
        ),
      },
      {
        key: 'efficiencyKmPerL',
        header: 'Fuel Efficiency Rate (km/L)',
        align: 'right',
        sortable: true,
        render: (val, row) => {
          const rate = Number(val);
          const isTop = row.rank <= 3;
          const isBottom = rankedDrivers.length > 3 && row.rank > rankedDrivers.length - 3;
          return (
            <span
              className={cn(
                'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold',
                isTop
                  ? 'bg-success-light text-success-dark'
                  : isBottom
                    ? 'bg-danger-light text-danger-dark'
                    : 'bg-primary-50 text-ocean-strong'
              )}
            >
              {rate.toFixed(2)} km/L
            </span>
          );
        },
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
    ],
    [lang, rankedDrivers.length]
  );

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div>
        <h2 className="text-xl font-bold text-ink">Driver Rate Report</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Driver fuel efficiency rankings from most fuel-efficient (longest distance per liter) to
          least efficient, with distance, consumption, and EGP fuel cost comparisons.
        </p>
      </div>

      {loading ? (
        <section
          aria-label="Driver rate summary KPIs"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <Skeleton variant="card" />
          <Skeleton variant="card" />
          <Skeleton variant="card" />
          <Skeleton variant="card" />
        </section>
      ) : error ? (
        <ErrorState
          compact
          title="Unable to load driver rate report"
          message={error}
          onRetry={refetch}
        />
      ) : (
        <>
          {/* ================= Section 1: KPI Summary Cards ================= */}
          <section
            aria-label="Driver rate summary KPIs"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            {/* Card 1: Top-Performing Driver */}
            <div className="flex flex-col justify-between rounded-card border border-line/80 bg-white p-5 shadow-card transition-shadow duration-200 hover:shadow-card-hover">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  Top-Performing Driver
                </p>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-success-light text-success-dark">
                  <Trophy className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 truncate text-xl font-bold tracking-tight text-ink">
                {kpis.bestDriver ? kpis.bestDriver.driverName : '—'}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                {kpis.bestDriver ? (
                  <>
                    <Badge variant="success" size="sm">
                      {kpis.bestDriver.efficiencyKmPerL.toFixed(2)} km/L
                    </Badge>
                    <span className="font-mono text-ink-muted">
                      {kpis.bestDriver.vehicleNo}
                    </span>
                  </>
                ) : (
                  <span className="text-ink-muted">No matching drivers</span>
                )}
              </div>
            </div>

            {/* Card 2: Fuel Cost for Best Driver (EGP) */}
            <div className="flex flex-col justify-between rounded-card border border-line/80 bg-white p-5 shadow-card transition-shadow duration-200 hover:shadow-card-hover">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  Fuel Cost for Best Driver
                </p>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-ocean-strong">
                  <Banknote className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-success-dark">
                {kpis.bestDriver ? formatEgp(kpis.bestDriver.totalFuelCostEgp) : 'EGP 0'}
              </p>
              <p className="mt-2 truncate text-xs text-ink-muted">
                {kpis.bestDriver
                  ? `${kpis.bestDriver.driverName} · ${formatNumber(kpis.bestDriver.totalDistanceKm, 0)} km`
                  : 'Top efficiency benchmark cost'}
              </p>
            </div>

            {/* Card 3: Fuel Cost for Worst Driver (EGP) */}
            <div className="flex flex-col justify-between rounded-card border border-line/80 bg-white p-5 shadow-card transition-shadow duration-200 hover:shadow-card-hover">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  Fuel Cost for Worst Driver
                </p>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-danger-light text-danger-dark">
                  <TrendingDown className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-danger-dark">
                {kpis.worstDriver ? formatEgp(kpis.worstDriver.totalFuelCostEgp) : 'EGP 0'}
              </p>
              <p className="mt-2 truncate text-xs text-ink-muted">
                {kpis.worstDriver
                  ? `${kpis.worstDriver.driverName} · ${kpis.worstDriver.efficiencyKmPerL.toFixed(2)} km/L`
                  : 'Lowest efficiency driver cost'}
              </p>
            </div>

            {/* Card 4: Fleet Average Fuel Efficiency */}
            <div className="flex flex-col justify-between rounded-card border border-line/80 bg-white p-5 shadow-card transition-shadow duration-200 hover:shadow-card-hover">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  Fleet Average Fuel Efficiency
                </p>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E6F4F5] text-turquoise-deep">
                  <Gauge className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-ink">
                {kpis.fleetAvgEfficiency.toFixed(2)}{' '}
                <span className="text-sm font-semibold text-ink-muted">km/L</span>
              </p>
              <p className="mt-2 text-xs text-ink-muted">
                {formatNumber(kpis.totalDistanceKm, 0)} km /{' '}
                {formatNumber(kpis.totalFuelLiters, 0)} Ltr across {rankedDrivers.length} drivers
              </p>
            </div>
          </section>

          {/* Filter & Export Bar */}
          <section
            aria-label="Driver rate report filters and export actions"
            className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line/80 bg-white p-4 shadow-card"
          >
            <div className="flex flex-wrap items-center gap-3">
              <Select
                aria-label="Filter by vehicle group"
                value={selectedGroup}
                onChange={(e) => setSelectedGroup(e.target.value)}
                options={groupOptions}
                wrapperClassName="w-full sm:w-48"
              />

              <Input
                aria-label="Search drivers"
                placeholder="Search driver, vehicle, group..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftIcon={<Search className="h-4 w-4" />}
                wrapperClassName="w-full sm:w-60"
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

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="md"
                disabled={rankedDrivers.length === 0 || exporting}
                onClick={exportJSON}
                leftIcon={
                  exportedFormat === 'json' ? (
                    <Check className="h-4 w-4 text-success-dark" />
                  ) : (
                    <FileJson className="h-4 w-4" />
                  )
                }
              >
                {exportedFormat === 'json' ? 'JSON Saved' : 'JSON'}
              </Button>

              <Button
                variant="primary"
                size="md"
                loading={exporting}
                disabled={rankedDrivers.length === 0}
                onClick={exportCSV}
                leftIcon={
                  exportedFormat === 'csv' ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )
                }
              >
                {exportedFormat === 'csv' ? 'Exported CSV' : 'Export Report'}
              </Button>
            </div>
          </section>

          {/* ================= Section 2: Figures / Visual Charts ================= */}
          <section
            aria-label="Driver fuel efficiency, distance versus fuel consumed, and fuel spend charts"
            className="grid grid-cols-1 gap-6 lg:grid-cols-2"
          >
            {/* Chart 1: Driver Fuel Efficiency (km/L) */}
            <ChartCard
              title="Driver Fuel Efficiency Comparison (km/L)"
              subtitle="Ordered from most fuel-efficient (left) to least efficient (right) vs. fleet average"
              ariaLabel="Driver fuel efficiency comparison in km per liter"
            >
              <div dir="ltr" className="w-full">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart
                    data={rankedDrivers}
                    margin={{ top: 12, right: 12, left: 0, bottom: 24 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#DDE3EA" vertical={false} />
                    <XAxis
                      dataKey="shortName"
                      tick={{ fontSize: 10, fill: '#4A5872' }}
                      tickLine={false}
                      axisLine={{ stroke: '#DDE3EA' }}
                      interval={0}
                      angle={-28}
                      textAnchor="end"
                      height={54}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#4A5872' }}
                      tickLine={false}
                      axisLine={false}
                      width={48}
                      tickFormatter={(val: number) => `${val.toFixed(1)}`}
                    />
                    <RechartsTooltip
                      content={<EfficiencyChartTooltip />}
                      cursor={{ fill: '#EEF2F6', opacity: 0.6 }}
                    />
                    {kpis.fleetAvgEfficiency > 0 ? (
                      <ReferenceLine
                        y={Number(kpis.fleetAvgEfficiency.toFixed(2))}
                        stroke="#283A88"
                        strokeDasharray="5 4"
                        strokeWidth={1.75}
                        label={{
                          value: `Avg ${kpis.fleetAvgEfficiency.toFixed(2)}`,
                          position: 'insideTopRight',
                          fill: '#283A88',
                          fontSize: 11,
                          fontWeight: 600,
                        }}
                      />
                    ) : null}
                    <Bar
                      dataKey="efficiencyKmPerL"
                      name="Efficiency (km/L)"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={28}
                    >
                      {rankedDrivers.map((entry) => (
                        <Cell
                          key={entry.driverId}
                          fill={getEfficiencyBarColor(entry.rank, rankedDrivers.length)}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            {/* Chart 2: Fuel Spend per Driver (EGP) */}
            <ChartCard
              title="Fuel Spend per Driver (EGP)"
              subtitle="Total fuel cost in EGP per driver, ordered from highest to lowest efficiency"
              ariaLabel="Fuel spend per driver in EGP"
            >
              <div dir="ltr" className="w-full">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart
                    data={rankedDrivers}
                    margin={{ top: 12, right: 12, left: 4, bottom: 24 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#DDE3EA" vertical={false} />
                    <XAxis
                      dataKey="shortName"
                      tick={{ fontSize: 10, fill: '#4A5872' }}
                      tickLine={false}
                      axisLine={{ stroke: '#DDE3EA' }}
                      interval={0}
                      angle={-28}
                      textAnchor="end"
                      height={54}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#4A5872' }}
                      tickLine={false}
                      axisLine={false}
                      width={68}
                      tickFormatter={(val: number) =>
                        val >= 1000 ? `EGP ${(val / 1000).toFixed(0)}k` : `EGP ${val}`
                      }
                    />
                    <RechartsTooltip
                      content={<FuelSpendTooltip />}
                      cursor={{ fill: '#EEF2F6', opacity: 0.6 }}
                    />
                    <Bar
                      dataKey="totalFuelCostEgp"
                      name="Fuel Spend (EGP)"
                      fill="#283A88"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={28}
                    >
                      {rankedDrivers.map((entry) => (
                        <Cell
                          key={entry.driverId}
                          fill={
                            entry.rank === 1
                              ? '#1E6A4C'
                              : entry.rank === rankedDrivers.length && rankedDrivers.length > 1
                                ? '#C2413A'
                                : '#283A88'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            {/* Chart 3: Distance Traveled vs. Fuel Consumed */}
            <ChartCard
              title="Distance Traveled vs. Fuel Consumed"
              subtitle="Comparison of total distance covered (km) against fuel consumed (Liters) per driver"
              className="lg:col-span-2"
              ariaLabel="Distance traveled versus fuel consumed per driver"
            >
              <div dir="ltr" className="w-full">
                <ResponsiveContainer width="100%" height={300}>
                  <ComposedChart
                    data={rankedDrivers}
                    margin={{ top: 10, right: 12, left: 4, bottom: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#DDE3EA" vertical={false} />
                    <XAxis
                      dataKey="shortName"
                      tick={{ fontSize: 11, fill: '#4A5872' }}
                      tickLine={false}
                      axisLine={{ stroke: '#DDE3EA' }}
                      interval={0}
                      angle={-20}
                      textAnchor="end"
                      height={48}
                    />
                    <YAxis
                      yAxisId="left"
                      tick={{ fontSize: 11, fill: '#4A5872' }}
                      tickLine={false}
                      axisLine={false}
                      width={60}
                      tickFormatter={(val: number) =>
                        val >= 1000 ? `${(val / 1000).toFixed(1)}k km` : `${val} km`
                      }
                    />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      tick={{ fontSize: 11, fill: '#4A5872' }}
                      tickLine={false}
                      axisLine={false}
                      width={58}
                      tickFormatter={(val: number) => `${val} L`}
                    />
                    <RechartsTooltip
                      content={<DistanceFuelTooltip />}
                      cursor={{ fill: '#EEF2F6', opacity: 0.6 }}
                    />
                    <Legend
                      wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                      iconType="circle"
                      iconSize={8}
                    />
                    <Bar
                      yAxisId="left"
                      dataKey="totalDistanceKm"
                      name="Distance Traveled (km)"
                      fill="#2A7EBD"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={28}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="totalFuelConsumedLiters"
                      name="Fuel Consumed (Liters)"
                      stroke="#C98A1B"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: '#C98A1B', strokeWidth: 1.5, stroke: '#FFFFFF' }}
                      activeDot={{ r: 5.5, fill: '#C98A1B', strokeWidth: 2, stroke: '#FFFFFF' }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </section>

          {/* ================= Section 3: Driver Ranking Table ================= */}
          <Card
            title="Driver Efficiency Ranking"
            subtitle={`Showing ${rankedDrivers.length} ${rankedDrivers.length === 1 ? 'driver' : 'drivers'} ordered from most fuel-efficient (Rank #1) to least efficient.`}
            noPadding
          >
            <DataTable
              columns={columns}
              data={paginatedRows}
              rowKey={(row) => row.driverId}
              rowClassName={(row) =>
                row.rank === 1
                  ? 'bg-success-light/30 hover:bg-success-light/45'
                  : rankedDrivers.length > 3 && row.rank === rankedDrivers.length
                    ? 'bg-danger-light/20 hover:bg-danger-light/35'
                    : ''
              }
              caption="Driver fuel efficiency ranking table in EGP"
              emptyMessage="No drivers match your current filters."
            />
            {rankedDrivers.length > PAGE_SIZE ? (
              <Card.Footer className="bg-offwhite/60">
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={rankedDrivers.length}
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

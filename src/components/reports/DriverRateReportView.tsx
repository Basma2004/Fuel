'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { differenceInMinutes, isValid, parseISO } from 'date-fns';
import {
  Award,
  Banknote,
  CalendarClock,
  Check,
  Download,
  FileJson,
  Fuel,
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
  DateTimePeriodPicker,
  ErrorState,
  Input,
  Pagination,
  Select,
  Skeleton,
  formatDateTimePeriod,
  getDefaultTodayPeriod,
  type DataTableColumn,
} from '@/components/ui';
import { useExport, type ExportColumn } from '@/hooks/useExport';
import { useSimulatedFetch } from '@/hooks/useSimulatedFetch';
import { translateFleetGroup } from '@/lib/i18n';
import { cn, formatEgp, formatNumber } from '@/lib/utils';
import { api } from '@/services/api';
import type { DriverRateRow } from '@/types';

const PAGE_SIZE = 15;
const DEFAULT_VEHICLE_GROUP = 'all';

interface RankedDriverRow extends DriverRateRow {
  rank: number;
  costPerKmEgp: number;
  shortName: string;
}

function getShortDriverName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) return fullName;
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
}

function getPeriodScale(start: string, end: string): number {
  if (!start || !end) return 1;
  const s = parseISO(start);
  const e = parseISO(end);
  if (!isValid(s) || !isValid(e) || e <= s) return 1;
  const hours = differenceInMinutes(e, s) / 60;
  const days = Math.max(0.25, hours / 24);
  return Math.max(0.05, Math.min(3, days / 30));
}

function getEfficiencyBarColor(rank: number, total: number): string {
  if (rank === 1) return '#1E6A4C';
  if (total > 1 && rank === total) return '#C2413A';
  if (rank <= 3 && total > 4) return '#2F8F6B';
  return '#2A7EBD';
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
      <p className="mt-0.5 text-[11px] text-ink-muted">{row.fleetGroup}</p>
      <div className="mt-1.5 space-y-1 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="text-ink-muted">Fuel Consumption</span>
          <span className="font-bold text-success-dark">
            {row.efficiencyKmPerL.toFixed(2)} km/L
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-ink-muted">Cost per Kilometer</span>
          <span className="font-semibold text-ocean-strong">
            EGP {row.costPerKmEgp.toFixed(2)}/km
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-ink-muted">Distance Traveled</span>
          <span className="font-semibold text-ink">
            {formatNumber(row.totalDistanceKm, 0)} km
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
      <p className="mt-0.5 text-[11px] text-ink-muted">{row.fleetGroup}</p>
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
  return (
    <div className="rounded-xl border border-line bg-white px-3.5 py-2.5 shadow-panel">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-bold text-ink">
          #{row.rank} · {row.driverName}
        </p>
        <span className="font-mono text-[11px] text-ink-muted">{row.vehicleNo}</span>
      </div>
      <p className="mt-0.5 text-[11px] text-ink-muted">{row.fleetGroup}</p>
      <div className="mt-1.5 space-y-1 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="text-ink-muted">Fuel Consumption Cost</span>
          <span className="font-bold text-ink">{formatEgp(row.totalFuelCostEgp)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-ink-muted">Cost per Kilometer</span>
          <span className="font-semibold text-ocean-strong">
            EGP {row.costPerKmEgp.toFixed(2)}/km
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-ink-muted">Fuel Consumption</span>
          <span className="font-semibold text-success-dark">
            {row.efficiencyKmPerL.toFixed(2)} km/L
          </span>
        </div>
      </div>
    </div>
  );
}

interface DriverHighlightBigCardProps {
  variant: 'best' | 'worst';
  cardTitle: string;
  driver: RankedDriverRow;
  groupLabel: string;
}

function DriverHighlightBigCard({
  variant,
  cardTitle,
  driver,
  groupLabel,
}: DriverHighlightBigCardProps) {
  const isBest = variant === 'best';

  return (
    <article
      aria-label={`${cardTitle} - ${groupLabel}`}
      className={cn(
        'flex flex-col overflow-hidden rounded-card border border-line/80 border-t-4 bg-white shadow-card transition-shadow duration-200 hover:shadow-card-hover',
        isBest ? 'border-t-success-dark' : 'border-t-danger'
      )}
    >
      {/* Colored Header */}
      <div
        className={cn(
          'flex flex-wrap items-center justify-between gap-2 border-b border-line/70 px-5 py-3',
          isBest ? 'bg-success-light/65' : 'bg-danger-light/65'
        )}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white shadow-sm',
              isBest ? 'bg-success-dark' : 'bg-danger'
            )}
          >
            {isBest ? <Trophy className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-ink">{cardTitle}</h3>
            <p className="truncate text-[11px] font-medium text-ink-muted">{groupLabel}</p>
          </div>
        </div>

        <Badge variant={isBest ? 'success' : 'danger'} size="sm">
          {isBest ? `Rank #${driver.rank} Best` : `Rank #${driver.rank} Lowest`}
        </Badge>
      </div>

      {/* Driver Identity Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/60 bg-offwhite/40 px-5 py-3.5">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            {isBest ? 'Top-Performing Driver' : 'Worst-Performing Driver'}
          </p>
          <p className="mt-0.5 truncate text-xl font-bold tracking-tight text-ink">
            {driver.driverName}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-lg border border-line bg-white px-2.5 py-1 font-mono text-xs font-semibold text-ink">
            {driver.vehicleNo}
          </span>
          <span className="text-xs font-medium text-ink-muted">
            {formatNumber(driver.totalDistanceKm, 0)} km
          </span>
        </div>
      </div>

      {/* Three Key Metrics Grid */}
      <div className="grid flex-1 grid-cols-1 divide-y divide-line/70 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {/* Metric 1: Fuel Consumption (km/L) */}
        <div className="flex flex-col justify-between p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              Fuel Consumption
            </p>
            <span
              aria-hidden="true"
              className={cn(
                'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg',
                isBest
                  ? 'bg-success-light text-success-dark'
                  : 'bg-danger-light text-danger-dark'
              )}
            >
              <Fuel className="h-3.5 w-3.5" />
            </span>
          </div>
          <p
            className={cn(
              'mt-2 text-lg font-bold tracking-tight',
              isBest ? 'text-success-dark' : 'text-danger-dark'
            )}
          >
            {driver.efficiencyKmPerL.toFixed(2)}{' '}
            <span className="text-xs font-semibold text-ink-muted">km/L</span>
          </p>
          <p className="mt-1 text-[11px] text-ink-muted">
            {formatNumber(driver.totalFuelConsumedLiters, 1)} Ltr used
          </p>
        </div>

        {/* Metric 2: Fuel Consumption Cost (EGP) */}
        <div className="flex flex-col justify-between p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              Fuel Consumption Cost
            </p>
            <span
              aria-hidden="true"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-ocean-strong"
            >
              <Banknote className="h-3.5 w-3.5" />
            </span>
          </div>
          <p className="mt-2 text-lg font-bold tracking-tight text-ink">
            {formatEgp(driver.totalFuelCostEgp)}
          </p>
          <p className="mt-1 text-[11px] text-ink-muted">Total EGP fuel spend</p>
        </div>

        {/* Metric 3: Cost per Kilometer (EGP/km) */}
        <div className="flex flex-col justify-between p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              Cost per Kilometer
            </p>
            <span
              aria-hidden="true"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#E6F4F5] text-turquoise-deep"
            >
              <Gauge className="h-3.5 w-3.5" />
            </span>
          </div>
          <p
            className={cn(
              'mt-2 text-lg font-bold tracking-tight',
              isBest ? 'text-success-dark' : 'text-danger-dark'
            )}
          >
            EGP {driver.costPerKmEgp.toFixed(2)}
            <span className="text-xs font-semibold text-ink-muted">/km</span>
          </p>
          <p className="mt-1 text-[11px] text-ink-muted">Fuel cost per km driven</p>
        </div>
      </div>
    </article>
  );
}

const EXPORT_COLUMNS: ExportColumn<RankedDriverRow>[] = [
  { key: 'rank', header: 'Rank' },
  { key: 'driverName', header: 'Driver Name' },
  { key: 'driverId', header: 'Driver ID' },
  { key: 'vehicleNo', header: 'Vehicle No.' },
  { key: 'fleetGroup', header: 'Vehicle Group' },
  { key: 'totalDistanceKm', header: 'Total Distance Traveled (km)' },
  {
    key: 'totalFuelConsumedLiters',
    header: 'Total Fuel Consumed (Liters)',
    format: (val) => Number(val).toFixed(1),
  },
  {
    key: 'efficiencyKmPerL',
    header: 'Fuel Consumption (km/L)',
    format: (val) => Number(val).toFixed(2),
  },
  { key: 'totalFuelCostEgp', header: 'Fuel Consumption Cost (EGP)' },
  {
    key: 'costPerKmEgp',
    header: 'Cost per Kilometer (EGP/km)',
    format: (val) => Number(val).toFixed(2),
  },
];

export function DriverRateReportView() {
  const { lang } = useTranslation();
  const [startDateTime, setStartDateTime] = useState<string>('');
  const [endDateTime, setEndDateTime] = useState<string>('');
  const [selectedGroup, setSelectedGroup] = useState(DEFAULT_VEHICLE_GROUP);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const { start, end } = getDefaultTodayPeriod();
    setStartDateTime(start);
    setEndDateTime(end);
  }, []);

  const { data, loading, error, refetch } = useSimulatedFetch(
    () => api.getDriverRateReport(),
    [startDateTime, endDateTime]
  );

  const periodDisplayLabel = useMemo(
    () => formatDateTimePeriod(startDateTime, endDateTime),
    [startDateTime, endDateTime]
  );

  const periodScale = useMemo(
    () => getPeriodScale(startDateTime, endDateTime),
    [startDateTime, endDateTime]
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

  const activeGroupLabel = useMemo(() => {
    if (selectedGroup === 'all') return 'All Vehicle Groups';
    return translateFleetGroup(selectedGroup, lang);
  }, [selectedGroup, lang]);

  // Filter by chosen vehicle group + search, scale by selected date & time period, and rank best-to-worst
  const rankedDrivers = useMemo<RankedDriverRow[]>(() => {
    const q = searchQuery.trim().toLowerCase();

    const scaledFiltered = (data ?? [])
      .filter((row) => {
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
      })
      .map((row) => {
        const totalDistanceKm = Math.max(15, Math.round(row.totalDistanceKm * periodScale));
        const totalFuelConsumedLiters = Math.max(
          2.0,
          Number((row.totalFuelConsumedLiters * periodScale).toFixed(1))
        );
        const efficiencyKmPerL = Number((totalDistanceKm / totalFuelConsumedLiters).toFixed(2));
        const totalFuelCostEgp = Math.round(totalFuelConsumedLiters * 15.5);
        const costPerKmEgp =
          totalDistanceKm > 0 ? Number((totalFuelCostEgp / totalDistanceKm).toFixed(2)) : 0;

        return {
          ...row,
          totalDistanceKm,
          totalFuelConsumedLiters,
          efficiencyKmPerL,
          totalFuelCostEgp,
          costPerKmEgp,
          shortName: getShortDriverName(row.driverName),
        };
      });

    const sorted = [...scaledFiltered].sort((a, b) => {
      if (b.efficiencyKmPerL !== a.efficiencyKmPerL) {
        return b.efficiencyKmPerL - a.efficiencyKmPerL;
      }
      return b.totalDistanceKm - a.totalDistanceKm;
    });

    return sorted.map((row, idx) => ({
      ...row,
      rank: idx + 1,
    }));
  }, [data, selectedGroup, searchQuery, periodScale]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedGroup, searchQuery, startDateTime, endDateTime]);

  const totalPages = Math.max(1, Math.ceil(rankedDrivers.length / PAGE_SIZE));
  const paginatedRows = useMemo(() => {
    const startIdx = (currentPage - 1) * PAGE_SIZE;
    return rankedDrivers.slice(startIdx, startIdx + PAGE_SIZE);
  }, [rankedDrivers, currentPage]);

  const summary = useMemo(() => {
    if (rankedDrivers.length === 0) {
      return {
        bestDriver: null as RankedDriverRow | null,
        worstDriver: null as RankedDriverRow | null,
        avgEfficiencyKmPerL: 0,
        avgCostPerKmEgp: 0,
      };
    }

    const totalDist = rankedDrivers.reduce((s, r) => s + r.totalDistanceKm, 0);
    const totalFuel = rankedDrivers.reduce((s, r) => s + r.totalFuelConsumedLiters, 0);
    const totalCost = rankedDrivers.reduce((s, r) => s + r.totalFuelCostEgp, 0);

    return {
      bestDriver: rankedDrivers[0],
      worstDriver: rankedDrivers[rankedDrivers.length - 1],
      avgEfficiencyKmPerL: totalFuel > 0 ? totalDist / totalFuel : 0,
      avgCostPerKmEgp: totalDist > 0 ? totalCost / totalDist : 0,
    };
  }, [rankedDrivers]);

  const exportStamp = startDateTime ? startDateTime.replace(':', '-') : 'period';
  const groupSlug = selectedGroup.toLowerCase().replace(/\s+/g, '-');
  const { exportCSV, exportJSON, exporting, exportedFormat } = useExport(
    rankedDrivers,
    `driver-rate-report-${groupSlug}-${exportStamp}.csv`,
    EXPORT_COLUMNS
  );

  const hasActiveFilters =
    selectedGroup !== DEFAULT_VEHICLE_GROUP || searchQuery.trim() !== '';

  const handleResetFilters = () => {
    setSelectedGroup(DEFAULT_VEHICLE_GROUP);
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
          if (total > 1 && rankNum === total) {
            return (
              <Badge variant="danger" size="sm">
                #{rankNum}
              </Badge>
            );
          }
          return (
            <Badge variant="info" size="sm" icon={<Award className="h-3 w-3" />}>
              #{rankNum}
            </Badge>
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
        header: 'Fuel Consumption (km/L)',
        align: 'right',
        sortable: true,
        render: (val, row) => {
          const rate = Number(val);
          const isBest = row.rank === 1;
          const isWorst = rankedDrivers.length > 1 && row.rank === rankedDrivers.length;
          return (
            <span
              className={cn(
                'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold',
                isBest
                  ? 'bg-success-light text-success-dark'
                  : isWorst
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
        header: 'Fuel Consumption Cost (EGP)',
        align: 'right',
        sortable: true,
        render: (val) => (
          <span className="font-semibold text-ink">{formatEgp(Number(val))}</span>
        ),
      },
      {
        key: 'costPerKmEgp',
        header: 'Cost per Kilometer (EGP/km)',
        align: 'right',
        sortable: true,
        render: (val, row) => {
          const rate = Number(val);
          const isBest = row.rank === 1;
          const isWorst = rankedDrivers.length > 1 && row.rank === rankedDrivers.length;
          return (
            <span
              className={cn(
                'font-semibold',
                isBest
                  ? 'text-success-dark'
                  : isWorst
                    ? 'text-danger-dark'
                    : 'text-ocean-strong'
              )}
            >
              EGP {rate.toFixed(2)}/km
            </span>
          );
        },
      },
    ],
    [lang, rankedDrivers.length]
  );

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-xl font-bold text-ink">Driver Rate Report</h2>
            <Badge variant="info" size="md" icon={<CalendarClock className="h-3.5 w-3.5" />}>
              {periodDisplayLabel}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-ink-muted">
            Select a vehicle group and date/time period to compare top-performing and
            worst-performing drivers by fuel efficiency (km/L), fuel cost, and cost per kilometer.
          </p>
        </div>

        {!loading && !error && rankedDrivers.length > 0 ? (
          <div className="inline-flex items-center gap-2 rounded-xl border border-line/80 bg-white px-3.5 py-2 shadow-card">
            <Gauge className="h-4 w-4 text-ocean-strong" aria-hidden="true" />
            <span className="text-xs font-medium text-ink-muted">{activeGroupLabel} Avg:</span>
            <span className="text-sm font-bold text-ink">
              {summary.avgEfficiencyKmPerL.toFixed(2)} km/L
            </span>
            <span className="text-line">|</span>
            <span className="text-xs font-semibold text-ocean-strong">
              EGP {summary.avgCostPerKmEgp.toFixed(2)}/km
            </span>
          </div>
        ) : null}
      </div>

      {/* Date/Time, Vehicle Group Selector & Export Bar */}
      <section
        aria-label="Driver rate report date, vehicle group filters, and export actions"
        className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line/80 bg-white p-4 shadow-card"
      >
        <div className="flex flex-wrap items-center gap-3">
          <DateTimePeriodPicker
            startDateTime={startDateTime}
            endDateTime={endDateTime}
            onChange={(start, end) => {
              setStartDateTime(start);
              setEndDateTime(end);
            }}
            ariaLabel="Select Driver Rate Report date and time period"
          />

          <Select
            aria-label="Select vehicle group"
            value={selectedGroup}
            onChange={(e) => setSelectedGroup(e.target.value)}
            options={groupOptions}
            wrapperClassName="w-full sm:w-48"
          />

          <Input
            aria-label="Search drivers"
            placeholder="Search driver or vehicle..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
            wrapperClassName="w-full sm:w-56"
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
            disabled={loading || rankedDrivers.length === 0 || exporting}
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
            disabled={loading || rankedDrivers.length === 0}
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

      {loading ? (
        <section
          aria-label="Loading driver rate summary cards"
          className="grid grid-cols-1 gap-4 xl:grid-cols-2"
        >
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
      ) : !summary.bestDriver || !summary.worstDriver ? (
        <Card>
          <p className="py-8 text-center text-sm text-ink-muted">
            No drivers match your current filters.
          </p>
        </Card>
      ) : (
        <>
          {/* ================= Section 1: Two Big Named Cards for Selected Vehicle Group ================= */}
          <section
            aria-label="Best and worst driver efficiency overview cards"
            className="grid grid-cols-1 gap-4 xl:grid-cols-2"
          >
            <DriverHighlightBigCard
              variant="best"
              cardTitle="Best Driver Efficiency Overview"
              driver={summary.bestDriver}
              groupLabel={activeGroupLabel}
            />
            <DriverHighlightBigCard
              variant="worst"
              cardTitle="Worst Driver Efficiency Overview"
              driver={summary.worstDriver}
              groupLabel={activeGroupLabel}
            />
          </section>

          {/* ================= Section 2: Figures / Visual Charts ================= */}
          <section
            aria-label="Driver fuel efficiency, fuel spend, and distance versus fuel consumed charts"
            className="grid grid-cols-1 gap-6 lg:grid-cols-2"
          >
            {/* Chart 1: Driver Fuel Efficiency (km/L) */}
            <ChartCard
              title="Driver Fuel Efficiency Comparison (km/L)"
              subtitle={`${activeGroupLabel} · ${periodDisplayLabel}`}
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
                      angle={-24}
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
                    {summary.avgEfficiencyKmPerL > 0 ? (
                      <ReferenceLine
                        y={Number(summary.avgEfficiencyKmPerL.toFixed(2))}
                        stroke="#283A88"
                        strokeDasharray="5 4"
                        strokeWidth={1.75}
                        label={{
                          value: `Avg ${summary.avgEfficiencyKmPerL.toFixed(2)}`,
                          position: 'insideTopRight',
                          fill: '#283A88',
                          fontSize: 11,
                          fontWeight: 600,
                        }}
                      />
                    ) : null}
                    <Bar
                      dataKey="efficiencyKmPerL"
                      name="Fuel Consumption (km/L)"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={36}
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
              subtitle={`${activeGroupLabel} · ${periodDisplayLabel}`}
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
                      angle={-24}
                      textAnchor="end"
                      height={54}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#4A5872' }}
                      tickLine={false}
                      axisLine={false}
                      width={68}
                      tickFormatter={(val: number) =>
                        val >= 1000 ? `EGP ${(val / 1000).toFixed(1)}k` : `EGP ${val}`
                      }
                    />
                    <RechartsTooltip
                      content={<FuelSpendTooltip />}
                      cursor={{ fill: '#EEF2F6', opacity: 0.6 }}
                    />
                    <Bar
                      dataKey="totalFuelCostEgp"
                      name="Fuel Consumption Cost (EGP)"
                      fill="#283A88"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={36}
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
              subtitle={`${activeGroupLabel} · ${periodDisplayLabel}`}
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
                      maxBarSize={34}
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
          <Card noPadding>
            <Card.Header>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="text-base font-semibold leading-snug text-ink">
                    {activeGroupLabel} — Driver Efficiency Ranking
                  </h3>
                  <Badge variant="info" size="sm">
                    {rankedDrivers.length}{' '}
                    {rankedDrivers.length === 1 ? 'Driver' : 'Drivers'}
                  </Badge>
                  <Badge variant="success" size="sm">
                    Avg {summary.avgEfficiencyKmPerL.toFixed(2)} km/L
                  </Badge>
                  <Badge variant="neutral" size="sm">
                    Avg EGP {summary.avgCostPerKmEgp.toFixed(2)}/km
                  </Badge>
                </div>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Ranked from most fuel-efficient (#1 {summary.bestDriver.driverName}) to least
                  efficient ({summary.worstDriver.driverName}) for {periodDisplayLabel}.
                </p>
              </div>
            </Card.Header>
            <Card.Body noPadding>
              <DataTable
                columns={columns}
                data={paginatedRows}
                rowKey={(row) => row.driverId}
                rowClassName={(row) =>
                  row.rank === 1
                    ? 'bg-success-light/30 hover:bg-success-light/45'
                    : rankedDrivers.length > 1 && row.rank === rankedDrivers.length
                      ? 'bg-danger-light/20 hover:bg-danger-light/35'
                      : ''
                }
                caption={`${activeGroupLabel} driver fuel efficiency ranking in EGP`}
                emptyMessage="No drivers match your current filters."
              />
            </Card.Body>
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

'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { format, isValid, parseISO } from 'date-fns';
import {
  ArrowRight,
  Banknote,
  Check,
  Download,
  Droplets,
  FileJson,
  Fuel,
  Gauge,
  MapPin,
  Receipt,
  RotateCcw,
  Search,
} from 'lucide-react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartCard } from '@/components/charts';
import {
  Badge,
  Button,
  Card,
  DataTable,
  DateRangePicker,
  ErrorState,
  Input,
  Pagination,
  Select,
  Skeleton,
  type DataTableColumn,
} from '@/components/ui';
import { useExport, type ExportColumn } from '@/hooks/useExport';
import { useSimulatedFetch } from '@/hooks/useSimulatedFetch';
import { formatEgp, formatNumber } from '@/lib/utils';
import { api } from '@/services/api';
import type { RefuelEventRow } from '@/types';

const PAGE_SIZE = 10;

const VEHICLE_GROUP_OPTIONS = [
  { value: 'all', label: 'All Vehicle Groups' },
  { value: 'Heavy Vehicles', label: 'Heavy Vehicles' },
  { value: 'Light Vehicles', label: 'Light Vehicles' },
  { value: 'Group A', label: 'Group A' },
  { value: 'Group B', label: 'Group B' },
];

function formatEventTimestamp(iso: string): string {
  try {
    const parsed = parseISO(iso);
    if (!isValid(parsed)) return iso;
    return format(parsed, 'dd MMM yyyy, hh:mm a');
  } catch {
    return iso;
  }
}

function formatShortDate(isoDate: string): string {
  try {
    const parsed = parseISO(isoDate);
    if (!isValid(parsed)) return isoDate;
    return format(parsed, 'MMM d');
  } catch {
    return isoDate;
  }
}

interface RefuelChartTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{
    dataKey?: string;
    value?: number;
    payload?: { events?: number };
  }>;
}

function RefuelChartTooltip({ active, label, payload }: RefuelChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const volume = Number(payload.find((p) => p.dataKey === 'volumeLiters')?.value ?? 0);
  const spend = Number(payload.find((p) => p.dataKey === 'spendEgp')?.value ?? 0);
  const events = payload[0]?.payload?.events ?? 0;

  return (
    <div className="rounded-xl border border-line bg-white px-3.5 py-2.5 shadow-panel">
      <p className="text-xs font-semibold text-ink">
        {label} ({events} {events === 1 ? 'refuel' : 'refuels'})
      </p>
      <div className="mt-1.5 space-y-1">
        <div className="flex items-center justify-between gap-4 text-xs">
          <span className="flex items-center gap-1.5 text-ink-muted">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-ocean" aria-hidden="true" />
            Volume Added
          </span>
          <span className="font-semibold text-ink">{formatNumber(volume, 1)} Ltr</span>
        </div>
        <div className="flex items-center justify-between gap-4 text-xs">
          <span className="flex items-center gap-1.5 text-ink-muted">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-warn" aria-hidden="true" />
            Refuel Spend
          </span>
          <span className="font-semibold text-ink">{formatEgp(spend)}</span>
        </div>
      </div>
    </div>
  );
}

const EXPORT_COLUMNS: ExportColumn<RefuelEventRow>[] = [
  { key: 'id', header: 'Event ID' },
  { key: 'timestamp', header: 'Timestamp' },
  { key: 'vehicleNo', header: 'Vehicle' },
  { key: 'fleetGroup', header: 'Vehicle Group' },
  { key: 'stationName', header: 'Station' },
  { key: 'location', header: 'Location' },
  {
    key: 'volumeAddedLiters',
    header: 'Volume Added (Ltr)',
    format: (val) => Number(val).toFixed(1),
  },
  {
    key: 'unitPriceEgp',
    header: 'Unit Price (EGP/L)',
    format: (val) => Number(val).toFixed(2),
  },
  { key: 'totalCostEgp', header: 'Total Cost (EGP)' },
  {
    key: 'tankBeforePercent',
    header: 'Tank Before (%)',
    format: (val, row) => `${val}% (${row.tankBeforeLiters}L)`,
  },
  {
    key: 'tankAfterPercent',
    header: 'Tank After (%)',
    format: (val, row) => `${val}% (${row.tankAfterLiters}L)`,
  },
  { key: 'receiptRef', header: 'Receipt Ref' },
];

export function RefuelReportView() {
  const [dateRange, setDateRange] = useState({ start: '2025-05-01', end: '2025-05-31' });
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [selectedVehicle, setSelectedVehicle] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const { data, loading, error, refetch } = useSimulatedFetch(() => api.getRefuelReport(), []);

  const vehicleOptions = useMemo(() => {
    const pool =
      selectedGroup === 'all'
        ? (data ?? [])
        : (data ?? []).filter((r) => r.fleetGroup === selectedGroup);
    const names = Array.from(new Set(pool.map((r) => r.vehicleNo))).sort();
    return [
      {
        value: 'all',
        label: selectedGroup === 'all' ? 'All Vehicles' : `All in ${selectedGroup}`,
      },
      ...names.map((v) => ({ value: v, label: v })),
    ];
  }, [data, selectedGroup]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (data ?? []).filter((row) => {
      if (row.date < dateRange.start || row.date > dateRange.end) return false;
      if (selectedGroup !== 'all' && row.fleetGroup !== selectedGroup) return false;
      if (selectedVehicle !== 'all' && row.vehicleNo !== selectedVehicle) return false;
      if (q) {
        const matches =
          row.vehicleNo.toLowerCase().includes(q) ||
          row.fleetGroup.toLowerCase().includes(q) ||
          row.stationName.toLowerCase().includes(q) ||
          row.location.toLowerCase().includes(q) ||
          row.receiptRef.toLowerCase().includes(q) ||
          row.id.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [data, dateRange.start, dateRange.end, selectedGroup, selectedVehicle, searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [dateRange.start, dateRange.end, selectedGroup, selectedVehicle, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const paginatedRows = useMemo(() => {
    const startIdx = (currentPage - 1) * PAGE_SIZE;
    return filteredRows.slice(startIdx, startIdx + PAGE_SIZE);
  }, [filteredRows, currentPage]);

  const kpis = useMemo(() => {
    const totalVolume = filteredRows.reduce((sum, r) => sum + r.volumeAddedLiters, 0);
    const totalCount = filteredRows.length;
    const totalSpendEgp = filteredRows.reduce((sum, r) => sum + r.totalCostEgp, 0);
    const avgVolume = totalCount > 0 ? totalVolume / totalCount : 0;
    const avgUnitPrice = totalVolume > 0 ? totalSpendEgp / totalVolume : 0;

    return {
      totalVolume,
      totalCount,
      totalSpendEgp,
      avgVolume,
      avgUnitPrice,
    };
  }, [filteredRows]);

  const dailyChartData = useMemo(() => {
    const byDate = new Map<
      string,
      { date: string; label: string; volumeLiters: number; spendEgp: number; events: number }
    >();
    for (const row of filteredRows) {
      const existing = byDate.get(row.date) ?? {
        date: row.date,
        label: formatShortDate(row.date),
        volumeLiters: 0,
        spendEgp: 0,
        events: 0,
      };
      existing.volumeLiters += row.volumeAddedLiters;
      existing.spendEgp += row.totalCostEgp;
      existing.events += 1;
      byDate.set(row.date, existing);
    }
    return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
  }, [filteredRows]);

  const { exportCSV, exportJSON, exporting, exportedFormat } = useExport(
    filteredRows,
    `refuel-report-${dateRange.start}_to_${dateRange.end}.csv`,
    EXPORT_COLUMNS
  );

  const handleGroupChange = (group: string) => {
    setSelectedGroup(group);
    setSelectedVehicle('all');
  };

  const handleResetFilters = () => {
    setDateRange({ start: '2025-05-01', end: '2025-05-31' });
    setSelectedGroup('all');
    setSelectedVehicle('all');
    setSearchQuery('');
  };

  const hasActiveFilters =
    dateRange.start !== '2025-05-01' ||
    dateRange.end !== '2025-05-31' ||
    selectedGroup !== 'all' ||
    selectedVehicle !== 'all' ||
    searchQuery.trim() !== '';

  const columns = useMemo<DataTableColumn<RefuelEventRow>[]>(
    () => [
      {
        key: 'timestamp',
        header: 'Timestamp',
        sortable: true,
        render: (val, row) => (
          <div>
            <span className="whitespace-nowrap text-xs font-semibold text-ink">
              {formatEventTimestamp(String(val))}
            </span>
            <p className="font-mono text-[11px] text-ink-muted">{row.id}</p>
          </div>
        ),
      },
      {
        key: 'vehicleNo',
        header: 'Vehicle',
        sortable: true,
        render: (val, row) => (
          <div>
            <span className="font-mono text-xs font-semibold text-ink">{String(val)}</span>
            <div className="mt-0.5">
              <Badge variant="neutral" size="sm">
                {row.fleetGroup}
              </Badge>
            </div>
          </div>
        ),
      },
      {
        key: 'location',
        header: 'Location / Station',
        sortable: true,
        render: (val, row) => (
          <div className="max-w-[230px]">
            <p className="truncate text-xs font-semibold text-ink">{row.stationName}</p>
            <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-ink-muted">
              <MapPin className="h-3 w-3 shrink-0 text-ocean" aria-hidden="true" />
              <span className="truncate">{String(val)}</span>
            </p>
          </div>
        ),
      },
      {
        key: 'volumeAddedLiters',
        header: 'Volume Added',
        align: 'right',
        sortable: true,
        render: (val) => (
          <span className="font-semibold text-ocean-strong">
            +{formatNumber(Number(val), 1)} Ltr
          </span>
        ),
      },
      {
        key: 'totalCostEgp',
        header: 'Cost (EGP)',
        align: 'right',
        sortable: true,
        render: (val, row) => (
          <div className="text-right">
            <span className="font-semibold text-ink">{formatEgp(Number(val))}</span>
            <p className="text-[11px] text-ink-muted">
              EGP {row.unitPriceEgp.toFixed(2)}/L
            </p>
          </div>
        ),
      },
      {
        key: 'tankAfterPercent',
        header: 'Tank Level (Before → After)',
        sortable: true,
        render: (_val, row) => (
          <div className="min-w-[165px]">
            <div className="flex items-center justify-between gap-2 text-[11px] font-medium">
              <span className="text-ink-muted">{row.tankBeforePercent}%</span>
              <ArrowRight className="h-3 w-3 text-slate" aria-hidden="true" />
              <span className="font-semibold text-success-dark">{row.tankAfterPercent}%</span>
              <span className="text-ink-muted">
                ({row.tankBeforeLiters}L → {row.tankAfterLiters}L)
              </span>
            </div>
            <div className="relative mt-1.5 h-2 w-full overflow-hidden rounded-full bg-mist">
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-ocean/35"
                style={{ width: `${Math.min(100, row.tankAfterPercent)}%` }}
              />
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-ocean-strong"
                style={{ width: `${Math.min(100, row.tankBeforePercent)}%` }}
              />
            </div>
          </div>
        ),
      },
      {
        key: 'receiptRef',
        header: 'Receipt',
        render: (val) => (
          <Badge variant="neutral" size="sm" icon={<Receipt className="h-3 w-3" />}>
            <span className="font-mono text-[11px]">{String(val)}</span>
          </Badge>
        ),
      },
    ],
    []
  );

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div>
        <h2 className="text-xl font-bold text-ink">Refuel Report</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Track verified refueling events, station locations, volume added, EGP fuel spend, and
          tank level jumps before vs. after each fill-up.
        </p>
      </div>

      {/* Summary KPI Cards */}
      {loading ? (
        <section
          aria-label="Refuel summary KPIs"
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
          title="Unable to load refuel report"
          message={error}
          onRetry={refetch}
        />
      ) : (
        <>
          <section
            aria-label="Refuel summary KPIs"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <div className="rounded-card border border-line/80 bg-white p-5 shadow-card">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  Total Refueled Volume
                </p>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-ocean-strong">
                  <Fuel className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-ink">
                {formatNumber(kpis.totalVolume, 1)} Ltr
              </p>
              <p className="mt-2 text-xs text-ink-muted">
                Verified fuel added across selected period
              </p>
            </div>

            <div className="rounded-card border border-line/80 bg-white p-5 shadow-card">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  Total Refuel Count
                </p>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ECEFFA] text-royal">
                  <Droplets className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-ink">
                {formatNumber(kpis.totalCount, 0)}{' '}
                <span className="text-sm font-semibold text-ink-muted">Events</span>
              </p>
              <p className="mt-2 text-xs text-ink-muted">
                Logged station fill-ups matching filters
              </p>
            </div>

            <div className="rounded-card border border-line/80 bg-white p-5 shadow-card">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  Total Refuel Spend
                </p>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-success-light text-success-dark">
                  <Banknote className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-ink">
                {formatEgp(kpis.totalSpendEgp)}
              </p>
              <p className="mt-2 text-xs text-ink-muted">
                Avg unit price: EGP {kpis.avgUnitPrice.toFixed(2)}/L
              </p>
            </div>

            <div className="rounded-card border border-line/80 bg-white p-5 shadow-card">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  Avg Volume per Refuel
                </p>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E6F4F5] text-turquoise-deep">
                  <Gauge className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-ink">
                {formatNumber(kpis.avgVolume, 1)} Ltr
              </p>
              <p className="mt-2 text-xs text-ink-muted">
                Mean liters added per refueling stop
              </p>
            </div>
          </section>

          {/* Filters & Export Bar */}
          <section
            aria-label="Refuel report filters and export actions"
            className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line/80 bg-white p-4 shadow-card"
          >
            <div className="flex flex-wrap items-center gap-3">
              <DateRangePicker
                startDate={dateRange.start}
                endDate={dateRange.end}
                onChange={(start, end) => setDateRange({ start, end })}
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

              <Input
                aria-label="Search refuel events"
                placeholder="Search vehicle, station, location..."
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
                disabled={filteredRows.length === 0 || exporting}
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
                disabled={filteredRows.length === 0}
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

          {/* Refuel Volume & Spend Chart */}
          <ChartCard
            title="Refueling Volume & Spend Over Time"
            subtitle="Daily fuel volume added (Liters) compared with total refueling spend (EGP)"
            ariaLabel="Refueling volume and spend over time"
          >
            <ResponsiveContainer width="100%" height={280}>
              <ComposedChart
                data={dailyChartData}
                margin={{ top: 10, right: 12, left: 4, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#DDE3EA" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#4A5872' }}
                  tickLine={false}
                  axisLine={{ stroke: '#DDE3EA' }}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 11, fill: '#4A5872' }}
                  tickLine={false}
                  axisLine={false}
                  width={54}
                  tickFormatter={(val: number) => `${val} L`}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 11, fill: '#4A5872' }}
                  tickLine={false}
                  axisLine={false}
                  width={68}
                  tickFormatter={(val: number) =>
                    val >= 1000 ? `EGP ${(val / 1000).toFixed(1)}k` : `EGP ${val}`
                  }
                />
                <RechartsTooltip
                  content={<RefuelChartTooltip />}
                  cursor={{ fill: '#EEF2F6', opacity: 0.6 }}
                />
                <Legend
                  wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}
                  iconType="circle"
                  iconSize={8}
                />
                <Bar
                  yAxisId="left"
                  dataKey="volumeLiters"
                  name="Volume Added (Ltr)"
                  fill="#2A7EBD"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={30}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="spendEgp"
                  name="Refuel Spend (EGP)"
                  stroke="#C98A1B"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#C98A1B', strokeWidth: 1.5, stroke: '#FFFFFF' }}
                  activeDot={{ r: 5.5, fill: '#C98A1B', strokeWidth: 2, stroke: '#FFFFFF' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </ChartCard>

          {/* Refuel Events Log Table */}
          <Card
            title="Refuel Events Log"
            subtitle={`Showing ${filteredRows.length} verified refueling ${filteredRows.length === 1 ? 'event' : 'events'} with tank levels before and after refueling.`}
            noPadding
          >
            <DataTable
              columns={columns}
              data={paginatedRows}
              rowKey={(row) => row.id}
              caption="Fleet refueling event log"
              emptyMessage="No refueling events match your current filters."
            />
            {filteredRows.length > 0 ? (
              <Card.Footer className="bg-offwhite/60">
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={filteredRows.length}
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

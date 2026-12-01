'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { format, isValid, parseISO } from 'date-fns';
import {
  AlertTriangle,
  Clock,
  Receipt,
  RotateCcw,
  Route,
  Search,
  Truck,
} from 'lucide-react';
import {
  Badge,
  Button,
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
import type { DailyReportRow, MonthlyReportRow } from '@/types';
import { ReportPageLayout } from './ReportPageLayout';
import { ReportSummaryStrip } from './ReportSummaryStrip';

const PAGE_SIZE = 10;

type MonthlyViewMode = 'vehicle' | 'trip';

const MONTH_OPTIONS = [
  { value: 'January 2025', label: 'January 2025' },
  { value: 'February 2025', label: 'February 2025' },
  { value: 'March 2025', label: 'March 2025' },
  { value: 'April 2025', label: 'April 2025' },
  { value: 'May 2025', label: 'May 2025' },
  { value: 'June 2025', label: 'June 2025' },
  { value: 'July 2025', label: 'July 2025' },
  { value: 'August 2025', label: 'August 2025' },
  { value: 'September 2025', label: 'September 2025' },
  { value: 'October 2025', label: 'October 2025' },
  { value: 'November 2025', label: 'November 2025' },
  { value: 'December 2025', label: 'December 2025' },
];

const VEHICLE_GROUP_OPTIONS = [
  { value: 'all', label: 'All Vehicle Groups' },
  { value: 'Heavy Vehicles', label: 'Heavy Vehicles' },
  { value: 'Light Vehicles', label: 'Light Vehicles' },
  { value: 'Group A', label: 'Group A' },
  { value: 'Group B', label: 'Group B' },
];

const MONTH_CODE_MAP: Record<string, string> = {
  'January 2025': '2025-01',
  'February 2025': '2025-02',
  'March 2025': '2025-03',
  'April 2025': '2025-04',
  'May 2025': '2025-05',
  'June 2025': '2025-06',
  'July 2025': '2025-07',
  'August 2025': '2025-08',
  'September 2025': '2025-09',
  'October 2025': '2025-10',
  'November 2025': '2025-11',
  'December 2025': '2025-12',
};

function formatTripDate(isoDate: string): string {
  try {
    const parsed = parseISO(isoDate);
    if (!isValid(parsed)) return isoDate;
    return format(parsed, 'MMM dd, yyyy');
  } catch {
    return isoDate;
  }
}

const VEHICLE_EXPORT_COLUMNS: ExportColumn<MonthlyReportRow>[] = [
  { key: 'index', header: '#' },
  { key: 'month', header: 'Month' },
  { key: 'name', header: 'Vehicle' },
  { key: 'fleetGroup', header: 'Vehicle Group' },
  { key: 'completedTrips', header: 'Completed Trips' },
  { key: 'totalDistance', header: 'Total Distance (km)' },
  {
    key: 'fuelRateKmPerL',
    header: 'Fuel Rate (km/L)',
    format: (val) => Number(val).toFixed(2),
  },
  { key: 'refuelCount', header: 'Refueling Count' },
  {
    key: 'totalRefueledLiters',
    header: 'Total Refueled Amount (Liters)',
    format: (val) => Number(val).toFixed(1),
  },
  {
    key: 'leakedLiters',
    header: 'Fuel Leak (Liters)',
    format: (val) => Number(val).toFixed(1),
  },
  { key: 'leakEvents', header: 'Fuel Leak Events' },
  { key: 'totalSpendEgp', header: 'Total Spend (EGP)' },
  { key: 'remarks', header: 'Remarks' },
  { key: 'invoiceRef', header: 'Invoice Ref' },
];

const TRIP_EXPORT_COLUMNS: ExportColumn<DailyReportRow>[] = [
  { key: 'tripId', header: 'Trip ID' },
  { key: 'date', header: 'Date' },
  { key: 'startTime', header: 'Start Time' },
  { key: 'endTime', header: 'End Time' },
  { key: 'name', header: 'Vehicle' },
  { key: 'fleetGroup', header: 'Vehicle Group' },
  { key: 'totalDistance', header: 'Total Distance (km)' },
  {
    key: 'fuelRateKmPerL',
    header: 'Fuel Rate (km/L)',
    format: (val) => Number(val).toFixed(2),
  },
  { key: 'refuelCount', header: 'Refueling Count' },
  {
    key: 'totalRefueledLiters',
    header: 'Total Refueled Amount (Liters)',
    format: (val) => Number(val).toFixed(1),
  },
  {
    key: 'leakedLiters',
    header: 'Fuel Leak (Liters)',
    format: (val) => Number(val).toFixed(1),
  },
  { key: 'leakEvents', header: 'Fuel Leak Events' },
  { key: 'totalSpendEgp', header: 'Total Spend (EGP)' },
  { key: 'invoiceRef', header: 'Invoice Ref' },
];

export function MonthlyReportView() {
  const [viewMode, setViewMode] = useState<MonthlyViewMode>('vehicle');
  const [selectedMonth, setSelectedMonth] = useState('May 2025');
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [selectedVehicle, setSelectedVehicle] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const { data, loading, error, refetch } = useSimulatedFetch(async () => {
    const [monthlyVehicles, completedTrips] = await Promise.all([
      api.getMonthlyReport(),
      api.getDailyReport(),
    ]);
    return { monthlyVehicles, completedTrips };
  }, []);

  const monthCode = MONTH_CODE_MAP[selectedMonth] ?? '2025-05';

  const vehicleOptions = useMemo(() => {
    const vehiclePool = data?.monthlyVehicles ?? [];
    const pool =
      selectedGroup === 'all'
        ? vehiclePool
        : vehiclePool.filter((row) => row.fleetGroup === selectedGroup);
    const names = Array.from(new Set(pool.map((row) => row.name))).sort();
    return [
      {
        value: 'all',
        label: selectedGroup === 'all' ? 'All Vehicles' : `All in ${selectedGroup}`,
      },
      ...names.map((name) => ({ value: name, label: name })),
    ];
  }, [data, selectedGroup]);

  const filteredVehicleRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (data?.monthlyVehicles ?? []).filter((row) => {
      if (selectedMonth && row.month !== selectedMonth) return false;
      if (selectedGroup !== 'all' && row.fleetGroup !== selectedGroup) return false;
      if (selectedVehicle !== 'all' && row.name !== selectedVehicle) return false;
      if (q) {
        const matchesName = row.name.toLowerCase().includes(q);
        const matchesGroup = row.fleetGroup.toLowerCase().includes(q);
        const matchesDevice = row.deviceId.toLowerCase().includes(q);
        const matchesRemarks = row.remarks.toLowerCase().includes(q);
        if (!matchesName && !matchesGroup && !matchesDevice && !matchesRemarks) return false;
      }
      return true;
    });
  }, [data, selectedMonth, selectedGroup, selectedVehicle, searchQuery]);

  const filteredTripRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (data?.completedTrips ?? []).filter((row) => {
      if (!row.date.startsWith(monthCode)) return false;
      if (selectedGroup !== 'all' && row.fleetGroup !== selectedGroup) return false;
      if (selectedVehicle !== 'all' && row.name !== selectedVehicle) return false;
      if (q) {
        const matchesTrip = row.tripId.toLowerCase().includes(q);
        const matchesName = row.name.toLowerCase().includes(q);
        const matchesGroup = row.fleetGroup.toLowerCase().includes(q);
        const matchesDevice = row.deviceId.toLowerCase().includes(q);
        const matchesInvoice = row.invoiceRef.toLowerCase().includes(q);
        if (
          !matchesTrip &&
          !matchesName &&
          !matchesGroup &&
          !matchesDevice &&
          !matchesInvoice
        ) {
          return false;
        }
      }
      return true;
    });
  }, [data, monthCode, selectedGroup, selectedVehicle, searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [viewMode, selectedMonth, selectedGroup, selectedVehicle, searchQuery]);

  const activeTotalCount =
    viewMode === 'vehicle' ? filteredVehicleRows.length : filteredTripRows.length;
  const totalPages = Math.max(1, Math.ceil(activeTotalCount / PAGE_SIZE));

  const paginatedVehicleRows = useMemo(() => {
    const startIdx = (currentPage - 1) * PAGE_SIZE;
    return filteredVehicleRows.slice(startIdx, startIdx + PAGE_SIZE);
  }, [filteredVehicleRows, currentPage]);

  const paginatedTripRows = useMemo(() => {
    const startIdx = (currentPage - 1) * PAGE_SIZE;
    return filteredTripRows.slice(startIdx, startIdx + PAGE_SIZE);
  }, [filteredTripRows, currentPage]);

  const summaryMetrics = useMemo(() => {
    const sourceRows =
      viewMode === 'vehicle' ? filteredVehicleRows : filteredTripRows;

    const totals = sourceRows.reduce(
      (acc, row) => ({
        totalDistance: acc.totalDistance + row.totalDistance,
        fuelConsumedLiters: acc.fuelConsumedLiters + row.fuelConsumedLiters,
        refuelCount: acc.refuelCount + row.refuelCount,
        totalRefueledLiters: acc.totalRefueledLiters + row.totalRefueledLiters,
        leakEvents: acc.leakEvents + row.leakEvents,
        leakedLiters: acc.leakedLiters + row.leakedLiters,
        totalSpendEgp: acc.totalSpendEgp + row.totalSpendEgp,
      }),
      {
        totalDistance: 0,
        fuelConsumedLiters: 0,
        refuelCount: 0,
        totalRefueledLiters: 0,
        leakEvents: 0,
        leakedLiters: 0,
        totalSpendEgp: 0,
      }
    );

    const fuelRateKmPerL =
      totals.fuelConsumedLiters > 0
        ? totals.totalDistance / totals.fuelConsumedLiters
        : 0;

    return {
      totalDistance: totals.totalDistance,
      fuelRateKmPerL,
      refuelCount: totals.refuelCount,
      totalRefueledLiters: totals.totalRefueledLiters,
      leakEvents: totals.leakEvents,
      leakedLiters: totals.leakedLiters,
      totalSpendEgp: totals.totalSpendEgp,
    };
  }, [viewMode, filteredVehicleRows, filteredTripRows]);

  const vehicleExport = useExport(
    filteredVehicleRows,
    `monthly-fuel-report-vehicles-${monthCode}.csv`,
    VEHICLE_EXPORT_COLUMNS
  );

  const tripExport = useExport(
    filteredTripRows,
    `monthly-fuel-report-trips-${monthCode}.csv`,
    TRIP_EXPORT_COLUMNS
  );

  const activeExport = viewMode === 'vehicle' ? vehicleExport : tripExport;

  const handleGroupChange = (group: string) => {
    setSelectedGroup(group);
    setSelectedVehicle('all');
  };

  const handleResetFilters = () => {
    setSelectedGroup('all');
    setSelectedVehicle('all');
    setSearchQuery('');
  };

  const hasActiveScope =
    selectedGroup !== 'all' || selectedVehicle !== 'all' || searchQuery.trim() !== '';

  const vehicleColumns = useMemo<DataTableColumn<MonthlyReportRow>[]>(
    () => [
      { key: 'index', header: '#', width: '52px', align: 'center' },
      {
        key: 'name',
        header: 'Vehicle',
        sortable: true,
        render: (val, row) => (
          <div>
            <span className="font-mono text-xs font-semibold text-ink">{String(val)}</span>
            <p className="text-[11px] text-ink-muted">{row.completedTrips} completed trips</p>
          </div>
        ),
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
        key: 'month',
        header: 'Month',
        sortable: true,
        render: (val) => <span className="whitespace-nowrap text-ink-muted">{String(val)}</span>,
      },
      {
        key: 'totalDistance',
        header: 'Total Distance (km)',
        align: 'right',
        sortable: true,
        render: (val) => `${formatNumber(Number(val), 0)} km`,
      },
      {
        key: 'fuelRateKmPerL',
        header: 'Fuel Rate (km/L)',
        align: 'right',
        sortable: true,
        render: (val) => (
          <span className="font-semibold text-success-dark">
            {Number(val).toFixed(2)} km/L
          </span>
        ),
      },
      {
        key: 'refuelCount',
        header: 'Refueling Count',
        align: 'right',
        sortable: true,
        render: (val) => formatNumber(Number(val), 0),
      },
      {
        key: 'totalRefueledLiters',
        header: 'Total Refueled (Ltr)',
        align: 'right',
        sortable: true,
        render: (val) => `${formatNumber(Number(val), 1)} Ltr`,
      },
      {
        key: 'leakedLiters',
        header: 'Fuel Leak',
        align: 'right',
        sortable: true,
        render: (val, row) => {
          const liters = Number(val);
          if (row.leakEvents > 0 || liters > 0) {
            return (
              <Tooltip content={row.remarks} position="left">
                <div className="inline-flex cursor-help">
                  <Badge
                    variant="danger"
                    size="sm"
                    icon={<AlertTriangle className="h-3 w-3" />}
                  >
                    {formatNumber(liters, 1)} Ltr ({row.leakEvents})
                  </Badge>
                </div>
              </Tooltip>
            );
          }
          return <span className="text-ink-muted">0 Ltr</span>;
        },
      },
      {
        key: 'totalSpendEgp',
        header: 'Total Spend (EGP)',
        align: 'right',
        sortable: true,
        render: (val) => (
          <span className="font-semibold text-ink">{formatEgp(Number(val))}</span>
        ),
      },
      {
        key: 'invoiceRef',
        header: 'Invoice',
        render: (val) => (
          <Badge variant="neutral" size="sm" icon={<Receipt className="h-3 w-3" />}>
            <span className="font-mono text-[11px]">{String(val)}</span>
          </Badge>
        ),
      },
    ],
    []
  );

  const tripColumns = useMemo<DataTableColumn<DailyReportRow>[]>(
    () => [
      {
        key: 'tripId',
        header: 'Trip',
        sortable: true,
        render: (val, row) => (
          <div>
            <span className="font-mono text-xs font-semibold text-ocean-strong">
              {String(val)}
            </span>
            <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-ink-muted">
              <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>
                {formatTripDate(row.date)} · {row.startTime} – {row.endTime}
              </span>
            </p>
          </div>
        ),
      },
      {
        key: 'name',
        header: 'Vehicle',
        sortable: true,
        render: (val) => (
          <span className="font-mono text-xs font-semibold text-ink">{String(val)}</span>
        ),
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
        key: 'totalDistance',
        header: 'Total Distance (km)',
        align: 'right',
        sortable: true,
        render: (val) => `${formatNumber(Number(val), 0)} km`,
      },
      {
        key: 'fuelRateKmPerL',
        header: 'Fuel Rate (km/L)',
        align: 'right',
        sortable: true,
        render: (val) => (
          <span className="font-semibold text-success-dark">
            {Number(val).toFixed(2)} km/L
          </span>
        ),
      },
      {
        key: 'refuelCount',
        header: 'Refueling Count',
        align: 'right',
        sortable: true,
        render: (val) => formatNumber(Number(val), 0),
      },
      {
        key: 'totalRefueledLiters',
        header: 'Total Refueled (Ltr)',
        align: 'right',
        sortable: true,
        render: (val) => `${formatNumber(Number(val), 1)} Ltr`,
      },
      {
        key: 'leakedLiters',
        header: 'Fuel Leak',
        align: 'right',
        sortable: true,
        render: (val, row) => {
          const liters = Number(val);
          if (row.leakEvents > 0 || liters > 0) {
            return (
              <Badge variant="danger" size="sm" icon={<AlertTriangle className="h-3 w-3" />}>
                {formatNumber(liters, 1)} Ltr ({row.leakEvents})
              </Badge>
            );
          }
          return <span className="text-ink-muted">0 Ltr</span>;
        },
      },
      {
        key: 'totalSpendEgp',
        header: 'Total Spend (EGP)',
        align: 'right',
        sortable: true,
        render: (val) => (
          <span className="font-semibold text-ink">{formatEgp(Number(val))}</span>
        ),
      },
      {
        key: 'invoiceRef',
        header: 'Invoice',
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
    <ReportPageLayout
      title="Monthly Fuel Report"
      subtitle={
        viewMode === 'vehicle'
          ? 'Trip-based monthly analytics grouped by vehicle — switch to By Trip to inspect individual completed trips.'
          : `Showing individual completed trips logged in ${selectedMonth} — switch to By Vehicle for rolled-up monthly totals.`
      }
      onExport={activeExport.exportCSV}
      onExportJSON={activeExport.exportJSON}
      exporting={activeExport.exporting}
      exportedFormat={activeExport.exportedFormat}
      exportDisabled={loading || activeTotalCount === 0}
      mlBadge
      mlBadgeTooltip="Trains AI monthly completed-trip consumption & leak models"
      summaryStats={
        !loading && !error ? <ReportSummaryStrip metrics={summaryMetrics} /> : undefined
      }
      filterControls={
        <>
          {/* By Vehicle / By Trip View Toggle */}
          <div
            role="tablist"
            aria-label="Monthly report grouping mode"
            className="inline-flex h-10 items-center rounded-xl border border-line bg-mist p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'vehicle'}
              onClick={() => setViewMode('vehicle')}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors',
                viewMode === 'vehicle'
                  ? 'bg-white text-ocean-strong shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              )}
            >
              <Truck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>By Vehicle</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'trip'}
              onClick={() => setViewMode('trip')}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors',
                viewMode === 'trip'
                  ? 'bg-white text-ocean-strong shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              )}
            >
              <Route className="h-3.5 w-3.5" aria-hidden="true" />
              <span>By Trip</span>
            </button>
          </div>

          {/* Month Filter */}
          <Select
            aria-label="Filter by month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            options={MONTH_OPTIONS}
            wrapperClassName="w-full sm:w-44"
          />

          {/* Vehicle Group Filter */}
          <Select
            aria-label="Filter by vehicle group"
            value={selectedGroup}
            onChange={(e) => handleGroupChange(e.target.value)}
            options={VEHICLE_GROUP_OPTIONS}
            wrapperClassName="w-full sm:w-48"
          />

          {/* Specific Vehicle Filter */}
          <Select
            aria-label="Filter by specific vehicle"
            value={selectedVehicle}
            onChange={(e) => setSelectedVehicle(e.target.value)}
            options={vehicleOptions}
            wrapperClassName="w-full sm:w-44"
          />

          <Input
            aria-label="Search monthly report"
            placeholder={
              viewMode === 'vehicle'
                ? 'Search vehicle, group, remarks...'
                : 'Search trip ID, vehicle, invoice...'
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
            wrapperClassName="w-full sm:w-56"
          />

          {hasActiveScope ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              Reset
            </Button>
          ) : null}
        </>
      }
      pagination={
        !loading && !error && activeTotalCount > 0 ? (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={activeTotalCount}
            pageSize={PAGE_SIZE}
            onPageChange={setCurrentPage}
            className="w-full"
          />
        ) : undefined
      }
    >
      {loading ? (
        <Skeleton variant="table-row" count={10} />
      ) : error ? (
        <ErrorState
          title="Unable to load monthly fuel report"
          message={error}
          onRetry={refetch}
          className="border-0 shadow-none"
        />
      ) : viewMode === 'vehicle' ? (
        <DataTable
          columns={vehicleColumns}
          data={paginatedVehicleRows}
          rowKey={(row) => `${row.index}-${row.deviceId}-${row.month}`}
          caption={`Monthly fleet fuel report by vehicle for ${selectedMonth}`}
          emptyMessage={`No completed trips recorded for ${selectedMonth}. Select May 2025 or April 2025 to view logged monthly trip data.`}
        />
      ) : (
        <DataTable
          columns={tripColumns}
          data={paginatedTripRows}
          rowKey={(row) => row.tripId}
          caption={`Individual completed trips for ${selectedMonth}`}
          emptyMessage={`No completed trips recorded for ${selectedMonth}. Select May 2025 or April 2025 to inspect trip logs.`}
        />
      )}
    </ReportPageLayout>
  );
}

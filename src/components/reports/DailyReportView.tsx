'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { format, isValid, parseISO } from 'date-fns';
import { AlertTriangle, Calendar, Clock, Receipt, RotateCcw, Search } from 'lucide-react';
import {
  Badge,
  Button,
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
import { formatEgp, formatNumber } from '@/lib/utils';
import { api } from '@/services/api';
import type { DailyReportRow } from '@/types';
import { ReportPageLayout } from './ReportPageLayout';
import { ReportSummaryStrip } from './ReportSummaryStrip';

const PAGE_SIZE = 15;

const VEHICLE_GROUP_OPTIONS = [
  { value: 'all', label: 'All Vehicle Groups' },
  { value: 'Heavy Vehicles', label: 'Heavy Vehicles' },
  { value: 'Light Vehicles', label: 'Light Vehicles' },
  { value: 'Group A', label: 'Group A' },
  { value: 'Group B', label: 'Group B' },
];

function formatReportDate(isoDate: string): string {
  try {
    const parsed = parseISO(isoDate);
    if (!isValid(parsed)) return isoDate;
    return format(parsed, 'MMM dd, yyyy');
  } catch {
    return isoDate;
  }
}

const EXPORT_COLUMNS: ExportColumn<DailyReportRow>[] = [
  { key: 'tripId', header: 'Trip ID' },
  { key: 'date', header: 'Day' },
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

export function DailyReportView() {
  const [selectedDay, setSelectedDay] = useState('2025-05-31');
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [selectedVehicle, setSelectedVehicle] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const { data, loading, error, refetch } = useSimulatedFetch(() => api.getDailyReport(), []);

  // Completed trips for the selected single day
  const dayTrips = useMemo(() => {
    return (data ?? []).filter((row) => !selectedDay || row.date === selectedDay);
  }, [data, selectedDay]);

  const vehicleOptions = useMemo(() => {
    const pool =
      selectedGroup === 'all'
        ? (data ?? [])
        : (data ?? []).filter((row) => row.fleetGroup === selectedGroup);
    const names = Array.from(new Set(pool.map((row) => row.name))).sort();
    return [
      {
        value: 'all',
        label: selectedGroup === 'all' ? 'All Vehicles' : `All in ${selectedGroup}`,
      },
      ...names.map((name) => ({ value: name, label: name })),
    ];
  }, [data, selectedGroup]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dayTrips.filter((row) => {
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
  }, [dayTrips, selectedGroup, selectedVehicle, searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedDay, selectedGroup, selectedVehicle, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const paginatedRows = useMemo(() => {
    const startIdx = (currentPage - 1) * PAGE_SIZE;
    return filteredRows.slice(startIdx, startIdx + PAGE_SIZE);
  }, [filteredRows, currentPage]);

  const summaryMetrics = useMemo(() => {
    const totals = filteredRows.reduce(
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
  }, [filteredRows]);

  const { exportCSV, exportJSON, exporting, exportedFormat } = useExport(
    filteredRows,
    `daily-trips-fuel-report-${selectedDay || 'day'}.csv`,
    EXPORT_COLUMNS
  );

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

  const columns = useMemo<DataTableColumn<DailyReportRow>[]>(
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
                {row.startTime} – {row.endTime}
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
      title="Daily Fuel Report"
      subtitle="Trip-by-trip daily analytics — each row represents a single completed trip, filtered by day, vehicle group, or specific vehicle."
      onExport={exportCSV}
      onExportJSON={exportJSON}
      exporting={exporting}
      exportedFormat={exportedFormat}
      exportDisabled={loading || filteredRows.length === 0}
      mlBadge
      mlBadgeTooltip="Feeds daily completed-trip efficiency & leak detection ML models"
      summaryStats={
        !loading && !error ? <ReportSummaryStrip metrics={summaryMetrics} /> : undefined
      }
      filterControls={
        <>
          {/* Day-only Picker */}
          <label className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white px-3 text-sm font-medium text-ink shadow-sm transition-colors hover:border-slate focus-within:border-ocean focus-within:ring-2 focus-within:ring-ocean/20">
            <Calendar className="h-4 w-4 shrink-0 text-ocean-strong" aria-hidden="true" />
            <span className="sr-only">Filter by Day</span>
            <input
              type="date"
              aria-label="Filter by Day"
              value={selectedDay}
              onChange={(e) => setSelectedDay(e.target.value)}
              className="bg-transparent text-sm font-medium text-ink focus:outline-none"
            />
          </label>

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
            aria-label="Search daily trips"
            placeholder="Search trip ID, vehicle, invoice..."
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
        !loading && !error && filteredRows.length > 0 ? (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filteredRows.length}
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
          title="Unable to load daily fuel report"
          message={error}
          onRetry={refetch}
          className="border-0 shadow-none"
        />
      ) : (
        <DataTable
          columns={columns}
          data={paginatedRows}
          rowKey={(row) => row.tripId}
          caption={`Completed trips for ${formatReportDate(selectedDay)}`}
          emptyMessage={`No completed trips logged for ${formatReportDate(selectedDay)}. Try selecting a day between May 28 and May 31, 2025.`}
        />
      )}
    </ReportPageLayout>
  );
}

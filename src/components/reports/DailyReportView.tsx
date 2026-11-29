'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { format, isValid, parseISO } from 'date-fns';
import { Receipt, Search } from 'lucide-react';
import {
  Badge,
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
import { formatCurrency, formatNumber } from '@/lib/utils';
import { api } from '@/services/api';
import type { DailyReportRow } from '@/types';
import { ReportPageLayout } from './ReportPageLayout';

const PAGE_SIZE = 15;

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
  { key: 'index', header: '#' },
  { key: 'date', header: 'Date' },
  { key: 'name', header: 'Vehicle Name' },
  { key: 'deviceId', header: 'Device ID' },
  { key: 'runPer100km', header: 'Run/100km (hrs)' },
  { key: 'fuelPer100km', header: 'Fuel/100km (Ltr)' },
  { key: 'mileage', header: 'Mileage (km)' },
  { key: 'totalDrivingFuel', header: 'Driving Fuel (Ltr)' },
  { key: 'idleFuel', header: 'Idle Fuel (Ltr)' },
  { key: 'idleHours', header: 'Idle Hours' },
  { key: 'cost', header: 'Cost (INR)' },
  { key: 'invoiceRef', header: 'Invoice Ref' },
];

export function DailyReportView() {
  const [dateRange, setDateRange] = useState({ start: '2025-05-01', end: '2025-05-31' });
  const [selectedVehicle, setSelectedVehicle] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const { data, loading, error, refetch } = useSimulatedFetch(() => api.getDailyReport(), []);

  const vehicleOptions = useMemo(() => {
    const names = Array.from(new Set((data ?? []).map((row) => row.name))).sort();
    return [
      { value: 'all', label: 'All Vehicles' },
      ...names.map((name) => ({ value: name, label: name })),
    ];
  }, [data]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (data ?? []).filter((row) => {
      if (row.date < dateRange.start || row.date > dateRange.end) return false;
      if (selectedVehicle !== 'all' && row.name !== selectedVehicle) return false;
      if (q) {
        const matchesName = row.name.toLowerCase().includes(q);
        const matchesDevice = row.deviceId.toLowerCase().includes(q);
        const matchesInvoice = row.invoiceRef.toLowerCase().includes(q);
        if (!matchesName && !matchesDevice && !matchesInvoice) return false;
      }
      return true;
    });
  }, [data, dateRange.start, dateRange.end, selectedVehicle, searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [dateRange.start, dateRange.end, selectedVehicle, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const paginatedRows = useMemo(() => {
    const startIdx = (currentPage - 1) * PAGE_SIZE;
    return filteredRows.slice(startIdx, startIdx + PAGE_SIZE);
  }, [filteredRows, currentPage]);

  const totals = useMemo(() => {
    return filteredRows.reduce(
      (acc, row) => ({
        mileage: acc.mileage + row.mileage,
        drivingFuel: acc.drivingFuel + row.totalDrivingFuel,
        idleFuel: acc.idleFuel + row.idleFuel,
        cost: acc.cost + row.cost,
      }),
      { mileage: 0, drivingFuel: 0, idleFuel: 0, cost: 0 }
    );
  }, [filteredRows]);

  const { exportCSV, exportJSON, exporting, exportedFormat } = useExport(
    filteredRows,
    `daily-fuel-report-${dateRange.end}.csv`,
    EXPORT_COLUMNS
  );

  const columns = useMemo<DataTableColumn<DailyReportRow>[]>(
    () => [
      { key: 'index', header: '#', width: '52px', align: 'center' },
      {
        key: 'date',
        header: 'Date',
        sortable: true,
        render: (val) => <span className="text-ink-muted">{formatReportDate(String(val))}</span>,
      },
      {
        key: 'name',
        header: 'Vehicle Name',
        sortable: true,
        render: (val) => (
          <span className="font-mono text-xs font-semibold text-ink">{String(val)}</span>
        ),
      },
      {
        key: 'deviceId',
        header: 'Device ID',
        render: (val) => <span className="font-mono text-xs text-ink-muted">{String(val)}</span>,
      },
      {
        key: 'runPer100km',
        header: 'Run/100km',
        align: 'right',
        sortable: true,
        render: (val) => `${Number(val).toFixed(2)} hrs`,
      },
      {
        key: 'fuelPer100km',
        header: 'Fuel/100km',
        align: 'right',
        sortable: true,
        render: (val) => `${Number(val).toFixed(1)} Ltr`,
      },
      {
        key: 'mileage',
        header: 'Mileage (km)',
        align: 'right',
        sortable: true,
        render: (val) => formatNumber(Number(val)),
      },
      {
        key: 'totalDrivingFuel',
        header: 'Driving Fuel',
        align: 'right',
        sortable: true,
        render: (val) => `${Number(val).toFixed(1)} Ltr`,
      },
      {
        key: 'idleFuel',
        header: '+ Idle Fuel',
        align: 'right',
        sortable: true,
        render: (val) => {
          const idle = Number(val);
          return (
            <span
              className={
                idle > 5 ? 'font-semibold text-warning-dark' : 'text-ink'
              }
            >
              {idle.toFixed(1)} Ltr
            </span>
          );
        },
      },
      {
        key: 'idleHours',
        header: 'Idle Hours',
        align: 'right',
        sortable: true,
        render: (val) => `${Number(val).toFixed(1)} hrs`,
      },
      {
        key: 'cost',
        header: '+ Cost (₹)',
        align: 'right',
        sortable: true,
        render: (val) => (
          <span className="font-semibold text-ink">{formatCurrency(Number(val))}</span>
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
      title="Daily Fuel Report / Details"
      subtitle="End-of-day fleet fuel logs covering transit burn, stationary idle waste, and station receipts."
      onExport={exportCSV}
      onExportJSON={exportJSON}
      exporting={exporting}
      exportedFormat={exportedFormat}
      exportDisabled={loading || filteredRows.length === 0}
      mlBadge
      mlBadgeTooltip="Feeds daily efficiency & idle-waste anomaly detection ML models"
      summaryStats={
        !loading && !error ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-card border border-line/80 bg-white px-4 py-3 shadow-card">
              <p className="text-xs text-ink-muted">Total Distance</p>
              <p className="mt-1 text-lg font-bold text-ink">{formatNumber(totals.mileage)} km</p>
            </div>
            <div className="rounded-card border border-line/80 bg-white px-4 py-3 shadow-card">
              <p className="text-xs text-ink-muted">Driving Fuel</p>
              <p className="mt-1 text-lg font-bold text-ocean-strong">
                {formatNumber(totals.drivingFuel, 1)} Ltr
              </p>
            </div>
            <div className="rounded-card border border-line/80 bg-white px-4 py-3 shadow-card">
              <p className="text-xs text-ink-muted">Idle Fuel Waste</p>
              <p className="mt-1 text-lg font-bold text-warning-dark">
                {formatNumber(totals.idleFuel, 1)} Ltr
              </p>
            </div>
            <div className="rounded-card border border-line/80 bg-white px-4 py-3 shadow-card">
              <p className="text-xs text-ink-muted">Total Spend</p>
              <p className="mt-1 text-lg font-bold text-ink">{formatCurrency(totals.cost)}</p>
            </div>
          </div>
        ) : undefined
      }
      filterControls={
        <>
          <DateRangePicker
            startDate={dateRange.start}
            endDate={dateRange.end}
            onChange={(start, end) => setDateRange({ start, end })}
          />
          <Select
            aria-label="Filter by vehicle"
            value={selectedVehicle}
            onChange={(e) => setSelectedVehicle(e.target.value)}
            options={vehicleOptions}
            wrapperClassName="w-full sm:w-44"
          />
          <Input
            aria-label="Search daily report"
            placeholder="Search vehicle, IMEI, invoice..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
            wrapperClassName="w-full sm:w-60"
          />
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
          rowKey={(row) => `${row.index}-${row.deviceId}-${row.date}`}
          caption="Daily fleet fuel report logs"
          emptyMessage="No daily fuel logs match your current filters."
        />
      )}
    </ReportPageLayout>
  );
}

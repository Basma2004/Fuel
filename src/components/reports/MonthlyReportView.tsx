'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Receipt, Search } from 'lucide-react';
import {
  Badge,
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
import { formatCurrency, formatNumber } from '@/lib/utils';
import { api } from '@/services/api';
import type { MonthlyReportRow } from '@/types';
import { ReportPageLayout } from './ReportPageLayout';

const PAGE_SIZE = 10;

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
  { value: 'Group A', label: 'Group A' },
  { value: 'Group B', label: 'Group B' },
  { value: 'Heavy Vehicles', label: 'Heavy Vehicles' },
  { value: 'Light Vehicles', label: 'Light Vehicles' },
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

const EXPORT_COLUMNS: ExportColumn<MonthlyReportRow>[] = [
  { key: 'index', header: '#' },
  { key: 'name', header: 'Vehicle Name' },
  { key: 'deviceId', header: 'Device ID' },
  { key: 'month', header: 'Billing Month' },
  { key: 'avgRunPer100km', header: 'Avg Run/100km (hrs)' },
  { key: 'avgFuelPer100km', header: 'Avg Fuel/100km (Ltr)' },
  { key: 'totalMileage', header: 'Total Mileage (km)' },
  { key: 'totalDrivingFuel', header: 'Total Driving Fuel (Ltr)' },
  {
    key: 'refuelFlag',
    header: 'Flags',
    format: (_val, row) => {
      const flags: string[] = [];
      if (row.refuelFlag) flags.push('Refuel');
      if (row.leakFlag) flags.push('Leak');
      return flags.length > 0 ? flags.join(' & ') : 'Normal';
    },
  },
  { key: 'remarks', header: 'Remarks' },
  { key: 'totalCost', header: 'Total Cost (INR)' },
  { key: 'invoiceRef', header: 'Invoice Ref' },
];

export function MonthlyReportView() {
  const [selectedMonth, setSelectedMonth] = useState('May 2025');
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const { data, loading, error, refetch } = useSimulatedFetch(() => api.getMonthlyReport(), []);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (data ?? []).filter((row) => {
      if (selectedMonth && row.month !== selectedMonth) return false;
      if (selectedGroup !== 'all' && row.fleetGroup !== selectedGroup) return false;
      if (q) {
        const matchesName = row.name.toLowerCase().includes(q);
        const matchesDevice = row.deviceId.toLowerCase().includes(q);
        const matchesRemarks = row.remarks.toLowerCase().includes(q);
        if (!matchesName && !matchesDevice && !matchesRemarks) return false;
      }
      return true;
    });
  }, [data, selectedMonth, selectedGroup, searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedMonth, selectedGroup, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const paginatedRows = useMemo(() => {
    const startIdx = (currentPage - 1) * PAGE_SIZE;
    return filteredRows.slice(startIdx, startIdx + PAGE_SIZE);
  }, [filteredRows, currentPage]);

  const totals = useMemo(() => {
    return filteredRows.reduce(
      (acc, row) => ({
        mileage: acc.mileage + row.totalMileage,
        fuel: acc.fuel + row.totalDrivingFuel,
        cost: acc.cost + row.totalCost,
        leaks: acc.leaks + (row.leakFlag ? 1 : 0),
      }),
      { mileage: 0, fuel: 0, cost: 0, leaks: 0 }
    );
  }, [filteredRows]);

  const monthCode = MONTH_CODE_MAP[selectedMonth] ?? '2025-05';
  const { exportCSV, exportJSON, exporting, exportedFormat } = useExport(
    filteredRows,
    `monthly-fuel-report-${monthCode}.csv`,
    EXPORT_COLUMNS
  );

  const columns = useMemo<DataTableColumn<MonthlyReportRow>[]>(
    () => [
      { key: 'index', header: '#', width: '52px', align: 'center' },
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
        key: 'month',
        header: 'Month',
        sortable: true,
        render: (val) => <span className="text-ink-muted">{String(val)}</span>,
      },
      {
        key: 'avgRunPer100km',
        header: 'Avg Run/100km',
        align: 'right',
        sortable: true,
        render: (val) => `${Number(val).toFixed(2)} hrs`,
      },
      {
        key: 'avgFuelPer100km',
        header: 'Avg Fuel/100km',
        align: 'right',
        sortable: true,
        render: (val) => `${Number(val).toFixed(2)} Ltr`,
      },
      {
        key: 'totalMileage',
        header: 'Total Mileage (km)',
        align: 'right',
        sortable: true,
        render: (val) => formatNumber(Number(val)),
      },
      {
        key: 'totalDrivingFuel',
        header: 'Driving Fuel (Ltr)',
        align: 'right',
        sortable: true,
        render: (val) => `${formatNumber(Number(val), 1)} Ltr`,
      },
      {
        key: 'flags',
        header: 'Refuel / Leak Flags',
        accessor: (row) => `${row.leakFlag ? 'Leak' : ''}${row.refuelFlag ? 'Refuel' : 'Normal'}`,
        render: (_val, row) => (
          <Tooltip content={row.remarks} position="left">
            <div title={row.remarks} className="inline-flex items-center gap-1.5 cursor-help">
              {row.refuelFlag ? (
                <Badge variant="success" size="sm" dot>
                  Refuel
                </Badge>
              ) : null}
              {row.leakFlag ? (
                <Badge variant="danger" size="sm" dot pulse>
                  Leak
                </Badge>
              ) : null}
              {!row.refuelFlag && !row.leakFlag ? (
                <Badge variant="neutral" size="sm" dot>
                  Normal
                </Badge>
              ) : null}
            </div>
          </Tooltip>
        ),
      },
      {
        key: 'totalCost',
        header: '+ Total Cost (₹)',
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
      title="Monthly Fuel Report / Details"
      subtitle="30-day fleet mileage, average consumption benchmarks, refuel/leak remarks, and billing totals."
      onExport={exportCSV}
      onExportJSON={exportJSON}
      exporting={exporting}
      exportedFormat={exportedFormat}
      exportDisabled={loading || filteredRows.length === 0}
      mlBadge
      mlBadgeTooltip="Trains AI monthly consumption trend & anomaly models"
      summaryStats={
        !loading && !error ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-card border border-line/80 bg-white px-4 py-3 shadow-card">
              <p className="text-xs text-ink-muted">Cumulative Mileage</p>
              <p className="mt-1 text-lg font-bold text-ink">{formatNumber(totals.mileage)} km</p>
            </div>
            <div className="rounded-card border border-line/80 bg-white px-4 py-3 shadow-card">
              <p className="text-xs text-ink-muted">Monthly Driving Fuel</p>
              <p className="mt-1 text-lg font-bold text-ocean-strong">
                {formatNumber(totals.fuel, 1)} Ltr
              </p>
            </div>
            <div className="rounded-card border border-line/80 bg-white px-4 py-3 shadow-card">
              <p className="text-xs text-ink-muted">Leak Flags</p>
              <p className="mt-1 text-lg font-bold text-danger-dark">
                {totals.leaks} Vehicles
              </p>
            </div>
            <div className="rounded-card border border-line/80 bg-white px-4 py-3 shadow-card">
              <p className="text-xs text-ink-muted">Monthly Fuel Spend</p>
              <p className="mt-1 text-lg font-bold text-ink">{formatCurrency(totals.cost)}</p>
            </div>
          </div>
        ) : undefined
      }
      filterControls={
        <>
          <Select
            aria-label="Select billing month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            options={MONTH_OPTIONS}
            wrapperClassName="w-full sm:w-44"
          />
          <Select
            aria-label="Filter by vehicle group"
            value={selectedGroup}
            onChange={(e) => setSelectedGroup(e.target.value)}
            options={VEHICLE_GROUP_OPTIONS}
            wrapperClassName="w-full sm:w-48"
          />
          <Input
            aria-label="Search monthly report"
            placeholder="Search vehicle, IMEI, remarks..."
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
          title="Unable to load monthly fuel report"
          message={error}
          onRetry={refetch}
          className="border-0 shadow-none"
        />
      ) : (
        <DataTable
          columns={columns}
          data={paginatedRows}
          rowKey={(row) => `${row.index}-${row.deviceId}-${row.month}`}
          caption="Monthly fleet fuel usage and billing breakdown"
          emptyMessage={`No monthly records available for ${selectedMonth}. Select May 2025 to view current mock billing data.`}
        />
      )}
    </ReportPageLayout>
  );
}

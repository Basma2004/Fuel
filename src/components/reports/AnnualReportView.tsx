'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Receipt, RotateCcw, Search } from 'lucide-react';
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
import type { AnnualReportRow } from '@/types';
import { ReportPageLayout } from './ReportPageLayout';
import { ReportSummaryStrip } from './ReportSummaryStrip';
import { TrendSparkline } from './TrendSparkline';

const PAGE_SIZE = 10;

const YEAR_OPTIONS = [
  { value: '2025', label: '2025' },
  { value: '2024', label: '2024' },
  { value: '2023', label: '2023' },
  { value: 'all', label: 'All Years' },
];

const VEHICLE_GROUP_OPTIONS = [
  { value: 'all', label: 'All Vehicle Groups' },
  { value: 'Heavy Vehicles', label: 'Heavy Vehicles' },
  { value: 'Light Vehicles', label: 'Light Vehicles' },
  { value: 'Group A', label: 'Group A' },
  { value: 'Group B', label: 'Group B' },
];

const EXPORT_COLUMNS: ExportColumn<AnnualReportRow>[] = [
  { key: 'objectId', header: 'Vehicle' },
  { key: 'fleetGroup', header: 'Vehicle Group' },
  { key: 'year', header: 'Year' },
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
  {
    key: 'monthlyTrend',
    header: '12-Month Trend (Ltr)',
    format: (val) => (Array.isArray(val) ? val.join(' | ') : String(val)),
  },
  { key: 'invoiceRef', header: 'Invoice Ref' },
];

export function AnnualReportView() {
  const [selectedYear, setSelectedYear] = useState('2025');
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [selectedVehicle, setSelectedVehicle] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const { data, loading, error, refetch } = useSimulatedFetch(() => api.getAnnualReport(), []);

  const vehicleOptions = useMemo(() => {
    const pool =
      selectedGroup === 'all'
        ? (data ?? [])
        : (data ?? []).filter((row) => row.fleetGroup === selectedGroup);
    const ids = Array.from(new Set(pool.map((row) => row.objectId))).sort();
    return [
      {
        value: 'all',
        label: selectedGroup === 'all' ? 'All Vehicles' : `All in ${selectedGroup}`,
      },
      ...ids.map((id) => ({ value: id, label: id })),
    ];
  }, [data, selectedGroup]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (data ?? []).filter((row) => {
      if (selectedYear !== 'all' && String(row.year) !== selectedYear) return false;
      if (selectedGroup !== 'all' && row.fleetGroup !== selectedGroup) return false;
      if (selectedVehicle !== 'all' && row.objectId !== selectedVehicle) return false;
      if (q) {
        const matchesId = row.objectId.toLowerCase().includes(q);
        const matchesGroup = row.fleetGroup.toLowerCase().includes(q);
        const matchesInvoice = row.invoiceRef.toLowerCase().includes(q);
        const matchesYear = String(row.year).includes(q);
        if (!matchesId && !matchesGroup && !matchesInvoice && !matchesYear) return false;
      }
      return true;
    });
  }, [data, selectedYear, selectedGroup, selectedVehicle, searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedYear, selectedGroup, selectedVehicle, searchQuery]);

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

  const exportSuffix = selectedYear === 'all' ? 'all-years' : selectedYear;
  const { exportCSV, exportJSON, exporting, exportedFormat } = useExport(
    filteredRows,
    `yearly-fuel-report-${exportSuffix}.csv`,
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

  const columns = useMemo<DataTableColumn<AnnualReportRow>[]>(
    () => [
      {
        key: 'objectId',
        header: 'Vehicle',
        sortable: true,
        render: (val, row) => (
          <div>
            <span className="font-mono text-xs font-semibold text-ink">{String(val)}</span>
            <p className="text-[11px] text-ink-muted">
              {formatNumber(row.completedTrips, 0)} completed trips
            </p>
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
        key: 'year',
        header: 'Year',
        align: 'center',
        sortable: true,
        render: (val) => (
          <Badge variant="info" size="sm">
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
        key: 'monthlyTrend',
        header: '12-Month Trend',
        align: 'center',
        render: (val) => (
          <TrendSparkline
            values={Array.isArray(val) ? (val as number[]) : []}
            color="#2A7EBD"
          />
        ),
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
      title="Yearly Fuel Report"
      subtitle="Trip-based yearly analytics compiled from completed trips only — filter by year, vehicle group, or specific vehicle."
      onExport={exportCSV}
      onExportJSON={exportJSON}
      exporting={exporting}
      exportedFormat={exportedFormat}
      exportDisabled={loading || filteredRows.length === 0}
      mlBadge
      mlBadgeTooltip="Long-term AI forecasting for annual completed-trip consumption & budgets"
      summaryStats={
        !loading && !error ? <ReportSummaryStrip metrics={summaryMetrics} /> : undefined
      }
      filterControls={
        <>
          {/* Year Filter */}
          <Select
            aria-label="Filter by year"
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            options={YEAR_OPTIONS}
            wrapperClassName="w-full sm:w-36"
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
            aria-label="Search yearly report"
            placeholder="Search vehicle, group, invoice..."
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
          title="Unable to load yearly fuel report"
          message={error}
          onRetry={refetch}
          className="border-0 shadow-none"
        />
      ) : (
        <DataTable
          columns={columns}
          data={paginatedRows}
          rowKey={(row) => `${row.objectId}-${row.year}`}
          caption="Yearly trip-based fleet fuel consumption report"
          emptyMessage="No completed yearly trip records match your current filters."
        />
      )}
    </ReportPageLayout>
  );
}

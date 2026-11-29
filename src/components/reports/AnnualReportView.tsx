'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Receipt, Search, TrendingDown, TrendingUp } from 'lucide-react';
import {
  Badge,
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
import { formatCurrency, formatNumber, formatPercent } from '@/lib/utils';
import { api } from '@/services/api';
import type { AnnualReportRow } from '@/types';
import { ReportPageLayout } from './ReportPageLayout';
import { TrendSparkline } from './TrendSparkline';

const PAGE_SIZE = 10;

const YEAR_OPTIONS = [
  { value: 'all', label: 'All Fiscal Years' },
  { value: '2025', label: '2025' },
  { value: '2024', label: '2024' },
  { value: '2023', label: '2023' },
];

const EXPORT_COLUMNS: ExportColumn<AnnualReportRow>[] = [
  { key: 'objectId', header: 'Vehicle' },
  { key: 'year', header: 'Fiscal Year' },
  { key: 'annualMileage', header: 'Annual Mileage (km)' },
  { key: 'totalAnnualFuel', header: 'Total Annual Fuel (Ltr)' },
  { key: 'yearlyAvgPer100km', header: 'Yearly Avg/100km (Ltr)' },
  {
    key: 'monthlyTrend',
    header: '12-Month Trend (Ltr)',
    format: (val) => (Array.isArray(val) ? val.join(' | ') : String(val)),
  },
  { key: 'refuelCount', header: 'Refuels' },
  { key: 'leakCount', header: 'Leaks' },
  { key: 'yoyVariance', header: 'YoY Variance (%)' },
  { key: 'totalSpend', header: 'Total Spend (INR)' },
  { key: 'invoiceRef', header: 'Invoice Ref' },
];

export function AnnualReportView() {
  const [selectedYear, setSelectedYear] = useState('all');
  const [selectedVehicle, setSelectedVehicle] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const { data, loading, error, refetch } = useSimulatedFetch(() => api.getAnnualReport(), []);

  const vehicleOptions = useMemo(() => {
    const ids = Array.from(new Set((data ?? []).map((row) => row.objectId))).sort();
    return [
      { value: 'all', label: 'All Vehicles' },
      ...ids.map((id) => ({ value: id, label: id })),
    ];
  }, [data]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (data ?? []).filter((row) => {
      if (selectedYear !== 'all' && String(row.year) !== selectedYear) return false;
      if (selectedVehicle !== 'all' && row.objectId !== selectedVehicle) return false;
      if (q) {
        const matchesId = row.objectId.toLowerCase().includes(q);
        const matchesInvoice = row.invoiceRef.toLowerCase().includes(q);
        const matchesYear = String(row.year).includes(q);
        if (!matchesId && !matchesInvoice && !matchesYear) return false;
      }
      return true;
    });
  }, [data, selectedYear, selectedVehicle, searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedYear, selectedVehicle, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const paginatedRows = useMemo(() => {
    const startIdx = (currentPage - 1) * PAGE_SIZE;
    return filteredRows.slice(startIdx, startIdx + PAGE_SIZE);
  }, [filteredRows, currentPage]);

  const totals = useMemo(() => {
    return filteredRows.reduce(
      (acc, row) => ({
        mileage: acc.mileage + row.annualMileage,
        fuel: acc.fuel + row.totalAnnualFuel,
        spend: acc.spend + row.totalSpend,
        leaks: acc.leaks + row.leakCount,
      }),
      { mileage: 0, fuel: 0, spend: 0, leaks: 0 }
    );
  }, [filteredRows]);

  const exportSuffix = selectedYear === 'all' ? '2023-2025' : selectedYear;
  const { exportCSV, exportJSON, exporting, exportedFormat } = useExport(
    filteredRows,
    `annual-fuel-report-${exportSuffix}.csv`,
    EXPORT_COLUMNS
  );

  const columns = useMemo<DataTableColumn<AnnualReportRow>[]>(
    () => [
      {
        key: 'objectId',
        header: 'Vehicle',
        sortable: true,
        render: (val) => (
          <span className="font-mono text-xs font-semibold text-ink">{String(val)}</span>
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
        key: 'annualMileage',
        header: 'Annual Mileage (km)',
        align: 'right',
        sortable: true,
        render: (val) => formatNumber(Number(val)),
      },
      {
        key: 'totalAnnualFuel',
        header: 'Total Fuel (Ltr)',
        align: 'right',
        sortable: true,
        render: (val) => `${formatNumber(Number(val))} Ltr`,
      },
      {
        key: 'yearlyAvgPer100km',
        header: 'Avg/100km',
        align: 'right',
        sortable: true,
        render: (val) => `${Number(val).toFixed(2)} Ltr`,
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
        key: 'refuelCount',
        header: 'Refuels',
        align: 'right',
        sortable: true,
        render: (val) => formatNumber(Number(val)),
      },
      {
        key: 'leakCount',
        header: 'Leaks',
        align: 'right',
        sortable: true,
        render: (val) => {
          const count = Number(val);
          return count > 0 ? (
            <Badge variant="danger" size="sm">
              {count}
            </Badge>
          ) : (
            <span className="text-ink-muted">0</span>
          );
        },
      },
      {
        key: 'yoyVariance',
        header: '+ YoY Variance',
        align: 'right',
        sortable: true,
        render: (val) => {
          const variance = Number(val);
          const isPositive = variance >= 0;
          return (
            <span
              className={
                isPositive
                  ? 'inline-flex items-center gap-1 rounded-full bg-success-light px-2.5 py-0.5 text-xs font-semibold text-success-dark'
                  : 'inline-flex items-center gap-1 rounded-full bg-danger-light px-2.5 py-0.5 text-xs font-semibold text-danger-dark'
              }
            >
              {isPositive ? (
                <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {formatPercent(variance)}
            </span>
          );
        },
      },
      {
        key: 'totalSpend',
        header: '+ Total Spend (₹)',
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
      title="Annual Fuel Report / Details"
      subtitle="Yearly fleet consumption benchmarks, 12-month seasonal trend sparklines, anomaly counts, and YoY variance."
      onExport={exportCSV}
      onExportJSON={exportJSON}
      exporting={exporting}
      exportedFormat={exportedFormat}
      exportDisabled={loading || filteredRows.length === 0}
      mlBadge
      mlBadgeTooltip="Long-term AI forecasting for annual consumption & fleet budgets"
      summaryStats={
        !loading && !error ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-card border border-line/80 bg-white px-4 py-3 shadow-card">
              <p className="text-xs text-ink-muted">Annual Distance</p>
              <p className="mt-1 text-lg font-bold text-ink">{formatNumber(totals.mileage)} km</p>
            </div>
            <div className="rounded-card border border-line/80 bg-white px-4 py-3 shadow-card">
              <p className="text-xs text-ink-muted">Annual Fuel Volume</p>
              <p className="mt-1 text-lg font-bold text-ocean-strong">
                {formatNumber(totals.fuel)} Ltr
              </p>
            </div>
            <div className="rounded-card border border-line/80 bg-white px-4 py-3 shadow-card">
              <p className="text-xs text-ink-muted">Logged Leaks</p>
              <p className="mt-1 text-lg font-bold text-danger-dark">{totals.leaks} Events</p>
            </div>
            <div className="rounded-card border border-line/80 bg-white px-4 py-3 shadow-card">
              <p className="text-xs text-ink-muted">Total Annual Spend</p>
              <p className="mt-1 text-lg font-bold text-ink">{formatCurrency(totals.spend)}</p>
            </div>
          </div>
        ) : undefined
      }
      filterControls={
        <>
          <Select
            aria-label="Select fiscal year"
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            options={YEAR_OPTIONS}
            wrapperClassName="w-full sm:w-44"
          />
          <Select
            aria-label="Filter by vehicle"
            value={selectedVehicle}
            onChange={(e) => setSelectedVehicle(e.target.value)}
            options={vehicleOptions}
            wrapperClassName="w-full sm:w-44"
          />
          <Input
            aria-label="Search annual report"
            placeholder="Search vehicle, year, invoice..."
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
          title="Unable to load annual fuel report"
          message={error}
          onRetry={refetch}
          className="border-0 shadow-none"
        />
      ) : (
        <DataTable
          columns={columns}
          data={paginatedRows}
          rowKey={(row) => `${row.objectId}-${row.year}`}
          caption="Annual fleet fuel consumption and year-over-year comparison"
          emptyMessage="No annual records match your current filters."
        />
      )}
    </ReportPageLayout>
  );
}

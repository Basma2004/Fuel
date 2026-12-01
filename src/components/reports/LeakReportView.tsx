'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { format, isValid, parseISO } from 'date-fns';
import {
  AlertTriangle,
  Banknote,
  Check,
  CheckCircle2,
  Cpu,
  Download,
  Droplets,
  FileJson,
  MapPin,
  RotateCcw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import {
  Bar,
  BarChart as RechartsBarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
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
  Tooltip,
  toast,
  type DataTableColumn,
} from '@/components/ui';
import { useExport, type ExportColumn } from '@/hooks/useExport';
import { useSimulatedFetch } from '@/hooks/useSimulatedFetch';
import { formatEgp, formatNumber } from '@/lib/utils';
import { api } from '@/services/api';
import type { LeakIncidentRow, LeakResolutionStatus } from '@/types';

const PAGE_SIZE = 10;

const SEVERITY_OPTIONS = [
  { value: 'all', label: 'All Severities' },
  { value: 'high', label: 'High Severity' },
  { value: 'medium', label: 'Medium Severity' },
  { value: 'low', label: 'Low Severity' },
];

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'active', label: 'Active / Unresolved' },
  { value: 'unresolved', label: 'Unresolved Only' },
  { value: 'investigating', label: 'Investigating' },
  { value: 'resolved', label: 'Resolved' },
];

const VEHICLE_GROUP_OPTIONS = [
  { value: 'all', label: 'All Vehicle Groups' },
  { value: 'Heavy Vehicles', label: 'Heavy Vehicles' },
  { value: 'Light Vehicles', label: 'Light Vehicles' },
  { value: 'Group A', label: 'Group A' },
  { value: 'Group B', label: 'Group B' },
];

function formatIncidentTimestamp(iso: string): string {
  try {
    const parsed = parseISO(iso);
    if (!isValid(parsed)) return iso;
    return format(parsed, 'dd MMM yyyy, hh:mm a');
  } catch {
    return iso;
  }
}

interface LeakVehicleChartPoint {
  vehicleNo: string;
  volumeLostLiters: number;
  estimatedLossEgp: number;
  incidents: number;
}

interface LeakBarTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{
    payload?: LeakVehicleChartPoint;
  }>;
}

function LeakBarTooltip({ active, label, payload }: LeakBarTooltipProps) {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-xl border border-line bg-white px-3.5 py-2.5 shadow-panel">
      <p className="font-mono text-xs font-semibold text-ink">{label}</p>
      <p className="mt-1 text-xs text-ink-muted">
        {item.incidents} {item.incidents === 1 ? 'incident' : 'incidents'}
      </p>
      <div className="mt-1 space-y-0.5 text-xs">
        <p className="font-semibold text-danger-dark">
          {formatNumber(item.volumeLostLiters, 1)} Ltr lost
        </p>
        <p className="font-semibold text-ink">
          Est. Loss: {formatEgp(item.estimatedLossEgp)}
        </p>
      </div>
    </div>
  );
}

interface DetectionSlice {
  name: string;
  count: number;
  percentage: number;
  avgConfidence: number;
  color: string;
}

interface DetectionTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload?: DetectionSlice;
  }>;
}

function DetectionPieTooltip({ active, payload }: DetectionTooltipProps) {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-xl border border-line bg-white px-3.5 py-2.5 shadow-panel">
      <div className="flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: item.color }}
          aria-hidden="true"
        />
        <span className="text-xs font-semibold text-ink">{item.name}</span>
      </div>
      <p className="mt-1 text-sm font-bold text-ink">
        {item.count} incidents{' '}
        <span className="text-xs font-medium text-ink-muted">({item.percentage.toFixed(0)}%)</span>
      </p>
      <p className="mt-0.5 text-[11px] text-ink-muted">
        Avg confidence: {item.avgConfidence.toFixed(0)}%
      </p>
    </div>
  );
}

const EXPORT_COLUMNS: ExportColumn<LeakIncidentRow>[] = [
  { key: 'id', header: 'Incident ID' },
  { key: 'timestamp', header: 'Timestamp' },
  { key: 'vehicleNo', header: 'Vehicle' },
  { key: 'fleetGroup', header: 'Vehicle Group' },
  { key: 'location', header: 'Location' },
  {
    key: 'severity',
    header: 'Severity',
    format: (val) => String(val).toUpperCase(),
  },
  {
    key: 'dropRateLitersPerMin',
    header: 'Drop Rate (L/min)',
    format: (val) => Number(val).toFixed(1),
  },
  {
    key: 'volumeLostLiters',
    header: 'Volume Lost (Ltr)',
    format: (val) => Number(val).toFixed(1),
  },
  { key: 'estimatedLossEgp', header: 'Estimated Loss (EGP)' },
  {
    key: 'detectionSource',
    header: 'Detection Method',
    format: (val) => (val === 'ml_sidecar' ? 'ML / Sidecar' : 'Rule-Based'),
  },
  {
    key: 'resolutionStatus',
    header: 'Resolution Status',
    format: (val) => String(val).charAt(0).toUpperCase() + String(val).slice(1),
  },
  { key: 'notes', header: 'Notes' },
];

export function LeakReportView() {
  const [dateRange, setDateRange] = useState({ start: '2025-05-01', end: '2025-05-31' });
  const [selectedSeverity, setSelectedSeverity] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [selectedVehicle, setSelectedVehicle] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [statusOverrides, setStatusOverrides] = useState<Record<string, LeakResolutionStatus>>({});

  const { data, loading, error, refetch } = useSimulatedFetch(() => api.getLeakReport(), []);

  const incidents = useMemo<LeakIncidentRow[]>(() => {
    return (data ?? []).map((row) => ({
      ...row,
      resolutionStatus: statusOverrides[row.id] ?? row.resolutionStatus,
    }));
  }, [data, statusOverrides]);

  const vehicleOptions = useMemo(() => {
    const pool =
      selectedGroup === 'all'
        ? incidents
        : incidents.filter((r) => r.fleetGroup === selectedGroup);
    const names = Array.from(new Set(pool.map((r) => r.vehicleNo))).sort();
    return [
      {
        value: 'all',
        label: selectedGroup === 'all' ? 'All Vehicles' : `All in ${selectedGroup}`,
      },
      ...names.map((v) => ({ value: v, label: v })),
    ];
  }, [incidents, selectedGroup]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return incidents.filter((row) => {
      if (row.date < dateRange.start || row.date > dateRange.end) return false;
      if (selectedSeverity !== 'all' && row.severity !== selectedSeverity) return false;
      if (selectedStatus === 'active' && row.resolutionStatus === 'resolved') return false;
      if (
        selectedStatus !== 'all' &&
        selectedStatus !== 'active' &&
        row.resolutionStatus !== selectedStatus
      ) {
        return false;
      }
      if (selectedGroup !== 'all' && row.fleetGroup !== selectedGroup) return false;
      if (selectedVehicle !== 'all' && row.vehicleNo !== selectedVehicle) return false;
      if (q) {
        const matches =
          row.id.toLowerCase().includes(q) ||
          row.vehicleNo.toLowerCase().includes(q) ||
          row.fleetGroup.toLowerCase().includes(q) ||
          row.location.toLowerCase().includes(q) ||
          row.notes.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [
    incidents,
    dateRange.start,
    dateRange.end,
    selectedSeverity,
    selectedStatus,
    selectedGroup,
    selectedVehicle,
    searchQuery,
  ]);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    dateRange.start,
    dateRange.end,
    selectedSeverity,
    selectedStatus,
    selectedGroup,
    selectedVehicle,
    searchQuery,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const paginatedRows = useMemo(() => {
    const startIdx = (currentPage - 1) * PAGE_SIZE;
    return filteredRows.slice(startIdx, startIdx + PAGE_SIZE);
  }, [filteredRows, currentPage]);

  const kpis = useMemo(() => {
    const totalLeakedVolume = filteredRows.reduce((sum, r) => sum + r.volumeLostLiters, 0);
    const totalIncidents = filteredRows.length;
    const totalLossEgp = filteredRows.reduce((sum, r) => sum + r.estimatedLossEgp, 0);
    const activeUnresolvedCount = filteredRows.filter(
      (r) => r.resolutionStatus !== 'resolved'
    ).length;
    const highSeverityCount = filteredRows.filter((r) => r.severity === 'high').length;

    return {
      totalLeakedVolume,
      totalIncidents,
      totalLossEgp,
      activeUnresolvedCount,
      highSeverityCount,
    };
  }, [filteredRows]);

  const vehicleChartData = useMemo<LeakVehicleChartPoint[]>(() => {
    const byVehicle = new Map<string, LeakVehicleChartPoint>();
    for (const row of filteredRows) {
      const existing = byVehicle.get(row.vehicleNo) ?? {
        vehicleNo: row.vehicleNo,
        volumeLostLiters: 0,
        estimatedLossEgp: 0,
        incidents: 0,
      };
      existing.volumeLostLiters += row.volumeLostLiters;
      existing.estimatedLossEgp += row.estimatedLossEgp;
      existing.incidents += 1;
      byVehicle.set(row.vehicleNo, existing);
    }
    return Array.from(byVehicle.values())
      .sort((a, b) => b.volumeLostLiters - a.volumeLostLiters)
      .slice(0, 8);
  }, [filteredRows]);

  const detectionBreakdown = useMemo<DetectionSlice[]>(() => {
    const mlRows = filteredRows.filter((r) => r.detectionSource === 'ml_sidecar');
    const ruleRows = filteredRows.filter((r) => r.detectionSource === 'rule_based');
    const total = filteredRows.length;

    const avgConf = (rows: LeakIncidentRow[]) =>
      rows.length > 0
        ? rows.reduce((sum, r) => sum + r.confidencePercent, 0) / rows.length
        : 0;

    return [
      {
        name: 'ML / Sidecar Detection',
        count: mlRows.length,
        percentage: total > 0 ? (mlRows.length / total) * 100 : 0,
        avgConfidence: avgConf(mlRows),
        color: '#2A7EBD',
      },
      {
        name: 'Rule-Based Detection',
        count: ruleRows.length,
        percentage: total > 0 ? (ruleRows.length / total) * 100 : 0,
        avgConfidence: avgConf(ruleRows),
        color: '#C98A1B',
      },
    ];
  }, [filteredRows]);

  const { exportCSV, exportJSON, exporting, exportedFormat } = useExport(
    filteredRows,
    `leak-report-${dateRange.start}_to_${dateRange.end}.csv`,
    EXPORT_COLUMNS
  );

  const handleGroupChange = (group: string) => {
    setSelectedGroup(group);
    setSelectedVehicle('all');
  };

  const handleMarkResolved = (incidentId: string, vehicleNo: string) => {
    setStatusOverrides((prev) => ({ ...prev, [incidentId]: 'resolved' }));
    toast.success(`Leak incident ${incidentId} (${vehicleNo}) marked as resolved.`);
  };

  const handleResetFilters = () => {
    setDateRange({ start: '2025-05-01', end: '2025-05-31' });
    setSelectedSeverity('all');
    setSelectedStatus('all');
    setSelectedGroup('all');
    setSelectedVehicle('all');
    setSearchQuery('');
  };

  const hasActiveFilters =
    dateRange.start !== '2025-05-01' ||
    dateRange.end !== '2025-05-31' ||
    selectedSeverity !== 'all' ||
    selectedStatus !== 'all' ||
    selectedGroup !== 'all' ||
    selectedVehicle !== 'all' ||
    searchQuery.trim() !== '';

  const columns = useMemo<DataTableColumn<LeakIncidentRow>[]>(
    () => [
      {
        key: 'timestamp',
        header: 'Timestamp',
        sortable: true,
        render: (val, row) => (
          <div>
            <span className="whitespace-nowrap text-xs font-semibold text-ink">
              {formatIncidentTimestamp(String(val))}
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
        header: 'Location',
        sortable: true,
        render: (val, row) => (
          <Tooltip content={row.notes} position="top">
            <div className="max-w-[220px] cursor-help">
              <p className="flex items-center gap-1 truncate text-xs font-medium text-ink">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-danger" aria-hidden="true" />
                <span className="truncate">{String(val)}</span>
              </p>
              <p className="mt-0.5 truncate text-[11px] text-ink-muted">{row.notes}</p>
            </div>
          </Tooltip>
        ),
      },
      {
        key: 'severity',
        header: 'Severity',
        sortable: true,
        render: (val) => {
          const sev = String(val);
          const variant =
            sev === 'high' ? 'danger' : sev === 'medium' ? 'warning' : 'info';
          return (
            <Badge variant={variant} size="sm" dot pulse={sev === 'high'}>
              {sev.charAt(0).toUpperCase() + sev.slice(1)}
            </Badge>
          );
        },
      },
      {
        key: 'volumeLostLiters',
        header: 'Drop Rate / Volume Lost',
        align: 'right',
        sortable: true,
        render: (val, row) => (
          <div className="text-right">
            <span className="font-semibold text-danger-dark">
              -{formatNumber(Number(val), 1)} Ltr
            </span>
            <p className="text-[11px] text-ink-muted">
              {row.dropRateLitersPerMin.toFixed(1)} L/min
            </p>
          </div>
        ),
      },
      {
        key: 'estimatedLossEgp',
        header: 'Estimated Loss',
        align: 'right',
        sortable: true,
        render: (val) => (
          <span className="font-semibold text-ink">{formatEgp(Number(val))}</span>
        ),
      },
      {
        key: 'detectionSource',
        header: 'Detection',
        sortable: true,
        render: (val, row) =>
          val === 'ml_sidecar' ? (
            <Badge variant="info" size="sm" icon={<Cpu className="h-3 w-3" />}>
              ML / Sidecar ({row.confidencePercent}%)
            </Badge>
          ) : (
            <Badge variant="warning" size="sm" icon={<ShieldAlert className="h-3 w-3" />}>
              Rule-Based ({row.confidencePercent}%)
            </Badge>
          ),
      },
      {
        key: 'resolutionStatus',
        header: 'Resolution Status',
        sortable: true,
        render: (val, row) => {
          const status = String(val) as LeakResolutionStatus;
          if (status === 'resolved') {
            return (
              <Badge variant="success" size="sm" icon={<CheckCircle2 className="h-3 w-3" />}>
                Resolved
              </Badge>
            );
          }
          return (
            <div className="flex items-center gap-2">
              <Badge
                variant={status === 'unresolved' ? 'danger' : 'warning'}
                size="sm"
                dot
                pulse={status === 'unresolved'}
              >
                {status === 'unresolved' ? 'Unresolved' : 'Investigating'}
              </Badge>
              <button
                type="button"
                onClick={() => handleMarkResolved(row.id, row.vehicleNo)}
                className="rounded-lg border border-line bg-white px-2 py-1 text-[11px] font-semibold text-ocean-strong transition-colors hover:border-ocean hover:bg-primary-50"
              >
                Resolve
              </button>
            </div>
          );
        },
      },
    ],
    []
  );

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div>
        <h2 className="text-xl font-bold text-ink">Leak Report</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Monitor suspected fuel leaks and unauthorized drains detected by rule-based thresholds
          and ML sidecar models, with estimated EGP loss and resolution tracking.
        </p>
      </div>

      {/* Summary KPI Cards */}
      {loading ? (
        <section
          aria-label="Leak summary KPIs"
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
          title="Unable to load leak report"
          message={error}
          onRetry={refetch}
        />
      ) : (
        <>
          <section
            aria-label="Leak summary KPIs"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <div className="rounded-card border border-line/80 bg-white p-5 shadow-card">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  Total Estimated Leaked Volume
                </p>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-danger-light text-danger-dark">
                  <Droplets className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-danger-dark">
                {formatNumber(kpis.totalLeakedVolume, 1)} Ltr
              </p>
              <p className="mt-2 text-xs text-ink-muted">
                Cumulative unexplained tank drops in range
              </p>
            </div>

            <div className="rounded-card border border-line/80 bg-white p-5 shadow-card">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  Total Leak Incidents
                </p>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-warning-light text-warning-dark">
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-ink">
                {formatNumber(kpis.totalIncidents, 0)}{' '}
                <span className="text-sm font-semibold text-ink-muted">Incidents</span>
              </p>
              <p className="mt-2 text-xs text-ink-muted">
                {kpis.highSeverityCount} high-severity{' '}
                {kpis.highSeverityCount === 1 ? 'event' : 'events'}
              </p>
            </div>

            <div className="rounded-card border border-line/80 bg-white p-5 shadow-card">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  Estimated Financial Loss
                </p>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-danger-light text-danger-dark">
                  <Banknote className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-ink">
                {formatEgp(kpis.totalLossEgp)}
              </p>
              <p className="mt-2 text-xs text-ink-muted">
                Calculated at current EGP diesel benchmark
              </p>
            </div>

            <div className="rounded-card border border-line/80 bg-white p-5 shadow-card">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  Active / Unresolved Leaks
                </p>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ECEFFA] text-royal">
                  <ShieldAlert className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <div className="mt-3 flex items-center gap-2.5">
                <p
                  className={
                    kpis.activeUnresolvedCount > 0
                      ? 'text-2xl font-bold tracking-tight text-danger-dark'
                      : 'text-2xl font-bold tracking-tight text-success-dark'
                  }
                >
                  {formatNumber(kpis.activeUnresolvedCount, 0)}
                </p>
                <Badge
                  variant={kpis.activeUnresolvedCount > 0 ? 'danger' : 'success'}
                  size="sm"
                  dot
                  pulse={kpis.activeUnresolvedCount > 0}
                >
                  {kpis.activeUnresolvedCount > 0 ? 'Action Required' : 'All Resolved'}
                </Badge>
              </div>
              <p className="mt-2 text-xs text-ink-muted">
                Includes open unresolved &amp; investigating cases
              </p>
            </div>
          </section>

          {/* Filters & Export Bar */}
          <section
            aria-label="Leak report filters and export actions"
            className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line/80 bg-white p-4 shadow-card"
          >
            <div className="flex flex-wrap items-center gap-3">
              <DateRangePicker
                startDate={dateRange.start}
                endDate={dateRange.end}
                onChange={(start, end) => setDateRange({ start, end })}
              />

              <Select
                aria-label="Filter by severity"
                value={selectedSeverity}
                onChange={(e) => setSelectedSeverity(e.target.value)}
                options={SEVERITY_OPTIONS}
                wrapperClassName="w-full sm:w-40"
              />

              <Select
                aria-label="Filter by resolution status"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                options={STATUS_OPTIONS}
                wrapperClassName="w-full sm:w-44"
              />

              <Select
                aria-label="Filter by vehicle group"
                value={selectedGroup}
                onChange={(e) => handleGroupChange(e.target.value)}
                options={VEHICLE_GROUP_OPTIONS}
                wrapperClassName="w-full sm:w-44"
              />

              <Select
                aria-label="Filter by specific vehicle"
                value={selectedVehicle}
                onChange={(e) => setSelectedVehicle(e.target.value)}
                options={vehicleOptions}
                wrapperClassName="w-full sm:w-40"
              />

              <Input
                aria-label="Search leak incidents"
                placeholder="Search vehicle, location, notes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftIcon={<Search className="h-4 w-4" />}
                wrapperClassName="w-full sm:w-52"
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

          {/* Visual Charts Row: Leaked Volume by Vehicle + Detection Source Split */}
          <section
            aria-label="Leak analytics charts"
            className="grid grid-cols-1 gap-6 xl:grid-cols-3"
          >
            <ChartCard
              title="Leaked Fuel Volume by Vehicle (Liters)"
              subtitle="Vehicles with highest cumulative suspected fuel loss"
              className="xl:col-span-2"
              ariaLabel="Leaked fuel volume by vehicle chart"
            >
              <ResponsiveContainer width="100%" height={280}>
                <RechartsBarChart
                  data={vehicleChartData}
                  margin={{ top: 10, right: 16, left: 0, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#DDE3EA" vertical={false} />
                  <XAxis
                    dataKey="vehicleNo"
                    tick={{ fontSize: 11, fill: '#4A5872' }}
                    tickLine={false}
                    axisLine={{ stroke: '#DDE3EA' }}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#4A5872' }}
                    tickLine={false}
                    axisLine={false}
                    width={48}
                    tickFormatter={(val: number) => `${val}L`}
                  />
                  <RechartsTooltip
                    content={<LeakBarTooltip />}
                    cursor={{ fill: '#EEF2F6', opacity: 0.6 }}
                  />
                  <Bar
                    dataKey="volumeLostLiters"
                    name="Volume Lost (Ltr)"
                    fill="#C2413A"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={36}
                  />
                </RechartsBarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard
              title="Detection Method Breakdown"
              subtitle="ML / Sidecar anomaly model vs. Rule-Based threshold alerts"
              ariaLabel="Leak detection method breakdown"
            >
              <div className="flex flex-col gap-3">
                <div className="relative h-[195px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={detectionBreakdown}
                        dataKey="count"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius="60%"
                        outerRadius="86%"
                        paddingAngle={3}
                        stroke="none"
                      >
                        {detectionBreakdown.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <RechartsTooltip content={<DetectionPieTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center"
                  >
                    <span className="text-xl font-bold leading-tight text-ink">
                      {kpis.totalIncidents}
                    </span>
                    <span className="mt-0.5 text-[11px] font-medium text-ink-muted">
                      Incidents
                    </span>
                  </div>
                </div>

                <ul className="space-y-2 border-t border-line/70 pt-3">
                  {detectionBreakdown.map((item) => (
                    <li
                      key={item.name}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="flex min-w-0 items-center gap-2 text-ink">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: item.color }}
                          aria-hidden="true"
                        />
                        <span className="truncate font-medium">{item.name}</span>
                      </span>
                      <span className="shrink-0 font-semibold text-ink">
                        {item.count}{' '}
                        <span className="font-normal text-ink-muted">
                          ({item.percentage.toFixed(0)}%)
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </ChartCard>
          </section>

          {/* Leak Incident Log Table */}
          <Card
            title="Leak Incident Log"
            subtitle={`Showing ${filteredRows.length} leak ${filteredRows.length === 1 ? 'incident' : 'incidents'} — hover a location to read diagnostics or click Resolve to close an active case.`}
            noPadding
          >
            <DataTable
              columns={columns}
              data={paginatedRows}
              rowKey={(row) => row.id}
              rowClassName={(row) =>
                row.resolutionStatus === 'unresolved' && row.severity === 'high'
                  ? 'bg-danger-light/25 hover:bg-danger-light/40'
                  : ''
              }
              caption="Fleet fuel leak incident log"
              emptyMessage="No leak incidents match your current filters."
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

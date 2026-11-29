'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { format, formatDistance, formatDistanceToNow, isValid, parseISO } from 'date-fns';
import {
  AlertTriangle,
  Check,
  CheckCheck,
  Download,
  Droplets,
  Fuel,
  Search,
  TrendingDown,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataTable,
  DateRangePicker,
  EmptyState,
  ErrorState,
  Input,
  Pagination,
  Select,
  Skeleton,
  Tooltip,
  toast,
  type BadgeVariant,
  type DataTableColumn,
} from '@/components/ui';
import { useExport, type ExportColumn } from '@/hooks/useExport';
import { useSimulatedFetch } from '@/hooks/useSimulatedFetch';
import { API_CONFIG, api } from '@/services/api';
import { cn } from '@/lib/utils';
import type { AlertItem, AlertStatus, AlertType } from '@/types';

const PAGE_SIZE = 20;
const MOCK_SNAPSHOT_TIME = parseISO('2025-05-31T09:00:00Z');

interface AlertVisualMeta {
  label: string;
  variant: BadgeVariant;
  icon: React.ReactNode;
  cardAccent: string;
}

const ALERT_TYPE_META: Record<AlertType, AlertVisualMeta> = {
  full_tank: {
    label: 'Full Tank',
    variant: 'info',
    icon: <Droplets className="h-3.5 w-3.5" />,
    cardAccent: 'bg-primary-50 text-ocean-strong',
  },
  sudden_decrease: {
    label: 'Sudden Decrease',
    variant: 'danger',
    icon: <TrendingDown className="h-3.5 w-3.5" />,
    cardAccent: 'bg-danger-light text-danger-dark',
  },
  low_level: {
    label: 'Low Level Tank',
    variant: 'warning',
    icon: <AlertTriangle className="h-3.5 w-3.5" />,
    cardAccent: 'bg-warning-light text-warning-dark',
  },
  refuel: {
    label: 'Refuel Event',
    variant: 'success',
    icon: <Fuel className="h-3.5 w-3.5" />,
    cardAccent: 'bg-success-light text-success-dark',
  },
};

const ALERT_TYPE_OPTIONS = [
  { value: 'all', label: 'All Alert Types' },
  { value: 'full_tank', label: 'Full Tank' },
  { value: 'sudden_decrease', label: 'Sudden Decrease' },
  { value: 'low_level', label: 'Low Level Tank' },
  { value: 'refuel', label: 'Refuel Event' },
];

const ALERT_STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'unacknowledged', label: 'Unacknowledged' },
  { value: 'acknowledged', label: 'Acknowledged' },
];

const EXPORT_COLUMNS: ExportColumn<AlertItem>[] = [
  { key: 'id', header: 'Alert ID' },
  {
    key: 'type',
    header: 'Alert Type',
    format: (val) => ALERT_TYPE_META[val as AlertType]?.label ?? String(val),
  },
  { key: 'vehicleNo', header: 'Vehicle No.' },
  { key: 'severity', header: 'Severity' },
  { key: 'message', header: 'Message' },
  { key: 'timestamp', header: 'Timestamp' },
  { key: 'status', header: 'Status' },
];

function formatRelativeTime(isoTimestamp: string): string {
  try {
    const parsed = parseISO(isoTimestamp);
    if (!isValid(parsed)) return isoTimestamp;
    if (API_CONFIG.USE_MOCK) {
      return formatDistance(parsed, MOCK_SNAPSHOT_TIME, { addSuffix: true });
    }
    return formatDistanceToNow(parsed, { addSuffix: true });
  } catch {
    return isoTimestamp;
  }
}

function formatExactTime(isoTimestamp: string): string {
  try {
    const parsed = parseISO(isoTimestamp);
    if (!isValid(parsed)) return isoTimestamp;
    return format(parsed, 'dd MMM yyyy, HH:mm');
  } catch {
    return isoTimestamp;
  }
}

export function AlertsView() {
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dateRange, setDateRange] = useState({ start: '2025-05-01', end: '2025-05-31' });
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const { data, loading, error, refetch } = useSimulatedFetch(() => api.getAlerts(), []);

  useEffect(() => {
    if (data) {
      setAlerts(data);
    }
  }, [data]);

  const showFeedback = useCallback((msg: string) => {
    setFeedbackMessage(msg);
    toast.success(msg);
    setTimeout(() => {
      setFeedbackMessage((current) => (current === msg ? null : current));
    }, 3000);
  }, []);

  const handleAcknowledge = useCallback(
    (alertId: string, vehicleNo: string) => {
      setAlerts((prev) =>
        prev.map((item) =>
          item.id === alertId ? { ...item, status: 'acknowledged' as AlertStatus } : item
        )
      );
      showFeedback(`Alert for ${vehicleNo} marked as acknowledged.`);
    },
    [showFeedback]
  );

  const handleAcknowledgeAllVisible = () => {
    const unackIds = new Set(
      filteredAlerts.filter((a) => a.status === 'unacknowledged').map((a) => a.id)
    );
    if (unackIds.size === 0) return;

    setAlerts((prev) =>
      prev.map((item) =>
        unackIds.has(item.id) ? { ...item, status: 'acknowledged' as AlertStatus } : item
      )
    );
    showFeedback(`Marked ${unackIds.size} alerts as acknowledged.`);
  };

  const toggleExpand = useCallback((id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const countsByType = useMemo(() => {
    const counts: Record<AlertType, number> = {
      full_tank: 0,
      sudden_decrease: 0,
      low_level: 0,
      refuel: 0,
    };
    alerts.forEach((a) => {
      counts[a.type] += 1;
    });
    return counts;
  }, [alerts]);

  const unacknowledgedCount = useMemo(
    () => alerts.filter((a) => a.status === 'unacknowledged').length,
    [alerts]
  );

  const filteredAlerts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return alerts.filter((item) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;

      const itemDate = item.timestamp.slice(0, 10);
      if (itemDate < dateRange.start || itemDate > dateRange.end) return false;

      if (q) {
        const matchesVehicle = item.vehicleNo.toLowerCase().includes(q);
        const matchesMessage = item.message.toLowerCase().includes(q);
        const matchesId = item.id.toLowerCase().includes(q);
        if (!matchesVehicle && !matchesMessage && !matchesId) return false;
      }
      return true;
    });
  }, [alerts, typeFilter, statusFilter, dateRange.start, dateRange.end, searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [typeFilter, statusFilter, dateRange.start, dateRange.end, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredAlerts.length / PAGE_SIZE));
  const paginatedAlerts = useMemo(() => {
    const startIdx = (currentPage - 1) * PAGE_SIZE;
    return filteredAlerts.slice(startIdx, startIdx + PAGE_SIZE);
  }, [filteredAlerts, currentPage]);

  const { exportCSV, exporting, exportedFormat } = useExport(
    filteredAlerts,
    `alerts-export-${dateRange.end}.csv`,
    EXPORT_COLUMNS
  );

  const columns = useMemo<DataTableColumn<AlertItem>[]>(
    () => [
      {
        key: 'type',
        header: 'Alert Type',
        sortable: true,
        render: (val, row) => {
          const meta = ALERT_TYPE_META[val as AlertType];
          return (
            <Badge
              variant={meta.variant}
              icon={meta.icon}
              aria-label={`Alert type: ${meta.label}, severity: ${row.severity}`}
            >
              {meta.label}
            </Badge>
          );
        },
      },
      {
        key: 'vehicleNo',
        header: 'Vehicle',
        sortable: true,
        render: (val) => (
          <span className="font-mono text-xs font-semibold text-ink">{String(val)}</span>
        ),
      },
      {
        key: 'message',
        header: 'Message',
        className: 'whitespace-normal max-w-sm',
        render: (val, row) => {
          const text = String(val);
          const isExpanded = Boolean(expandedIds[row.id]);
          const isLong = text.length > 62;
          return (
            <div className="text-xs leading-relaxed text-ink">
              <span>{isLong && !isExpanded ? `${text.slice(0, 62)}...` : text}</span>
              {isLong ? (
                <button
                  type="button"
                  onClick={() => toggleExpand(row.id)}
                  className="ml-1.5 font-semibold text-ocean-strong hover:text-royal hover:underline"
                >
                  {isExpanded ? 'Less' : 'More'}
                </button>
              ) : null}
            </div>
          );
        },
      },
      {
        key: 'timestamp',
        header: 'Timestamp',
        sortable: true,
        render: (val) => {
          const iso = String(val);
          return (
            <Tooltip content={formatExactTime(iso)} position="left">
              <span className="cursor-help text-xs text-ink-muted">
                {formatRelativeTime(iso)}
              </span>
            </Tooltip>
          );
        },
      },
      {
        key: 'status',
        header: 'Status',
        sortable: true,
        render: (val) =>
          val === 'unacknowledged' ? (
            <Badge variant="info" dot pulse>
              Unacknowledged
            </Badge>
          ) : (
            <Badge variant="neutral">Acknowledged</Badge>
          ),
      },
      {
        key: 'action',
        header: 'Action',
        align: 'right',
        render: (_val, row) =>
          row.status === 'unacknowledged' ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleAcknowledge(row.id, row.vehicleNo)}
              aria-label={`Acknowledge alert ${row.id} for vehicle ${row.vehicleNo}`}
              leftIcon={<Check className="h-3.5 w-3.5" />}
            >
              Acknowledge
            </Button>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted">
              <CheckCheck className="h-3.5 w-3.5 text-success-dark" aria-hidden="true" />
              Reviewed
            </span>
          ),
      },
    ],
    [expandedIds, handleAcknowledge, toggleExpand]
  );

  const visibleUnackCount = useMemo(
    () => filteredAlerts.filter((a) => a.status === 'unacknowledged').length,
    [filteredAlerts]
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-bold text-ink">Alerts</h2>
              {!loading ? (
                <Badge variant={unacknowledgedCount > 0 ? 'danger' : 'success'} dot pulse={unacknowledgedCount > 0}>
                  {unacknowledgedCount} Unacknowledged
                </Badge>
              ) : null}
            </div>
            <p className="mt-1 text-sm text-ink-muted">
              Instant notifications for fuel drops, low tanks, full fills, and refuel events.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {visibleUnackCount > 0 ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={handleAcknowledgeAllVisible}
              leftIcon={<CheckCheck className="h-4 w-4" />}
            >
              Acknowledge Visible ({visibleUnackCount})
            </Button>
          ) : null}

          <Button
            variant="primary"
            size="md"
            loading={exporting}
            disabled={loading || filteredAlerts.length === 0}
            onClick={exportCSV}
            leftIcon={
              exportedFormat === 'csv' ? (
                <Check className="h-4 w-4" />
              ) : (
                <Download className="h-4 w-4" />
              )
            }
          >
            {exportedFormat === 'csv' ? 'Alerts Exported' : 'Export Alerts'}
          </Button>
        </div>
      </div>

      {/* Live status feedback banner */}
      {feedbackMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-card border border-success/30 bg-success-light px-4 py-2.5 text-sm font-medium text-success-dark animate-fadeIn"
        >
          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{feedbackMessage}</span>
        </div>
      ) : null}

      {/* 4 Alert Type Summary Cards (interactive quick filters) */}
      <section
        aria-label="Alert counts by type"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        {(Object.keys(ALERT_TYPE_META) as AlertType[]).map((type) => {
          const meta = ALERT_TYPE_META[type];
          const isSelected = typeFilter === type;
          return (
            <button
              key={type}
              type="button"
              onClick={() => setTypeFilter((prev) => (prev === type ? 'all' : type))}
              aria-pressed={isSelected}
              className={cn(
                'flex items-center justify-between rounded-card border bg-white p-4 text-left shadow-card transition-all duration-150 hover:shadow-card-hover',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean',
                isSelected ? 'border-ocean ring-1 ring-ocean/30' : 'border-line/80'
              )}
            >
              <div>
                <p className="text-xs font-medium text-ink-muted">{meta.label}</p>
                <p className="mt-1 text-2xl font-bold text-ink">{countsByType[type]}</p>
              </div>
              <span
                aria-hidden="true"
                className={cn(
                  'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                  meta.cardAccent
                )}
              >
                {meta.icon}
              </span>
            </button>
          );
        })}
      </section>

      {/* Filter Bar */}
      <section
        aria-label="Alert filters"
        className="flex flex-wrap items-center gap-3 rounded-card border border-line/80 bg-white p-4 shadow-card"
      >
        <Select
          aria-label="Filter by alert type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          options={ALERT_TYPE_OPTIONS}
          wrapperClassName="w-full sm:w-44"
        />
        <Select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          options={ALERT_STATUS_OPTIONS}
          wrapperClassName="w-full sm:w-44"
        />
        <DateRangePicker
          startDate={dateRange.start}
          endDate={dateRange.end}
          onChange={(start, end) => setDateRange({ start, end })}
        />
        <Input
          aria-label="Search alerts"
          placeholder="Search vehicle or alert..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          leftIcon={<Search className="h-4 w-4" />}
          wrapperClassName="w-full sm:w-56"
        />
      </section>

      {/* Alert Feed Table (Desktop) & Card List (Mobile) */}
      <Card noPadding>
        {loading ? (
          <Skeleton variant="table-row" count={10} />
        ) : error ? (
          <ErrorState
            title="Unable to load alerts"
            message={error}
            onRetry={refetch}
            className="border-0 shadow-none"
          />
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block">
              <DataTable
                columns={columns}
                data={paginatedAlerts}
                rowKey={(row) => row.id}
                rowClassName={(row) =>
                  row.status === 'unacknowledged' ? 'bg-primary-50/35' : ''
                }
                caption="Fleet fuel anomaly and event alerts"
                emptyMessage="No alerts match the selected filters."
              />
            </div>

            {/* Mobile Card Feed */}
            <div className="divide-y divide-line/70 md:hidden">
              {paginatedAlerts.length === 0 ? (
                <EmptyState
                  compact
                  title="No matching alerts"
                  message="No alerts match your current filters."
                />
              ) : (
                paginatedAlerts.map((item) => {
                  const meta = ALERT_TYPE_META[item.type];
                  return (
                    <div
                      key={item.id}
                      className={cn(
                        'space-y-2.5 p-4',
                        item.status === 'unacknowledged' && 'bg-primary-50/30'
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant={meta.variant} icon={meta.icon} size="sm">
                          {meta.label}
                        </Badge>
                        <span className="font-mono text-xs font-bold text-ink">
                          {item.vehicleNo}
                        </span>
                      </div>

                      <p className="text-xs leading-relaxed text-ink">{item.message}</p>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] text-ink-muted">
                          {formatRelativeTime(item.timestamp)} &middot;{' '}
                          {formatExactTime(item.timestamp)}
                        </span>

                        {item.status === 'unacknowledged' ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleAcknowledge(item.id, item.vehicleNo)}
                            leftIcon={<Check className="h-3.5 w-3.5" />}
                          >
                            Acknowledge
                          </Button>
                        ) : (
                          <Badge variant="neutral" size="sm">
                            Acknowledged
                          </Badge>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}

        {!loading && !error && filteredAlerts.length > 0 ? (
          <Card.Footer className="bg-offwhite/60">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={filteredAlerts.length}
              pageSize={PAGE_SIZE}
              onPageChange={setCurrentPage}
              className="w-full"
            />
          </Card.Footer>
        ) : null}
      </Card>
    </div>
  );
}

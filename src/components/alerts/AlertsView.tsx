'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { format, formatDistance, formatDistanceToNow, isValid, parseISO } from 'date-fns';
import {
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCheck,
  Download,
  Droplets,
  Fuel,
  Search,
  SignalHigh,
  TrendingDown,
} from 'lucide-react';
import { AreaChart } from '@/components/charts';
import { useTranslation } from '@/components/providers/LanguageProvider';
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
import type { AlertItem, AlertStatus, AlertType, TimeSeriesDataPoint } from '@/types';

const PAGE_SIZE = 20;
const MOCK_SNAPSHOT_TIME = parseISO('2025-05-31T09:00:00Z');

const ALL_ALERT_TYPES: AlertType[] = [
  'full_tank',
  'sudden_decrease',
  'low_level',
  'refuel',
  'mobile_plan_expiration',
  'mobile_data_limit',
];

interface AlertVisualMeta {
  variant: BadgeVariant;
  icon: React.ReactNode;
  cardAccent: string;
  chartColor: string;
}

const ALERT_VISUALS: Record<AlertType, AlertVisualMeta> = {
  full_tank: {
    variant: 'info',
    icon: <Droplets className="h-3.5 w-3.5" />,
    cardAccent: 'bg-primary-50 text-ocean-strong',
    chartColor: '#2A7EBD',
  },
  sudden_decrease: {
    variant: 'danger',
    icon: <TrendingDown className="h-3.5 w-3.5" />,
    cardAccent: 'bg-danger-light text-danger-dark',
    chartColor: '#C2413A',
  },
  low_level: {
    variant: 'warning',
    icon: <AlertTriangle className="h-3.5 w-3.5" />,
    cardAccent: 'bg-warning-light text-warning-dark',
    chartColor: '#C98A1B',
  },
  refuel: {
    variant: 'success',
    icon: <Fuel className="h-3.5 w-3.5" />,
    cardAccent: 'bg-success-light text-success-dark',
    chartColor: '#1E6A4C',
  },
  mobile_plan_expiration: {
    variant: 'warning',
    icon: <CalendarClock className="h-3.5 w-3.5" />,
    cardAccent: 'bg-[#F3EEFA] text-[#6B3FA0]',
    chartColor: '#7C3AED',
  },
  mobile_data_limit: {
    variant: 'danger',
    icon: <SignalHigh className="h-3.5 w-3.5" />,
    cardAccent: 'bg-[#ECEFFA] text-royal',
    chartColor: '#283A88',
  },
};

const EXPORT_COLUMNS: ExportColumn<AlertItem>[] = [
  { key: 'id', header: 'Alert ID' },
  { key: 'type', header: 'Alert Type' },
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
  const { isRTL, t } = useTranslation();
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dateRange, setDateRange] = useState({ start: '2025-05-01', end: '2025-05-31' });
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const alertTypeOptions = useMemo(
    () => [
      { value: 'all', label: t.alerts.allAlertTypes },
      { value: 'full_tank', label: t.alerts.types.full_tank },
      { value: 'sudden_decrease', label: t.alerts.types.sudden_decrease },
      { value: 'low_level', label: t.alerts.types.low_level },
      { value: 'refuel', label: t.alerts.types.refuel },
      { value: 'mobile_plan_expiration', label: t.alerts.types.mobile_plan_expiration },
      { value: 'mobile_data_limit', label: t.alerts.types.mobile_data_limit },
    ],
    [t]
  );

  const alertStatusOptions = useMemo(
    () => [
      { value: 'all', label: t.alerts.allStatuses },
      { value: 'unacknowledged', label: t.alerts.unacknowledged },
      { value: 'acknowledged', label: t.alerts.acknowledged },
    ],
    [t]
  );

  const { data, loading, error, refetch } = useSimulatedFetch(() => api.getAlerts(), []);

  useEffect(() => {
    if (data) {
      setAlerts([...data].sort((a, b) => b.timestamp.localeCompare(a.timestamp)));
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
      showFeedback(`${t.alerts.ackSingleToast} ${vehicleNo}`);
    },
    [showFeedback, t]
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
    showFeedback(t.alerts.ackAllToast);
  };

  const toggleExpand = useCallback((id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const dateScopedAlerts = useMemo(() => {
    return alerts.filter((item) => {
      const itemDate = item.timestamp.slice(0, 10);
      return itemDate >= dateRange.start && itemDate <= dateRange.end;
    });
  }, [alerts, dateRange.start, dateRange.end]);

  const countsByType = useMemo(() => {
    const counts: Record<AlertType, { total: number; active: number }> = {
      full_tank: { total: 0, active: 0 },
      sudden_decrease: { total: 0, active: 0 },
      low_level: { total: 0, active: 0 },
      refuel: { total: 0, active: 0 },
      mobile_plan_expiration: { total: 0, active: 0 },
      mobile_data_limit: { total: 0, active: 0 },
    };
    dateScopedAlerts.forEach((a) => {
      counts[a.type].total += 1;
      if (a.status === 'unacknowledged') {
        counts[a.type].active += 1;
      }
    });
    return counts;
  }, [dateScopedAlerts]);

  const alertTrendSeries = useMemo(() => {
    const uniqueDates = Array.from(
      new Set(dateScopedAlerts.map((a) => a.timestamp.slice(0, 10)))
    ).sort((a, b) => a.localeCompare(b));

    const series: Record<AlertType, TimeSeriesDataPoint[]> = {
      full_tank: [],
      sudden_decrease: [],
      low_level: [],
      refuel: [],
      mobile_plan_expiration: [],
      mobile_data_limit: [],
    };

    ALL_ALERT_TYPES.forEach((type) => {
      const byDate = new Map<string, number>();
      dateScopedAlerts.forEach((item) => {
        if (item.type !== type) return;
        const d = item.timestamp.slice(0, 10);
        byDate.set(d, (byDate.get(d) ?? 0) + 1);
      });
      series[type] = uniqueDates.map((date) => ({
        date,
        value: byDate.get(date) ?? 0,
      }));
    });

    return series;
  }, [dateScopedAlerts]);

  const unacknowledgedCount = useMemo(
    () => alerts.filter((a) => a.status === 'unacknowledged').length,
    [alerts]
  );

  const filteredAlerts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dateScopedAlerts.filter((item) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;

      if (q) {
        const matchesVehicle = item.vehicleNo.toLowerCase().includes(q);
        const matchesMessage = item.message.toLowerCase().includes(q);
        const matchesId = item.id.toLowerCase().includes(q);
        if (!matchesVehicle && !matchesMessage && !matchesId) return false;
      }
      return true;
    });
  }, [dateScopedAlerts, typeFilter, statusFilter, searchQuery]);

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
        header: t.alerts.cols.alertType,
        sortable: true,
        render: (val, row) => {
          const typeKey = val as AlertType;
          const visual = ALERT_VISUALS[typeKey];
          const label = t.alerts.types[typeKey];
          return (
            <Badge
              variant={visual.variant}
              icon={visual.icon}
              aria-label={`${label}, ${row.severity}`}
            >
              {label}
            </Badge>
          );
        },
      },
      {
        key: 'vehicleNo',
        header: t.alerts.cols.vehicle,
        sortable: true,
        render: (val) => (
          <span className="font-mono text-xs font-semibold text-ink">{String(val)}</span>
        ),
      },
      {
        key: 'message',
        header: t.alerts.cols.message,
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
                  className="ms-1.5 font-semibold text-ocean-strong hover:text-royal hover:underline"
                >
                  {isExpanded ? t.alerts.less : t.alerts.more}
                </button>
              ) : null}
            </div>
          );
        },
      },
      {
        key: 'timestamp',
        header: t.alerts.cols.timestamp,
        sortable: true,
        render: (val) => {
          const iso = String(val);
          return (
            <Tooltip content={formatExactTime(iso)} position={isRTL ? 'right' : 'left'}>
              <span className="cursor-help text-xs text-ink-muted">
                {formatRelativeTime(iso)}
              </span>
            </Tooltip>
          );
        },
      },
      {
        key: 'status',
        header: t.alerts.cols.status,
        sortable: true,
        render: (val) =>
          val === 'unacknowledged' ? (
            <Badge variant="info" dot pulse>
              {t.alerts.unacknowledged}
            </Badge>
          ) : (
            <Badge variant="neutral">{t.alerts.acknowledged}</Badge>
          ),
      },
      {
        key: 'action',
        header: t.alerts.cols.action,
        align: 'right',
        render: (_val, row) =>
          row.status === 'unacknowledged' ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleAcknowledge(row.id, row.vehicleNo)}
              aria-label={`${t.alerts.acknowledge} ${row.vehicleNo}`}
              leftIcon={<Check className="h-3.5 w-3.5" />}
            >
              {t.alerts.acknowledge}
            </Button>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted">
              <CheckCheck className="h-3.5 w-3.5 text-success-dark" aria-hidden="true" />
              {t.alerts.reviewed}
            </span>
          ),
      },
    ],
    [expandedIds, handleAcknowledge, toggleExpand, isRTL, t]
  );

  const visibleUnackCount = useMemo(
    () => filteredAlerts.filter((a) => a.status === 'unacknowledged').length,
    [filteredAlerts]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-bold text-ink">{t.alerts.title}</h2>
              {!loading ? (
                <Badge
                  variant={unacknowledgedCount > 0 ? 'danger' : 'success'}
                  dot
                  pulse={unacknowledgedCount > 0}
                >
                  {unacknowledgedCount} {t.alerts.unacknowledgedBadge}
                </Badge>
              ) : null}
            </div>
            <p className="mt-1 text-sm text-ink-muted">{t.alerts.subtitle}</p>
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
              {t.alerts.acknowledgeVisible} ({visibleUnackCount})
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
            {exportedFormat === 'csv' ? t.alerts.alertsExported : t.alerts.exportAlerts}
          </Button>
        </div>
      </div>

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

      <section
        aria-label="Alert counts by type"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
      >
        {ALL_ALERT_TYPES.map((type) => {
          const visual = ALERT_VISUALS[type];
          const isSelected = typeFilter === type;
          const stats = countsByType[type];
          return (
            <button
              key={type}
              type="button"
              onClick={() => setTypeFilter((prev) => (prev === type ? 'all' : type))}
              aria-pressed={isSelected}
              className={cn(
                'flex items-center justify-between gap-3 rounded-card border bg-white p-4 text-start shadow-card transition-all duration-150 hover:shadow-card-hover',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean',
                isSelected ? 'border-ocean ring-1 ring-ocean/30' : 'border-line/80'
              )}
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-ink-muted">
                  {t.alerts.types[type]}
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <p className="text-2xl font-bold text-ink">{stats.total}</p>
                  <span className="text-xs font-medium text-ink-muted">
                    {stats.active} {t.alerts.activeLabel}
                  </span>
                </div>
              </div>
              <span
                aria-hidden="true"
                className={cn(
                  'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                  visual.cardAccent
                )}
              >
                {visual.icon}
              </span>
            </button>
          );
        })}
      </section>

      <section
        aria-label="Alert filters"
        className="flex flex-wrap items-center gap-3 rounded-card border border-line/80 bg-white p-4 shadow-card"
      >
        <Select
          aria-label="Filter by alert type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          options={alertTypeOptions}
          wrapperClassName="w-full sm:w-52"
        />
        <Select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          options={alertStatusOptions}
          wrapperClassName="w-full sm:w-44"
        />
        <DateRangePicker
          startDate={dateRange.start}
          endDate={dateRange.end}
          onChange={(start, end) => setDateRange({ start, end })}
        />
        <Input
          aria-label="Search alerts"
          placeholder={t.alerts.searchPlaceholder}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          leftIcon={<Search className="h-4 w-4" />}
          wrapperClassName="w-full sm:w-56"
        />
      </section>

      {/* Alert Activity Figures for All Six Alert Types */}
      <section aria-label={t.alerts.figuresTitle} className="space-y-3">
        <div>
          <h3 className="text-base font-semibold text-ink">{t.alerts.figuresTitle}</h3>
          <p className="text-xs text-ink-muted">{t.alerts.figuresSubtitle}</p>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {ALL_ALERT_TYPES.map((type) => {
            const visual = ALERT_VISUALS[type];
            const stats = countsByType[type];
            return (
              <AreaChart
                key={type}
                title={t.alerts.types[type]}
                subtitle={`${stats.total} ${t.alerts.triggeredLabel} · ${stats.active} ${t.alerts.activeLabel}`}
                data={alertTrendSeries[type]}
                color={visual.chartColor}
                valueType="count"
                showTimeframeToggle={false}
                loading={loading}
              />
            );
          })}
        </div>
      </section>

      <Card noPadding>
        {loading ? (
          <Skeleton variant="table-row" count={10} />
        ) : error ? (
          <ErrorState
            title={t.alerts.loadError}
            message={error}
            onRetry={refetch}
            className="border-0 shadow-none"
          />
        ) : (
          <>
            <div className="hidden md:block">
              <DataTable
                columns={columns}
                data={paginatedAlerts}
                rowKey={(row) => row.id}
                rowClassName={(row) =>
                  row.status === 'unacknowledged' ? 'bg-primary-50/35' : ''
                }
                caption={t.alerts.title}
                emptyMessage={t.alerts.emptyMessage}
              />
            </div>

            <div className="divide-y divide-line/70 md:hidden">
              {paginatedAlerts.length === 0 ? (
                <EmptyState
                  compact
                  title={t.alerts.emptyTitle}
                  message={t.alerts.emptyMessage}
                />
              ) : (
                paginatedAlerts.map((item) => {
                  const visual = ALERT_VISUALS[item.type];
                  return (
                    <div
                      key={item.id}
                      className={cn(
                        'space-y-2.5 p-4',
                        item.status === 'unacknowledged' && 'bg-primary-50/30'
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant={visual.variant} icon={visual.icon} size="sm">
                          {t.alerts.types[item.type]}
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
                            {t.alerts.acknowledge}
                          </Button>
                        ) : (
                          <Badge variant="neutral" size="sm">
                            {t.alerts.acknowledged}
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

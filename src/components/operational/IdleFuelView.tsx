'use client';

import React, { useMemo, useState } from 'react';
import { AlertTriangle, Clock, Flame, Search } from 'lucide-react';
import { useTranslation } from '@/components/providers/LanguageProvider';
import {
  Badge,
  Card,
  DataTable,
  DateRangePicker,
  ErrorState,
  Input,
  MetricCard,
  Skeleton,
  type DataTableColumn,
} from '@/components/ui';
import { useSimulatedFetch } from '@/hooks/useSimulatedFetch';
import { formatNumber } from '@/lib/utils';
import { api } from '@/services/api';
import type { IdleFuelVehicle } from '@/types';

export function IdleFuelView() {
  const { t } = useTranslation();
  const [dateRange, setDateRange] = useState({ start: '2025-05-01', end: '2025-05-31' });
  const [searchQuery, setSearchQuery] = useState('');

  const { data, loading, error, refetch } = useSimulatedFetch(
    () => api.getIdleFuelData({ dateRange }),
    [dateRange.start, dateRange.end]
  );

  const filteredVehicles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = data?.vehicles ?? [];
    if (!q) return list;
    return list.filter((v) => v.vehicleNo.toLowerCase().includes(q));
  }, [data, searchQuery]);

  const highWasteCount = useMemo(
    () => (data?.vehicles ?? []).filter((v) => v.wastePercentage > 5).length,
    [data]
  );

  const columns = useMemo<DataTableColumn<IdleFuelVehicle>[]>(
    () => [
      {
        key: 'vehicleNo',
        header: t.idleFuel.cols.vehicleNo,
        sortable: true,
        render: (val, row) => (
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-semibold text-ink">{String(val)}</span>
            {row.wastePercentage > 5 ? (
              <Badge variant="danger" size="sm" icon={<AlertTriangle className="h-3 w-3" />}>
                {t.idleFuel.highWaste}
              </Badge>
            ) : null}
          </div>
        ),
      },
      {
        key: 'idleHours',
        header: t.idleFuel.cols.idleHours,
        align: 'right',
        sortable: true,
        render: (val) => `${Number(val).toFixed(1)} ${t.common.hrs}`,
      },
      {
        key: 'idleFuel',
        header: t.idleFuel.cols.idleFuel,
        align: 'right',
        sortable: true,
        render: (val) => `${formatNumber(Number(val), 1)} ${t.common.ltr}`,
      },
      {
        key: 'wastePercentage',
        header: t.idleFuel.cols.wastePercent,
        align: 'right',
        sortable: true,
        render: (val) => {
          const pct = Number(val);
          return (
            <span
              className={
                pct > 5
                  ? 'inline-flex items-center rounded-full bg-danger-light px-2.5 py-0.5 text-xs font-semibold text-danger-dark'
                  : 'font-medium text-ink'
              }
            >
              {pct.toFixed(1)}%
            </span>
          );
        },
      },
    ],
    [t]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-ink">{t.idleFuel.title}</h2>
          <p className="mt-1 text-sm text-ink-muted">{t.idleFuel.subtitle}</p>
        </div>

        <DateRangePicker
          startDate={dateRange.start}
          endDate={dateRange.end}
          onChange={(start, end) => setDateRange({ start, end })}
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Skeleton variant="card" />
          <Skeleton variant="card" />
        </div>
      ) : error || !data ? (
        <ErrorState
          compact
          title={t.idleFuel.loadError}
          message={error ?? t.common.errorMessage}
          onRetry={refetch}
        />
      ) : (
        <section aria-label="Idle fuel summary metrics" className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <MetricCard
            title={t.idleFuel.idleHoursTitle}
            value={`${formatNumber(data.totalIdleHours)} ${t.common.hrs}`}
            subtitle={t.idleFuel.idleHoursSub}
            icon={<Clock className="h-6 w-6" />}
            color="warning"
            trend={{ value: -3.1, direction: 'down', label: t.liveMonitoring.vsLastMonth }}
          />
          <MetricCard
            title={t.idleFuel.idleFuelTitle}
            value={`${formatNumber(data.totalIdleFuel)} ${t.common.ltr} (${data.wastePercentage.toFixed(1)}%)`}
            subtitle={t.idleFuel.idleFuelSub}
            icon={<Flame className="h-6 w-6" />}
            color="danger"
            trend={{ value: -1.4, direction: 'down', label: t.idleFuel.wasteShare }}
          />
        </section>
      )}

      <Card
        title={t.idleFuel.tableTitle}
        subtitle={t.idleFuel.tableSubtitle}
        action={
          <div className="flex flex-wrap items-center gap-3">
            {highWasteCount > 0 && !loading ? (
              <Badge variant="danger" dot>
                {highWasteCount} {t.idleFuel.aboveThreshold}
              </Badge>
            ) : null}
            <Input
              aria-label="Search idle vehicles"
              placeholder={t.idleFuel.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
              wrapperClassName="w-full sm:w-48"
            />
          </div>
        }
        noPadding
      >
        {loading ? (
          <Skeleton variant="table-row" count={6} />
        ) : (
          <DataTable
            columns={columns}
            data={filteredVehicles}
            rowKey={(row) => row.vehicleNo}
            rowClassName={(row) =>
              row.wastePercentage > 5 ? 'bg-danger-light/35 hover:bg-danger-light/55' : ''
            }
            caption={t.idleFuel.tableTitle}
            emptyMessage={t.common.noDataMessage}
          />
        )}
      </Card>
    </div>
  );
}

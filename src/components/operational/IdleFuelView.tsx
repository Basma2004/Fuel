'use client';

import React, { useMemo, useState } from 'react';
import { AlertTriangle, Clock, Flame, Search } from 'lucide-react';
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
        header: 'Vehicle No.',
        sortable: true,
        render: (val, row) => (
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-semibold text-ink">{String(val)}</span>
            {row.wastePercentage > 5 ? (
              <Badge variant="danger" size="sm" icon={<AlertTriangle className="h-3 w-3" />}>
                High Waste
              </Badge>
            ) : null}
          </div>
        ),
      },
      {
        key: 'idleHours',
        header: 'Idle Hours',
        align: 'right',
        sortable: true,
        render: (val) => `${Number(val).toFixed(1)} hrs`,
      },
      {
        key: 'idleFuel',
        header: 'Idle Fuel (Ltr)',
        align: 'right',
        sortable: true,
        render: (val) => `${formatNumber(Number(val), 1)} Ltr`,
      },
      {
        key: 'wastePercentage',
        header: 'Waste % of Total',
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
    []
  );

  return (
    <div className="space-y-6">
      {/* Header & Date Filter */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-ink">Idle Object Fuel</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Monitor stationary engine hours and reduce avoidable idling fuel waste across your fleet.
          </p>
        </div>

        <DateRangePicker
          startDate={dateRange.start}
          endDate={dateRange.end}
          onChange={(start, end) => setDateRange({ start, end })}
        />
      </div>

      {/* 2 Summary Metric Cards */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Skeleton variant="card" />
          <Skeleton variant="card" />
        </div>
      ) : error || !data ? (
        <ErrorState
          compact
          title="Unable to load idle fuel metrics"
          message={error ?? 'Failed to load idle fuel metrics.'}
          onRetry={refetch}
        />
      ) : (
        <section
          aria-label="Idle fuel summary metrics"
          className="grid grid-cols-1 gap-5 md:grid-cols-2"
        >
          <MetricCard
            title="Idle Engine Hours"
            value={`${formatNumber(data.totalIdleHours)} hrs`}
            subtitle="Total stationary engine running time across 120 active vehicles"
            icon={<Clock className="h-6 w-6" />}
            color="warning"
            trend={{ value: -3.1, direction: 'down', label: 'vs last month' }}
          />
          <MetricCard
            title="Idle Fuel Rate & Share"
            value={`${formatNumber(data.totalIdleFuel)} Ltr (${data.wastePercentage.toFixed(1)}%)`}
            subtitle="Stationary fuel burned and share of total fleet fuel consumption"
            icon={<Flame className="h-6 w-6" />}
            color="danger"
            trend={{ value: -1.4, direction: 'down', label: 'waste share' }}
          />
        </section>
      )}

      {/* Vehicle-Level Idle Breakdown Table */}
      <Card
        title="Vehicle-wise Idle Fuel Breakdown"
        subtitle="Vehicles exceeding 5.0% idle waste share are highlighted for operational review."
        action={
          <div className="flex flex-wrap items-center gap-3">
            {highWasteCount > 0 && !loading ? (
              <Badge variant="danger" dot>
                {highWasteCount} Above 5% Threshold
              </Badge>
            ) : null}
            <Input
              aria-label="Search idle vehicles"
              placeholder="Search vehicle..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
              wrapperClassName="w-48"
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
            caption="Vehicle-level idle engine hours and fuel waste breakdown"
            emptyMessage="No vehicles match your search."
          />
        )}
      </Card>
    </div>
  );
}

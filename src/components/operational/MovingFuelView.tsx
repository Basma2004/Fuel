'use client';

import React, { useMemo, useState } from 'react';
import { Award, Fuel, Route, Search, Timer } from 'lucide-react';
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
import type { MovingFuelVehicle } from '@/types';

interface MovingVehicleRow extends MovingFuelVehicle {
  efficiency: number;
  isTopPerformer: boolean;
}

export function MovingFuelView() {
  const [dateRange, setDateRange] = useState({ start: '2025-05-01', end: '2025-05-31' });
  const [searchQuery, setSearchQuery] = useState('');

  const { data, loading, error, refetch } = useSimulatedFetch(
    () => api.getMovingFuelData({ dateRange }),
    [dateRange.start, dateRange.end]
  );

  const enrichedRows = useMemo<MovingVehicleRow[]>(() => {
    const vehicles = data?.vehicles ?? [];
    const withEfficiency = vehicles.map((v) => ({
      ...v,
      efficiency: v.fuel > 0 ? v.distance / v.fuel : 0,
    }));

    const top3Ids = new Set(
      [...withEfficiency]
        .sort((a, b) => b.efficiency - a.efficiency)
        .slice(0, 3)
        .map((v) => v.vehicleNo)
    );

    const q = searchQuery.trim().toLowerCase();
    return withEfficiency
      .map((v) => ({
        ...v,
        isTopPerformer: top3Ids.has(v.vehicleNo),
      }))
      .filter((v) => (!q ? true : v.vehicleNo.toLowerCase().includes(q)));
  }, [data, searchQuery]);

  const columns = useMemo<DataTableColumn<MovingVehicleRow>[]>(
    () => [
      {
        key: 'vehicleNo',
        header: 'Vehicle No.',
        sortable: true,
        render: (val, row) => (
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-semibold text-ink">{String(val)}</span>
            {row.isTopPerformer ? (
              <Badge variant="success" size="sm" icon={<Award className="h-3 w-3" />}>
                Top Efficiency
              </Badge>
            ) : null}
          </div>
        ),
      },
      {
        key: 'operatingHours',
        header: 'Operating Hours',
        align: 'right',
        sortable: true,
        render: (val) => `${formatNumber(Number(val))} hrs`,
      },
      {
        key: 'distance',
        header: 'Distance (km)',
        align: 'right',
        sortable: true,
        render: (val) => `${formatNumber(Number(val))} km`,
      },
      {
        key: 'fuel',
        header: 'Fuel (Ltr)',
        align: 'right',
        sortable: true,
        render: (val) => `${formatNumber(Number(val), 1)} Ltr`,
      },
      {
        key: 'efficiency',
        header: 'Efficiency (km/l)',
        align: 'right',
        sortable: true,
        render: (val, row) => (
          <span
            className={
              row.isTopPerformer
                ? 'inline-flex items-center rounded-full bg-success-light px-2.5 py-0.5 text-xs font-semibold text-success-dark'
                : 'font-semibold text-ink'
            }
          >
            {Number(val).toFixed(2)} km/l
          </span>
        ),
      },
    ],
    []
  );

  return (
    <div className="space-y-6">
      {/* Header & Date Filter */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-ink">Moving Object Fuel</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Analyze active transit operating hours, distance covered, and moving fuel efficiency benchmarks.
          </p>
        </div>

        <DateRangePicker
          startDate={dateRange.start}
          endDate={dateRange.end}
          onChange={(start, end) => setDateRange({ start, end })}
        />
      </div>

      {/* 3 Summary Metric Cards */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <Skeleton variant="card" />
          <Skeleton variant="card" />
          <Skeleton variant="card" />
        </div>
      ) : error || !data ? (
        <ErrorState
          compact
          title="Unable to load moving fuel metrics"
          message={error ?? 'Failed to load moving fuel metrics.'}
          onRetry={refetch}
        />
      ) : (
        <section
          aria-label="Moving fuel summary metrics"
          className="grid grid-cols-1 gap-5 md:grid-cols-3"
        >
          <MetricCard
            title="Operating Hours"
            value={`${formatNumber(data.totalOperatingHours)} hrs`}
            subtitle="Active driving engine duration across transit routes"
            icon={<Timer className="h-6 w-6" />}
            color="primary"
            trend={{ value: 4.2, direction: 'up', label: 'utilization' }}
          />
          <MetricCard
            title="Distance Traveled"
            value={`${formatNumber(data.totalDistance)} km`}
            subtitle="Total kilometers covered during active transit"
            icon={<Route className="h-6 w-6" />}
            color="success"
            trend={{ value: 6.1, direction: 'up', label: 'vs last month' }}
          />
          <MetricCard
            title="Fuel Consumption Rate"
            value={`${formatNumber(data.totalFuel)} Ltr`}
            subtitle={`Active transit efficiency ratio: ${data.efficiencyRatio.toFixed(2)} km/l`}
            icon={<Fuel className="h-6 w-6" />}
            color="info"
            trend={{ value: 2.4, direction: 'up', label: 'efficiency' }}
          />
        </section>
      )}

      {/* Vehicle-Level Moving Breakdown Table */}
      <Card
        title="Vehicle-wise Transit Efficiency"
        subtitle="Top 3 highest-efficiency vehicles are highlighted in green."
        action={
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant="success" dot>
              Top 3 Highlighted
            </Badge>
            <Input
              aria-label="Search moving vehicles"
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
            data={enrichedRows}
            rowKey={(row) => row.vehicleNo}
            rowClassName={(row) =>
              row.isTopPerformer ? 'bg-success-light/35 hover:bg-success-light/55' : ''
            }
            caption="Vehicle-level active driving hours, distance, and fuel efficiency"
            emptyMessage="No vehicles match your search."
          />
        )}
      </Card>
    </div>
  );
}

'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Card, DataTable, ErrorState, Skeleton, type DataTableColumn } from '@/components/ui';
import { useSimulatedFetch } from '@/hooks/useSimulatedFetch';
import { ROUTES } from '@/lib/constants';
import { formatCurrency, formatNumber } from '@/lib/utils';
import { api } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';
import type { VehicleSummary } from '@/types';

export interface VehicleSummaryTableProps {
  onDataLoaded?: (rows: VehicleSummary[]) => void;
}

export function VehicleSummaryTable({ onDataLoaded }: VehicleSummaryTableProps) {
  const filters = useAppStore((s) => s.filters);

  const { data, loading, error, refetch } = useSimulatedFetch(async () => {
    const result = await api.getVehicleSummary(filters);
    onDataLoaded?.(result);
    return result;
  }, [filters.vehicleGroup, filters.customFilter]);

  const topRows = useMemo(() => (data ?? []).slice(0, 10), [data]);

  const columns = useMemo<DataTableColumn<VehicleSummary>[]>(
    () => [
      {
        key: 'vehicleNo',
        header: 'Vehicle No.',
        sortable: true,
        render: (val) => (
          <span className="font-mono text-xs font-semibold text-ink">{String(val)}</span>
        ),
      },
      {
        key: 'distance',
        header: 'Distance (km)',
        align: 'right',
        sortable: true,
        render: (val) => formatNumber(Number(val)),
      },
      {
        key: 'fuel',
        header: 'Fuel (Ltr)',
        align: 'right',
        sortable: true,
        render: (val) => `${Number(val).toFixed(1)} Ltr`,
      },
      {
        key: 'avgMileage',
        header: 'Avg. Mileage',
        align: 'right',
        sortable: true,
        render: (val) => {
          const mileage = Number(val);
          return (
            <span className={mileage < 6.1 ? 'font-semibold text-warning-dark' : 'text-ink'}>
              {mileage.toFixed(2)} km/l
            </span>
          );
        },
      },
      {
        key: 'fuelCost',
        header: 'Fuel Cost (₹)',
        align: 'right',
        sortable: true,
        render: (val) => (
          <span className="font-semibold text-ink">{formatCurrency(Number(val))}</span>
        ),
      },
    ],
    []
  );

  return (
    <Card
      title="Vehicle-wise Fuel Summary"
      subtitle={`Top ${topRows.length || 10} vehicles by recent usage`}
      noPadding
      className="flex flex-col"
    >
      <div className="flex-1">
        {loading ? (
          <Skeleton variant="table-row" count={5} />
        ) : error ? (
          <ErrorState
            compact
            title="Unable to load vehicle summary"
            message={error}
            onRetry={refetch}
            className="border-0 shadow-none"
          />
        ) : (
          <DataTable
            columns={columns}
            data={topRows}
            rowKey={(row) => row.vehicleNo}
            caption="Vehicle-wise fuel consumption and cost summary"
            emptyMessage="No vehicles match the selected filters."
          />
        )}
      </div>

      <Card.Footer className="bg-offwhite/60">
        <span className="text-xs text-ink-muted">
          Showing {topRows.length} of {data?.length ?? 0} vehicles
        </span>
        <Link
          href={ROUTES.DAILY_REPORT}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ocean-strong transition-colors hover:text-royal"
        >
          <span>View Full Report</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </Card.Footer>
    </Card>
  );
}

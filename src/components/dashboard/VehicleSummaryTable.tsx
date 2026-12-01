'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useTranslation } from '@/components/providers/LanguageProvider';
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
  const { t } = useTranslation();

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
        header: t.dashboard.cols.vehicleNo,
        sortable: true,
        render: (val) => (
          <span className="font-mono text-xs font-semibold text-ink">{String(val)}</span>
        ),
      },
      {
        key: 'distance',
        header: t.dashboard.cols.distance,
        align: 'right',
        sortable: true,
        render: (val) => formatNumber(Number(val)),
      },
      {
        key: 'fuel',
        header: t.dashboard.cols.fuel,
        align: 'right',
        sortable: true,
        render: (val) => `${Number(val).toFixed(1)} ${t.common.ltr}`,
      },
      {
        key: 'avgMileage',
        header: t.dashboard.cols.avgMileage,
        align: 'right',
        sortable: true,
        render: (val) => {
          const mileage = Number(val);
          return (
            <span className={mileage < 6.1 ? 'font-semibold text-warning-dark' : 'text-ink'}>
              {mileage.toFixed(2)} {t.common.kmPerL}
            </span>
          );
        },
      },
      {
        key: 'fuelCost',
        header: t.dashboard.cols.fuelCost,
        align: 'right',
        sortable: true,
        render: (val) => (
          <span className="font-semibold text-ink">{formatCurrency(Number(val))}</span>
        ),
      },
    ],
    [t]
  );

  return (
    <Card
      title={t.dashboard.vehicleSummaryTitle}
      subtitle={t.dashboard.vehicleSummarySubtitle}
      noPadding
      className="flex flex-col"
    >
      <div className="flex-1">
        {loading ? (
          <Skeleton variant="table-row" count={5} />
        ) : error ? (
          <ErrorState
            compact
            title={t.dashboard.loadVehicleSummaryError}
            message={error}
            onRetry={refetch}
            className="border-0 shadow-none"
          />
        ) : (
          <DataTable
            columns={columns}
            data={topRows}
            rowKey={(row) => row.vehicleNo}
            caption={t.dashboard.vehicleSummaryTitle}
            emptyMessage={t.dashboard.noVehiclesMatch}
          />
        )}
      </div>

      <Card.Footer className="bg-offwhite/60">
        <span className="text-xs text-ink-muted">
          {t.common.showing} {topRows.length} {t.common.of} {data?.length ?? 0}{' '}
          {t.dashboard.showingOfVehicles}
        </span>
        <Link
          href={ROUTES.DAILY_REPORT}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ocean-strong transition-colors hover:text-royal"
        >
          <span>{t.dashboard.viewFullReport}</span>
          <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
        </Link>
      </Card.Footer>
    </Card>
  );
}

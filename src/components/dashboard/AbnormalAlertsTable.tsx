'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { ArrowDownRight, ArrowRight } from 'lucide-react';
import { format, isValid, parseISO } from 'date-fns';
import { useTranslation } from '@/components/providers/LanguageProvider';
import { Badge, Card, DataTable, ErrorState, Skeleton, type DataTableColumn } from '@/components/ui';
import { useSimulatedFetch } from '@/hooks/useSimulatedFetch';
import { ROUTES } from '@/lib/constants';
import { api } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';
import type { AbnormalAlert } from '@/types';

function formatAlertDate(isoDate: string): string {
  try {
    const parsed = parseISO(isoDate);
    if (!isValid(parsed)) return isoDate;
    return format(parsed, 'dd MMM yyyy');
  } catch {
    return isoDate;
  }
}

export interface AbnormalAlertsTableProps {
  onDataLoaded?: (rows: AbnormalAlert[]) => void;
}

export function AbnormalAlertsTable({ onDataLoaded }: AbnormalAlertsTableProps) {
  const filters = useAppStore((s) => s.filters);
  const { t } = useTranslation();

  const { data, loading, error, refetch } = useSimulatedFetch(async () => {
    const result = await api.getAbnormalAlerts(filters);
    onDataLoaded?.(result);
    return result;
  }, [filters.dateRange.start, filters.dateRange.end]);

  const topAlerts = useMemo(() => (data ?? []).slice(0, 5), [data]);

  const columns = useMemo<DataTableColumn<AbnormalAlert>[]>(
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
        key: 'date',
        header: t.dashboard.cols.date,
        sortable: true,
        render: (val) => <span className="text-ink-muted">{formatAlertDate(String(val))}</span>,
      },
      {
        key: 'expected',
        header: t.dashboard.cols.expected,
        align: 'right',
        sortable: true,
        render: (val) => `${Number(val).toFixed(1)}`,
      },
      {
        key: 'actual',
        header: t.dashboard.cols.actual,
        align: 'right',
        sortable: true,
        render: (val) => (
          <span className="font-semibold text-danger-dark">{Number(val).toFixed(1)}</span>
        ),
      },
      {
        key: 'variance',
        header: t.dashboard.cols.variance,
        align: 'right',
        sortable: true,
        render: (val) => {
          const variance = Number(val);
          return (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-danger-light px-2.5 py-0.5 text-xs font-semibold text-danger-dark">
              <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
              {variance.toFixed(1)}%
            </span>
          );
        },
      },
    ],
    [t]
  );

  return (
    <Card
      title={t.dashboard.abnormalAlertsTitle}
      subtitle={t.dashboard.abnormalAlertsSubtitle}
      action={
        data && data.length > 0 ? (
          <Badge variant="danger" dot pulse>
            {data.length} {t.dashboard.flagged}
          </Badge>
        ) : undefined
      }
      noPadding
      className="flex flex-col"
    >
      <div className="flex-1">
        {loading ? (
          <Skeleton variant="table-row" count={5} />
        ) : error ? (
          <ErrorState
            compact
            title={t.dashboard.loadAbnormalAlertsError}
            message={error}
            onRetry={refetch}
            className="border-0 shadow-none"
          />
        ) : (
          <DataTable
            columns={columns}
            data={topAlerts}
            rowKey={(row) => `${row.vehicleNo}-${row.date}`}
            caption={t.dashboard.abnormalAlertsTitle}
            emptyMessage={t.dashboard.noAbnormalAlerts}
          />
        )}
      </div>

      <Card.Footer className="bg-offwhite/60">
        <span className="text-xs text-ink-muted">
          {t.common.showing} {topAlerts.length} {t.common.of} {data?.length ?? 0}{' '}
          {t.dashboard.showingOfAlerts}
        </span>
        <Link
          href={ROUTES.ALERTS}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ocean-strong transition-colors hover:text-royal"
        >
          <span>{t.dashboard.viewAllAlerts}</span>
          <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
        </Link>
      </Card.Footer>
    </Card>
  );
}

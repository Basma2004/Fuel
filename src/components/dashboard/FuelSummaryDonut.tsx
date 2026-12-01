'use client';

import React, { useMemo } from 'react';
import { DonutChart } from '@/components/charts';
import { useTranslation } from '@/components/providers/LanguageProvider';
import { Card, Skeleton } from '@/components/ui';
import { translateFuelType } from '@/lib/i18n';
import { formatNumber } from '@/lib/utils';
import type { FuelTypeBreakdown } from '@/types';

export interface FuelSummaryDonutProps {
  data: FuelTypeBreakdown[];
  loading?: boolean;
  className?: string;
}

export function FuelSummaryDonut({
  data,
  loading = false,
  className,
}: FuelSummaryDonutProps) {
  const { lang, t } = useTranslation();

  const translatedData = useMemo(
    () =>
      data.map((item) => ({
        ...item,
        type: translateFuelType(item.type, lang),
      })),
    [data, lang]
  );

  const totalLiters = useMemo(
    () => data.reduce((sum, item) => sum + item.liters, 0),
    [data]
  );

  if (loading) {
    return <Skeleton variant="chart" className={className} />;
  }

  return (
    <Card
      title={t.dashboard.fuelSummaryTitle}
      subtitle={t.dashboard.fuelSummarySubtitle}
      className={className}
    >
      <div
        role="img"
        aria-label={`${t.dashboard.fuelSummaryTitle}: ${formatNumber(totalLiters)} ${t.common.ltr}`}
        className="flex flex-col gap-4"
      >
        <DonutChart
          data={translatedData}
          centerValue={formatNumber(totalLiters)}
          centerLabel={t.dashboard.totalLtr}
          height={210}
        />

        <ul className="space-y-2 border-t border-line/70 pt-3">
          {translatedData.map((item) => (
            <li
              key={item.type}
              className="flex items-center justify-between text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: item.color }}
                  aria-hidden="true"
                />
                <span className="truncate font-medium text-ink">{item.type}</span>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-semibold text-ink">
                  {formatNumber(item.liters)} {t.common.ltr}
                </span>
                <span className="w-9 text-end font-medium text-ink-muted">
                  {item.percentage}%
                </span>
              </div>
            </li>
          ))}
        </ul>

        <table className="sr-only">
          <caption>{t.dashboard.fuelSummaryTitle}</caption>
          <thead>
            <tr>
              <th scope="col">Fuel Type</th>
              <th scope="col">Volume</th>
              <th scope="col">Share (%)</th>
            </tr>
          </thead>
          <tbody>
            {translatedData.map((item) => (
              <tr key={item.type}>
                <td>{item.type}</td>
                <td>{formatNumber(item.liters)} {t.common.ltr}</td>
                <td>{item.percentage}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

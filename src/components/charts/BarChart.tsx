'use client';

import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart as RechartsBarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTranslation } from '@/components/providers/LanguageProvider';
import { translateMonthLabel } from '@/lib/i18n';
import type { MonthlyComparison } from '@/types';
import { formatCurrency, formatNumber } from '@/lib/utils';
import { ChartCard } from './ChartCard';

export interface BarChartProps {
  title: string;
  subtitle?: string;
  data: MonthlyComparison[];
  loading?: boolean;
  className?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{
    dataKey?: string;
    value?: number;
    color?: string;
    name?: string;
  }>;
  ltrUnit: string;
}

function BarTooltip({ active, label, payload, ltrUnit }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-xl border border-line bg-white px-3.5 py-2.5 shadow-panel">
      <p className="text-xs font-semibold text-ink">{label}</p>
      <div className="mt-1.5 space-y-1">
        {payload.map((entry) => {
          const val = Number(entry.value ?? 0);
          const isCost = entry.dataKey === 'cost';
          return (
            <div key={entry.dataKey} className="flex items-center justify-between gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-ink-muted">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: entry.color }}
                  aria-hidden="true"
                />
                {entry.name}
              </span>
              <span className="font-semibold text-ink">
                {isCost ? formatCurrency(val) : `${formatNumber(val)} ${ltrUnit}`}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function BarChart({
  title,
  subtitle,
  data,
  loading = false,
  className,
}: BarChartProps) {
  const { lang, t } = useTranslation();
  const [viewMode, setViewMode] = useState<'monthly' | 'quarterly'>('monthly');

  const comparisonTabs = useMemo(
    () => [
      { key: 'monthly', label: t.dashboard.monthly },
      { key: 'quarterly', label: t.dashboard.quarterly },
    ],
    [t]
  );

  const chartData = useMemo<MonthlyComparison[]>(() => {
    if (viewMode === 'monthly') {
      return data.map((item) => ({
        ...item,
        month: translateMonthLabel(item.month, lang),
      }));
    }

    const quarters: MonthlyComparison[] = [];
    for (let i = 0; i < data.length; i += 3) {
      const slice = data.slice(i, i + 3);
      quarters.push({
        month: `Q${Math.floor(i / 3) + 1}`,
        consumption: slice.reduce((acc, item) => acc + item.consumption, 0),
        cost: slice.reduce((acc, item) => acc + item.cost, 0),
      });
    }
    return quarters;
  }, [data, viewMode, lang]);

  return (
    <ChartCard
      title={title}
      subtitle={subtitle}
      tabs={comparisonTabs}
      activeTab={viewMode}
      onTabChange={(key) => setViewMode(key === 'quarterly' ? 'quarterly' : 'monthly')}
      loading={loading}
      ariaLabel={`${title} (${viewMode} view)`}
      className={className}
    >
      <div dir="ltr" className="w-full">
        <ResponsiveContainer width="100%" height={300}>
          <RechartsBarChart
            data={chartData}
            margin={{ top: 10, right: 8, left: 0, bottom: 4 }}
            barGap={4}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#DDE3EA" vertical={false} />
            <XAxis
              dataKey="month"
              tick={{ fontSize: 11, fill: '#4A5872' }}
              tickLine={false}
              axisLine={{ stroke: '#DDE3EA' }}
            />
            <YAxis
              yAxisId="left"
              tick={{ fontSize: 11, fill: '#4A5872' }}
              tickLine={false}
              axisLine={false}
              width={52}
              tickFormatter={(val: number) => `${Math.round(val / 1000)}k L`}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              tick={{ fontSize: 11, fill: '#4A5872' }}
              tickLine={false}
              axisLine={false}
              width={54}
              tickFormatter={(val: number) => `₹${(val / 100000).toFixed(0)}L`}
            />
            <Tooltip
              content={<BarTooltip ltrUnit={t.common.ltr} />}
              cursor={{ fill: '#EEF2F6', opacity: 0.6 }}
            />
            <Legend
              wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}
              iconType="circle"
              iconSize={8}
            />
            <Bar
              yAxisId="left"
              dataKey="consumption"
              name={t.dashboard.consumptionSeries}
              fill="#2A7EBD"
              radius={[6, 6, 0, 0]}
              maxBarSize={24}
            />
            <Bar
              yAxisId="right"
              dataKey="cost"
              name={t.dashboard.costSeries}
              fill="#C98A1B"
              radius={[6, 6, 0, 0]}
              maxBarSize={24}
            />
          </RechartsBarChart>
        </ResponsiveContainer>
      </div>

      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">Period</th>
            <th scope="col">{t.dashboard.consumptionSeries}</th>
            <th scope="col">{t.dashboard.costSeries}</th>
          </tr>
        </thead>
        <tbody>
          {chartData.map((row) => (
            <tr key={row.month}>
              <td>{row.month}</td>
              <td>{formatNumber(row.consumption)} {t.common.ltr}</td>
              <td>{formatCurrency(row.cost)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ChartCard>
  );
}

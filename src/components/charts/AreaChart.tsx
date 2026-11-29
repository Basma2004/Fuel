'use client';

import React, { useId, useMemo, useState } from 'react';
import { format, isValid, parseISO } from 'date-fns';
import {
  Area,
  AreaChart as RechartsAreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { TimeSeriesDataPoint } from '@/types';
import { formatCurrency, formatNumber } from '@/lib/utils';
import { ChartCard } from './ChartCard';

export interface AreaChartProps {
  title: string;
  subtitle?: string;
  data: TimeSeriesDataPoint[];
  color?: string;
  valueType?: 'liters' | 'currency';
  loading?: boolean;
  className?: string;
}

interface ChartPoint {
  label: string;
  fullLabel: string;
  value: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    value?: number;
    payload?: ChartPoint;
  }>;
  valueType: 'liters' | 'currency';
  color: string;
}

function formatDateLabel(isoDate: string): string {
  try {
    const parsed = parseISO(isoDate);
    if (!isValid(parsed)) return isoDate;
    return format(parsed, 'MMM d');
  } catch {
    return isoDate;
  }
}

function formatFullDateLabel(isoDate: string): string {
  try {
    const parsed = parseISO(isoDate);
    if (!isValid(parsed)) return isoDate;
    return format(parsed, 'dd MMM yyyy');
  } catch {
    return isoDate;
  }
}

function formatYAxisTick(value: number, valueType: 'liters' | 'currency'): string {
  if (valueType === 'currency') {
    if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
    if (value >= 1000) return `₹${Math.round(value / 1000)}k`;
    return `₹${value}`;
  }
  if (value >= 1000) return `${(value / 1000).toFixed(1)}k`;
  return String(value);
}

function AreaTooltip({ active, payload, valueType, color }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const point = payload[0];
  const rawVal = Number(point.value ?? 0);
  const formatted =
    valueType === 'currency' ? formatCurrency(rawVal) : `${formatNumber(rawVal)} Ltr`;

  return (
    <div className="rounded-xl border border-line bg-white px-3.5 py-2.5 shadow-panel">
      <p className="text-xs font-medium text-ink-muted">{point.payload?.fullLabel}</p>
      <div className="mt-1 flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 rounded-full shrink-0"
          style={{ backgroundColor: color }}
          aria-hidden="true"
        />
        <span className="text-sm font-bold text-ink">{formatted}</span>
      </div>
    </div>
  );
}

const TIMEFRAME_TABS = [
  { key: 'daily', label: 'Daily' },
  { key: 'weekly', label: 'Weekly' },
];

export function AreaChart({
  title,
  subtitle,
  data,
  color = '#2A7EBD',
  valueType = 'liters',
  loading = false,
  className,
}: AreaChartProps) {
  const [timeframe, setTimeframe] = useState<'daily' | 'weekly'>('daily');
  const rawId = useId();
  const gradientId = `area-grad-${rawId.replace(/:/g, '')}`;

  const chartData = useMemo<ChartPoint[]>(() => {
    if (timeframe === 'daily') {
      return data.map((point) => ({
        label: formatDateLabel(point.date),
        fullLabel: formatFullDateLabel(point.date),
        value: point.value,
      }));
    }

    // Aggregate into weekly buckets (7-day chunks)
    const buckets: ChartPoint[] = [];
    for (let i = 0; i < data.length; i += 7) {
      const slice = data.slice(i, i + 7);
      const sum = slice.reduce((acc, item) => acc + item.value, 0);
      const weekNum = Math.floor(i / 7) + 1;
      const startLabel = formatDateLabel(slice[0].date);
      const endLabel = formatDateLabel(slice[slice.length - 1].date);
      buckets.push({
        label: `Week ${weekNum}`,
        fullLabel: `Week ${weekNum} (${startLabel} – ${endLabel})`,
        value: Math.round(sum),
      });
    }
    return buckets;
  }, [data, timeframe]);

  return (
    <ChartCard
      title={title}
      subtitle={subtitle}
      tabs={TIMEFRAME_TABS}
      activeTab={timeframe}
      onTabChange={(key) => setTimeframe(key === 'weekly' ? 'weekly' : 'daily')}
      loading={loading}
      ariaLabel={`${title} (${timeframe} view)`}
      className={className}
    >
      <ResponsiveContainer width="100%" height={290}>
        <RechartsAreaChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 4 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.28} />
              <stop offset="95%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#DDE3EA" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: '#4A5872' }}
            tickLine={false}
            axisLine={{ stroke: '#DDE3EA' }}
            minTickGap={24}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#4A5872' }}
            tickLine={false}
            axisLine={false}
            width={56}
            tickFormatter={(val: number) => formatYAxisTick(val, valueType)}
          />
          <Tooltip content={<AreaTooltip valueType={valueType} color={color} />} />
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2.5}
            fillOpacity={1}
            fill={`url(#${gradientId})`}
            activeDot={{ r: 5, strokeWidth: 2, stroke: '#FFFFFF', fill: color }}
          />
        </RechartsAreaChart>
      </ResponsiveContainer>

      {/* Visually hidden accessible data table for screen readers */}
      <table className="sr-only">
        <caption>{title} data summary</caption>
        <thead>
          <tr>
            <th scope="col">Period</th>
            <th scope="col">{valueType === 'currency' ? 'Cost (INR)' : 'Volume (Liters)'}</th>
          </tr>
        </thead>
        <tbody>
          {chartData.map((point) => (
            <tr key={point.fullLabel}>
              <td>{point.fullLabel}</td>
              <td>
                {valueType === 'currency'
                  ? formatCurrency(point.value)
                  : `${formatNumber(point.value)} Ltr`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </ChartCard>
  );
}

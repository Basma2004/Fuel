'use client';

import React from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import type { FuelTypeBreakdown } from '@/types';
import { formatNumber } from '@/lib/utils';

export interface DonutChartProps {
  data: FuelTypeBreakdown[];
  centerValue?: string;
  centerLabel?: string;
  height?: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload?: FuelTypeBreakdown;
  }>;
}

function DonutTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) return null;

  const item = payload[0].payload;
  return (
    <div className="rounded-xl border border-line bg-white px-3.5 py-2.5 shadow-panel">
      <div className="flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 rounded-full shrink-0"
          style={{ backgroundColor: item.color }}
          aria-hidden="true"
        />
        <span className="text-xs font-semibold text-ink">{item.type}</span>
      </div>
      <p className="mt-1 text-sm font-bold text-ink">
        {formatNumber(item.liters)} Ltr{' '}
        <span className="text-xs font-medium text-ink-muted">({item.percentage}%)</span>
      </p>
    </div>
  );
}

export function DonutChart({
  data,
  centerValue,
  centerLabel = 'Total Liters',
  height = 230,
}: DonutChartProps) {
  return (
    <div dir="ltr" className="relative w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="liters"
            nameKey="type"
            cx="50%"
            cy="50%"
            innerRadius="62%"
            outerRadius="86%"
            paddingAngle={2}
            stroke="none"
          >
            {data.map((entry) => (
              <Cell key={entry.type} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip content={<DonutTooltip />} />
        </PieChart>
      </ResponsiveContainer>

      {centerValue ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center"
        >
          <span className="text-xl font-bold leading-tight text-ink">{centerValue}</span>
          <span className="mt-0.5 text-[11px] font-medium text-ink-muted">{centerLabel}</span>
        </div>
      ) : null}
    </div>
  );
}

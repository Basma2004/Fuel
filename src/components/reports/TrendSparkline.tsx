'use client';

import React, { useMemo } from 'react';
import { Line, LineChart } from 'recharts';

export interface TrendSparklineProps {
  values: number[];
  color?: string;
  width?: number;
  height?: number;
}

export function TrendSparkline({
  values,
  color = '#2A7EBD',
  width = 88,
  height = 28,
}: TrendSparklineProps) {
  const data = useMemo(
    () => values.map((val, idx) => ({ month: idx + 1, value: val })),
    [values]
  );

  if (values.length === 0) {
    return <span className="text-xs text-slate">—</span>;
  }

  const min = Math.min(...values);
  const max = Math.max(...values);

  return (
    <div
      role="img"
      aria-label={`12-month fuel trend ranging from ${min} to ${max} liters`}
      className="inline-flex items-center"
    >
      <LineChart width={width} height={height} data={data}>
        <Line
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={2}
          dot={false}
          isAnimationActive={false}
        />
      </LineChart>
    </div>
  );
}

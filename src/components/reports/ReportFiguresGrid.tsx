'use client';

import React from 'react';
import { AreaChart } from '@/components/charts';
import type { TimeSeriesDataPoint } from '@/types';

export interface ReportFiguresSeries {
  operatingHours: TimeSeriesDataPoint[];
  totalDistance: TimeSeriesDataPoint[];
  fuelRateKmPerL: TimeSeriesDataPoint[];
  refuelCount: TimeSeriesDataPoint[];
  totalRefueledLiters: TimeSeriesDataPoint[];
  leakedLiters: TimeSeriesDataPoint[];
  totalRefuelCostEgp: TimeSeriesDataPoint[];
  totalLeakCostEgp: TimeSeriesDataPoint[];
}

export interface ReportFiguresGridProps {
  series: ReportFiguresSeries;
  subtitle: string;
  loading?: boolean;
}

export function ReportFiguresGrid({
  series,
  subtitle,
  loading = false,
}: ReportFiguresGridProps) {
  return (
    <section
      aria-label="Report figures for operating hours, distance, fuel rate, refueling, leaks, and costs"
      className="grid grid-cols-1 gap-6 lg:grid-cols-2"
    >
      <AreaChart
        title="Operating Hours"
        subtitle={subtitle}
        data={series.operatingHours}
        color="#2A7EBD"
        valueType="hours"
        showTimeframeToggle={false}
        loading={loading}
      />
      <AreaChart
        title="Total Distance"
        subtitle={subtitle}
        data={series.totalDistance}
        color="#48B0B8"
        valueType="km"
        showTimeframeToggle={false}
        loading={loading}
      />
      <AreaChart
        title="Fuel Rate (km/L)"
        subtitle={subtitle}
        data={series.fuelRateKmPerL}
        color="#1E6A4C"
        valueType="kmPerL"
        showTimeframeToggle={false}
        loading={loading}
      />
      <AreaChart
        title="Refueling Count"
        subtitle={subtitle}
        data={series.refuelCount}
        color="#283A88"
        valueType="count"
        showTimeframeToggle={false}
        loading={loading}
      />
      <AreaChart
        title="Total Refueled"
        subtitle={subtitle}
        data={series.totalRefueledLiters}
        color="#329BCF"
        valueType="liters"
        showTimeframeToggle={false}
        loading={loading}
      />
      <AreaChart
        title="Fuel Leak"
        subtitle={subtitle}
        data={series.leakedLiters}
        color="#C2413A"
        valueType="liters"
        showTimeframeToggle={false}
        loading={loading}
      />
      <AreaChart
        title="Total Refuel Cost"
        subtitle={subtitle}
        data={series.totalRefuelCostEgp}
        color="#C98A1B"
        valueType="egp"
        showTimeframeToggle={false}
        loading={loading}
      />
      <AreaChart
        title="Total Leak Cost"
        subtitle={subtitle}
        data={series.totalLeakCostEgp}
        color="#991B1B"
        valueType="egp"
        showTimeframeToggle={false}
        loading={loading}
      />
    </section>
  );
}

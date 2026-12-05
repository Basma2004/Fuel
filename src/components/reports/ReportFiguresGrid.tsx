'use client';

import React from 'react';
import { AreaChart } from '@/components/charts';
import { useTranslation } from '@/components/providers/LanguageProvider';
import type { TimeSeriesDataPoint } from '@/types';

export interface ReportFiguresSeries {
  operatingHours: TimeSeriesDataPoint[];
  totalDistance: TimeSeriesDataPoint[];
  totalFuelConsumedLiters: TimeSeriesDataPoint[];
  totalFuelConsumedCostEgp: TimeSeriesDataPoint[];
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
  const { lang } = useTranslation();
  const isAr = lang === 'ar';

  return (
    <section
      aria-label={
        isAr
          ? 'الرسوم البيانية لساعات التشغيل والمسافة والوقود المستهلك وتكلفته ومعدل الوقود والتزود والتسريب والتكاليف'
          : 'Report figures for operating hours, distance, fuel consumed and cost, fuel rate, refueling, leaks, and costs'
      }
      className="grid grid-cols-1 gap-6 lg:grid-cols-2"
    >
      <AreaChart
        title={isAr ? 'ساعات التشغيل' : 'Operating Hours'}
        subtitle={subtitle}
        data={series.operatingHours}
        color="#2A7EBD"
        valueType="hours"
        showTimeframeToggle={false}
        loading={loading}
      />
      <AreaChart
        title={isAr ? 'إجمالي المسافة' : 'Total Distance'}
        subtitle={subtitle}
        data={series.totalDistance}
        color="#48B0B8"
        valueType="km"
        showTimeframeToggle={false}
        loading={loading}
      />
      <AreaChart
        title={isAr ? 'إجمالي الوقود المستهلك' : 'Total Fuel Consumed'}
        subtitle={subtitle}
        data={series.totalFuelConsumedLiters}
        color="#0E7490"
        valueType="liters"
        showTimeframeToggle={false}
        loading={loading}
      />
      <AreaChart
        title={isAr ? 'إجمالي تكلفة الوقود المستهلك' : 'Total Fuel Consumed Cost'}
        subtitle={subtitle}
        data={series.totalFuelConsumedCostEgp}
        color="#15803D"
        valueType="egp"
        showTimeframeToggle={false}
        loading={loading}
      />
      <AreaChart
        title={isAr ? 'معدل استهلاك الوقود (كم/لتر)' : 'Fuel Rate (km/L)'}
        subtitle={subtitle}
        data={series.fuelRateKmPerL}
        color="#1E6A4C"
        valueType="kmPerL"
        showTimeframeToggle={false}
        loading={loading}
      />
      <AreaChart
        title={isAr ? 'عدد عمليات التزود' : 'Refueling Count'}
        subtitle={subtitle}
        data={series.refuelCount}
        color="#283A88"
        valueType="count"
        showTimeframeToggle={false}
        loading={loading}
      />
      <AreaChart
        title={isAr ? 'إجمالي الوقود المُزوَّد' : 'Total Refueled'}
        subtitle={subtitle}
        data={series.totalRefueledLiters}
        color="#329BCF"
        valueType="liters"
        showTimeframeToggle={false}
        loading={loading}
      />
      <AreaChart
        title={isAr ? 'تسريب الوقود' : 'Fuel Leak'}
        subtitle={subtitle}
        data={series.leakedLiters}
        color="#C2413A"
        valueType="liters"
        showTimeframeToggle={false}
        loading={loading}
      />
      <AreaChart
        title={isAr ? 'إجمالي تكلفة التزود' : 'Total Refuel Cost'}
        subtitle={subtitle}
        data={series.totalRefuelCostEgp}
        color="#C98A1B"
        valueType="egp"
        showTimeframeToggle={false}
        loading={loading}
      />
      <AreaChart
        title={isAr ? 'إجمالي تكلفة التسريب' : 'Total Leak Cost'}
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

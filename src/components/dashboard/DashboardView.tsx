'use client';

import React, { useCallback, useRef, useState } from 'react';
import { AreaChart, BarChart } from '@/components/charts';
import { ErrorState, toast } from '@/components/ui';
import { useSimulatedFetch } from '@/hooks/useSimulatedFetch';
import { api } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';
import type { AbnormalAlert, KPICard as KPICardData, VehicleSummary } from '@/types';
import { AbnormalAlertsTable } from './AbnormalAlertsTable';
import { FleetFilterBar } from './FleetFilterBar';
import { FuelSummaryDonut } from './FuelSummaryDonut';
import { KPIGrid } from './KPIGrid';
import { VehicleSummaryTable } from './VehicleSummaryTable';

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function DashboardView() {
  const filters = useAppStore((s) => s.filters);

  const [exporting, setExporting] = useState(false);
  const [exportedRecently, setExportedRecently] = useState(false);

  const latestKpisRef = useRef<KPICardData[]>([]);
  const latestVehiclesRef = useRef<VehicleSummary[]>([]);
  const latestAlertsRef = useRef<AbnormalAlert[]>([]);

  const {
    data: chartsData,
    loading: chartsLoading,
    error: chartsError,
    refetch: refetchCharts,
  } = useSimulatedFetch(
    () => api.getChartsData(filters),
    [filters.dateRange.start, filters.dateRange.end, filters.vehicleGroup, filters.customFilter]
  );

  const handleKpisLoaded = useCallback((rows: KPICardData[]) => {
    latestKpisRef.current = rows;
  }, []);

  const handleVehiclesLoaded = useCallback((rows: VehicleSummary[]) => {
    latestVehiclesRef.current = rows;
  }, []);

  const handleAlertsLoaded = useCallback((rows: AbnormalAlert[]) => {
    latestAlertsRef.current = rows;
  }, []);

  const handleExportReport = () => {
    setExporting(true);
    setTimeout(() => {
      const lines: string[] = [];

      lines.push('SECTION,Metric / Vehicle,Value 1,Value 2,Value 3,Value 4');
      latestKpisRef.current.forEach((kpi) => {
        lines.push(
          [
            'KPI',
            escapeCsvCell(kpi.title),
            escapeCsvCell(kpi.formattedValue),
            escapeCsvCell(`${kpi.changePercent}%`),
            escapeCsvCell(kpi.comparedTo),
            '',
          ].join(',')
        );
      });

      latestVehiclesRef.current.forEach((v) => {
        lines.push(
          [
            'Vehicle Summary',
            escapeCsvCell(v.vehicleNo),
            escapeCsvCell(`${v.distance} km`),
            escapeCsvCell(`${v.fuel} Ltr`),
            escapeCsvCell(`${v.avgMileage} km/l`),
            escapeCsvCell(`INR ${v.fuelCost}`),
          ].join(',')
        );
      });

      latestAlertsRef.current.forEach((a) => {
        lines.push(
          [
            'Abnormal Alert',
            escapeCsvCell(a.vehicleNo),
            escapeCsvCell(a.date),
            escapeCsvCell(`Expected ${a.expected} km/l`),
            escapeCsvCell(`Actual ${a.actual} km/l`),
            escapeCsvCell(`${a.variance}%`),
          ].join(',')
        );
      });

      const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `dashboard-report-${filters.dateRange.end || '2025-05-31'}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setExporting(false);
      setExportedRecently(true);
      toast.success('Dashboard report exported successfully.');
      setTimeout(() => setExportedRecently(false), 2500);
    }, 300);
  };

  return (
    <div className="space-y-6">
      {/* 1. Dashboard Header Controls */}
      <FleetFilterBar
        onExport={handleExportReport}
        exporting={exporting}
        exportedRecently={exportedRecently}
        ariaLabel="Dashboard filters and actions"
      />

      {/* 2. Top 5 KPI Cards */}
      <KPIGrid onDataLoaded={handleKpisLoaded} />

      {/* 3. Charts Row 1: Fuel Consumption Trend + Fuel Cost Trend */}
      {chartsError ? (
        <ErrorState
          compact
          title="Unable to load analytics charts"
          message={chartsError}
          onRetry={refetchCharts}
        />
      ) : (
        <>
          <section
            aria-label="Fuel consumption and cost trends"
            className="grid grid-cols-1 gap-6 lg:grid-cols-2"
          >
            <AreaChart
              title="Fuel Consumption Trend (Liters)"
              subtitle="Daily fleet fuel volume burned"
              data={chartsData?.consumptionTrend ?? []}
              color="#2A7EBD"
              valueType="liters"
              loading={chartsLoading}
            />

            <AreaChart
              title="Fuel Cost Trend (₹)"
              subtitle="Daily fleet fuel expenditure in INR"
              data={chartsData?.costTrend ?? []}
              color="#48B0B8"
              valueType="currency"
              loading={chartsLoading}
            />
          </section>

          {/* 4. Charts Row 2: Monthly Comparison (2 cols) + Fuel Summary Donut (1 col) */}
          <section
            aria-label="Monthly comparison and fuel type summary"
            className="grid grid-cols-1 gap-6 xl:grid-cols-3"
          >
            <BarChart
              title="Monthly Comparison"
              subtitle="Fuel consumption (Ltr) vs. total fuel spend (₹)"
              data={chartsData?.monthlyComparison ?? []}
              loading={chartsLoading}
              className="xl:col-span-2"
            />

            <FuelSummaryDonut
              data={chartsData?.fuelTypeBreakdown ?? []}
              loading={chartsLoading}
            />
          </section>
        </>
      )}

      {/* 5. Tables Row: Vehicle Summary + Abnormal Fuel Consumption Alerts */}
      <section
        aria-label="Fleet summary and anomaly tables"
        className="grid grid-cols-1 gap-6 xl:grid-cols-2"
      >
        <VehicleSummaryTable onDataLoaded={handleVehiclesLoaded} />
        <AbnormalAlertsTable onDataLoaded={handleAlertsLoaded} />
      </section>
    </div>
  );
}

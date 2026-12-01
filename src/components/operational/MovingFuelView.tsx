'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { differenceInMilliseconds, format, isValid, parseISO } from 'date-fns';
import {
  Award,
  CalendarClock,
  Check,
  Download,
  Fuel,
  Gauge,
  RotateCcw,
  Route,
  Search,
  Timer,
  Truck,
} from 'lucide-react';
import { AreaChart } from '@/components/charts';
import {
  Badge,
  Button,
  Card,
  DataTable,
  DateTimePeriodPicker,
  ErrorState,
  Input,
  MetricCard,
  Select,
  Skeleton,
  formatDateTimePeriod,
  getDefaultTodayPeriod,
  toast,
  type DataTableColumn,
  type SelectOption,
} from '@/components/ui';
import { useSimulatedFetch } from '@/hooks/useSimulatedFetch';
import { formatNumber } from '@/lib/utils';
import { api } from '@/services/api';
import type { MovingFuelData, MovingFuelVehicle, TimeSeriesDataPoint } from '@/types';

const VEHICLE_GROUP_OPTIONS: SelectOption[] = [
  { value: 'all', label: 'All Groups' },
  { value: 'Heavy Vehicles', label: 'Heavy Vehicles' },
  { value: 'Light Vehicles', label: 'Light Vehicles' },
  { value: 'Group A', label: 'Group A' },
  { value: 'Group B', label: 'Group B' },
];

interface MovingVehicleRow extends MovingFuelVehicle {
  fleetGroup: string;
  efficiency: number;
  consumptionPer100km: number;
  isTopPerformer: boolean;
}

interface PeriodSnapshot {
  movingFuel: MovingFuelData;
  groupByVehicle: Map<string, string>;
  totalActiveVehicles: number;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadCsv(filename: string, lines: string[]) {
  const blob = new Blob([`\uFEFF${lines.join('\n')}`], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

async function fetchPeriodSnapshot(start: string, end: string): Promise<PeriodSnapshot> {
  const periodFilters = {
    dateRange: { start, end },
    vehicleGroup: 'all',
    customFilter: 'none',
  };

  const [movingFuel, vehicleSummaries, kpis] = await Promise.all([
    api.getMovingFuelData(periodFilters),
    api.getVehicleSummary(periodFilters),
    api.getKPIs(periodFilters),
  ]);

  const groupByVehicle = new Map(
    vehicleSummaries.map((v) => [v.vehicleNo, v.fleetGroup ?? 'General'])
  );
  const totalActiveVehicles = kpis.find((k) => k.id === 'total-vehicles')?.value ?? 120;

  return {
    movingFuel,
    groupByVehicle,
    totalActiveVehicles,
  };
}

function buildMovingRows(snapshot: PeriodSnapshot | null): MovingVehicleRow[] {
  if (!snapshot) return [];

  const withMetrics = snapshot.movingFuel.vehicles.map((v) => ({
    ...v,
    fleetGroup: snapshot.groupByVehicle.get(v.vehicleNo) ?? 'General',
    efficiency: v.fuel > 0 ? v.distance / v.fuel : 0,
    consumptionPer100km: v.distance > 0 ? (v.fuel / v.distance) * 100 : 0,
  }));

  const top3Ids = new Set(
    [...withMetrics]
      .sort((a, b) => b.efficiency - a.efficiency)
      .slice(0, 3)
      .map((v) => v.vehicleNo)
  );

  return withMetrics.map((v) => ({
    ...v,
    isTopPerformer: top3Ids.has(v.vehicleNo),
  }));
}

function buildVehicleOptions(rows: MovingVehicleRow[], selectedGroup: string): SelectOption[] {
  const pool =
    selectedGroup === 'all' ? rows : rows.filter((v) => v.fleetGroup === selectedGroup);

  return [
    {
      value: 'all',
      label: selectedGroup === 'all' ? 'All Vehicles' : `All in ${selectedGroup}`,
    },
    ...pool
      .map((v) => v.vehicleNo)
      .sort()
      .map((vehicleNo) => ({ value: vehicleNo, label: vehicleNo })),
  ];
}

function hashSeed(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) % 997;
  }
  return hash;
}

interface MetricTrendSeries {
  operatingHours: TimeSeriesDataPoint[];
  distanceTraveled: TimeSeriesDataPoint[];
  fuelRateKmPerL: TimeSeriesDataPoint[];
  fuelRateLPer100km: TimeSeriesDataPoint[];
}

function buildMetricTrendSeries(
  startDateTime: string,
  endDateTime: string,
  totals: {
    operatingHours: number;
    distance: number;
    efficiencyKmPerL: number;
    consumptionLPer100km: number;
  },
  scopeKey: string
): MetricTrendSeries {
  const now = new Date();
  const parsedStart = startDateTime ? parseISO(startDateTime) : null;
  const parsedEnd = endDateTime ? parseISO(endDateTime) : null;

  const endMs = parsedEnd && isValid(parsedEnd) ? parsedEnd.getTime() : now.getTime();
  const rawStartMs =
    parsedStart && isValid(parsedStart)
      ? parsedStart.getTime()
      : endMs - 12 * 60 * 60 * 1000;
  const startMs = rawStartMs < endMs ? rawStartMs : endMs - 12 * 60 * 60 * 1000;

  const diffMs = differenceInMilliseconds(endMs, startMs);
  const twoDaysMs = 48 * 60 * 60 * 1000;
  const isIntraday = diffMs <= twoDaysMs;

  const pointCount = isIntraday
    ? 12
    : Math.min(31, Math.max(7, Math.round(diffMs / (24 * 60 * 60 * 1000)) + 1));

  const seed = hashSeed(scopeKey);
  const stepMs = pointCount > 1 ? (endMs - startMs) / (pointCount - 1) : 0;

  const baseHoursPerPoint = totals.operatingHours / pointCount;
  const baseDistancePerPoint = totals.distance / pointCount;
  const baseKmPerL = totals.efficiencyKmPerL;

  const operatingHours: TimeSeriesDataPoint[] = [];
  const distanceTraveled: TimeSeriesDataPoint[] = [];
  const fuelRateKmPerL: TimeSeriesDataPoint[] = [];
  const fuelRateLPer100km: TimeSeriesDataPoint[] = [];

  for (let i = 0; i < pointCount; i += 1) {
    const pointDate = new Date(startMs + stepMs * i);
    const dateKey = isIntraday
      ? format(pointDate, "yyyy-MM-dd'T'HH:mm")
      : format(pointDate, 'yyyy-MM-dd');

    const phase = i * 0.85 + seed * 0.05;
    const activityWave =
      1 + 0.14 * Math.sin(phase) + 0.07 * Math.cos(phase * 1.9 + 0.6);
    const distanceWave =
      1 + 0.16 * Math.sin(phase + 0.4) + 0.08 * Math.cos(phase * 1.7 + 1.1);
    const rateWave =
      1 + 0.06 * Math.sin(phase * 0.9 + 1.2) + 0.03 * Math.cos(phase * 2.1);

    const hoursVal = Number(Math.max(0, baseHoursPerPoint * activityWave).toFixed(1));
    const distVal = Math.max(0, Math.round(baseDistancePerPoint * distanceWave));
    const kmPerLVal =
      baseKmPerL > 0 ? Number(Math.max(0.5, baseKmPerL * rateWave).toFixed(2)) : 0;
    const lPer100Val =
      kmPerLVal > 0
        ? Number((100 / kmPerLVal).toFixed(2))
        : Number(totals.consumptionLPer100km.toFixed(2));

    operatingHours.push({ date: dateKey, value: hoursVal });
    distanceTraveled.push({ date: dateKey, value: distVal });
    fuelRateKmPerL.push({ date: dateKey, value: kmPerLVal });
    fuelRateLPer100km.push({ date: dateKey, value: lPer100Val });
  }

  return {
    operatingHours,
    distanceTraveled,
    fuelRateKmPerL,
    fuelRateLPer100km,
  };
}

interface ReportControlBarProps {
  ariaLabel: string;
  sectionLabel: string;
  startDateTime: string;
  endDateTime: string;
  onPeriodChange: (start: string, end: string) => void;
  selectedGroup: string;
  onGroupChange: (group: string) => void;
  selectedVehicle: string;
  onVehicleChange: (vehicle: string) => void;
  vehicleOptions: SelectOption[];
  activeVehiclesLabel: string;
  hasActiveScope: boolean;
  onReset: () => void;
  onExport: () => void;
  exporting: boolean;
  exportedRecently: boolean;
  exportDisabled: boolean;
}

function ReportControlBar({
  ariaLabel,
  sectionLabel,
  startDateTime,
  endDateTime,
  onPeriodChange,
  selectedGroup,
  onGroupChange,
  selectedVehicle,
  onVehicleChange,
  vehicleOptions,
  activeVehiclesLabel,
  hasActiveScope,
  onReset,
  onExport,
  exporting,
  exportedRecently,
  exportDisabled,
}: ReportControlBarProps) {
  return (
    <section
      aria-label={ariaLabel}
      className="space-y-3 rounded-card border border-line/80 bg-white p-4 shadow-card"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
          {sectionLabel}
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {/* Date & Time Period Picker */}
          <DateTimePeriodPicker
            startDateTime={startDateTime}
            endDateTime={endDateTime}
            onChange={onPeriodChange}
          />

          {/* Fleet Group Selector */}
          <Select
            aria-label={`${sectionLabel} — Select vehicle group`}
            value={selectedGroup}
            onChange={(e) => onGroupChange(e.target.value)}
            options={VEHICLE_GROUP_OPTIONS}
            wrapperClassName="w-full sm:w-44"
          />

          {/* Single Vehicle Selector */}
          <Select
            aria-label={`${sectionLabel} — Select specific vehicle`}
            value={selectedVehicle}
            onChange={(e) => onVehicleChange(e.target.value)}
            options={vehicleOptions}
            wrapperClassName="w-full sm:w-44"
          />

          {/* Total Active Vehicles Info Pill */}
          <div
            aria-label={`Active vehicles: ${activeVehiclesLabel}`}
            className="inline-flex h-10 items-center gap-2.5 rounded-xl border border-ocean/20 bg-primary-50/70 px-3.5"
          >
            <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-success" />
            </span>
            <Truck className="h-4 w-4 shrink-0 text-ocean-strong" aria-hidden="true" />
            <span className="text-xs font-medium text-ink-muted">Active Vehicles:</span>
            <span className="text-sm font-bold text-ink">{activeVehiclesLabel}</span>
          </div>

          {hasActiveScope ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={onReset}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              Reset
            </Button>
          ) : null}
        </div>

        <Button
          variant="primary"
          loading={exporting}
          disabled={exportDisabled}
          onClick={onExport}
          leftIcon={
            exportedRecently ? (
              <Check className="h-4 w-4" />
            ) : (
              <Download className="h-4 w-4" />
            )
          }
        >
          {exportedRecently ? 'Report Exported' : 'Export Report'}
        </Button>
      </div>
    </section>
  );
}

export function MovingFuelView() {
  // ---- Independent state for Summary Cards ----
  const [cardStartDateTime, setCardStartDateTime] = useState<string>('');
  const [cardEndDateTime, setCardEndDateTime] = useState<string>('');
  const [cardGroup, setCardGroup] = useState<string>('all');
  const [cardVehicle, setCardVehicle] = useState<string>('all');
  const [exportingCards, setExportingCards] = useState(false);
  const [exportedCardsRecently, setExportedCardsRecently] = useState(false);

  // ---- Independent state for Trend Figures (Charts) ----
  const [chartStartDateTime, setChartStartDateTime] = useState<string>('');
  const [chartEndDateTime, setChartEndDateTime] = useState<string>('');
  const [chartGroup, setChartGroup] = useState<string>('all');
  const [chartVehicle, setChartVehicle] = useState<string>('all');
  const [exportingCharts, setExportingCharts] = useState(false);
  const [exportedChartsRecently, setExportedChartsRecently] = useState(false);

  // ---- Independent state for Vehicle Breakdown Table ----
  const [tableStartDateTime, setTableStartDateTime] = useState<string>('');
  const [tableEndDateTime, setTableEndDateTime] = useState<string>('');
  const [tableGroup, setTableGroup] = useState<string>('all');
  const [tableVehicle, setTableVehicle] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [exportingTable, setExportingTable] = useState(false);
  const [exportedTableRecently, setExportedTableRecently] = useState(false);

  useEffect(() => {
    const { start, end } = getDefaultTodayPeriod();
    setCardStartDateTime(start);
    setCardEndDateTime(end);
    setChartStartDateTime(start);
    setChartEndDateTime(end);
    setTableStartDateTime(start);
    setTableEndDateTime(end);
  }, []);

  const cardPeriodDisplayLabel = useMemo(
    () => formatDateTimePeriod(cardStartDateTime, cardEndDateTime),
    [cardStartDateTime, cardEndDateTime]
  );

  const chartPeriodDisplayLabel = useMemo(
    () => formatDateTimePeriod(chartStartDateTime, chartEndDateTime),
    [chartStartDateTime, chartEndDateTime]
  );

  const tablePeriodDisplayLabel = useMemo(
    () => formatDateTimePeriod(tableStartDateTime, tableEndDateTime),
    [tableStartDateTime, tableEndDateTime]
  );

  // ---- Independent data fetch for Summary Cards ----
  const {
    data: cardData,
    loading: cardsLoading,
    error: cardsError,
    refetch: refetchCards,
  } = useSimulatedFetch(
    () => fetchPeriodSnapshot(cardStartDateTime, cardEndDateTime),
    [cardStartDateTime, cardEndDateTime]
  );

  // ---- Independent data fetch for Trend Figures ----
  const {
    data: chartData,
    loading: chartsLoading,
    error: chartsError,
    refetch: refetchCharts,
  } = useSimulatedFetch(
    () => fetchPeriodSnapshot(chartStartDateTime, chartEndDateTime),
    [chartStartDateTime, chartEndDateTime]
  );

  // ---- Independent data fetch for Vehicle Table ----
  const {
    data: tableData,
    loading: tableLoading,
    error: tableError,
    refetch: refetchTable,
  } = useSimulatedFetch(
    () => fetchPeriodSnapshot(tableStartDateTime, tableEndDateTime),
    [tableStartDateTime, tableEndDateTime]
  );

  // ---- Summary Cards Derived Data ----
  const cardAllRows = useMemo(() => buildMovingRows(cardData), [cardData]);

  const cardVehicleOptions = useMemo(
    () => buildVehicleOptions(cardAllRows, cardGroup),
    [cardAllRows, cardGroup]
  );

  const cardScopedRows = useMemo(() => {
    return cardAllRows.filter((row) => {
      if (cardGroup !== 'all' && row.fleetGroup !== cardGroup) return false;
      if (cardVehicle !== 'all' && row.vehicleNo !== cardVehicle) return false;
      return true;
    });
  }, [cardAllRows, cardGroup, cardVehicle]);

  const summaryMetrics = useMemo(() => {
    if (!cardData) {
      return {
        operatingHours: 0,
        distance: 0,
        fuel: 0,
        efficiencyKmPerL: 0,
        consumptionLPer100km: 0,
        activeVehiclesLabel: '120',
      };
    }

    const isFleetWide = cardGroup === 'all' && cardVehicle === 'all';
    if (isFleetWide) {
      const efficiencyKmPerL = cardData.movingFuel.efficiencyRatio;
      return {
        operatingHours: cardData.movingFuel.totalOperatingHours,
        distance: cardData.movingFuel.totalDistance,
        fuel: cardData.movingFuel.totalFuel,
        efficiencyKmPerL,
        consumptionLPer100km: efficiencyKmPerL > 0 ? 100 / efficiencyKmPerL : 0,
        activeVehiclesLabel: String(cardData.totalActiveVehicles),
      };
    }

    const operatingHours = cardScopedRows.reduce((sum, r) => sum + r.operatingHours, 0);
    const distance = cardScopedRows.reduce((sum, r) => sum + r.distance, 0);
    const fuel = cardScopedRows.reduce((sum, r) => sum + r.fuel, 0);
    const efficiencyKmPerL = fuel > 0 ? distance / fuel : 0;
    const consumptionLPer100km = distance > 0 ? (fuel / distance) * 100 : 0;

    return {
      operatingHours,
      distance,
      fuel,
      efficiencyKmPerL,
      consumptionLPer100km,
      activeVehiclesLabel: `${cardScopedRows.length} / ${cardData.totalActiveVehicles}`,
    };
  }, [cardData, cardScopedRows, cardGroup, cardVehicle]);

  // ---- Trend Figures Derived Data ----
  const chartAllRows = useMemo(() => buildMovingRows(chartData), [chartData]);

  const chartVehicleOptions = useMemo(
    () => buildVehicleOptions(chartAllRows, chartGroup),
    [chartAllRows, chartGroup]
  );

  const chartScopedRows = useMemo(() => {
    return chartAllRows.filter((row) => {
      if (chartGroup !== 'all' && row.fleetGroup !== chartGroup) return false;
      if (chartVehicle !== 'all' && row.vehicleNo !== chartVehicle) return false;
      return true;
    });
  }, [chartAllRows, chartGroup, chartVehicle]);

  const chartMetricsTotals = useMemo(() => {
    if (!chartData) {
      return {
        operatingHours: 0,
        distance: 0,
        efficiencyKmPerL: 0,
        consumptionLPer100km: 0,
        activeVehiclesLabel: '120',
      };
    }

    const isFleetWide = chartGroup === 'all' && chartVehicle === 'all';
    if (isFleetWide) {
      const efficiencyKmPerL = chartData.movingFuel.efficiencyRatio;
      return {
        operatingHours: chartData.movingFuel.totalOperatingHours,
        distance: chartData.movingFuel.totalDistance,
        efficiencyKmPerL,
        consumptionLPer100km: efficiencyKmPerL > 0 ? 100 / efficiencyKmPerL : 0,
        activeVehiclesLabel: String(chartData.totalActiveVehicles),
      };
    }

    const operatingHours = chartScopedRows.reduce((sum, r) => sum + r.operatingHours, 0);
    const distance = chartScopedRows.reduce((sum, r) => sum + r.distance, 0);
    const fuel = chartScopedRows.reduce((sum, r) => sum + r.fuel, 0);
    const efficiencyKmPerL = fuel > 0 ? distance / fuel : 0;
    const consumptionLPer100km = distance > 0 ? (fuel / distance) * 100 : 0;

    return {
      operatingHours,
      distance,
      efficiencyKmPerL,
      consumptionLPer100km,
      activeVehiclesLabel: `${chartScopedRows.length} / ${chartData.totalActiveVehicles}`,
    };
  }, [chartData, chartScopedRows, chartGroup, chartVehicle]);

  const chartTrendSeries = useMemo(() => {
    if (!chartData) {
      return {
        operatingHours: [] as TimeSeriesDataPoint[],
        distanceTraveled: [] as TimeSeriesDataPoint[],
        fuelRateKmPerL: [] as TimeSeriesDataPoint[],
        fuelRateLPer100km: [] as TimeSeriesDataPoint[],
      };
    }

    return buildMetricTrendSeries(
      chartStartDateTime,
      chartEndDateTime,
      chartMetricsTotals,
      `${chartGroup}:${chartVehicle}`
    );
  }, [chartData, chartStartDateTime, chartEndDateTime, chartMetricsTotals, chartGroup, chartVehicle]);

  const chartScopeSubtitle = useMemo(() => {
    if (chartVehicle !== 'all') return `${chartVehicle} · ${chartPeriodDisplayLabel}`;
    if (chartGroup !== 'all') return `${chartGroup} · ${chartPeriodDisplayLabel}`;
    return `All Vehicles · ${chartPeriodDisplayLabel}`;
  }, [chartGroup, chartVehicle, chartPeriodDisplayLabel]);

  // ---- Vehicle Breakdown Table Derived Data ----
  const tableAllRows = useMemo(() => buildMovingRows(tableData), [tableData]);

  const tableVehicleOptions = useMemo(
    () => buildVehicleOptions(tableAllRows, tableGroup),
    [tableAllRows, tableGroup]
  );

  const tableScopedRows = useMemo(() => {
    return tableAllRows.filter((row) => {
      if (tableGroup !== 'all' && row.fleetGroup !== tableGroup) return false;
      if (tableVehicle !== 'all' && row.vehicleNo !== tableVehicle) return false;
      return true;
    });
  }, [tableAllRows, tableGroup, tableVehicle]);

  const tableRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tableScopedRows;
    return tableScopedRows.filter(
      (row) =>
        row.vehicleNo.toLowerCase().includes(q) ||
        row.fleetGroup.toLowerCase().includes(q)
    );
  }, [tableScopedRows, searchQuery]);

  const tableActiveVehiclesLabel = useMemo(() => {
    if (!tableData) return '120';
    const isFleetWide = tableGroup === 'all' && tableVehicle === 'all';
    if (isFleetWide) return String(tableData.totalActiveVehicles);
    return `${tableScopedRows.length} / ${tableData.totalActiveVehicles}`;
  }, [tableData, tableGroup, tableVehicle, tableScopedRows.length]);

  // ---- Handlers: Summary Cards ----
  const handleCardGroupChange = (group: string) => {
    setCardGroup(group);
    setCardVehicle('all');
  };

  const handleCardPeriodChange = (start: string, end: string) => {
    setCardStartDateTime(start);
    setCardEndDateTime(end);
  };

  const handleResetCardFilters = () => {
    setCardGroup('all');
    setCardVehicle('all');
  };

  const handleExportCardsReport = () => {
    if (!cardData) return;
    setExportingCards(true);

    setTimeout(() => {
      const startStamp = cardStartDateTime ? cardStartDateTime.replace(':', '-') : 'start';
      const endStamp = cardEndDateTime ? cardEndDateTime.replace(':', '-') : 'end';
      const lines: string[] = [
        `Time Period,${escapeCsvCell(cardPeriodDisplayLabel)}`,
        `From,${escapeCsvCell(cardStartDateTime || 'Start')}`,
        `To,${escapeCsvCell(cardEndDateTime || 'End')}`,
        `Vehicle Group,${escapeCsvCell(cardGroup === 'all' ? 'All Groups' : cardGroup)}`,
        `Selected Vehicle,${escapeCsvCell(cardVehicle === 'all' ? 'All Vehicles' : cardVehicle)}`,
        `Active Vehicles,${escapeCsvCell(summaryMetrics.activeVehiclesLabel)}`,
        '',
        'Metric,Value',
        `Operating Hours,${escapeCsvCell(`${summaryMetrics.operatingHours} hrs`)}`,
        `Distance Traveled,${escapeCsvCell(`${summaryMetrics.distance} km`)}`,
        `Fuel Rate (km/L),${escapeCsvCell(`${summaryMetrics.efficiencyKmPerL.toFixed(2)} km/L`)}`,
        `Fuel Rate (L/100km),${escapeCsvCell(`${summaryMetrics.consumptionLPer100km.toFixed(2)} L/100km`)}`,
      ];

      downloadCsv(`fuel-consumption-summary-${startStamp}_to_${endStamp}.csv`, lines);

      setExportingCards(false);
      setExportedCardsRecently(true);
      toast.success('Summary report exported successfully.');
      setTimeout(() => setExportedCardsRecently(false), 2500);
    }, 300);
  };

  // ---- Handlers: Trend Figures ----
  const handleChartGroupChange = (group: string) => {
    setChartGroup(group);
    setChartVehicle('all');
  };

  const handleChartPeriodChange = (start: string, end: string) => {
    setChartStartDateTime(start);
    setChartEndDateTime(end);
  };

  const handleResetChartFilters = () => {
    setChartGroup('all');
    setChartVehicle('all');
  };

  const handleExportChartsReport = () => {
    if (chartTrendSeries.operatingHours.length === 0) return;
    setExportingCharts(true);

    setTimeout(() => {
      const startStamp = chartStartDateTime ? chartStartDateTime.replace(':', '-') : 'start';
      const endStamp = chartEndDateTime ? chartEndDateTime.replace(':', '-') : 'end';
      const lines: string[] = [
        `Time Period,${escapeCsvCell(chartPeriodDisplayLabel)}`,
        `From,${escapeCsvCell(chartStartDateTime || 'Start')}`,
        `To,${escapeCsvCell(chartEndDateTime || 'End')}`,
        `Vehicle Group,${escapeCsvCell(chartGroup === 'all' ? 'All Groups' : chartGroup)}`,
        `Selected Vehicle,${escapeCsvCell(chartVehicle === 'all' ? 'All Vehicles' : chartVehicle)}`,
        `Active Vehicles,${escapeCsvCell(chartMetricsTotals.activeVehiclesLabel)}`,
        '',
        'Timestamp,Operating Hours (hrs),Distance Traveled (km),Fuel Rate (km/L),Fuel Rate (L/100km)',
      ];

      chartTrendSeries.operatingHours.forEach((point, idx) => {
        lines.push(
          [
            escapeCsvCell(point.date),
            point.value,
            chartTrendSeries.distanceTraveled[idx]?.value ?? 0,
            chartTrendSeries.fuelRateKmPerL[idx]?.value ?? 0,
            chartTrendSeries.fuelRateLPer100km[idx]?.value ?? 0,
          ].join(',')
        );
      });

      downloadCsv(`fuel-consumption-trends-${startStamp}_to_${endStamp}.csv`, lines);

      setExportingCharts(false);
      setExportedChartsRecently(true);
      toast.success('Trend figures report exported successfully.');
      setTimeout(() => setExportedChartsRecently(false), 2500);
    }, 300);
  };

  // ---- Handlers: Vehicle Breakdown Table ----
  const handleTableGroupChange = (group: string) => {
    setTableGroup(group);
    setTableVehicle('all');
  };

  const handleTablePeriodChange = (start: string, end: string) => {
    setTableStartDateTime(start);
    setTableEndDateTime(end);
  };

  const handleResetTableFilters = () => {
    setTableGroup('all');
    setTableVehicle('all');
    setSearchQuery('');
  };

  const handleExportTableReport = () => {
    if (tableRows.length === 0) return;
    setExportingTable(true);

    setTimeout(() => {
      const startStamp = tableStartDateTime ? tableStartDateTime.replace(':', '-') : 'start';
      const endStamp = tableEndDateTime ? tableEndDateTime.replace(':', '-') : 'end';
      const lines: string[] = [
        `Time Period,${escapeCsvCell(tablePeriodDisplayLabel)}`,
        `From,${escapeCsvCell(tableStartDateTime || 'Start')}`,
        `To,${escapeCsvCell(tableEndDateTime || 'End')}`,
        `Vehicle Group,${escapeCsvCell(tableGroup === 'all' ? 'All Groups' : tableGroup)}`,
        `Selected Vehicle,${escapeCsvCell(tableVehicle === 'all' ? 'All Vehicles' : tableVehicle)}`,
        `Active Vehicles,${escapeCsvCell(tableActiveVehiclesLabel)}`,
        '',
        'Vehicle No.,Fleet Group,Operating Hours,Distance (km),Fuel Rate (km/L),Fuel Rate (L/100km)',
      ];

      tableRows.forEach((row) => {
        lines.push(
          [
            escapeCsvCell(row.vehicleNo),
            escapeCsvCell(row.fleetGroup),
            row.operatingHours,
            row.distance,
            row.efficiency.toFixed(2),
            row.consumptionPer100km.toFixed(2),
          ].join(',')
        );
      });

      downloadCsv(`fuel-consumption-table-${startStamp}_to_${endStamp}.csv`, lines);

      setExportingTable(false);
      setExportedTableRecently(true);
      toast.success('Vehicle table report exported successfully.');
      setTimeout(() => setExportedTableRecently(false), 2500);
    }, 300);
  };

  const hasActiveCardScope = cardGroup !== 'all' || cardVehicle !== 'all';
  const hasActiveChartScope = chartGroup !== 'all' || chartVehicle !== 'all';
  const hasActiveTableScope =
    tableGroup !== 'all' || tableVehicle !== 'all' || searchQuery.trim() !== '';

  const columns = useMemo<DataTableColumn<MovingVehicleRow>[]>(
    () => [
      {
        key: 'vehicleNo',
        header: 'Vehicle No.',
        sortable: true,
        render: (val, row) => (
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-semibold text-ink">{String(val)}</span>
            {row.isTopPerformer ? (
              <Badge variant="success" size="sm" icon={<Award className="h-3 w-3" />}>
                Top Efficiency
              </Badge>
            ) : null}
          </div>
        ),
      },
      {
        key: 'fleetGroup',
        header: 'Fleet Group',
        sortable: true,
        render: (val) => (
          <Badge variant="neutral" size="sm">
            {String(val)}
          </Badge>
        ),
      },
      {
        key: 'operatingHours',
        header: 'Operating Hours',
        align: 'right',
        sortable: true,
        render: (val) => `${formatNumber(Number(val))} hrs`,
      },
      {
        key: 'distance',
        header: 'Distance (km)',
        align: 'right',
        sortable: true,
        render: (val) => `${formatNumber(Number(val))} km`,
      },
      {
        key: 'efficiency',
        header: 'Fuel Rate (km/L)',
        align: 'right',
        sortable: true,
        render: (val, row) => (
          <span
            className={
              row.isTopPerformer
                ? 'inline-flex items-center rounded-full bg-success-light px-2.5 py-0.5 text-xs font-semibold text-success-dark'
                : 'font-semibold text-ink'
            }
          >
            {Number(val).toFixed(2)} km/L
          </span>
        ),
      },
      {
        key: 'consumptionPer100km',
        header: 'Fuel Rate (L/100km)',
        align: 'right',
        sortable: true,
        render: (val) => (
          <span className="font-medium text-ink">{Number(val).toFixed(2)} L/100km</span>
        ),
      },
    ],
    []
  );

  return (
    <div className="space-y-8">
      {/* ================= Section 1: Standalone Summary Cards ================= */}
      <div className="space-y-4">
        <ReportControlBar
          ariaLabel="Summary cards controls"
          sectionLabel="Summary Cards Controls"
          startDateTime={cardStartDateTime}
          endDateTime={cardEndDateTime}
          onPeriodChange={handleCardPeriodChange}
          selectedGroup={cardGroup}
          onGroupChange={handleCardGroupChange}
          selectedVehicle={cardVehicle}
          onVehicleChange={setCardVehicle}
          vehicleOptions={cardVehicleOptions}
          activeVehiclesLabel={summaryMetrics.activeVehiclesLabel}
          hasActiveScope={hasActiveCardScope}
          onReset={handleResetCardFilters}
          onExport={handleExportCardsReport}
          exporting={exportingCards}
          exportedRecently={exportedCardsRecently}
          exportDisabled={cardsLoading || !cardData}
        />

        {/* 4 Summary Metric Cards */}
        {cardsLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Skeleton variant="card" />
            <Skeleton variant="card" />
            <Skeleton variant="card" />
            <Skeleton variant="card" />
          </div>
        ) : cardsError || !cardData ? (
          <ErrorState
            compact
            title="Unable to load summary metrics"
            message={cardsError ?? 'Failed to load fuel consumption summary metrics.'}
            onRetry={refetchCards}
          />
        ) : (
          <section
            aria-label="Fuel consumption summary metrics"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <MetricCard
              title="Operating Hours"
              value={`${formatNumber(summaryMetrics.operatingHours)} hrs`}
              subtitle="Active driving engine duration across transit routes"
              icon={<Timer className="h-6 w-6" />}
              color="primary"
              trend={{ value: 4.2, direction: 'up', label: 'utilization' }}
            />
            <MetricCard
              title="Distance Traveled"
              value={`${formatNumber(summaryMetrics.distance)} km`}
              subtitle="Total kilometers covered during active transit"
              icon={<Route className="h-6 w-6" />}
              color="success"
              trend={{ value: 6.1, direction: 'up', label: 'vs last month' }}
            />
            <MetricCard
              title="Fuel Rate (km/L)"
              value={`${summaryMetrics.efficiencyKmPerL.toFixed(2)} km/L`}
              subtitle="Kilometers traveled per 1 liter of fuel"
              icon={<Gauge className="h-6 w-6" />}
              color="info"
              trend={{ value: 2.4, direction: 'up', label: 'efficiency' }}
            />
            <MetricCard
              title="Fuel Rate (L/100km)"
              value={`${summaryMetrics.consumptionLPer100km.toFixed(2)} L/100km`}
              subtitle={`Liters consumed per 100 km (${formatNumber(summaryMetrics.fuel, 1)} Ltr total)`}
              icon={<Fuel className="h-6 w-6" />}
              color="warning"
              trend={{ value: -1.8, direction: 'down', label: 'per 100km' }}
            />
          </section>
        )}
      </div>

      {/* ================= Section 2: Standalone Trend Figures ================= */}
      <div className="space-y-4">
        <ReportControlBar
          ariaLabel="Trend figures controls"
          sectionLabel="Trend Figures Controls"
          startDateTime={chartStartDateTime}
          endDateTime={chartEndDateTime}
          onPeriodChange={handleChartPeriodChange}
          selectedGroup={chartGroup}
          onGroupChange={handleChartGroupChange}
          selectedVehicle={chartVehicle}
          onVehicleChange={setChartVehicle}
          vehicleOptions={chartVehicleOptions}
          activeVehiclesLabel={chartMetricsTotals.activeVehiclesLabel}
          hasActiveScope={hasActiveChartScope}
          onReset={handleResetChartFilters}
          onExport={handleExportChartsReport}
          exporting={exportingCharts}
          exportedRecently={exportedChartsRecently}
          exportDisabled={chartsLoading || !chartData}
        />

        {chartsError ? (
          <ErrorState
            compact
            title="Unable to load trend figures"
            message={chartsError}
            onRetry={refetchCharts}
          />
        ) : (
          <section
            aria-label="Operating hours, distance traveled, and fuel rate trend figures"
            className="grid grid-cols-1 gap-6 lg:grid-cols-2"
          >
            <AreaChart
              title="Operating Hours"
              subtitle={chartScopeSubtitle}
              data={chartTrendSeries.operatingHours}
              color="#2A7EBD"
              valueType="hours"
              showTimeframeToggle={false}
              loading={chartsLoading}
            />
            <AreaChart
              title="Distance Traveled"
              subtitle={chartScopeSubtitle}
              data={chartTrendSeries.distanceTraveled}
              color="#48B0B8"
              valueType="km"
              showTimeframeToggle={false}
              loading={chartsLoading}
            />
            <AreaChart
              title="Fuel Rate (km/L)"
              subtitle={chartScopeSubtitle}
              data={chartTrendSeries.fuelRateKmPerL}
              color="#329BCF"
              valueType="kmPerL"
              showTimeframeToggle={false}
              loading={chartsLoading}
            />
            <AreaChart
              title="Fuel Rate (L/100km)"
              subtitle={chartScopeSubtitle}
              data={chartTrendSeries.fuelRateLPer100km}
              color="#C98A1B"
              valueType="lPer100km"
              showTimeframeToggle={false}
              loading={chartsLoading}
            />
          </section>
        )}
      </div>

      {/* ================= Section 3: Standalone Vehicle Breakdown Table ================= */}
      <div className="space-y-4">
        <ReportControlBar
          ariaLabel="Vehicle table controls"
          sectionLabel="Vehicle Table Controls"
          startDateTime={tableStartDateTime}
          endDateTime={tableEndDateTime}
          onPeriodChange={handleTablePeriodChange}
          selectedGroup={tableGroup}
          onGroupChange={handleTableGroupChange}
          selectedVehicle={tableVehicle}
          onVehicleChange={setTableVehicle}
          vehicleOptions={tableVehicleOptions}
          activeVehiclesLabel={tableActiveVehiclesLabel}
          hasActiveScope={hasActiveTableScope}
          onReset={handleResetTableFilters}
          onExport={handleExportTableReport}
          exporting={exportingTable}
          exportedRecently={exportedTableRecently}
          exportDisabled={tableLoading || tableRows.length === 0}
        />

        {tableError ? (
          <ErrorState
            compact
            title="Unable to load vehicle breakdown table"
            message={tableError}
            onRetry={refetchTable}
          />
        ) : (
          <Card noPadding>
            <Card.Header>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="text-base font-semibold leading-snug text-ink">
                    Vehicle-wise Fuel Consumption &amp; Rate
                  </h3>
                  <Badge variant="info" size="md" icon={<CalendarClock className="h-3.5 w-3.5" />}>
                    {tablePeriodDisplayLabel}
                  </Badge>
                </div>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {tableVehicle !== 'all'
                    ? `Showing detailed consumption metrics for ${tableVehicle}.`
                    : tableGroup !== 'all'
                      ? `Showing ${tableRows.length} vehicles in ${tableGroup}.`
                      : 'Top 3 highest-efficiency vehicles are highlighted in green.'}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-3">
                <Badge variant="success" dot>
                  Top 3 Highlighted
                </Badge>
                <Input
                  aria-label="Search vehicles"
                  placeholder="Search vehicle or group..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  leftIcon={<Search className="h-4 w-4" />}
                  wrapperClassName="w-full sm:w-52"
                />
              </div>
            </Card.Header>
            <Card.Body noPadding>
              {tableLoading ? (
                <Skeleton variant="table-row" count={6} />
              ) : (
                <DataTable
                  columns={columns}
                  data={tableRows}
                  rowKey={(row) => row.vehicleNo}
                  rowClassName={(row) =>
                    row.isTopPerformer ? 'bg-success-light/35 hover:bg-success-light/55' : ''
                  }
                  caption={`Vehicle-level operating hours, distance, fuel rate (km/L), and fuel rate (L/100km) for ${tablePeriodDisplayLabel}`}
                  emptyMessage="No vehicles match your current selection."
                />
              )}
            </Card.Body>
          </Card>
        )}
      </div>
    </div>
  );
}

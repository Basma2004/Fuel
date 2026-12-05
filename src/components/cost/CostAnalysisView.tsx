'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { addMinutes, differenceInMinutes, format, isValid, parseISO } from 'date-fns';
import {
  AlertTriangle,
  CalendarClock,
  Check,
  Download,
  Droplets,
  Fuel,
  Gauge,
  PiggyBank,
  RotateCcw,
  Search,
  Timer,
  TrendingDown,
  TrendingUp,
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
  Pagination,
  Select,
  Skeleton,
  Tooltip,
  formatDateTimePeriod,
  getDefaultTodayPeriod,
  type DataTableColumn,
  type SelectOption,
} from '@/components/ui';
import { useTranslation } from '@/components/providers/LanguageProvider';
import { useExport, type ExportColumn } from '@/hooks/useExport';
import { useSimulatedFetch } from '@/hooks/useSimulatedFetch';
import {
  translateFleetGroup,
  translateGroupOption,
  type Language,
} from '@/lib/i18n';
import { cn, formatEgp, formatNumber } from '@/lib/utils';
import { api } from '@/services/api';
import type { TimeSeriesDataPoint, VehicleCostEfficiencyRow } from '@/types';

const PAGE_SIZE = 10;

const VEHICLE_GROUP_VALUES = [
  'all',
  'Heavy Vehicles',
  'Light Vehicles',
  'Group A',
  'Group B',
] as const;

interface CostVehicleRow extends VehicleCostEfficiencyRow {
  totalRefuelingCostEgp: number;
  totalFuelConsumedCostEgp: number;
}

function getPeriodScale(start: string, end: string): number {
  if (!start || !end) return 1 / 365;
  const s = parseISO(start);
  const e = parseISO(end);
  if (!isValid(s) || !isValid(e) || e <= s) return 1 / 365;
  const days = Math.max(0.25, differenceInMinutes(e, s) / (60 * 24));
  return Math.max(1 / 365, Math.min(1, days / 365));
}

function scaleVehiclesForPeriod(
  vehicles: VehicleCostEfficiencyRow[],
  scale: number,
  unitPriceEgp: number
): CostVehicleRow[] {
  return vehicles.map((v) => {
    const distanceKm = Math.max(1, Math.round(v.distanceKm * scale));
    const operatingHours = Math.max(1, Number((v.operatingHours * scale).toFixed(1)));
    const fuelConsumedLiters = Number(Math.max(0.5, v.fuelConsumedLiters * scale).toFixed(1));
    const leakedLiters = Number((v.leakedLiters * scale).toFixed(1));
    const totalFuelCostEgp = Math.max(10, Math.round(v.totalFuelCostEgp * scale));
    const totalFuelConsumedCostEgp = Math.round(fuelConsumedLiters * unitPriceEgp);
    const totalRefueledLiters = Number((fuelConsumedLiters * 1.045 + leakedLiters).toFixed(1));
    const totalRefuelingCostEgp = Math.round(totalRefueledLiters * unitPriceEgp);
    return {
      ...v,
      distanceKm,
      operatingHours,
      fuelConsumedLiters,
      totalFuelCostEgp,
      totalRefuelingCostEgp,
      totalFuelConsumedCostEgp,
      plannedBudgetEgp: Math.round(v.plannedBudgetEgp * scale),
      costPerKmEgp: distanceKm > 0 ? Number((totalFuelCostEgp / distanceKm).toFixed(2)) : 0,
      costPerOperatingHourEgp:
        operatingHours > 0 ? Number((totalFuelCostEgp / operatingHours).toFixed(2)) : 0,
      idleHours: Number((v.idleHours * scale).toFixed(1)),
      idleFuelLiters: Number((v.idleFuelLiters * scale).toFixed(1)),
      idleWasteCostEgp: Math.round(v.idleWasteCostEgp * scale),
      leakedLiters,
      leakLossCostEgp: Math.round(v.leakLossCostEgp * scale),
      potentialSavingsEgp: Math.round(v.potentialSavingsEgp * scale),
    };
  });
}

function buildCostVehicleOptions(
  vehicles: CostVehicleRow[],
  selectedGroup: string,
  allVehiclesLabel: string,
  allInGroupLabel: string,
  lang: Language
): SelectOption[] {
  const pool =
    selectedGroup === 'all'
      ? vehicles
      : vehicles.filter((v) => v.fleetGroup === selectedGroup);
  return [
    {
      value: 'all',
      label:
        selectedGroup === 'all'
          ? allVehiclesLabel
          : `${allInGroupLabel} ${translateFleetGroup(selectedGroup, lang)}`,
    },
    ...pool
      .map((v) => v.vehicleNo)
      .sort()
      .map((vehicleNo) => ({ value: vehicleNo, label: vehicleNo })),
  ];
}

function filterScopedVehicles(
  vehicles: CostVehicleRow[],
  selectedGroup: string,
  selectedVehicle: string
): CostVehicleRow[] {
  return vehicles.filter((v) => {
    if (selectedGroup !== 'all' && v.fleetGroup !== selectedGroup) return false;
    if (selectedVehicle !== 'all' && v.vehicleNo !== selectedVehicle) return false;
    return true;
  });
}

function buildCostTrendSeries(
  startDateTime: string,
  endDateTime: string,
  scopedVehicles: CostVehicleRow[],
  seedKey: string
): {
  totalRefuelingCost: TimeSeriesDataPoint[];
  totalFuelConsumedCost: TimeSeriesDataPoint[];
  costPerKm: TimeSeriesDataPoint[];
  leakLoss: TimeSeriesDataPoint[];
  costPerOperatingHour: TimeSeriesDataPoint[];
} {
  const totalCost = scopedVehicles.reduce((sum, v) => sum + v.totalFuelCostEgp, 0);
  const totalRefueling = scopedVehicles.reduce((sum, v) => sum + v.totalRefuelingCostEgp, 0);
  const totalConsumed = scopedVehicles.reduce((sum, v) => sum + v.totalFuelConsumedCostEgp, 0);
  const totalDistance = scopedVehicles.reduce((sum, v) => sum + v.distanceKm, 0);
  const totalHours = scopedVehicles.reduce((sum, v) => sum + v.operatingHours, 0);
  const totalLeak = scopedVehicles.reduce((sum, v) => sum + v.leakLossCostEgp, 0);

  const avgCostPerKm = totalDistance > 0 ? totalCost / totalDistance : 0;
  const avgCostPerHr = totalHours > 0 ? totalCost / totalHours : 0;

  const startParsed = startDateTime ? parseISO(startDateTime) : new Date();
  const endParsed = endDateTime ? parseISO(endDateTime) : new Date();
  const validRange = isValid(startParsed) && isValid(endParsed) && endParsed > startParsed;

  const totalMinutes = validRange ? Math.max(60, differenceInMinutes(endParsed, startParsed)) : 720;
  const totalDays = totalMinutes / (60 * 24);
  const isIntraday = totalDays <= 2;

  const bucketCount = isIntraday
    ? Math.max(6, Math.min(12, Math.ceil(totalMinutes / 120)))
    : Math.max(7, Math.min(14, Math.ceil(totalDays)));

  let seed = 0;
  for (let i = 0; i < seedKey.length; i += 1) {
    seed = (seed * 31 + seedKey.charCodeAt(i)) % 997;
  }

  const rawWeights: number[] = [];
  for (let i = 0; i < bucketCount; i += 1) {
    const wave = 1 + 0.18 * Math.sin((i + 1) * 0.85 + seed * 0.03) + 0.08 * Math.cos(i * 1.4);
    rawWeights.push(Math.max(0.55, wave));
  }
  const weightSum = rawWeights.reduce((acc, w) => acc + w, 0) || bucketCount;

  const totalRefuelingCost: TimeSeriesDataPoint[] = [];
  const totalFuelConsumedCost: TimeSeriesDataPoint[] = [];
  const costPerKm: TimeSeriesDataPoint[] = [];
  const leakLoss: TimeSeriesDataPoint[] = [];
  const costPerOperatingHour: TimeSeriesDataPoint[] = [];

  for (let i = 0; i < bucketCount; i += 1) {
    const ratio = bucketCount === 1 ? 0 : i / (bucketCount - 1);
    const pointTime = validRange
      ? addMinutes(startParsed, Math.round(totalMinutes * ratio))
      : new Date();
    const dateKey = isIntraday
      ? format(pointTime, "yyyy-MM-dd'T'HH:mm")
      : format(pointTime, 'yyyy-MM-dd');

    const w = rawWeights[i] / weightSum;
    const refuelWeight = rawWeights[(i + 1) % bucketCount] / weightSum;
    const rateJitter = 1 + 0.06 * Math.sin(i * 1.1 + seed * 0.05);
    const leakWeight = rawWeights[(i + 2) % bucketCount] / weightSum;

    totalRefuelingCost.push({
      date: dateKey,
      value: Math.round(totalRefueling * refuelWeight),
    });
    totalFuelConsumedCost.push({
      date: dateKey,
      value: Math.round(totalConsumed * w),
    });
    costPerKm.push({
      date: dateKey,
      value: Number((avgCostPerKm * rateJitter).toFixed(2)),
    });
    leakLoss.push({
      date: dateKey,
      value: Math.round(totalLeak * leakWeight),
    });
    costPerOperatingHour.push({
      date: dateKey,
      value: Number((avgCostPerHr * (2 - rateJitter)).toFixed(2)),
    });
  }

  return {
    totalRefuelingCost,
    totalFuelConsumedCost,
    costPerKm,
    leakLoss,
    costPerOperatingHour,
  };
}

interface CostFilterExportBarProps {
  sectionLabel: string;
  ariaLabel: string;
  startDateTime: string;
  endDateTime: string;
  onPeriodChange: (start: string, end: string) => void;
  selectedGroup: string;
  onGroupChange: (group: string) => void;
  groupOptions: SelectOption[];
  selectedVehicle: string;
  onVehicleChange: (vehicle: string) => void;
  vehicleOptions: SelectOption[];
  hasActiveFilters: boolean;
  onReset: () => void;
  onExportCSV: () => void;
  exporting: boolean;
  exportedFormat: 'csv' | 'json' | null;
  exportDisabled: boolean;
  isAr: boolean;
  resetLabel: string;
  reportExportedLabel: string;
}

function CostFilterExportBar({
  sectionLabel,
  ariaLabel,
  startDateTime,
  endDateTime,
  onPeriodChange,
  selectedGroup,
  onGroupChange,
  groupOptions,
  selectedVehicle,
  onVehicleChange,
  vehicleOptions,
  hasActiveFilters,
  onReset,
  onExportCSV,
  exporting,
  exportedFormat,
  exportDisabled,
  isAr,
  resetLabel,
  reportExportedLabel,
}: CostFilterExportBarProps) {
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
          <DateTimePeriodPicker
            startDateTime={startDateTime}
            endDateTime={endDateTime}
            onChange={onPeriodChange}
          />

          <Select
            aria-label={isAr ? 'تصفية حسب مجموعة المركبات' : 'Filter by vehicle group'}
            value={selectedGroup}
            onChange={(e) => onGroupChange(e.target.value)}
            options={groupOptions}
            wrapperClassName="w-full sm:w-48"
          />

          <Select
            aria-label={isAr ? 'تصفية حسب مركبة محددة' : 'Filter by specific vehicle'}
            value={selectedVehicle}
            onChange={(e) => onVehicleChange(e.target.value)}
            options={vehicleOptions}
            wrapperClassName="w-full sm:w-44"
          />

          {hasActiveFilters ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={onReset}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              {resetLabel}
            </Button>
          ) : null}
        </div>

        <Button
          variant="primary"
          loading={exporting}
          disabled={exportDisabled}
          onClick={onExportCSV}
          leftIcon={
            exportedFormat === 'csv' ? (
              <Check className="h-4 w-4" />
            ) : (
              <Download className="h-4 w-4" />
            )
          }
        >
          {exportedFormat === 'csv'
            ? reportExportedLabel
            : isAr
              ? 'تصدير تقرير التكاليف'
              : 'Export Cost Report'}
        </Button>
      </div>
    </section>
  );
}

export function CostAnalysisView() {
  const { lang, isRTL, t } = useTranslation();
  const isAr = lang === 'ar';

  // ---- Independent state: Summary Cards ----
  const [cardStartDateTime, setCardStartDateTime] = useState<string>('');
  const [cardEndDateTime, setCardEndDateTime] = useState<string>('');
  const [cardGroup, setCardGroup] = useState('all');
  const [cardVehicle, setCardVehicle] = useState('all');

  // ---- Independent state: Figures ----
  const [figureStartDateTime, setFigureStartDateTime] = useState<string>('');
  const [figureEndDateTime, setFigureEndDateTime] = useState<string>('');
  const [figureGroup, setFigureGroup] = useState('all');
  const [figureVehicle, setFigureVehicle] = useState('all');

  // ---- Independent state: Table ----
  const [tableStartDateTime, setTableStartDateTime] = useState<string>('');
  const [tableEndDateTime, setTableEndDateTime] = useState<string>('');
  const [tableGroup, setTableGroup] = useState('all');
  const [tableVehicle, setTableVehicle] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const { start, end } = getDefaultTodayPeriod();
    setCardStartDateTime(start);
    setCardEndDateTime(end);
    setFigureStartDateTime(start);
    setFigureEndDateTime(end);
    setTableStartDateTime(start);
    setTableEndDateTime(end);
  }, []);

  const { data, loading, error, refetch } = useSimulatedFetch(() => api.getCostAnalysis(), []);

  const vehicleGroupOptions = useMemo(
    () =>
      VEHICLE_GROUP_VALUES.map((value) => ({
        value,
        label: translateGroupOption(value, lang),
      })),
    [lang]
  );

  const exportColumns = useMemo<ExportColumn<CostVehicleRow>[]>(
    () => [
      { key: 'vehicleNo', header: isAr ? 'المركبة' : 'Vehicle' },
      {
        key: 'fleetGroup',
        header: isAr ? 'مجموعة المركبات' : 'Vehicle Group',
        format: (val) => translateFleetGroup(String(val), lang),
      },
      { key: 'distanceKm', header: isAr ? 'المسافة (كم)' : 'Distance (km)' },
      { key: 'operatingHours', header: isAr ? 'ساعات التشغيل' : 'Operating Hours (hrs)' },
      {
        key: 'totalRefuelingCostEgp',
        header: isAr ? 'إجمالي تكلفة التزود بالوقود (ج.م)' : 'Total Refueling Cost (EGP)',
      },
      {
        key: 'totalFuelConsumedCostEgp',
        header: isAr ? 'إجمالي تكلفة الوقود المستهلك (ج.م)' : 'Total Fuel Consumed Cost (EGP)',
      },
      {
        key: 'costPerKmEgp',
        header: isAr ? 'التكلفة لكل كم (ج.م/كم)' : 'Cost per km (EGP/km)',
        format: (val) => Number(val).toFixed(2),
      },
      {
        key: 'costPerOperatingHourEgp',
        header: isAr ? 'التكلفة لكل ساعة تشغيل (ج.م/ساعة)' : 'Cost per Operating Hour (EGP/hr)',
        format: (val) => Number(val).toFixed(2),
      },
      { key: 'idleHours', header: isAr ? 'ساعات التوقف' : 'Idle Hours' },
      {
        key: 'idleWasteCostEgp',
        header: isAr ? 'تكلفة هدر التوقف (ج.م)' : 'Idle Fuel Waste Cost (EGP)',
      },
      { key: 'leakLossCostEgp', header: isAr ? 'خسارة تسريب الوقود (ج.م)' : 'Fuel Leak Loss (EGP)' },
      {
        key: 'potentialSavingsEgp',
        header: isAr ? 'الوفورات المحتملة (ج.م)' : 'Potential Savings (EGP)',
      },
    ],
    [isAr, lang]
  );

  const rawVehicles = useMemo(() => data?.vehicles ?? [], [data]);
  const unitPriceEgp = data?.fuelUnitPriceEgp ?? 15.5;

  // ---- Summary Cards Derived Data ----
  const cardScale = useMemo(
    () => getPeriodScale(cardStartDateTime, cardEndDateTime),
    [cardStartDateTime, cardEndDateTime]
  );
  const cardScaledVehicles = useMemo(
    () => scaleVehiclesForPeriod(rawVehicles, cardScale, unitPriceEgp),
    [rawVehicles, cardScale, unitPriceEgp]
  );
  const cardVehicleOptions = useMemo(
    () =>
      buildCostVehicleOptions(
        cardScaledVehicles,
        cardGroup,
        t.common.allVehicles,
        t.common.allInGroup,
        lang
      ),
    [cardScaledVehicles, cardGroup, lang, t]
  );
  const cardScopedVehicles = useMemo(
    () => filterScopedVehicles(cardScaledVehicles, cardGroup, cardVehicle),
    [cardScaledVehicles, cardGroup, cardVehicle]
  );

  const kpis = useMemo(() => {
    const totalFuelCostEgp = cardScopedVehicles.reduce((sum, v) => sum + v.totalFuelCostEgp, 0);
    const totalDistanceKm = cardScopedVehicles.reduce((sum, v) => sum + v.distanceKm, 0);
    const totalOperatingHours = cardScopedVehicles.reduce((sum, v) => sum + v.operatingHours, 0);
    const totalLiters = cardScopedVehicles.reduce((sum, v) => sum + v.fuelConsumedLiters, 0);
    const totalLeakLossEgp = cardScopedVehicles.reduce((sum, v) => sum + v.leakLossCostEgp, 0);
    const totalLeakedLiters = cardScopedVehicles.reduce((sum, v) => sum + v.leakedLiters, 0);
    const vehiclesWithLeaks = cardScopedVehicles.filter((v) => v.leakLossCostEgp > 0).length;

    const totalFuelConsumedCostEgp = Math.round(totalLiters * unitPriceEgp);
    const totalRefueledLiters = Number((totalLiters * 1.045 + totalLeakedLiters).toFixed(1));
    const totalRefuelingCostEgp = Math.round(totalRefueledLiters * unitPriceEgp);
    const consumedSharePercent =
      totalRefuelingCostEgp > 0
        ? Math.min(100, Math.round((totalFuelConsumedCostEgp / totalRefuelingCostEgp) * 100))
        : 0;

    const costPerKmEgp = totalDistanceKm > 0 ? totalFuelCostEgp / totalDistanceKm : 0;
    const costPerOperatingHourEgp =
      totalOperatingHours > 0 ? totalFuelCostEgp / totalOperatingHours : 0;

    return {
      totalFuelCostEgp,
      totalRefuelingCostEgp,
      totalRefueledLiters,
      totalFuelConsumedCostEgp,
      consumedSharePercent,
      totalDistanceKm,
      totalOperatingHours,
      totalLiters,
      costPerKmEgp,
      costPerOperatingHourEgp,
      totalLeakLossEgp,
      totalLeakedLiters,
      vehiclesWithLeaks,
    };
  }, [cardScopedVehicles, unitPriceEgp]);

  // ---- Figures Derived Data ----
  const figureScale = useMemo(
    () => getPeriodScale(figureStartDateTime, figureEndDateTime),
    [figureStartDateTime, figureEndDateTime]
  );
  const figureScaledVehicles = useMemo(
    () => scaleVehiclesForPeriod(rawVehicles, figureScale, unitPriceEgp),
    [rawVehicles, figureScale, unitPriceEgp]
  );
  const figureVehicleOptions = useMemo(
    () =>
      buildCostVehicleOptions(
        figureScaledVehicles,
        figureGroup,
        t.common.allVehicles,
        t.common.allInGroup,
        lang
      ),
    [figureScaledVehicles, figureGroup, lang, t]
  );
  const figureScopedVehicles = useMemo(
    () => filterScopedVehicles(figureScaledVehicles, figureGroup, figureVehicle),
    [figureScaledVehicles, figureGroup, figureVehicle]
  );
  const figurePeriodLabel = useMemo(
    () => formatDateTimePeriod(figureStartDateTime, figureEndDateTime, lang),
    [figureStartDateTime, figureEndDateTime, lang]
  );
  const figureScopeSubtitle = useMemo(() => {
    if (figureVehicle !== 'all') return `${figureVehicle} · ${figurePeriodLabel}`;
    if (figureGroup !== 'all') {
      return `${translateFleetGroup(figureGroup, lang)} · ${figurePeriodLabel}`;
    }
    return `${t.common.allVehicles} · ${figurePeriodLabel}`;
  }, [figureGroup, figureVehicle, figurePeriodLabel, lang, t]);

  const costTrendSeries = useMemo(
    () =>
      buildCostTrendSeries(
        figureStartDateTime,
        figureEndDateTime,
        figureScopedVehicles,
        `${figureGroup}:${figureVehicle}`
      ),
    [figureStartDateTime, figureEndDateTime, figureScopedVehicles, figureGroup, figureVehicle]
  );

  // ---- Table Derived Data ----
  const tableScale = useMemo(
    () => getPeriodScale(tableStartDateTime, tableEndDateTime),
    [tableStartDateTime, tableEndDateTime]
  );
  const tableScaledVehicles = useMemo(
    () => scaleVehiclesForPeriod(rawVehicles, tableScale, unitPriceEgp),
    [rawVehicles, tableScale, unitPriceEgp]
  );
  const tableVehicleOptions = useMemo(
    () =>
      buildCostVehicleOptions(
        tableScaledVehicles,
        tableGroup,
        t.common.allVehicles,
        t.common.allInGroup,
        lang
      ),
    [tableScaledVehicles, tableGroup, lang, t]
  );
  const tableScopedVehicles = useMemo(
    () => filterScopedVehicles(tableScaledVehicles, tableGroup, tableVehicle),
    [tableScaledVehicles, tableGroup, tableVehicle]
  );
  const tablePeriodLabel = useMemo(
    () => formatDateTimePeriod(tableStartDateTime, tableEndDateTime, lang),
    [tableStartDateTime, tableEndDateTime, lang]
  );

  const tableRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tableScopedVehicles;
    return tableScopedVehicles.filter(
      (v) =>
        v.vehicleNo.toLowerCase().includes(q) ||
        v.fleetGroup.toLowerCase().includes(q) ||
        translateFleetGroup(v.fleetGroup, lang).toLowerCase().includes(q)
    );
  }, [tableScopedVehicles, searchQuery, lang]);

  const tableTotals = useMemo(() => {
    const totalIdleWasteEgp = tableRows.reduce((sum, v) => sum + v.idleWasteCostEgp, 0);
    const totalPotentialSavingsEgp = tableRows.reduce((sum, v) => sum + v.potentialSavingsEgp, 0);
    return { totalIdleWasteEgp, totalPotentialSavingsEgp };
  }, [tableRows]);

  useEffect(() => {
    setCurrentPage(1);
  }, [tableStartDateTime, tableEndDateTime, tableGroup, tableVehicle, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(tableRows.length / PAGE_SIZE));
  const paginatedRows = useMemo(() => {
    const startIdx = (currentPage - 1) * PAGE_SIZE;
    return tableRows.slice(startIdx, startIdx + PAGE_SIZE);
  }, [tableRows, currentPage]);

  // ---- Independent Exports ----
  const cardStamp = cardStartDateTime ? cardStartDateTime.replace(':', '-') : 'period';
  const cardsExport = useExport(
    cardScopedVehicles,
    `fuel-cost-cards-${cardStamp}.csv`,
    exportColumns
  );

  const figureStamp = figureStartDateTime ? figureStartDateTime.replace(':', '-') : 'period';
  const figuresExport = useExport(
    figureScopedVehicles,
    `fuel-cost-figures-${figureStamp}.csv`,
    exportColumns
  );

  const tableStamp = tableStartDateTime ? tableStartDateTime.replace(':', '-') : 'period';
  const tableExport = useExport(
    tableRows,
    `fuel-cost-analysis-${tableStamp}.csv`,
    exportColumns
  );

  // ---- Handlers ----
  const handleCardGroupChange = (group: string) => {
    setCardGroup(group);
    setCardVehicle('all');
  };
  const handleResetCardFilters = () => {
    setCardGroup('all');
    setCardVehicle('all');
  };

  const handleFigureGroupChange = (group: string) => {
    setFigureGroup(group);
    setFigureVehicle('all');
  };
  const handleResetFigureFilters = () => {
    setFigureGroup('all');
    setFigureVehicle('all');
  };

  const handleTableGroupChange = (group: string) => {
    setTableGroup(group);
    setTableVehicle('all');
  };
  const handleResetTableFilters = () => {
    setTableGroup('all');
    setTableVehicle('all');
    setSearchQuery('');
  };

  const hasActiveCardFilters = cardGroup !== 'all' || cardVehicle !== 'all';
  const hasActiveFigureFilters = figureGroup !== 'all' || figureVehicle !== 'all';
  const hasActiveTableFilters =
    tableGroup !== 'all' || tableVehicle !== 'all' || searchQuery.trim() !== '';

  const targetCostPerKm = data?.targetCostPerKmEgp ?? 2.35;
  const targetCostPerHour = data?.targetCostPerHourEgp ?? 54.0;
  const currencyUnit = isAr ? 'ج.م' : 'EGP';
  const perKmUnit = isAr ? '/كم' : '/km';
  const perHrUnit = isAr ? '/ساعة' : '/hr';

  const columns = useMemo<DataTableColumn<CostVehicleRow>[]>(
    () => [
      {
        key: 'vehicleNo',
        header: isAr ? 'المركبة' : 'Vehicle',
        sortable: true,
        render: (val, row) => {
          const status =
            row.costPerKmEgp <= targetCostPerKm
              ? { label: isAr ? 'مثالي' : 'Optimal', variant: 'success' as const }
              : row.costPerKmEgp <= targetCostPerKm + 0.2
                ? { label: isAr ? 'تحت المراقبة' : 'Watch', variant: 'warning' as const }
                : { label: isAr ? 'تكلفة مرتفعة' : 'High Cost', variant: 'danger' as const };
          return (
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold text-ink">{String(val)}</span>
              <Badge variant={status.variant} size="sm">
                {status.label}
              </Badge>
            </div>
          );
        },
      },
      {
        key: 'fleetGroup',
        header: isAr ? 'مجموعة المركبات' : 'Vehicle Group',
        sortable: true,
        render: (val) => (
          <Badge variant="neutral" size="sm">
            {translateFleetGroup(String(val), lang)}
          </Badge>
        ),
      },
      {
        key: 'distanceKm',
        header: isAr ? 'المسافة (كم)' : 'Distance (km)',
        align: 'right',
        sortable: true,
        render: (val) => `${formatNumber(Number(val), 0)} ${t.common.km}`,
      },
      {
        key: 'totalRefuelingCostEgp',
        header: isAr ? 'إجمالي تكلفة التزود بالوقود (ج.م)' : 'Total Refueling Cost (EGP)',
        align: 'right',
        sortable: true,
        render: (val) => (
          <span className="font-semibold text-royal">{formatEgp(Number(val), 0, lang)}</span>
        ),
      },
      {
        key: 'totalFuelConsumedCostEgp',
        header: isAr ? 'إجمالي تكلفة الوقود المستهلك (ج.م)' : 'Total Fuel Consumed Cost (EGP)',
        align: 'right',
        sortable: true,
        render: (val) => (
          <span className="font-semibold text-success-dark">
            {formatEgp(Number(val), 0, lang)}
          </span>
        ),
      },
      {
        key: 'costPerKmEgp',
        header: isAr ? 'التكلفة لكل كم' : 'Cost per km',
        align: 'right',
        sortable: true,
        render: (val) => {
          const rate = Number(val);
          const colorClass =
            rate <= targetCostPerKm
              ? 'text-success-dark'
              : rate <= targetCostPerKm + 0.2
                ? 'text-warning-dark'
                : 'text-danger-dark';
          return (
            <span className={cn('font-semibold', colorClass)}>
              {currencyUnit} {rate.toFixed(2)}
              {perKmUnit}
            </span>
          );
        },
      },
      {
        key: 'costPerOperatingHourEgp',
        header: isAr ? 'التكلفة / ساعة تشغيل' : 'Cost / Operating Hr',
        align: 'right',
        sortable: true,
        render: (val, row) => {
          const rate = Number(val);
          const colorClass =
            rate <= targetCostPerHour
              ? 'text-success-dark'
              : rate <= targetCostPerHour + 4
                ? 'text-warning-dark'
                : 'text-danger-dark';
          return (
            <div className="text-end">
              <span className={cn('font-semibold', colorClass)}>
                {currencyUnit} {rate.toFixed(2)}
                {perHrUnit}
              </span>
              <p className="text-[11px] text-ink-muted">
                {formatNumber(row.operatingHours, 1)} {t.common.hrs}
              </p>
            </div>
          );
        },
      },
      {
        key: 'idleWasteCostEgp',
        header: isAr ? 'تكلفة هدر التوقف' : 'Idle Fuel Waste Cost',
        align: 'right',
        sortable: true,
        render: (val, row) => (
          <div className="text-end">
            <span className="font-semibold text-warning-dark">
              {formatEgp(Number(val), 0, lang)}
            </span>
            <p className="text-[11px] text-ink-muted">
              {formatNumber(row.idleHours, 1)} {t.common.hrs} · {formatNumber(row.idleFuelLiters, 1)}{' '}
              {t.common.ltr}
            </p>
          </div>
        ),
      },
      {
        key: 'leakLossCostEgp',
        header: isAr ? 'خسارة تسريب الوقود' : 'Fuel Leak Loss',
        align: 'right',
        sortable: true,
        render: (val, row) => {
          const loss = Number(val);
          if (loss > 0) {
            return (
              <Badge variant="danger" size="sm" icon={<AlertTriangle className="h-3 w-3" />}>
                {formatEgp(loss, 0, lang)} ({formatNumber(row.leakedLiters, 1)} {t.common.ltr})
              </Badge>
            );
          }
          return <span className="text-ink-muted">{formatEgp(0, 0, lang)}</span>;
        },
      },
      {
        key: 'potentialSavingsEgp',
        header: isAr ? 'الوفورات المحتملة' : 'Potential Savings',
        align: 'right',
        sortable: true,
        render: (val, row) => (
          <Tooltip
            content={
              isAr
                ? `وفورات مقدّرة من تقليل هدر التوقف (${formatEgp(row.idleWasteCostEgp, 0, lang)}) ومنع التسريبات (${formatEgp(row.leakLossCostEgp, 0, lang)}) وتحسين كفاءة المسارات.`
                : `Estimated savings from curbing idle waste (${formatEgp(row.idleWasteCostEgp, 0, lang)}), preventing leaks (${formatEgp(row.leakLossCostEgp, 0, lang)}), and optimizing route efficiency.`
            }
            position={isRTL ? 'right' : 'left'}
          >
            <div className="inline-flex cursor-help">
              <Badge variant="success" size="sm" icon={<PiggyBank className="h-3 w-3" />}>
                {formatEgp(Number(val), 0, lang)}
              </Badge>
            </div>
          </Tooltip>
        ),
      },
    ],
    [targetCostPerKm, targetCostPerHour, isAr, isRTL, lang, t, currencyUnit, perKmUnit, perHrUnit]
  );

  const isAboveTargetCostPerKm = kpis.costPerKmEgp > targetCostPerKm;
  const isAboveTargetCostPerHour = kpis.costPerOperatingHourEgp > targetCostPerHour;

  if (error || (!loading && !data)) {
    return (
      <ErrorState
        compact
        title={isAr ? 'تعذّر تحميل بيانات تحليل تكاليف الوقود' : 'Unable to load fuel cost analysis data'}
        message={error ?? t.common.errorMessage}
        onRetry={refetch}
      />
    );
  }

  return (
    <div className="space-y-8">
      {/* ================= Section 1: Summary Financial KPI Cards + Independent Controls ================= */}
      <div className="space-y-4">
        <CostFilterExportBar
          sectionLabel={isAr ? 'عناصر تحكم بطاقات الملخص' : 'Summary Cards Controls'}
          ariaLabel={
            isAr
              ? 'فلاتر وتصدير بطاقات ملخص تكاليف الوقود'
              : 'Fuel cost analysis summary cards filters and export'
          }
          startDateTime={cardStartDateTime}
          endDateTime={cardEndDateTime}
          onPeriodChange={(start, end) => {
            setCardStartDateTime(start);
            setCardEndDateTime(end);
          }}
          selectedGroup={cardGroup}
          onGroupChange={handleCardGroupChange}
          groupOptions={vehicleGroupOptions}
          selectedVehicle={cardVehicle}
          onVehicleChange={setCardVehicle}
          vehicleOptions={cardVehicleOptions}
          hasActiveFilters={hasActiveCardFilters}
          onReset={handleResetCardFilters}
          onExportCSV={cardsExport.exportCSV}
          exporting={cardsExport.exporting}
          exportedFormat={cardsExport.exportedFormat}
          exportDisabled={loading || cardScopedVehicles.length === 0}
          isAr={isAr}
          resetLabel={t.common.reset}
          reportExportedLabel={t.common.reportExported}
        />

        {loading ? (
          <section
            aria-label={isAr ? 'ملخص مؤشرات التكلفة المالية' : 'Financial KPI summary'}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
          >
            {Array.from({ length: 5 }).map((_, idx) => (
              <Skeleton key={idx} variant="card" />
            ))}
          </section>
        ) : (
          <section
            aria-label={isAr ? 'ملخص مؤشرات التكلفة المالية' : 'Financial KPI summary'}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
          >
            {/* Card 1: Total Refueling Cost */}
            <div className="flex flex-col justify-between rounded-card border border-line/80 bg-white p-5 shadow-card transition-shadow duration-200 hover:shadow-card-hover">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  {isAr ? 'إجمالي تكلفة التزود بالوقود' : 'Total Refueling Cost'}
                </p>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ECEFFA] text-royal">
                  <Droplets className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-royal">
                {formatEgp(kpis.totalRefuelingCostEgp, 0, lang)}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                <span className="font-semibold text-ink">
                  {formatNumber(kpis.totalRefueledLiters, 1)} {t.common.ltr}
                </span>
                <span>·</span>
                <span>
                  {isAr ? 'إجمالي تعبئة المحطات الموثّقة' : 'Verified station fill-ups'}
                </span>
              </div>
            </div>

            {/* Card 3: Total Fuel Consumed Cost (NEW) */}
            <div className="flex flex-col justify-between rounded-card border border-line/80 bg-white p-5 shadow-card transition-shadow duration-200 hover:shadow-card-hover">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  {isAr ? 'إجمالي تكلفة الوقود المستهلك' : 'Total Fuel Consumed Cost'}
                </p>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-success-light text-success-dark">
                  <Fuel className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-success-dark">
                {formatEgp(kpis.totalFuelConsumedCostEgp, 0, lang)}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                <Badge variant="success" size="sm">
                  {kpis.consumedSharePercent}% {isAr ? 'من التزود' : 'of refueled'}
                </Badge>
                <span>
                  {formatNumber(kpis.totalLiters, 1)} {t.common.ltr}{' '}
                  {isAr ? 'مستهلك فعليًا' : 'burned'}
                </span>
              </div>
            </div>

            {/* Card 4: Cost per Kilometer (EGP/km) */}
            <div className="flex flex-col justify-between rounded-card border border-line/80 bg-white p-5 shadow-card transition-shadow duration-200 hover:shadow-card-hover">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  {isAr ? 'التكلفة لكل كيلومتر' : 'Cost per Kilometer'}
                </p>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E6F4F5] text-turquoise-deep">
                  <Gauge className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-ink">
                {currencyUnit} {kpis.costPerKmEgp.toFixed(2)}
                <span className="ms-1 text-sm font-semibold text-ink-muted">{perKmUnit}</span>
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold',
                    isAboveTargetCostPerKm
                      ? 'bg-warning-light text-warning-dark'
                      : 'bg-success-light text-success-dark'
                  )}
                >
                  {isAboveTargetCostPerKm ? (
                    <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {isAboveTargetCostPerKm
                    ? isAr
                      ? 'أعلى من المستهدف'
                      : 'Above target'
                    : isAr
                      ? 'ضمن المستهدف'
                      : 'Within target'}
                </span>
                <span className="text-xs text-ink-muted">
                  {isAr ? 'المستهدف:' : 'Target:'} {currencyUnit} {targetCostPerKm.toFixed(2)}
                  {perKmUnit}
                </span>
              </div>
            </div>

            {/* Card 5: Estimated Fuel Leak Loss (EGP) */}
            <div className="flex flex-col justify-between rounded-card border border-line/80 bg-white p-5 shadow-card transition-shadow duration-200 hover:shadow-card-hover">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  {isAr ? 'الخسارة المقدّرة لتسريب الوقود' : 'Estimated Fuel Leak Loss'}
                </p>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-danger-light text-danger-dark">
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-danger-dark">
                {formatEgp(kpis.totalLeakLossEgp, 0, lang)}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                <Badge variant={kpis.vehiclesWithLeaks > 0 ? 'danger' : 'success'} size="sm">
                  {formatNumber(kpis.totalLeakedLiters, 1)} {t.common.ltr}{' '}
                  {isAr ? 'مفقود' : 'lost'}
                </Badge>
                <span>
                  {kpis.vehiclesWithLeaks}{' '}
                  {isAr
                    ? kpis.vehiclesWithLeaks === 1
                      ? 'مركبة متأثرة'
                      : 'مركبات متأثرة'
                    : `${kpis.vehiclesWithLeaks === 1 ? 'vehicle' : 'vehicles'} impacted`}
                </span>
              </div>
            </div>

            {/* Card 6: Cost per Operating Hour (EGP/hr) */}
            <div className="flex flex-col justify-between rounded-card border border-line/80 bg-white p-5 shadow-card transition-shadow duration-200 hover:shadow-card-hover">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  {isAr ? 'التكلفة لكل ساعة تشغيل' : 'Cost per Operating Hour'}
                </p>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ECEFFA] text-royal">
                  <Timer className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-ink">
                {currencyUnit} {kpis.costPerOperatingHourEgp.toFixed(2)}
                <span className="ms-1 text-sm font-semibold text-ink-muted">{perHrUnit}</span>
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold',
                    isAboveTargetCostPerHour
                      ? 'bg-warning-light text-warning-dark'
                      : 'bg-success-light text-success-dark'
                  )}
                >
                  {isAboveTargetCostPerHour ? (
                    <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {isAboveTargetCostPerHour
                    ? isAr
                      ? 'أعلى من المستهدف'
                      : 'Above target'
                    : isAr
                      ? 'ضمن المستهدف'
                      : 'Within target'}
                </span>
                <span className="text-xs text-ink-muted">
                  {formatNumber(kpis.totalOperatingHours, 1)} {t.common.hrs}{' '}
                  {isAr ? 'إجمالي' : 'total'}
                </span>
              </div>
            </div>
          </section>
        )}
      </div>

      {/* ================= Section 2: Cost Analysis Trend Figures + Independent Controls ================= */}
      <div className="space-y-4">
        <CostFilterExportBar
          sectionLabel={isAr ? 'عناصر تحكم الرسوم البيانية' : 'Figures Controls'}
          ariaLabel={
            isAr
              ? 'فلاتر وتصدير الرسوم البيانية لتحليل تكاليف الوقود'
              : 'Fuel cost analysis figures filters and export'
          }
          startDateTime={figureStartDateTime}
          endDateTime={figureEndDateTime}
          onPeriodChange={(start, end) => {
            setFigureStartDateTime(start);
            setFigureEndDateTime(end);
          }}
          selectedGroup={figureGroup}
          onGroupChange={handleFigureGroupChange}
          groupOptions={vehicleGroupOptions}
          selectedVehicle={figureVehicle}
          onVehicleChange={setFigureVehicle}
          vehicleOptions={figureVehicleOptions}
          hasActiveFilters={hasActiveFigureFilters}
          onReset={handleResetFigureFilters}
          onExportCSV={figuresExport.exportCSV}
          exporting={figuresExport.exporting}
          exportedFormat={figuresExport.exportedFormat}
          exportDisabled={loading || figureScopedVehicles.length === 0}
          isAr={isAr}
          resetLabel={t.common.reset}
          reportExportedLabel={t.common.reportExported}
        />

        <section
          aria-label={
            isAr
              ? 'الرسوم البيانية لتكلفة التزود وتكلفة الوقود المستهلك والتكلفة لكل كم والتكلفة لكل ساعة تشغيل وخسارة التسريب'
              : 'Total refueling cost, total fuel consumed cost, cost per kilometer, cost per operating hour, and estimated fuel leak loss figures'
          }
          className="grid grid-cols-1 gap-6 lg:grid-cols-2"
        >
          <AreaChart
            title={isAr ? 'إجمالي تكلفة التزود بالوقود' : 'Total Refueling Cost'}
            subtitle={figureScopeSubtitle}
            data={costTrendSeries.totalRefuelingCost}
            color="#283A88"
            valueType="egp"
            showTimeframeToggle={false}
            loading={loading}
          />
          <AreaChart
            title={isAr ? 'إجمالي تكلفة الوقود المستهلك' : 'Total Fuel Consumed Cost'}
            subtitle={figureScopeSubtitle}
            data={costTrendSeries.totalFuelConsumedCost}
            color="#1E6A4C"
            valueType="egp"
            showTimeframeToggle={false}
            loading={loading}
          />
          <AreaChart
            title={isAr ? 'التكلفة لكل كيلومتر' : 'Cost per Kilometer'}
            subtitle={figureScopeSubtitle}
            data={costTrendSeries.costPerKm}
            color="#48B0B8"
            valueType="egpPerKm"
            showTimeframeToggle={false}
            loading={loading}
          />
          <AreaChart
            title={isAr ? 'التكلفة لكل ساعة تشغيل' : 'Cost per Operating Hour'}
            subtitle={figureScopeSubtitle}
            data={costTrendSeries.costPerOperatingHour}
            color="#2A7EBD"
            valueType="egpPerHr"
            showTimeframeToggle={false}
            loading={loading}
          />
          <AreaChart
            title={isAr ? 'الخسارة المقدّرة لتسريب الوقود' : 'Estimated Fuel Leak Loss'}
            subtitle={figureScopeSubtitle}
            data={costTrendSeries.leakLoss}
            color="#C2413A"
            valueType="egp"
            showTimeframeToggle={false}
            loading={loading}
            className="lg:col-span-2"
          />
        </section>
      </div>

      {/* ================= Section 3: Cost Efficiency Table + Independent Controls ================= */}
      <div className="space-y-4">
        <CostFilterExportBar
          sectionLabel={isAr ? 'عناصر تحكم جدول كفاءة التكلفة' : 'Table Controls'}
          ariaLabel={
            isAr
              ? 'فلاتر وتصدير جدول تحليل تكاليف الوقود'
              : 'Fuel cost analysis table filters and export'
          }
          startDateTime={tableStartDateTime}
          endDateTime={tableEndDateTime}
          onPeriodChange={(start, end) => {
            setTableStartDateTime(start);
            setTableEndDateTime(end);
          }}
          selectedGroup={tableGroup}
          onGroupChange={handleTableGroupChange}
          groupOptions={vehicleGroupOptions}
          selectedVehicle={tableVehicle}
          onVehicleChange={setTableVehicle}
          vehicleOptions={tableVehicleOptions}
          hasActiveFilters={hasActiveTableFilters}
          onReset={handleResetTableFilters}
          onExportCSV={tableExport.exportCSV}
          exporting={tableExport.exporting}
          exportedFormat={tableExport.exportedFormat}
          exportDisabled={loading || tableRows.length === 0}
          isAr={isAr}
          resetLabel={t.common.reset}
          reportExportedLabel={t.common.reportExported}
        />

        <Card noPadding>
          <Card.Header>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="text-base font-semibold leading-snug text-ink">
                  {isAr
                    ? 'تفصيل كفاءة تكاليف الوقود حسب المركبة'
                    : 'Vehicle Cost Efficiency Breakdown'}
                </h3>
                <Badge variant="info" size="md" icon={<CalendarClock className="h-3.5 w-3.5" />}>
                  {tablePeriodLabel}
                </Badge>
                <Badge variant="success" size="md" icon={<PiggyBank className="h-3.5 w-3.5" />}>
                  {isAr ? 'الوفورات المحتملة:' : 'Potential Savings:'}{' '}
                  {formatEgp(tableTotals.totalPotentialSavingsEgp, 0, lang)}
                </Badge>
              </div>
              <p className="mt-0.5 text-xs text-ink-muted">
                {isAr
                  ? `إجمالي تكلفة التزود، تكلفة الوقود المستهلك، التكلفة لكل كم (المستهدف ${currencyUnit} ${targetCostPerKm.toFixed(2)}${perKmUnit})، التكلفة لكل ساعة تشغيل (المستهدف ${currencyUnit} ${targetCostPerHour.toFixed(2)}${perHrUnit})، وهدر التوقف (${formatEgp(tableTotals.totalIdleWasteEgp, 0, lang)} إجمالي) والوفورات الممكنة لكل مركبة.`
                  : `Total refueling cost, total fuel consumed cost, cost per kilometer (target ${currencyUnit} ${targetCostPerKm.toFixed(2)}${perKmUnit}), cost per operating hour (target ${currencyUnit} ${targetCostPerHour.toFixed(2)}${perHrUnit}), idle fuel waste (${formatEgp(tableTotals.totalIdleWasteEgp, 0, lang)} total), and recoverable savings per vehicle.`}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-3">
              <Input
                aria-label={
                  isAr ? 'بحث في جدول كفاءة التكلفة' : 'Search vehicles in cost efficiency table'
                }
                placeholder={t.fuelConsumption.searchPlaceholder}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftIcon={<Search className="h-4 w-4" />}
                wrapperClassName="w-full sm:w-56"
              />
            </div>
          </Card.Header>
          <Card.Body noPadding>
            {loading ? (
              <Skeleton variant="table-row" count={8} />
            ) : (
              <DataTable
                columns={columns}
                data={paginatedRows}
                rowKey={(row) => row.vehicleNo}
                caption={
                  isAr
                    ? 'تفصيل كفاءة تكاليف الوقود للمركبات بالجنيه المصري'
                    : 'Vehicle fuel cost efficiency breakdown in EGP'
                }
                emptyMessage={
                  isAr
                    ? 'لا توجد مركبات تطابق فلاتر تحليل تكاليف الوقود الحالية.'
                    : 'No vehicles match your current fuel cost analysis filters.'
                }
              />
            )}
          </Card.Body>
          {!loading && tableRows.length > 0 ? (
            <Card.Footer className="bg-offwhite/60">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={tableRows.length}
                pageSize={PAGE_SIZE}
                onPageChange={setCurrentPage}
                className="w-full"
              />
            </Card.Footer>
          ) : null}
        </Card>
      </div>
    </div>
  );
}

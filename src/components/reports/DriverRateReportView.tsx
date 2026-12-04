'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { differenceInMinutes, isValid, parseISO } from 'date-fns';
import {
  Award,
  Banknote,
  Check,
  Download,
  FileJson,
  Fuel,
  Gauge,
  RotateCcw,
  Search,
  TrendingDown,
  Trophy,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartCard } from '@/components/charts';
import { useTranslation } from '@/components/providers/LanguageProvider';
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
  formatDateTimePeriod,
  getDefaultTodayPeriod,
  type DataTableColumn,
  type SelectOption,
} from '@/components/ui';
import { useExport, type ExportColumn } from '@/hooks/useExport';
import { useSimulatedFetch } from '@/hooks/useSimulatedFetch';
import { translateFleetGroup, translateGroupOption, type Language } from '@/lib/i18n';
import { cn, formatEgp, formatNumber } from '@/lib/utils';
import { api } from '@/services/api';
import type { DriverRateRow } from '@/types';

const PAGE_SIZE = 15;
const DEFAULT_VEHICLE_GROUP = 'all';

interface RankedDriverRow extends DriverRateRow {
  rank: number;
  costPerKmEgp: number;
  shortName: string;
}

interface DriverSummaryStats {
  bestDriver: RankedDriverRow | null;
  worstDriver: RankedDriverRow | null;
  avgEfficiencyKmPerL: number;
  avgCostPerKmEgp: number;
}

function getShortDriverName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) return fullName;
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
}

function getPeriodScale(start: string, end: string): number {
  if (!start || !end) return 1;
  const s = parseISO(start);
  const e = parseISO(end);
  if (!isValid(s) || !isValid(e) || e <= s) return 1;
  const hours = differenceInMinutes(e, s) / 60;
  const days = Math.max(0.25, hours / 24);
  return Math.max(0.05, Math.min(3, days / 30));
}

function getEfficiencyBarColor(rank: number, total: number): string {
  if (rank === 1) return '#1E6A4C';
  if (total > 1 && rank === total) return '#C2413A';
  if (rank <= 3 && total > 4) return '#2F8F6B';
  return '#2A7EBD';
}

function buildRankedDrivers(
  rows: DriverRateRow[],
  startDateTime: string,
  endDateTime: string,
  selectedGroup: string,
  searchQuery: string,
  lang: Language
): RankedDriverRow[] {
  const q = searchQuery.trim().toLowerCase();
  const periodScale = getPeriodScale(startDateTime, endDateTime);

  const scaledFiltered = rows
    .filter((row) => {
      if (selectedGroup !== 'all' && row.fleetGroup !== selectedGroup) return false;
      if (q) {
        const matches =
          row.driverName.toLowerCase().includes(q) ||
          row.driverId.toLowerCase().includes(q) ||
          row.vehicleNo.toLowerCase().includes(q) ||
          row.fleetGroup.toLowerCase().includes(q) ||
          translateFleetGroup(row.fleetGroup, lang).toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    })
    .map((row) => {
      const totalDistanceKm = Math.max(15, Math.round(row.totalDistanceKm * periodScale));
      const totalFuelConsumedLiters = Math.max(
        2.0,
        Number((row.totalFuelConsumedLiters * periodScale).toFixed(1))
      );
      const efficiencyKmPerL = Number((totalDistanceKm / totalFuelConsumedLiters).toFixed(2));
      const totalFuelCostEgp = Math.round(totalFuelConsumedLiters * 15.5);
      const costPerKmEgp =
        totalDistanceKm > 0 ? Number((totalFuelCostEgp / totalDistanceKm).toFixed(2)) : 0;

      return {
        ...row,
        totalDistanceKm,
        totalFuelConsumedLiters,
        efficiencyKmPerL,
        totalFuelCostEgp,
        costPerKmEgp,
        shortName: getShortDriverName(row.driverName),
      };
    });

  const sorted = [...scaledFiltered].sort((a, b) => {
    if (b.efficiencyKmPerL !== a.efficiencyKmPerL) {
      return b.efficiencyKmPerL - a.efficiencyKmPerL;
    }
    return b.totalDistanceKm - a.totalDistanceKm;
  });

  return sorted.map((row, idx) => ({
    ...row,
    rank: idx + 1,
  }));
}

function computeDriverSummary(rankedDrivers: RankedDriverRow[]): DriverSummaryStats {
  if (rankedDrivers.length === 0) {
    return {
      bestDriver: null,
      worstDriver: null,
      avgEfficiencyKmPerL: 0,
      avgCostPerKmEgp: 0,
    };
  }

  const totalDist = rankedDrivers.reduce((s, r) => s + r.totalDistanceKm, 0);
  const totalFuel = rankedDrivers.reduce((s, r) => s + r.totalFuelConsumedLiters, 0);
  const totalCost = rankedDrivers.reduce((s, r) => s + r.totalFuelCostEgp, 0);

  return {
    bestDriver: rankedDrivers[0],
    worstDriver: rankedDrivers[rankedDrivers.length - 1],
    avgEfficiencyKmPerL: totalFuel > 0 ? totalDist / totalFuel : 0,
    avgCostPerKmEgp: totalDist > 0 ? totalCost / totalDist : 0,
  };
}

interface DriverChartTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload?: RankedDriverRow;
  }>;
  lang: Language;
}

function EfficiencyChartTooltip({ active, payload, lang }: DriverChartTooltipProps) {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) return null;
  const row = payload[0].payload;
  const isAr = lang === 'ar';
  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="rounded-xl border border-line bg-white px-3.5 py-2.5 shadow-panel"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-bold text-ink">
          #{row.rank} · {row.driverName}
        </p>
        <span className="font-mono text-[11px] text-ink-muted">{row.vehicleNo}</span>
      </div>
      <p className="mt-0.5 text-[11px] text-ink-muted">
        {translateFleetGroup(row.fleetGroup, lang)}
      </p>
      <div className="mt-1.5 space-y-1 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="text-ink-muted">
            {isAr ? 'استهلاك الوقود' : 'Fuel Consumption'}
          </span>
          <span className="font-bold text-success-dark">
            {row.efficiencyKmPerL.toFixed(2)} {isAr ? 'كم/لتر' : 'km/L'}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-ink-muted">
            {isAr ? 'التكلفة لكل كيلومتر' : 'Cost per Kilometer'}
          </span>
          <span className="font-semibold text-ocean-strong">
            {isAr ? 'ج.م' : 'EGP'} {row.costPerKmEgp.toFixed(2)}
            {isAr ? '/كم' : '/km'}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-ink-muted">
            {isAr ? 'المسافة المقطوعة' : 'Distance Traveled'}
          </span>
          <span className="font-semibold text-ink">
            {formatNumber(row.totalDistanceKm, 0)} {isAr ? 'كم' : 'km'}
          </span>
        </div>
      </div>
    </div>
  );
}

function DistanceFuelTooltip({ active, payload, lang }: DriverChartTooltipProps) {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) return null;
  const row = payload[0].payload;
  const isAr = lang === 'ar';
  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="rounded-xl border border-line bg-white px-3.5 py-2.5 shadow-panel"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-bold text-ink">
          #{row.rank} · {row.driverName}
        </p>
        <span className="font-mono text-[11px] text-ink-muted">{row.vehicleNo}</span>
      </div>
      <p className="mt-0.5 text-[11px] text-ink-muted">
        {translateFleetGroup(row.fleetGroup, lang)}
      </p>
      <div className="mt-1.5 space-y-1 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-ink-muted">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-ocean" aria-hidden="true" />
            {isAr ? 'المسافة المقطوعة' : 'Distance Traveled'}
          </span>
          <span className="font-semibold text-ink">
            {formatNumber(row.totalDistanceKm, 0)} {isAr ? 'كم' : 'km'}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-ink-muted">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-warn" aria-hidden="true" />
            {isAr ? 'الوقود المستهلك' : 'Fuel Consumed'}
          </span>
          <span className="font-semibold text-ink">
            {formatNumber(row.totalFuelConsumedLiters, 1)} {isAr ? 'لتر' : 'Ltr'}
          </span>
        </div>
        <div className="mt-1 flex items-center justify-between gap-4 border-t border-line/70 pt-1">
          <span className="text-ink-muted">
            {isAr ? 'معدل الكفاءة' : 'Efficiency Rate'}
          </span>
          <span className="font-bold text-success-dark">
            {row.efficiencyKmPerL.toFixed(2)} {isAr ? 'كم/لتر' : 'km/L'}
          </span>
        </div>
      </div>
    </div>
  );
}

function FuelSpendTooltip({ active, payload, lang }: DriverChartTooltipProps) {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) return null;
  const row = payload[0].payload;
  const isAr = lang === 'ar';
  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="rounded-xl border border-line bg-white px-3.5 py-2.5 shadow-panel"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-bold text-ink">
          #{row.rank} · {row.driverName}
        </p>
        <span className="font-mono text-[11px] text-ink-muted">{row.vehicleNo}</span>
      </div>
      <p className="mt-0.5 text-[11px] text-ink-muted">
        {translateFleetGroup(row.fleetGroup, lang)}
      </p>
      <div className="mt-1.5 space-y-1 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="text-ink-muted">
            {isAr ? 'تكلفة استهلاك الوقود' : 'Fuel Consumption Cost'}
          </span>
          <span className="font-bold text-ink">{formatEgp(row.totalFuelCostEgp, 0, lang)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-ink-muted">
            {isAr ? 'التكلفة لكل كيلومتر' : 'Cost per Kilometer'}
          </span>
          <span className="font-semibold text-ocean-strong">
            {isAr ? 'ج.م' : 'EGP'} {row.costPerKmEgp.toFixed(2)}
            {isAr ? '/كم' : '/km'}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-ink-muted">
            {isAr ? 'استهلاك الوقود' : 'Fuel Consumption'}
          </span>
          <span className="font-semibold text-success-dark">
            {row.efficiencyKmPerL.toFixed(2)} {isAr ? 'كم/لتر' : 'km/L'}
          </span>
        </div>
      </div>
    </div>
  );
}

interface DriverHighlightBigCardProps {
  variant: 'best' | 'worst';
  cardTitle: string;
  driver: RankedDriverRow;
  groupLabel: string;
  lang: Language;
}

function DriverHighlightBigCard({
  variant,
  cardTitle,
  driver,
  groupLabel,
  lang,
}: DriverHighlightBigCardProps) {
  const isBest = variant === 'best';
  const isAr = lang === 'ar';

  return (
    <article
      aria-label={`${cardTitle} - ${groupLabel}`}
      className={cn(
        'flex flex-col overflow-hidden rounded-card border border-line/80 border-t-4 bg-white shadow-card transition-shadow duration-200 hover:shadow-card-hover',
        isBest ? 'border-t-success-dark' : 'border-t-danger'
      )}
    >
      {/* Colored Header */}
      <div
        className={cn(
          'flex flex-wrap items-center justify-between gap-2 border-b border-line/70 px-5 py-3',
          isBest ? 'bg-success-light/65' : 'bg-danger-light/65'
        )}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white shadow-sm',
              isBest ? 'bg-success-dark' : 'bg-danger'
            )}
          >
            {isBest ? <Trophy className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-ink">{cardTitle}</h3>
            <p className="truncate text-[11px] font-medium text-ink-muted">{groupLabel}</p>
          </div>
        </div>

        <Badge variant={isBest ? 'success' : 'danger'} size="sm">
          {isBest
            ? isAr
              ? `المركز #${driver.rank} الأفضل`
              : `Rank #${driver.rank} Best`
            : isAr
              ? `المركز #${driver.rank} الأدنى`
              : `Rank #${driver.rank} Lowest`}
        </Badge>
      </div>

      {/* Driver Identity Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/60 bg-offwhite/40 px-5 py-3.5">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            {isBest
              ? isAr
                ? 'أفضل سائق أداءً'
                : 'Top-Performing Driver'
              : isAr
                ? 'أضعف سائق أداءً'
                : 'Worst-Performing Driver'}
          </p>
          <p className="mt-0.5 truncate text-xl font-bold tracking-tight text-ink">
            {driver.driverName}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-lg border border-line bg-white px-2.5 py-1 font-mono text-xs font-semibold text-ink">
            {driver.vehicleNo}
          </span>
          <span className="text-xs font-medium text-ink-muted">
            {formatNumber(driver.totalDistanceKm, 0)} {isAr ? 'كم' : 'km'}
          </span>
        </div>
      </div>

      {/* Three Key Metrics Grid */}
      <div className="grid flex-1 grid-cols-1 divide-y divide-line/70 sm:grid-cols-3 sm:divide-x sm:divide-y-0 rtl:sm:divide-x-reverse">
        {/* Metric 1: Fuel Consumption (km/L) */}
        <div className="flex flex-col justify-between p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              {isAr ? 'استهلاك الوقود' : 'Fuel Consumption'}
            </p>
            <span
              aria-hidden="true"
              className={cn(
                'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg',
                isBest
                  ? 'bg-success-light text-success-dark'
                  : 'bg-danger-light text-danger-dark'
              )}
            >
              <Fuel className="h-3.5 w-3.5" />
            </span>
          </div>
          <p
            className={cn(
              'mt-2 text-lg font-bold tracking-tight',
              isBest ? 'text-success-dark' : 'text-danger-dark'
            )}
          >
            {driver.efficiencyKmPerL.toFixed(2)}{' '}
            <span className="text-xs font-semibold text-ink-muted">
              {isAr ? 'كم/لتر' : 'km/L'}
            </span>
          </p>
          <p className="mt-1 text-[11px] text-ink-muted">
            {formatNumber(driver.totalFuelConsumedLiters, 1)}{' '}
            {isAr ? 'لتر مستهلك' : 'Ltr used'}
          </p>
        </div>

        {/* Metric 2: Fuel Consumption Cost (EGP) */}
        <div className="flex flex-col justify-between p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              {isAr ? 'تكلفة استهلاك الوقود' : 'Fuel Consumption Cost'}
            </p>
            <span
              aria-hidden="true"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-ocean-strong"
            >
              <Banknote className="h-3.5 w-3.5" />
            </span>
          </div>
          <p className="mt-2 text-lg font-bold tracking-tight text-ink">
            {formatEgp(driver.totalFuelCostEgp, 0, lang)}
          </p>
          <p className="mt-1 text-[11px] text-ink-muted">
            {isAr ? 'إجمالي إنفاق الوقود بالجنيه المصري' : 'Total EGP fuel spend'}
          </p>
        </div>

        {/* Metric 3: Cost per Kilometer (EGP/km) */}
        <div className="flex flex-col justify-between p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              {isAr ? 'التكلفة لكل كيلومتر' : 'Cost per Kilometer'}
            </p>
            <span
              aria-hidden="true"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#E6F4F5] text-turquoise-deep"
            >
              <Gauge className="h-3.5 w-3.5" />
            </span>
          </div>
          <p
            className={cn(
              'mt-2 text-lg font-bold tracking-tight',
              isBest ? 'text-success-dark' : 'text-danger-dark'
            )}
          >
            {isAr ? 'ج.م' : 'EGP'} {driver.costPerKmEgp.toFixed(2)}
            <span className="text-xs font-semibold text-ink-muted">
              {isAr ? '/كم' : '/km'}
            </span>
          </p>
          <p className="mt-1 text-[11px] text-ink-muted">
            {isAr ? 'تكلفة الوقود لكل كم مقطوع' : 'Fuel cost per km driven'}
          </p>
        </div>
      </div>
    </article>
  );
}

interface DriverRateFilterExportBarProps {
  sectionLabel: string;
  ariaLabel: string;
  startDateTime: string;
  endDateTime: string;
  onPeriodChange: (start: string, end: string) => void;
  selectedGroup: string;
  onGroupChange: (group: string) => void;
  groupOptions: SelectOption[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  hasActiveFilters: boolean;
  onReset: () => void;
  onExportJSON: () => void;
  onExportCSV: () => void;
  exporting: boolean;
  exportedFormat: 'csv' | 'json' | null;
  exportDisabled: boolean;
  isAr: boolean;
  resetLabel: string;
  jsonSavedLabel: string;
  exportedCsvLabel: string;
  exportReportLabel: string;
}

function DriverRateFilterExportBar({
  sectionLabel,
  ariaLabel,
  startDateTime,
  endDateTime,
  onPeriodChange,
  selectedGroup,
  onGroupChange,
  groupOptions,
  searchQuery,
  onSearchChange,
  hasActiveFilters,
  onReset,
  onExportJSON,
  onExportCSV,
  exporting,
  exportedFormat,
  exportDisabled,
  isAr,
  resetLabel,
  jsonSavedLabel,
  exportedCsvLabel,
  exportReportLabel,
}: DriverRateFilterExportBarProps) {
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
            ariaLabel={
              isAr
                ? 'اختر الفترة الزمنية لتقرير تقييم السائقين'
                : 'Select Driver Rate Report date and time period'
            }
          />

          <Select
            aria-label={isAr ? 'اختر مجموعة المركبات' : 'Select vehicle group'}
            value={selectedGroup}
            onChange={(e) => onGroupChange(e.target.value)}
            options={groupOptions}
            wrapperClassName="w-full sm:w-48"
          />

          <Input
            aria-label={isAr ? 'بحث في السائقين' : 'Search drivers'}
            placeholder={
              isAr ? 'ابحث باسم السائق أو رقم المركبة...' : 'Search driver or vehicle...'
            }
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
            wrapperClassName="w-full sm:w-56"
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

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="md"
            disabled={exportDisabled || exporting}
            onClick={onExportJSON}
            leftIcon={
              exportedFormat === 'json' ? (
                <Check className="h-4 w-4 text-success-dark" />
              ) : (
                <FileJson className="h-4 w-4" />
              )
            }
          >
            {exportedFormat === 'json' ? jsonSavedLabel : 'JSON'}
          </Button>

          <Button
            variant="primary"
            size="md"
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
            {exportedFormat === 'csv' ? exportedCsvLabel : exportReportLabel}
          </Button>
        </div>
      </div>
    </section>
  );
}

export function DriverRateReportView() {
  const { lang, t } = useTranslation();
  const isAr = lang === 'ar';

  // ---- Independent state: Summary Cards ----
  const [cardStartDateTime, setCardStartDateTime] = useState<string>('');
  const [cardEndDateTime, setCardEndDateTime] = useState<string>('');
  const [cardGroup, setCardGroup] = useState(DEFAULT_VEHICLE_GROUP);
  const [cardSearch, setCardSearch] = useState('');

  // ---- Independent state: Figures ----
  const [figureStartDateTime, setFigureStartDateTime] = useState<string>('');
  const [figureEndDateTime, setFigureEndDateTime] = useState<string>('');
  const [figureGroup, setFigureGroup] = useState(DEFAULT_VEHICLE_GROUP);
  const [figureSearch, setFigureSearch] = useState('');

  // ---- Independent state: Table ----
  const [tableStartDateTime, setTableStartDateTime] = useState<string>('');
  const [tableEndDateTime, setTableEndDateTime] = useState<string>('');
  const [tableGroup, setTableGroup] = useState(DEFAULT_VEHICLE_GROUP);
  const [tableSearch, setTableSearch] = useState('');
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

  const { data, loading, error, refetch } = useSimulatedFetch(() => api.getDriverRateReport(), []);

  const rawRows = useMemo(() => data ?? [], [data]);

  const groupOptions = useMemo<SelectOption[]>(
    () => [
      { value: 'all', label: translateGroupOption('all', lang) },
      { value: 'Heavy Vehicles', label: translateFleetGroup('Heavy Vehicles', lang) },
      { value: 'Light Vehicles', label: translateFleetGroup('Light Vehicles', lang) },
      { value: 'Group A', label: translateFleetGroup('Group A', lang) },
      { value: 'Group B', label: translateFleetGroup('Group B', lang) },
    ],
    [lang]
  );

  // ---- Summary Cards Derived Data ----
  const cardGroupLabel = useMemo(() => translateGroupOption(cardGroup, lang), [cardGroup, lang]);
  const cardRankedDrivers = useMemo(
    () =>
      buildRankedDrivers(rawRows, cardStartDateTime, cardEndDateTime, cardGroup, cardSearch, lang),
    [rawRows, cardStartDateTime, cardEndDateTime, cardGroup, cardSearch, lang]
  );
  const cardSummary = useMemo(() => computeDriverSummary(cardRankedDrivers), [cardRankedDrivers]);

  // ---- Figures Derived Data ----
  const figureGroupLabel = useMemo(
    () => translateGroupOption(figureGroup, lang),
    [figureGroup, lang]
  );
  const figurePeriodLabel = useMemo(
    () => formatDateTimePeriod(figureStartDateTime, figureEndDateTime, lang),
    [figureStartDateTime, figureEndDateTime, lang]
  );
  const figureRankedDrivers = useMemo(
    () =>
      buildRankedDrivers(
        rawRows,
        figureStartDateTime,
        figureEndDateTime,
        figureGroup,
        figureSearch,
        lang
      ),
    [rawRows, figureStartDateTime, figureEndDateTime, figureGroup, figureSearch, lang]
  );
  const figureSummary = useMemo(
    () => computeDriverSummary(figureRankedDrivers),
    [figureRankedDrivers]
  );

  // ---- Table Derived Data ----
  const tableGroupLabel = useMemo(
    () => translateGroupOption(tableGroup, lang),
    [tableGroup, lang]
  );
  const tablePeriodLabel = useMemo(
    () => formatDateTimePeriod(tableStartDateTime, tableEndDateTime, lang),
    [tableStartDateTime, tableEndDateTime, lang]
  );
  const tableRankedDrivers = useMemo(
    () =>
      buildRankedDrivers(
        rawRows,
        tableStartDateTime,
        tableEndDateTime,
        tableGroup,
        tableSearch,
        lang
      ),
    [rawRows, tableStartDateTime, tableEndDateTime, tableGroup, tableSearch, lang]
  );
  const tableSummary = useMemo(
    () => computeDriverSummary(tableRankedDrivers),
    [tableRankedDrivers]
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [tableGroup, tableSearch, tableStartDateTime, tableEndDateTime]);

  const totalPages = Math.max(1, Math.ceil(tableRankedDrivers.length / PAGE_SIZE));
  const paginatedRows = useMemo(() => {
    const startIdx = (currentPage - 1) * PAGE_SIZE;
    return tableRankedDrivers.slice(startIdx, startIdx + PAGE_SIZE);
  }, [tableRankedDrivers, currentPage]);

  // ---- Export Columns & Independent Exports ----
  const exportColumns = useMemo<ExportColumn<RankedDriverRow>[]>(
    () => [
      { key: 'rank', header: isAr ? 'الترتيب' : 'Rank' },
      { key: 'driverName', header: isAr ? 'اسم السائق' : 'Driver Name' },
      { key: 'driverId', header: isAr ? 'معرّف السائق' : 'Driver ID' },
      { key: 'vehicleNo', header: isAr ? 'رقم المركبة' : 'Vehicle No.' },
      {
        key: 'fleetGroup',
        header: isAr ? 'مجموعة المركبات' : 'Vehicle Group',
        format: (val) => translateFleetGroup(String(val), lang),
      },
      {
        key: 'totalDistanceKm',
        header: isAr ? 'إجمالي المسافة المقطوعة (كم)' : 'Total Distance Traveled (km)',
      },
      {
        key: 'totalFuelConsumedLiters',
        header: isAr ? 'إجمالي الوقود المستهلك (لتر)' : 'Total Fuel Consumed (Liters)',
        format: (val) => Number(val).toFixed(1),
      },
      {
        key: 'efficiencyKmPerL',
        header: isAr ? 'استهلاك الوقود (كم/لتر)' : 'Fuel Consumption (km/L)',
        format: (val) => Number(val).toFixed(2),
      },
      {
        key: 'totalFuelCostEgp',
        header: isAr ? 'تكلفة استهلاك الوقود (ج.م)' : 'Fuel Consumption Cost (EGP)',
      },
      {
        key: 'costPerKmEgp',
        header: isAr ? 'التكلفة لكل كيلومتر (ج.م/كم)' : 'Cost per Kilometer (EGP/km)',
        format: (val) => Number(val).toFixed(2),
      },
    ],
    [isAr, lang]
  );

  const cardStamp = cardStartDateTime ? cardStartDateTime.replace(':', '-') : 'period';
  const cardGroupSlug = cardGroup.toLowerCase().replace(/\s+/g, '-');
  const cardsExport = useExport(
    cardRankedDrivers,
    `driver-rate-cards-${cardGroupSlug}-${cardStamp}.csv`,
    exportColumns
  );

  const figureStamp = figureStartDateTime ? figureStartDateTime.replace(':', '-') : 'period';
  const figureGroupSlug = figureGroup.toLowerCase().replace(/\s+/g, '-');
  const figuresExport = useExport(
    figureRankedDrivers,
    `driver-rate-figures-${figureGroupSlug}-${figureStamp}.csv`,
    exportColumns
  );

  const tableStamp = tableStartDateTime ? tableStartDateTime.replace(':', '-') : 'period';
  const tableGroupSlug = tableGroup.toLowerCase().replace(/\s+/g, '-');
  const tableExport = useExport(
    tableRankedDrivers,
    `driver-rate-report-${tableGroupSlug}-${tableStamp}.csv`,
    exportColumns
  );

  // ---- Reset & Active Flags ----
  const hasActiveCardFilters = cardGroup !== DEFAULT_VEHICLE_GROUP || cardSearch.trim() !== '';
  const handleResetCardFilters = () => {
    setCardGroup(DEFAULT_VEHICLE_GROUP);
    setCardSearch('');
  };

  const hasActiveFigureFilters =
    figureGroup !== DEFAULT_VEHICLE_GROUP || figureSearch.trim() !== '';
  const handleResetFigureFilters = () => {
    setFigureGroup(DEFAULT_VEHICLE_GROUP);
    setFigureSearch('');
  };

  const hasActiveTableFilters =
    tableGroup !== DEFAULT_VEHICLE_GROUP || tableSearch.trim() !== '';
  const handleResetTableFilters = () => {
    setTableGroup(DEFAULT_VEHICLE_GROUP);
    setTableSearch('');
  };

  const currencyUnit = isAr ? 'ج.م' : 'EGP';
  const perKmUnit = isAr ? '/كم' : '/km';

  const columns = useMemo<DataTableColumn<RankedDriverRow>[]>(
    () => [
      {
        key: 'rank',
        header: isAr ? 'الترتيب' : 'Rank',
        width: '84px',
        align: 'center',
        sortable: true,
        render: (val) => {
          const rankNum = Number(val);
          const total = tableRankedDrivers.length;
          if (rankNum === 1) {
            return (
              <Badge variant="success" size="sm" icon={<Trophy className="h-3 w-3" />}>
                #1
              </Badge>
            );
          }
          if (total > 1 && rankNum === total) {
            return (
              <Badge variant="danger" size="sm">
                #{rankNum}
              </Badge>
            );
          }
          return (
            <Badge variant="info" size="sm" icon={<Award className="h-3 w-3" />}>
              #{rankNum}
            </Badge>
          );
        },
      },
      {
        key: 'driverName',
        header: isAr ? 'اسم السائق' : 'Driver Name',
        sortable: true,
        render: (val, row) => (
          <div>
            <p className="text-xs font-semibold text-ink">{String(val)}</p>
            <div className="mt-0.5 flex items-center gap-2">
              <span className="font-mono text-[11px] text-ink-muted">{row.vehicleNo}</span>
              <Badge variant="neutral" size="sm">
                {translateFleetGroup(row.fleetGroup, lang)}
              </Badge>
            </div>
          </div>
        ),
      },
      {
        key: 'totalDistanceKm',
        header: isAr ? 'إجمالي المسافة المقطوعة (كم)' : 'Total Distance Traveled (km)',
        align: 'right',
        sortable: true,
        render: (val) => (
          <span className="font-medium text-ink">
            {formatNumber(Number(val), 0)} {t.common.km}
          </span>
        ),
      },
      {
        key: 'totalFuelConsumedLiters',
        header: isAr ? 'إجمالي الوقود المستهلك (لتر)' : 'Total Fuel Consumed (Liters)',
        align: 'right',
        sortable: true,
        render: (val) => (
          <span className="font-medium text-ink">
            {formatNumber(Number(val), 1)} {t.common.ltr}
          </span>
        ),
      },
      {
        key: 'efficiencyKmPerL',
        header: isAr ? 'استهلاك الوقود (كم/لتر)' : 'Fuel Consumption (km/L)',
        align: 'right',
        sortable: true,
        render: (val, row) => {
          const rate = Number(val);
          const isBest = row.rank === 1;
          const isWorst =
            tableRankedDrivers.length > 1 && row.rank === tableRankedDrivers.length;
          return (
            <span
              className={cn(
                'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold',
                isBest
                  ? 'bg-success-light text-success-dark'
                  : isWorst
                    ? 'bg-danger-light text-danger-dark'
                    : 'bg-primary-50 text-ocean-strong'
              )}
            >
              {rate.toFixed(2)} {t.common.kmPerL}
            </span>
          );
        },
      },
      {
        key: 'totalFuelCostEgp',
        header: isAr ? 'تكلفة استهلاك الوقود (ج.م)' : 'Fuel Consumption Cost (EGP)',
        align: 'right',
        sortable: true,
        render: (val) => (
          <span className="font-semibold text-ink">{formatEgp(Number(val), 0, lang)}</span>
        ),
      },
      {
        key: 'costPerKmEgp',
        header: isAr ? 'التكلفة لكل كيلومتر (ج.م/كم)' : 'Cost per Kilometer (EGP/km)',
        align: 'right',
        sortable: true,
        render: (val, row) => {
          const rate = Number(val);
          const isBest = row.rank === 1;
          const isWorst =
            tableRankedDrivers.length > 1 && row.rank === tableRankedDrivers.length;
          return (
            <span
              className={cn(
                'font-semibold',
                isBest
                  ? 'text-success-dark'
                  : isWorst
                    ? 'text-danger-dark'
                    : 'text-ocean-strong'
              )}
            >
              {currencyUnit} {rate.toFixed(2)}
              {perKmUnit}
            </span>
          );
        },
      },
    ],
    [isAr, lang, t, tableRankedDrivers.length, currencyUnit, perKmUnit]
  );

  return (
    <div className="space-y-8">
      {/* Page Title */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-ink">{t.nav.driverRateReport}</h2>
          <p className="mt-1 text-sm text-ink-muted">
            {isAr
              ? 'اختر مجموعة المركبات والفترة الزمنية لمقارنة أفضل وأضعف السائقين أداءً من حيث كفاءة الوقود (كم/لتر) وتكلفة الوقود والتكلفة لكل كيلومتر.'
              : 'Select a vehicle group and date/time period to compare top-performing and worst-performing drivers by fuel efficiency (km/L), fuel cost, and cost per kilometer.'}
          </p>
        </div>

        {!loading && !error && cardRankedDrivers.length > 0 ? (
          <div className="inline-flex items-center gap-2 rounded-xl border border-line/80 bg-white px-3.5 py-2 shadow-card">
            <Gauge className="h-4 w-4 text-ocean-strong" aria-hidden="true" />
            <span className="text-xs font-medium text-ink-muted">
              {isAr ? `متوسط ${cardGroupLabel}:` : `${cardGroupLabel} Avg:`}
            </span>
            <span className="text-sm font-bold text-ink">
              {cardSummary.avgEfficiencyKmPerL.toFixed(2)} {t.common.kmPerL}
            </span>
            <span className="text-line">|</span>
            <span className="text-xs font-semibold text-ocean-strong">
              {currencyUnit} {cardSummary.avgCostPerKmEgp.toFixed(2)}
              {perKmUnit}
            </span>
          </div>
        ) : null}
      </div>

      {loading ? (
        <section
          aria-label={isAr ? 'جارٍ تحميل بطاقات تقييم السائقين' : 'Loading driver rate summary cards'}
          className="grid grid-cols-1 gap-4 xl:grid-cols-2"
        >
          <Skeleton variant="card" />
          <Skeleton variant="card" />
        </section>
      ) : error ? (
        <ErrorState
          compact
          title={isAr ? 'تعذّر تحميل تقرير تقييم السائقين' : 'Unable to load driver rate report'}
          message={error}
          onRetry={refetch}
        />
      ) : (
        <>
          {/* ================= Section 1: Summary Highlight Cards + Independent Controls ================= */}
          <div className="space-y-4">
            <DriverRateFilterExportBar
              sectionLabel={isAr ? 'عناصر تحكم بطاقات الملخص' : 'Summary Cards Controls'}
              ariaLabel={
                isAr
                  ? 'فلاتر وتصدير بطاقات ملخص تقييم السائقين'
                  : 'Driver rate summary cards filters and export actions'
              }
              startDateTime={cardStartDateTime}
              endDateTime={cardEndDateTime}
              onPeriodChange={(start, end) => {
                setCardStartDateTime(start);
                setCardEndDateTime(end);
              }}
              selectedGroup={cardGroup}
              onGroupChange={setCardGroup}
              groupOptions={groupOptions}
              searchQuery={cardSearch}
              onSearchChange={setCardSearch}
              hasActiveFilters={hasActiveCardFilters}
              onReset={handleResetCardFilters}
              onExportJSON={cardsExport.exportJSON}
              onExportCSV={cardsExport.exportCSV}
              exporting={cardsExport.exporting}
              exportedFormat={cardsExport.exportedFormat}
              exportDisabled={cardRankedDrivers.length === 0}
              isAr={isAr}
              resetLabel={t.common.reset}
              jsonSavedLabel={t.common.jsonSaved}
              exportedCsvLabel={t.common.exportedCsv}
              exportReportLabel={t.common.exportReport}
            />

            {!cardSummary.bestDriver || !cardSummary.worstDriver ? (
              <Card>
                <p className="py-8 text-center text-sm text-ink-muted">
                  {isAr
                    ? 'لا يوجد سائقون يطابقون فلاتر بطاقات الملخص الحالية.'
                    : 'No drivers match your current summary card filters.'}
                </p>
              </Card>
            ) : (
              <section
                aria-label={
                  isAr
                    ? 'بطاقات ملخص أفضل وأضعف كفاءة سائق'
                    : 'Best and worst driver efficiency overview cards'
                }
                className="grid grid-cols-1 gap-4 xl:grid-cols-2"
              >
                <DriverHighlightBigCard
                  variant="best"
                  cardTitle={
                    isAr ? 'ملخص كفاءة أفضل سائق' : 'Best Driver Efficiency Overview'
                  }
                  driver={cardSummary.bestDriver}
                  groupLabel={cardGroupLabel}
                  lang={lang}
                />
                <DriverHighlightBigCard
                  variant="worst"
                  cardTitle={
                    isAr ? 'ملخص كفاءة أضعف سائق' : 'Worst Driver Efficiency Overview'
                  }
                  driver={cardSummary.worstDriver}
                  groupLabel={cardGroupLabel}
                  lang={lang}
                />
              </section>
            )}
          </div>

          {/* ================= Section 2: Figures / Visual Charts + Independent Controls ================= */}
          <div className="space-y-4">
            <DriverRateFilterExportBar
              sectionLabel={isAr ? 'عناصر تحكم الرسوم البيانية' : 'Figures Controls'}
              ariaLabel={
                isAr
                  ? 'فلاتر وتصدير الرسوم البيانية لتقييم السائقين'
                  : 'Driver rate figures filters and export actions'
              }
              startDateTime={figureStartDateTime}
              endDateTime={figureEndDateTime}
              onPeriodChange={(start, end) => {
                setFigureStartDateTime(start);
                setFigureEndDateTime(end);
              }}
              selectedGroup={figureGroup}
              onGroupChange={setFigureGroup}
              groupOptions={groupOptions}
              searchQuery={figureSearch}
              onSearchChange={setFigureSearch}
              hasActiveFilters={hasActiveFigureFilters}
              onReset={handleResetFigureFilters}
              onExportJSON={figuresExport.exportJSON}
              onExportCSV={figuresExport.exportCSV}
              exporting={figuresExport.exporting}
              exportedFormat={figuresExport.exportedFormat}
              exportDisabled={figureRankedDrivers.length === 0}
              isAr={isAr}
              resetLabel={t.common.reset}
              jsonSavedLabel={t.common.jsonSaved}
              exportedCsvLabel={t.common.exportedCsv}
              exportReportLabel={t.common.exportReport}
            />

            {figureRankedDrivers.length === 0 ? (
              <Card>
                <p className="py-8 text-center text-sm text-ink-muted">
                  {isAr
                    ? 'لا يوجد سائقون يطابقون فلاتر الرسوم البيانية الحالية.'
                    : 'No drivers match your current figures filters.'}
                </p>
              </Card>
            ) : (
              <section
                aria-label={
                  isAr
                    ? 'الرسوم البيانية لكفاءة السائقين وإنفاق الوقود والمسافة مقابل الاستهلاك'
                    : 'Driver fuel efficiency, fuel spend, and distance versus fuel consumed charts'
                }
                className="grid grid-cols-1 gap-6 lg:grid-cols-2"
              >
                {/* Chart 1: Driver Fuel Efficiency (km/L) */}
                <ChartCard
                  title={
                    isAr
                      ? 'مقارنة كفاءة استهلاك الوقود للسائقين (كم/لتر)'
                      : 'Driver Fuel Efficiency Comparison (km/L)'
                  }
                  subtitle={`${figureGroupLabel} · ${figurePeriodLabel}`}
                  ariaLabel={
                    isAr
                      ? 'مقارنة كفاءة استهلاك الوقود للسائقين بالكيلومتر لكل لتر'
                      : 'Driver fuel efficiency comparison in km per liter'
                  }
                >
                  <div dir="ltr" className="w-full">
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart
                        data={figureRankedDrivers}
                        margin={{ top: 12, right: 12, left: 0, bottom: 24 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#DDE3EA" vertical={false} />
                        <XAxis
                          dataKey="shortName"
                          tick={{ fontSize: 10, fill: '#4A5872' }}
                          tickLine={false}
                          axisLine={{ stroke: '#DDE3EA' }}
                          interval={0}
                          angle={-24}
                          textAnchor="end"
                          height={54}
                        />
                        <YAxis
                          tick={{ fontSize: 11, fill: '#4A5872' }}
                          tickLine={false}
                          axisLine={false}
                          width={48}
                          tickFormatter={(val: number) => `${val.toFixed(1)}`}
                        />
                        <RechartsTooltip
                          content={<EfficiencyChartTooltip lang={lang} />}
                          cursor={{ fill: '#EEF2F6', opacity: 0.6 }}
                        />
                        {figureSummary.avgEfficiencyKmPerL > 0 ? (
                          <ReferenceLine
                            y={Number(figureSummary.avgEfficiencyKmPerL.toFixed(2))}
                            stroke="#283A88"
                            strokeDasharray="5 4"
                            strokeWidth={1.75}
                            label={{
                              value: `${isAr ? 'المتوسط' : 'Avg'} ${figureSummary.avgEfficiencyKmPerL.toFixed(2)}`,
                              position: 'insideTopRight',
                              fill: '#283A88',
                              fontSize: 11,
                              fontWeight: 600,
                            }}
                          />
                        ) : null}
                        <Bar
                          dataKey="efficiencyKmPerL"
                          name={isAr ? 'استهلاك الوقود (كم/لتر)' : 'Fuel Consumption (km/L)'}
                          radius={[6, 6, 0, 0]}
                          maxBarSize={36}
                        >
                          {figureRankedDrivers.map((entry) => (
                            <Cell
                              key={entry.driverId}
                              fill={getEfficiencyBarColor(entry.rank, figureRankedDrivers.length)}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </ChartCard>

                {/* Chart 2: Fuel Spend per Driver (EGP) */}
                <ChartCard
                  title={
                    isAr ? 'إنفاق الوقود لكل سائق (ج.م)' : 'Fuel Spend per Driver (EGP)'
                  }
                  subtitle={`${figureGroupLabel} · ${figurePeriodLabel}`}
                  ariaLabel={
                    isAr
                      ? 'إنفاق الوقود لكل سائق بالجنيه المصري'
                      : 'Fuel spend per driver in EGP'
                  }
                >
                  <div dir="ltr" className="w-full">
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart
                        data={figureRankedDrivers}
                        margin={{ top: 12, right: 12, left: 4, bottom: 24 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#DDE3EA" vertical={false} />
                        <XAxis
                          dataKey="shortName"
                          tick={{ fontSize: 10, fill: '#4A5872' }}
                          tickLine={false}
                          axisLine={{ stroke: '#DDE3EA' }}
                          interval={0}
                          angle={-24}
                          textAnchor="end"
                          height={54}
                        />
                        <YAxis
                          tick={{ fontSize: 11, fill: '#4A5872' }}
                          tickLine={false}
                          axisLine={false}
                          width={74}
                          tickFormatter={(val: number) =>
                            val >= 1000
                              ? `${currencyUnit} ${(val / 1000).toFixed(1)}${isAr ? 'ألف' : 'k'}`
                              : `${currencyUnit} ${val}`
                          }
                        />
                        <RechartsTooltip
                          content={<FuelSpendTooltip lang={lang} />}
                          cursor={{ fill: '#EEF2F6', opacity: 0.6 }}
                        />
                        <Bar
                          dataKey="totalFuelCostEgp"
                          name={isAr ? 'تكلفة استهلاك الوقود (ج.م)' : 'Fuel Consumption Cost (EGP)'}
                          fill="#283A88"
                          radius={[6, 6, 0, 0]}
                          maxBarSize={36}
                        >
                          {figureRankedDrivers.map((entry) => (
                            <Cell
                              key={entry.driverId}
                              fill={
                                entry.rank === 1
                                  ? '#1E6A4C'
                                  : entry.rank === figureRankedDrivers.length &&
                                      figureRankedDrivers.length > 1
                                    ? '#C2413A'
                                    : '#283A88'
                              }
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </ChartCard>

                {/* Chart 3: Distance Traveled vs. Fuel Consumed */}
                <ChartCard
                  title={
                    isAr
                      ? 'المسافة المقطوعة مقابل الوقود المستهلك'
                      : 'Distance Traveled vs. Fuel Consumed'
                  }
                  subtitle={`${figureGroupLabel} · ${figurePeriodLabel}`}
                  className="lg:col-span-2"
                  ariaLabel={
                    isAr
                      ? 'المسافة المقطوعة مقابل الوقود المستهلك لكل سائق'
                      : 'Distance traveled versus fuel consumed per driver'
                  }
                >
                  <div dir="ltr" className="w-full">
                    <ResponsiveContainer width="100%" height={300}>
                      <ComposedChart
                        data={figureRankedDrivers}
                        margin={{ top: 10, right: 12, left: 4, bottom: 20 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#DDE3EA" vertical={false} />
                        <XAxis
                          dataKey="shortName"
                          tick={{ fontSize: 11, fill: '#4A5872' }}
                          tickLine={false}
                          axisLine={{ stroke: '#DDE3EA' }}
                          interval={0}
                          angle={-20}
                          textAnchor="end"
                          height={48}
                        />
                        <YAxis
                          yAxisId="left"
                          tick={{ fontSize: 11, fill: '#4A5872' }}
                          tickLine={false}
                          axisLine={false}
                          width={64}
                          tickFormatter={(val: number) =>
                            val >= 1000
                              ? `${(val / 1000).toFixed(1)}${isAr ? 'ألف' : 'k'} ${t.common.km}`
                              : `${val} ${t.common.km}`
                          }
                        />
                        <YAxis
                          yAxisId="right"
                          orientation="right"
                          tick={{ fontSize: 11, fill: '#4A5872' }}
                          tickLine={false}
                          axisLine={false}
                          width={62}
                          tickFormatter={(val: number) => `${val} ${isAr ? 'لتر' : 'L'}`}
                        />
                        <RechartsTooltip
                          content={<DistanceFuelTooltip lang={lang} />}
                          cursor={{ fill: '#EEF2F6', opacity: 0.6 }}
                        />
                        <Legend
                          wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                          iconType="circle"
                          iconSize={8}
                        />
                        <Bar
                          yAxisId="left"
                          dataKey="totalDistanceKm"
                          name={isAr ? 'المسافة المقطوعة (كم)' : 'Distance Traveled (km)'}
                          fill="#2A7EBD"
                          radius={[6, 6, 0, 0]}
                          maxBarSize={34}
                        />
                        <Line
                          yAxisId="right"
                          type="monotone"
                          dataKey="totalFuelConsumedLiters"
                          name={isAr ? 'الوقود المستهلك (لتر)' : 'Fuel Consumed (Liters)'}
                          stroke="#C98A1B"
                          strokeWidth={2.5}
                          dot={{ r: 3.5, fill: '#C98A1B', strokeWidth: 1.5, stroke: '#FFFFFF' }}
                          activeDot={{ r: 5.5, fill: '#C98A1B', strokeWidth: 2, stroke: '#FFFFFF' }}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </ChartCard>
              </section>
            )}
          </div>

          {/* ================= Section 3: Driver Ranking Table + Independent Controls ================= */}
          <div className="space-y-4">
            <DriverRateFilterExportBar
              sectionLabel={isAr ? 'عناصر تحكم جدول ترتيب السائقين' : 'Table Controls'}
              ariaLabel={
                isAr
                  ? 'فلاتر وتصدير جدول ترتيب كفاءة السائقين'
                  : 'Driver efficiency ranking table filters and export actions'
              }
              startDateTime={tableStartDateTime}
              endDateTime={tableEndDateTime}
              onPeriodChange={(start, end) => {
                setTableStartDateTime(start);
                setTableEndDateTime(end);
              }}
              selectedGroup={tableGroup}
              onGroupChange={setTableGroup}
              groupOptions={groupOptions}
              searchQuery={tableSearch}
              onSearchChange={setTableSearch}
              hasActiveFilters={hasActiveTableFilters}
              onReset={handleResetTableFilters}
              onExportJSON={tableExport.exportJSON}
              onExportCSV={tableExport.exportCSV}
              exporting={tableExport.exporting}
              exportedFormat={tableExport.exportedFormat}
              exportDisabled={tableRankedDrivers.length === 0}
              isAr={isAr}
              resetLabel={t.common.reset}
              jsonSavedLabel={t.common.jsonSaved}
              exportedCsvLabel={t.common.exportedCsv}
              exportReportLabel={t.common.exportReport}
            />

            <Card noPadding>
              <Card.Header>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-base font-semibold leading-snug text-ink">
                      {tableGroupLabel} —{' '}
                      {isAr ? 'ترتيب كفاءة السائقين' : 'Driver Efficiency Ranking'}
                    </h3>
                    <Badge variant="info" size="sm">
                      {tableRankedDrivers.length}{' '}
                      {isAr
                        ? tableRankedDrivers.length === 1
                          ? 'سائق'
                          : 'سائقين'
                        : tableRankedDrivers.length === 1
                          ? 'Driver'
                          : 'Drivers'}
                    </Badge>
                    <Badge variant="success" size="sm">
                      {isAr ? 'المتوسط' : 'Avg'} {tableSummary.avgEfficiencyKmPerL.toFixed(2)}{' '}
                      {t.common.kmPerL}
                    </Badge>
                    <Badge variant="neutral" size="sm">
                      {isAr ? 'المتوسط' : 'Avg'} {currencyUnit}{' '}
                      {tableSummary.avgCostPerKmEgp.toFixed(2)}
                      {perKmUnit}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {tableSummary.bestDriver && tableSummary.worstDriver
                      ? isAr
                        ? `مرتّب من الأكثر كفاءة في استهلاك الوقود (#1 ${tableSummary.bestDriver.driverName}) إلى الأقل كفاءة (${tableSummary.worstDriver.driverName}) خلال ${tablePeriodLabel}.`
                        : `Ranked from most fuel-efficient (#1 ${tableSummary.bestDriver.driverName}) to least efficient (${tableSummary.worstDriver.driverName}) for ${tablePeriodLabel}.`
                      : isAr
                        ? `لا يوجد سائقون يطابقون الفلاتر المحددة خلال ${tablePeriodLabel}.`
                        : `No drivers match the selected filters for ${tablePeriodLabel}.`}
                  </p>
                </div>
              </Card.Header>
              <Card.Body noPadding>
                <DataTable
                  columns={columns}
                  data={paginatedRows}
                  rowKey={(row) => row.driverId}
                  rowClassName={(row) =>
                    row.rank === 1
                      ? 'bg-success-light/30 hover:bg-success-light/45'
                      : tableRankedDrivers.length > 1 && row.rank === tableRankedDrivers.length
                        ? 'bg-danger-light/20 hover:bg-danger-light/35'
                        : ''
                  }
                  caption={
                    isAr
                      ? `ترتيب كفاءة استهلاك الوقود للسائقين (${tableGroupLabel}) بالجنيه المصري`
                      : `${tableGroupLabel} driver fuel efficiency ranking in EGP`
                  }
                  emptyMessage={
                    isAr
                      ? 'لا يوجد سائقون يطابقون الفلاتر الحالية.'
                      : 'No drivers match your current filters.'
                  }
                />
              </Card.Body>
              {tableRankedDrivers.length > PAGE_SIZE ? (
                <Card.Footer className="bg-offwhite/60">
                  <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    totalItems={tableRankedDrivers.length}
                    pageSize={PAGE_SIZE}
                    onPageChange={setCurrentPage}
                    className="w-full"
                  />
                </Card.Footer>
              ) : null}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

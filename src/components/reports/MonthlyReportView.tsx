'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { format, isValid, parseISO } from 'date-fns';
import {
  AlertTriangle,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Download,
  FileJson,
  Receipt,
  RotateCcw,
  Search,
} from 'lucide-react';
import {
  Badge,
  Button,
  DataTable,
  ErrorState,
  Input,
  Pagination,
  Select,
  Skeleton,
  type DataTableColumn,
  type SelectOption,
} from '@/components/ui';
import { useTranslation } from '@/components/providers/LanguageProvider';
import { useExport, type ExportColumn } from '@/hooks/useExport';
import { useSimulatedFetch } from '@/hooks/useSimulatedFetch';
import {
  localizeDateString,
  translateFleetGroup,
  translateGroupOption,
  translateMonthLabel,
  type Language,
} from '@/lib/i18n';
import { formatEgp, formatNumber } from '@/lib/utils';
import { api } from '@/services/api';
import type { DailyReportRow } from '@/types';
import { ReportPageLayout } from './ReportPageLayout';
import { ReportSummaryStrip } from './ReportSummaryStrip';
import { ReportFiguresGrid, type ReportFiguresSeries } from './ReportFiguresGrid';

const PAGE_SIZE = 10;
const FUEL_PRICE_EGP_PER_LITER = 15.5;

interface DailyReportRowWithCost extends DailyReportRow {
  totalFuelConsumedCostEgp: number;
}

const MONTH_ITEMS = [
  { num: '01', name: 'January' },
  { num: '02', name: 'February' },
  { num: '03', name: 'March' },
  { num: '04', name: 'April' },
  { num: '05', name: 'May' },
  { num: '06', name: 'June' },
  { num: '07', name: 'July' },
  { num: '08', name: 'August' },
  { num: '09', name: 'September' },
  { num: '10', name: 'October' },
  { num: '11', name: 'November' },
  { num: '12', name: 'December' },
] as const;

const YEAR_VALUES = ['2026', '2025', '2024', '2023', '2022'] as const;

const VEHICLE_GROUP_VALUES = [
  'all',
  'Heavy Vehicles',
  'Light Vehicles',
  'Group A',
  'Group B',
] as const;

function getMonthLabel(monthNum: string, year: string): string {
  const monthName = MONTH_ITEMS.find((m) => m.num === monthNum)?.name ?? 'May';
  return `${monthName} ${year}`;
}

function getMonthCode(monthNum: string, year: string): string {
  return `${year}-${monthNum}`;
}

function formatTripDate(isoDate: string, lang: Language): string {
  try {
    const parsed = parseISO(isoDate);
    if (!isValid(parsed)) return isoDate;
    return localizeDateString(format(parsed, 'MMM dd, yyyy'), lang);
  } catch {
    return isoDate;
  }
}

function filterMonthlyTripRows(
  rows: DailyReportRowWithCost[],
  monthCode: string,
  selectedGroup: string,
  selectedVehicle: string,
  searchQuery: string,
  lang: Language
): DailyReportRowWithCost[] {
  const q = searchQuery.trim().toLowerCase();
  return rows.filter((row) => {
    if (!row.date.startsWith(monthCode)) return false;
    if (selectedGroup !== 'all' && row.fleetGroup !== selectedGroup) return false;
    if (selectedVehicle !== 'all' && row.name !== selectedVehicle) return false;
    if (q) {
      const matchesTrip = row.tripId.toLowerCase().includes(q);
      const matchesName = row.name.toLowerCase().includes(q);
      const matchesGroup =
        row.fleetGroup.toLowerCase().includes(q) ||
        translateFleetGroup(row.fleetGroup, lang).toLowerCase().includes(q);
      const matchesDevice = row.deviceId.toLowerCase().includes(q);
      const matchesInvoice = row.invoiceRef.toLowerCase().includes(q);
      if (
        !matchesTrip &&
        !matchesName &&
        !matchesGroup &&
        !matchesDevice &&
        !matchesInvoice
      ) {
        return false;
      }
    }
    return true;
  });
}

function buildMonthlyVehicleOptions(
  rows: DailyReportRowWithCost[],
  selectedGroup: string,
  allVehiclesLabel: string,
  allInGroupLabel: string,
  lang: Language
): SelectOption[] {
  const pool =
    selectedGroup === 'all'
      ? rows
      : rows.filter((row) => row.fleetGroup === selectedGroup);
  const names = Array.from(new Set(pool.map((row) => row.name))).sort();
  return [
    {
      value: 'all',
      label:
        selectedGroup === 'all'
          ? allVehiclesLabel
          : `${allInGroupLabel} ${translateFleetGroup(selectedGroup, lang)}`,
    },
    ...names.map((name) => ({ value: name, label: name })),
  ];
}

interface MonthYearSelectorProps {
  monthNum: string;
  year: string;
  onMonthChange: (monthNum: string) => void;
  onYearChange: (year: string) => void;
  monthOptions: SelectOption[];
  isAr: boolean;
}

function MonthYearSelector({
  monthNum,
  year,
  onMonthChange,
  onYearChange,
  monthOptions,
  isAr,
}: MonthYearSelectorProps) {
  return (
    <div
      role="group"
      aria-label={isAr ? 'اختر الشهر والسنة' : 'Select month and year'}
      className="inline-flex h-10 items-center rounded-xl border border-line bg-white px-2.5 shadow-sm transition-colors hover:border-slate focus-within:border-ocean focus-within:ring-2 focus-within:ring-ocean/20"
    >
      <Calendar className="me-2 h-4 w-4 shrink-0 text-ocean-strong" aria-hidden="true" />

      <div className="relative flex items-center">
        <select
          aria-label={isAr ? 'اختر الشهر' : 'Select month'}
          value={monthNum}
          onChange={(e) => onMonthChange(e.target.value)}
          className="h-8 appearance-none bg-transparent pe-5 ps-1 text-sm font-medium text-ink focus:outline-none"
        >
          {monthOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute end-0.5 h-3.5 w-3.5 text-slate"
          aria-hidden="true"
        />
      </div>

      <span className="mx-2 h-4 w-px bg-line" aria-hidden="true" />

      <div className="relative flex items-center">
        <select
          aria-label={isAr ? 'اختر السنة' : 'Select year'}
          value={year}
          onChange={(e) => onYearChange(e.target.value)}
          className="h-8 appearance-none bg-transparent pe-5 ps-1 text-sm font-semibold text-ink focus:outline-none"
        >
          {YEAR_VALUES.map((yr) => (
            <option key={yr} value={yr}>
              {yr}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute end-0.5 h-3.5 w-3.5 text-slate"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}

interface MonthlyFilterExportBarProps {
  sectionLabel: string;
  ariaLabel: string;
  monthNum: string;
  year: string;
  onMonthChange: (monthNum: string) => void;
  onYearChange: (year: string) => void;
  monthOptions: SelectOption[];
  selectedGroup: string;
  onGroupChange: (group: string) => void;
  groupOptions: SelectOption[];
  selectedVehicle: string;
  onVehicleChange: (vehicle: string) => void;
  vehicleOptions: SelectOption[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  hasActiveScope: boolean;
  onReset: () => void;
  onExportCSV: () => void;
  onExportJSON: () => void;
  exporting: boolean;
  exportedFormat: 'csv' | 'json' | null;
  exportDisabled: boolean;
  isAr: boolean;
  resetLabel: string;
  jsonSavedLabel: string;
  exportedCsvLabel: string;
  exportReportLabel: string;
}

function MonthlyFilterExportBar({
  sectionLabel,
  ariaLabel,
  monthNum,
  year,
  onMonthChange,
  onYearChange,
  monthOptions,
  selectedGroup,
  onGroupChange,
  groupOptions,
  selectedVehicle,
  onVehicleChange,
  vehicleOptions,
  searchQuery,
  onSearchChange,
  hasActiveScope,
  onReset,
  onExportCSV,
  onExportJSON,
  exporting,
  exportedFormat,
  exportDisabled,
  isAr,
  resetLabel,
  jsonSavedLabel,
  exportedCsvLabel,
  exportReportLabel,
}: MonthlyFilterExportBarProps) {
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

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <MonthYearSelector
            monthNum={monthNum}
            year={year}
            onMonthChange={onMonthChange}
            onYearChange={onYearChange}
            monthOptions={monthOptions}
            isAr={isAr}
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

          <Input
            aria-label={isAr ? 'بحث في التقرير الشهري' : 'Search monthly report'}
            placeholder={
              isAr
                ? 'ابحث برقم الرحلة أو المركبة أو الفاتورة...'
                : 'Search trip ID, vehicle, invoice...'
            }
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
            wrapperClassName="w-full sm:w-56"
          />

          {hasActiveScope ? (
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

export function MonthlyReportView() {
  const { lang, t } = useTranslation();
  const isAr = lang === 'ar';

  // ---- Independent filter state: Summary Cards ----
  const [cardMonthNum, setCardMonthNum] = useState('05');
  const [cardYear, setCardYear] = useState('2025');
  const [cardGroup, setCardGroup] = useState('all');
  const [cardVehicle, setCardVehicle] = useState('all');
  const [cardSearch, setCardSearch] = useState('');

  // ---- Independent filter state: Figures ----
  const [figureMonthNum, setFigureMonthNum] = useState('05');
  const [figureYear, setFigureYear] = useState('2025');
  const [figureGroup, setFigureGroup] = useState('all');
  const [figureVehicle, setFigureVehicle] = useState('all');
  const [figureSearch, setFigureSearch] = useState('');

  // ---- Independent filter state: Table ----
  const [selectedMonthNum, setSelectedMonthNum] = useState('05');
  const [selectedYear, setSelectedYear] = useState('2025');
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [selectedVehicle, setSelectedVehicle] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const { data, loading, error, refetch } = useSimulatedFetch(() => api.getDailyReport(), []);

  const allCompletedTrips = useMemo<DailyReportRowWithCost[]>(
    () =>
      (data ?? []).map((row) => ({
        ...row,
        totalFuelConsumedCostEgp: Math.round(row.fuelConsumedLiters * FUEL_PRICE_EGP_PER_LITER),
      })),
    [data]
  );

  const monthOptions = useMemo<SelectOption[]>(
    () =>
      MONTH_ITEMS.map((item) => ({
        value: item.num,
        label: translateMonthLabel(item.name, lang),
      })),
    [lang]
  );

  const vehicleGroupOptions = useMemo(
    () =>
      VEHICLE_GROUP_VALUES.map((value) => ({
        value,
        label: translateGroupOption(value, lang),
      })),
    [lang]
  );

  const tripExportColumns = useMemo<ExportColumn<DailyReportRowWithCost>[]>(
    () => [
      { key: 'tripId', header: isAr ? 'رقم الرحلة' : 'Trip ID' },
      { key: 'date', header: isAr ? 'التاريخ' : 'Date' },
      { key: 'startTime', header: isAr ? 'وقت البداية' : 'Start Time' },
      { key: 'endTime', header: isAr ? 'وقت النهاية' : 'End Time' },
      { key: 'name', header: isAr ? 'المركبة' : 'Vehicle' },
      {
        key: 'fleetGroup',
        header: isAr ? 'مجموعة المركبات' : 'Vehicle Group',
        format: (val) => translateFleetGroup(String(val), lang),
      },
      {
        key: 'operatingHours',
        header: isAr ? 'ساعات التشغيل' : 'Operating Hours (hrs)',
        format: (val) => Number(val).toFixed(1),
      },
      { key: 'totalDistance', header: isAr ? 'إجمالي المسافة (كم)' : 'Total Distance (km)' },
      {
        key: 'fuelConsumedLiters',
        header: isAr ? 'إجمالي الوقود المستهلك (لتر)' : 'Total Fuel Consumed (Liters)',
        format: (val) => Number(val).toFixed(1),
      },
      {
        key: 'totalFuelConsumedCostEgp',
        header: isAr ? 'إجمالي تكلفة الوقود المستهلك (ج.م)' : 'Total Fuel Consumed Cost (EGP)',
      },
      {
        key: 'fuelRateKmPerL',
        header: isAr ? 'معدل الوقود (كم/لتر)' : 'Fuel Rate (km/L)',
        format: (val) => Number(val).toFixed(2),
      },
      { key: 'refuelCount', header: isAr ? 'عدد عمليات التزود' : 'Refueling Count' },
      {
        key: 'totalRefueledLiters',
        header: isAr ? 'إجمالي الوقود المُزوَّد (لتر)' : 'Total Refueled Amount (Liters)',
        format: (val) => Number(val).toFixed(1),
      },
      {
        key: 'leakedLiters',
        header: isAr ? 'تسريب الوقود (لتر)' : 'Fuel Leak (Liters)',
        format: (val) => Number(val).toFixed(1),
      },
      { key: 'leakEvents', header: isAr ? 'حالات التسريب' : 'Fuel Leak Events' },
      {
        key: 'totalRefuelCostEgp',
        header: isAr ? 'إجمالي تكلفة التزود (ج.م)' : 'Total Refuel Cost (EGP)',
      },
      {
        key: 'totalLeakCostEgp',
        header: isAr ? 'إجمالي تكلفة التسريب (ج.م)' : 'Total Leak Cost (EGP)',
      },
      { key: 'invoiceRef', header: isAr ? 'مرجع الفاتورة' : 'Invoice Ref' },
    ],
    [isAr, lang]
  );

  // ---- Derived month labels & codes per section ----
  const cardMonthCode = getMonthCode(cardMonthNum, cardYear);

  const figureMonthLabel = getMonthLabel(figureMonthNum, figureYear);
  const figureMonthCode = getMonthCode(figureMonthNum, figureYear);
  const localizedFigureMonth = translateMonthLabel(figureMonthLabel, lang);

  const selectedMonth = getMonthLabel(selectedMonthNum, selectedYear);
  const monthCode = getMonthCode(selectedMonthNum, selectedYear);
  const localizedSelectedMonth = translateMonthLabel(selectedMonth, lang);

  // ---- Derived options & filtered rows: Summary Cards ----
  const cardVehicleOptions = useMemo(
    () =>
      buildMonthlyVehicleOptions(
        allCompletedTrips,
        cardGroup,
        t.common.allVehicles,
        t.common.allInGroup,
        lang
      ),
    [allCompletedTrips, cardGroup, lang, t]
  );

  const cardFilteredTripRows = useMemo(
    () =>
      filterMonthlyTripRows(
        allCompletedTrips,
        cardMonthCode,
        cardGroup,
        cardVehicle,
        cardSearch,
        lang
      ),
    [allCompletedTrips, cardMonthCode, cardGroup, cardVehicle, cardSearch, lang]
  );

  // ---- Derived options & filtered rows: Figures ----
  const figureVehicleOptions = useMemo(
    () =>
      buildMonthlyVehicleOptions(
        allCompletedTrips,
        figureGroup,
        t.common.allVehicles,
        t.common.allInGroup,
        lang
      ),
    [allCompletedTrips, figureGroup, lang, t]
  );

  const figureFilteredTripRows = useMemo(
    () =>
      filterMonthlyTripRows(
        allCompletedTrips,
        figureMonthCode,
        figureGroup,
        figureVehicle,
        figureSearch,
        lang
      ),
    [allCompletedTrips, figureMonthCode, figureGroup, figureVehicle, figureSearch, lang]
  );

  // ---- Derived options & filtered rows: Table ----
  const vehicleOptions = useMemo(
    () =>
      buildMonthlyVehicleOptions(
        allCompletedTrips,
        selectedGroup,
        t.common.allVehicles,
        t.common.allInGroup,
        lang
      ),
    [allCompletedTrips, selectedGroup, lang, t]
  );

  const filteredTripRows = useMemo(
    () =>
      filterMonthlyTripRows(
        allCompletedTrips,
        monthCode,
        selectedGroup,
        selectedVehicle,
        searchQuery,
        lang
      ),
    [allCompletedTrips, monthCode, selectedGroup, selectedVehicle, searchQuery, lang]
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedMonthNum, selectedYear, selectedGroup, selectedVehicle, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredTripRows.length / PAGE_SIZE));
  const paginatedTripRows = useMemo(() => {
    const startIdx = (currentPage - 1) * PAGE_SIZE;
    return filteredTripRows.slice(startIdx, startIdx + PAGE_SIZE);
  }, [filteredTripRows, currentPage]);

  // ---- Summary Cards Metrics (By Trip) ----
  const summaryMetrics = useMemo(() => {
    const totals = cardFilteredTripRows.reduce(
      (acc, row) => ({
        operatingHours: acc.operatingHours + row.operatingHours,
        totalDistance: acc.totalDistance + row.totalDistance,
        fuelConsumedLiters: acc.fuelConsumedLiters + row.fuelConsumedLiters,
        refuelCount: acc.refuelCount + row.refuelCount,
        totalRefueledLiters: acc.totalRefueledLiters + row.totalRefueledLiters,
        leakEvents: acc.leakEvents + row.leakEvents,
        leakedLiters: acc.leakedLiters + row.leakedLiters,
        totalRefuelCostEgp: acc.totalRefuelCostEgp + row.totalRefuelCostEgp,
        totalLeakCostEgp: acc.totalLeakCostEgp + row.totalLeakCostEgp,
      }),
      {
        operatingHours: 0,
        totalDistance: 0,
        fuelConsumedLiters: 0,
        refuelCount: 0,
        totalRefueledLiters: 0,
        leakEvents: 0,
        leakedLiters: 0,
        totalRefuelCostEgp: 0,
        totalLeakCostEgp: 0,
      }
    );

    const fuelRateKmPerL =
      totals.fuelConsumedLiters > 0
        ? totals.totalDistance / totals.fuelConsumedLiters
        : 0;

    return {
      operatingHours: Number(totals.operatingHours.toFixed(1)),
      totalDistance: totals.totalDistance,
      totalFuelConsumedLiters: Number(totals.fuelConsumedLiters.toFixed(1)),
      totalFuelConsumedCostEgp: Math.round(totals.fuelConsumedLiters * FUEL_PRICE_EGP_PER_LITER),
      fuelRateKmPerL,
      refuelCount: totals.refuelCount,
      totalRefueledLiters: totals.totalRefueledLiters,
      leakEvents: totals.leakEvents,
      leakedLiters: totals.leakedLiters,
      totalRefuelCostEgp: totals.totalRefuelCostEgp,
      totalLeakCostEgp: totals.totalLeakCostEgp,
    };
  }, [cardFilteredTripRows]);

  // ---- Figures Time Series (By Trip, aggregated per date) ----
  const figuresSeries = useMemo<ReportFiguresSeries>(() => {
    const byDate = new Map<
      string,
      {
        operatingHours: number;
        totalDistance: number;
        fuelConsumedLiters: number;
        totalFuelConsumedCostEgp: number;
        refuelCount: number;
        totalRefueledLiters: number;
        leakedLiters: number;
        totalRefuelCostEgp: number;
        totalLeakCostEgp: number;
      }
    >();

    for (const row of figureFilteredTripRows) {
      const cur = byDate.get(row.date) ?? {
        operatingHours: 0,
        totalDistance: 0,
        fuelConsumedLiters: 0,
        totalFuelConsumedCostEgp: 0,
        refuelCount: 0,
        totalRefueledLiters: 0,
        leakedLiters: 0,
        totalRefuelCostEgp: 0,
        totalLeakCostEgp: 0,
      };
      cur.operatingHours += row.operatingHours;
      cur.totalDistance += row.totalDistance;
      cur.fuelConsumedLiters += row.fuelConsumedLiters;
      cur.totalFuelConsumedCostEgp += row.totalFuelConsumedCostEgp;
      cur.refuelCount += row.refuelCount;
      cur.totalRefueledLiters += row.totalRefueledLiters;
      cur.leakedLiters += row.leakedLiters;
      cur.totalRefuelCostEgp += row.totalRefuelCostEgp;
      cur.totalLeakCostEgp += row.totalLeakCostEgp;
      byDate.set(row.date, cur);
    }

    const sorted = Array.from(byDate.entries()).sort(([a], [b]) => a.localeCompare(b));
    return {
      operatingHours: sorted.map(([date, v]) => ({
        date,
        value: Number(v.operatingHours.toFixed(1)),
      })),
      totalDistance: sorted.map(([date, v]) => ({ date, value: v.totalDistance })),
      totalFuelConsumedLiters: sorted.map(([date, v]) => ({
        date,
        value: Number(v.fuelConsumedLiters.toFixed(1)),
      })),
      totalFuelConsumedCostEgp: sorted.map(([date, v]) => ({
        date,
        value: Math.round(v.totalFuelConsumedCostEgp),
      })),
      fuelRateKmPerL: sorted.map(([date, v]) => ({
        date,
        value:
          v.fuelConsumedLiters > 0
            ? Number((v.totalDistance / v.fuelConsumedLiters).toFixed(2))
            : 0,
      })),
      refuelCount: sorted.map(([date, v]) => ({ date, value: v.refuelCount })),
      totalRefueledLiters: sorted.map(([date, v]) => ({
        date,
        value: Number(v.totalRefueledLiters.toFixed(1)),
      })),
      leakedLiters: sorted.map(([date, v]) => ({
        date,
        value: Number(v.leakedLiters.toFixed(1)),
      })),
      totalRefuelCostEgp: sorted.map(([date, v]) => ({
        date,
        value: Math.round(v.totalRefuelCostEgp),
      })),
      totalLeakCostEgp: sorted.map(([date, v]) => ({
        date,
        value: Math.round(v.totalLeakCostEgp),
      })),
    };
  }, [figureFilteredTripRows]);

  const figuresSubtitle = useMemo(() => {
    const scope =
      figureVehicle !== 'all'
        ? figureVehicle
        : figureGroup !== 'all'
          ? translateFleetGroup(figureGroup, lang)
          : t.common.allVehicles;
    return `${scope} · ${localizedFigureMonth}`;
  }, [figureVehicle, figureGroup, localizedFigureMonth, lang, t]);

  // ---- Independent exports for Cards, Figures, and Table ----
  const cardsExport = useExport(
    cardFilteredTripRows,
    `monthly-cards-fuel-report-trips-${cardMonthCode}.csv`,
    tripExportColumns
  );
  const figuresExport = useExport(
    figureFilteredTripRows,
    `monthly-figures-fuel-report-trips-${figureMonthCode}.csv`,
    tripExportColumns
  );
  const tableExport = useExport(
    filteredTripRows,
    `monthly-fuel-report-trips-${monthCode}.csv`,
    tripExportColumns
  );

  // ---- Filter Handlers ----
  const handleCardGroupChange = (group: string) => {
    setCardGroup(group);
    setCardVehicle('all');
  };

  const handleResetCardFilters = () => {
    setCardGroup('all');
    setCardVehicle('all');
    setCardSearch('');
  };

  const handleFigureGroupChange = (group: string) => {
    setFigureGroup(group);
    setFigureVehicle('all');
  };

  const handleResetFigureFilters = () => {
    setFigureGroup('all');
    setFigureVehicle('all');
    setFigureSearch('');
  };

  const handleGroupChange = (group: string) => {
    setSelectedGroup(group);
    setSelectedVehicle('all');
  };

  const handleResetFilters = () => {
    setSelectedGroup('all');
    setSelectedVehicle('all');
    setSearchQuery('');
  };

  const hasActiveCardScope =
    cardGroup !== 'all' || cardVehicle !== 'all' || cardSearch.trim() !== '';
  const hasActiveFigureScope =
    figureGroup !== 'all' || figureVehicle !== 'all' || figureSearch.trim() !== '';
  const hasActiveScope =
    selectedGroup !== 'all' || selectedVehicle !== 'all' || searchQuery.trim() !== '';

  const tripColumns = useMemo<DataTableColumn<DailyReportRowWithCost>[]>(
    () => [
      {
        key: 'tripId',
        header: isAr ? 'الرحلة' : 'Trip',
        sortable: true,
        render: (val, row) => (
          <div>
            <span className="font-mono text-xs font-semibold text-ocean-strong">
              {String(val)}
            </span>
            <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-ink-muted">
              <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>
                {formatTripDate(row.date, lang)} · {row.startTime} – {row.endTime}
              </span>
            </p>
          </div>
        ),
      },
      {
        key: 'name',
        header: isAr ? 'المركبة' : 'Vehicle',
        sortable: true,
        render: (val) => (
          <span className="font-mono text-xs font-semibold text-ink">{String(val)}</span>
        ),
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
        key: 'operatingHours',
        header: isAr ? 'ساعات التشغيل' : 'Operating Hours',
        align: 'right',
        sortable: true,
        render: (val) => `${formatNumber(Number(val), 1)} ${t.common.hrs}`,
      },
      {
        key: 'totalDistance',
        header: isAr ? 'إجمالي المسافة (كم)' : 'Total Distance (km)',
        align: 'right',
        sortable: true,
        render: (val) => `${formatNumber(Number(val), 0)} ${t.common.km}`,
      },
      {
        key: 'fuelConsumedLiters',
        header: isAr ? 'إجمالي الوقود المستهلك (لتر)' : 'Total Fuel Consumed (Ltr)',
        align: 'right',
        sortable: true,
        render: (val) => (
          <span className="font-semibold text-ink">
            {formatNumber(Number(val), 1)} {t.common.ltr}
          </span>
        ),
      },
      {
        key: 'totalFuelConsumedCostEgp',
        header: isAr ? 'إجمالي تكلفة الوقود المستهلك (ج.م)' : 'Total Fuel Consumed Cost (EGP)',
        align: 'right',
        sortable: true,
        render: (val) => (
          <span className="font-semibold text-ocean-strong">
            {formatEgp(Number(val), 0, lang)}
          </span>
        ),
      },
      {
        key: 'fuelRateKmPerL',
        header: isAr ? 'معدل الوقود (كم/لتر)' : 'Fuel Rate (km/L)',
        align: 'right',
        sortable: true,
        render: (val) => (
          <span className="font-semibold text-success-dark">
            {Number(val).toFixed(2)} {t.common.kmPerL}
          </span>
        ),
      },
      {
        key: 'refuelCount',
        header: isAr ? 'عدد عمليات التزود' : 'Refueling Count',
        align: 'right',
        sortable: true,
        render: (val) => formatNumber(Number(val), 0),
      },
      {
        key: 'totalRefueledLiters',
        header: isAr ? 'إجمالي الوقود المُزوَّد (لتر)' : 'Total Refueled (Ltr)',
        align: 'right',
        sortable: true,
        render: (val) => `${formatNumber(Number(val), 1)} ${t.common.ltr}`,
      },
      {
        key: 'leakedLiters',
        header: isAr ? 'تسريب الوقود' : 'Fuel Leak',
        align: 'right',
        sortable: true,
        render: (val, row) => {
          const liters = Number(val);
          if (row.leakEvents > 0 || liters > 0) {
            return (
              <Badge variant="danger" size="sm" icon={<AlertTriangle className="h-3 w-3" />}>
                {formatNumber(liters, 1)} {t.common.ltr} ({row.leakEvents})
              </Badge>
            );
          }
          return <span className="text-ink-muted">0 {t.common.ltr}</span>;
        },
      },
      {
        key: 'totalRefuelCostEgp',
        header: isAr ? 'إجمالي تكلفة التزود (ج.م)' : 'Total Refuel Cost (EGP)',
        align: 'right',
        sortable: true,
        render: (val) => (
          <span className="font-semibold text-ink">{formatEgp(Number(val), 0, lang)}</span>
        ),
      },
      {
        key: 'totalLeakCostEgp',
        header: isAr ? 'إجمالي تكلفة التسريب (ج.م)' : 'Total Leak Cost (EGP)',
        align: 'right',
        sortable: true,
        render: (val) => {
          const cost = Number(val);
          return cost > 0 ? (
            <span className="font-semibold text-danger-dark">{formatEgp(cost, 0, lang)}</span>
          ) : (
            <span className="text-ink-muted">{formatEgp(0, 0, lang)}</span>
          );
        },
      },
      {
        key: 'invoiceRef',
        header: isAr ? 'الفاتورة' : 'Invoice',
        render: (val) => (
          <Badge variant="neutral" size="sm" icon={<Receipt className="h-3 w-3" />}>
            <span className="font-mono text-[11px]">{String(val)}</span>
          </Badge>
        ),
      },
    ],
    [isAr, lang, t]
  );

  return (
    <ReportPageLayout
      title={t.nav.monthlyReport}
      subtitle={
        isAr
          ? `تحليلات شهرية تفصيلية حسب الرحلات المكتملة في ${localizedSelectedMonth} — يمكنك التصفية حسب الشهر والسنة أو مجموعة المركبات أو مركبة محددة.`
          : `Trip-based monthly analytics for ${localizedSelectedMonth} — each row represents a completed trip, filtered by month/year, vehicle group, or specific vehicle.`
      }
      onExport={tableExport.exportCSV}
      onExportJSON={tableExport.exportJSON}
      exporting={tableExport.exporting}
      exportedFormat={tableExport.exportedFormat}
      exportDisabled={loading || filteredTripRows.length === 0}
      mlBadge
      mlBadgeTooltip={t.reports.monthly.mlTooltip}
      summaryStats={
        !loading && !error ? (
          <div className="space-y-4">
            <MonthlyFilterExportBar
              sectionLabel={isAr ? 'عناصر تحكم بطاقات الملخص' : 'Summary Cards Controls'}
              ariaLabel={
                isAr
                  ? 'فلاتر وتصدير بطاقات الملخص للتقرير الشهري'
                  : 'Monthly report summary cards filters and export actions'
              }
              monthNum={cardMonthNum}
              year={cardYear}
              onMonthChange={setCardMonthNum}
              onYearChange={setCardYear}
              monthOptions={monthOptions}
              selectedGroup={cardGroup}
              onGroupChange={handleCardGroupChange}
              groupOptions={vehicleGroupOptions}
              selectedVehicle={cardVehicle}
              onVehicleChange={setCardVehicle}
              vehicleOptions={cardVehicleOptions}
              searchQuery={cardSearch}
              onSearchChange={setCardSearch}
              hasActiveScope={hasActiveCardScope}
              onReset={handleResetCardFilters}
              onExportCSV={cardsExport.exportCSV}
              onExportJSON={cardsExport.exportJSON}
              exporting={cardsExport.exporting}
              exportedFormat={cardsExport.exportedFormat}
              exportDisabled={loading || cardFilteredTripRows.length === 0}
              isAr={isAr}
              resetLabel={t.common.reset}
              jsonSavedLabel={t.common.jsonSaved}
              exportedCsvLabel={t.common.exportedCsv}
              exportReportLabel={t.common.exportReport}
            />
            <ReportSummaryStrip metrics={summaryMetrics} />
          </div>
        ) : undefined
      }
      figures={
        !loading && !error ? (
          <div className="space-y-4">
            <MonthlyFilterExportBar
              sectionLabel={isAr ? 'عناصر تحكم الرسوم البيانية' : 'Figures Controls'}
              ariaLabel={
                isAr
                  ? 'فلاتر وتصدير الرسوم البيانية للتقرير الشهري'
                  : 'Monthly report figures filters and export actions'
              }
              monthNum={figureMonthNum}
              year={figureYear}
              onMonthChange={setFigureMonthNum}
              onYearChange={setFigureYear}
              monthOptions={monthOptions}
              selectedGroup={figureGroup}
              onGroupChange={handleFigureGroupChange}
              groupOptions={vehicleGroupOptions}
              selectedVehicle={figureVehicle}
              onVehicleChange={setFigureVehicle}
              vehicleOptions={figureVehicleOptions}
              searchQuery={figureSearch}
              onSearchChange={setFigureSearch}
              hasActiveScope={hasActiveFigureScope}
              onReset={handleResetFigureFilters}
              onExportCSV={figuresExport.exportCSV}
              onExportJSON={figuresExport.exportJSON}
              exporting={figuresExport.exporting}
              exportedFormat={figuresExport.exportedFormat}
              exportDisabled={loading || figureFilteredTripRows.length === 0}
              isAr={isAr}
              resetLabel={t.common.reset}
              jsonSavedLabel={t.common.jsonSaved}
              exportedCsvLabel={t.common.exportedCsv}
              exportReportLabel={t.common.exportReport}
            />
            <ReportFiguresGrid series={figuresSeries} subtitle={figuresSubtitle} />
          </div>
        ) : undefined
      }
      filterControls={
        <>
          <MonthYearSelector
            monthNum={selectedMonthNum}
            year={selectedYear}
            onMonthChange={setSelectedMonthNum}
            onYearChange={setSelectedYear}
            monthOptions={monthOptions}
            isAr={isAr}
          />

          <Select
            aria-label={isAr ? 'تصفية حسب مجموعة المركبات' : 'Filter by vehicle group'}
            value={selectedGroup}
            onChange={(e) => handleGroupChange(e.target.value)}
            options={vehicleGroupOptions}
            wrapperClassName="w-full sm:w-48"
          />

          <Select
            aria-label={isAr ? 'تصفية حسب مركبة محددة' : 'Filter by specific vehicle'}
            value={selectedVehicle}
            onChange={(e) => setSelectedVehicle(e.target.value)}
            options={vehicleOptions}
            wrapperClassName="w-full sm:w-44"
          />

          <Input
            aria-label={isAr ? 'بحث في التقرير الشهري' : 'Search monthly report'}
            placeholder={
              isAr
                ? 'ابحث برقم الرحلة أو المركبة أو الفاتورة...'
                : 'Search trip ID, vehicle, invoice...'
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
            wrapperClassName="w-full sm:w-56"
          />

          {hasActiveScope ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              {t.common.reset}
            </Button>
          ) : null}
        </>
      }
      pagination={
        !loading && !error && filteredTripRows.length > 0 ? (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filteredTripRows.length}
            pageSize={PAGE_SIZE}
            onPageChange={setCurrentPage}
            className="w-full"
          />
        ) : undefined
      }
    >
      {loading ? (
        <Skeleton variant="table-row" count={10} />
      ) : error ? (
        <ErrorState
          title={t.reports.monthly.loadError}
          message={error}
          onRetry={refetch}
          className="border-0 shadow-none"
        />
      ) : (
        <DataTable
          columns={tripColumns}
          data={paginatedTripRows}
          rowKey={(row) => row.tripId}
          caption={
            isAr
              ? `الرحلات المكتملة الفردية لشهر ${localizedSelectedMonth}`
              : `Individual completed trips for ${localizedSelectedMonth}`
          }
          emptyMessage={
            isAr
              ? `لا توجد رحلات مكتملة مسجّلة لشهر ${localizedSelectedMonth}. اختر مايو 2025 أو أبريل 2025 لعرض سجلات الرحلات.`
              : `No completed trips recorded for ${localizedSelectedMonth}. Select May 2025 or April 2025 to inspect trip logs.`
          }
        />
      )}
    </ReportPageLayout>
  );
}

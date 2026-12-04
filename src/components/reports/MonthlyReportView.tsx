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
  Route,
  Search,
  Truck,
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
  Tooltip,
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
import { cn, formatEgp, formatNumber } from '@/lib/utils';
import { api } from '@/services/api';
import type { DailyReportRow, MonthlyReportRow } from '@/types';
import { ReportPageLayout } from './ReportPageLayout';
import { ReportSummaryStrip } from './ReportSummaryStrip';
import { ReportFiguresGrid, type ReportFiguresSeries } from './ReportFiguresGrid';

const PAGE_SIZE = 10;

type MonthlyViewMode = 'vehicle' | 'trip';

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

function filterMonthlyVehicleRows(
  rows: MonthlyReportRow[],
  monthLabel: string,
  selectedGroup: string,
  selectedVehicle: string,
  searchQuery: string
): MonthlyReportRow[] {
  const q = searchQuery.trim().toLowerCase();
  return rows.filter((row) => {
    if (monthLabel && row.month !== monthLabel) return false;
    if (selectedGroup !== 'all' && row.fleetGroup !== selectedGroup) return false;
    if (selectedVehicle !== 'all' && row.name !== selectedVehicle) return false;
    if (q) {
      const matchesName = row.name.toLowerCase().includes(q);
      const matchesGroup = row.fleetGroup.toLowerCase().includes(q);
      const matchesDevice = row.deviceId.toLowerCase().includes(q);
      const matchesRemarks = row.remarks.toLowerCase().includes(q);
      if (!matchesName && !matchesGroup && !matchesDevice && !matchesRemarks) return false;
    }
    return true;
  });
}

function filterMonthlyTripRows(
  rows: DailyReportRow[],
  monthCode: string,
  selectedGroup: string,
  selectedVehicle: string,
  searchQuery: string
): DailyReportRow[] {
  const q = searchQuery.trim().toLowerCase();
  return rows.filter((row) => {
    if (!row.date.startsWith(monthCode)) return false;
    if (selectedGroup !== 'all' && row.fleetGroup !== selectedGroup) return false;
    if (selectedVehicle !== 'all' && row.name !== selectedVehicle) return false;
    if (q) {
      const matchesTrip = row.tripId.toLowerCase().includes(q);
      const matchesName = row.name.toLowerCase().includes(q);
      const matchesGroup = row.fleetGroup.toLowerCase().includes(q);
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
  rows: MonthlyReportRow[],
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
          className="pointer-events-none absolute end-0.5 h-3.5 w-3.5 text-gray-400"
          aria-hidden="true"
        />
      </div>

      <span className="mx-2 h-5 w-px bg-line/80" aria-hidden="true" />

      <div className="relative flex items-center">
        <select
          aria-label={isAr ? 'اختر السنة' : 'Select year'}
          value={year}
          onChange={(e) => onYearChange(e.target.value)}
          className="h-8 appearance-none bg-transparent pe-5 ps-1 text-sm font-semibold text-ink focus:outline-none"
        >
          {YEAR_VALUES.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute end-0.5 h-3.5 w-3.5 text-gray-400"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}

interface MonthlyFilterExportBarProps {
  sectionLabel: string;
  ariaLabel: string;
  viewMode: MonthlyViewMode;
  onViewModeChange: (mode: MonthlyViewMode) => void;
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
  flexibleExportLabel: string;
}

function MonthlyFilterExportBar({
  sectionLabel,
  ariaLabel,
  viewMode,
  onViewModeChange,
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
  flexibleExportLabel,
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
          <div
            role="tablist"
            aria-label={isAr ? 'وضع تجميع التقرير الشهري' : 'Monthly report grouping mode'}
            className="inline-flex h-10 items-center rounded-xl border border-line bg-mist p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'vehicle'}
              onClick={() => onViewModeChange('vehicle')}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors',
                viewMode === 'vehicle'
                  ? 'bg-white text-ocean-strong shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              )}
            >
              <Truck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isAr ? 'حسب المركبة' : 'By Vehicle'}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'trip'}
              onClick={() => onViewModeChange('trip')}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors',
                viewMode === 'trip'
                  ? 'bg-white text-ocean-strong shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              )}
            >
              <Route className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isAr ? 'حسب الرحلة' : 'By Trip'}</span>
            </button>
          </div>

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
              viewMode === 'vehicle'
                ? isAr
                  ? 'ابحث بالمركبة أو المجموعة أو الملاحظات...'
                  : 'Search vehicle, group, remarks...'
                : isAr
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
            {exportedFormat === 'csv' ? exportedCsvLabel : flexibleExportLabel}
          </Button>
        </div>
      </div>
    </section>
  );
}

export function MonthlyReportView() {
  const { lang, isRTL, t } = useTranslation();
  const isAr = lang === 'ar';

  // ---- Independent filter state: Summary Cards ----
  const [cardViewMode, setCardViewMode] = useState<MonthlyViewMode>('vehicle');
  const [cardMonthNum, setCardMonthNum] = useState('05');
  const [cardYear, setCardYear] = useState('2025');
  const [cardGroup, setCardGroup] = useState('all');
  const [cardVehicle, setCardVehicle] = useState('all');
  const [cardSearch, setCardSearch] = useState('');

  // ---- Independent filter state: Figures ----
  const [figureViewMode, setFigureViewMode] = useState<MonthlyViewMode>('vehicle');
  const [figureMonthNum, setFigureMonthNum] = useState('05');
  const [figureYear, setFigureYear] = useState('2025');
  const [figureGroup, setFigureGroup] = useState('all');
  const [figureVehicle, setFigureVehicle] = useState('all');
  const [figureSearch, setFigureSearch] = useState('');

  // ---- Independent filter state: Table ----
  const [viewMode, setViewMode] = useState<MonthlyViewMode>('vehicle');
  const [selectedMonthNum, setSelectedMonthNum] = useState('05');
  const [selectedYear, setSelectedYear] = useState('2025');
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [selectedVehicle, setSelectedVehicle] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const { data, loading, error, refetch } = useSimulatedFetch(async () => {
    const [monthlyVehicles, completedTrips] = await Promise.all([
      api.getMonthlyReport(),
      api.getDailyReport(),
    ]);
    return { monthlyVehicles, completedTrips };
  }, []);

  const allMonthlyVehicles = useMemo(() => data?.monthlyVehicles ?? [], [data]);
  const allCompletedTrips = useMemo(() => data?.completedTrips ?? [], [data]);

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

  const vehicleExportColumns = useMemo<ExportColumn<MonthlyReportRow>[]>(
    () => [
      { key: 'index', header: '#' },
      {
        key: 'month',
        header: isAr ? 'الشهر' : 'Month',
        format: (val) => translateMonthLabel(String(val), lang),
      },
      { key: 'name', header: isAr ? 'المركبة' : 'Vehicle' },
      {
        key: 'fleetGroup',
        header: isAr ? 'مجموعة المركبات' : 'Vehicle Group',
        format: (val) => translateFleetGroup(String(val), lang),
      },
      { key: 'completedTrips', header: isAr ? 'الرحلات المكتملة' : 'Completed Trips' },
      { key: 'operatingHours', header: isAr ? 'ساعات التشغيل' : 'Operating Hours (hrs)' },
      { key: 'totalDistance', header: isAr ? 'إجمالي المسافة (كم)' : 'Total Distance (km)' },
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
      { key: 'remarks', header: isAr ? 'الملاحظات' : 'Remarks' },
      { key: 'invoiceRef', header: isAr ? 'مرجع الفاتورة' : 'Invoice Ref' },
    ],
    [isAr, lang]
  );

  const tripExportColumns = useMemo<ExportColumn<DailyReportRow>[]>(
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
  const cardMonthLabel = getMonthLabel(cardMonthNum, cardYear);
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
        allMonthlyVehicles,
        cardGroup,
        t.common.allVehicles,
        t.common.allInGroup,
        lang
      ),
    [allMonthlyVehicles, cardGroup, lang, t]
  );

  const cardFilteredVehicleRows = useMemo(
    () =>
      filterMonthlyVehicleRows(
        allMonthlyVehicles,
        cardMonthLabel,
        cardGroup,
        cardVehicle,
        cardSearch
      ),
    [allMonthlyVehicles, cardMonthLabel, cardGroup, cardVehicle, cardSearch]
  );

  const cardFilteredTripRows = useMemo(
    () =>
      filterMonthlyTripRows(
        allCompletedTrips,
        cardMonthCode,
        cardGroup,
        cardVehicle,
        cardSearch
      ),
    [allCompletedTrips, cardMonthCode, cardGroup, cardVehicle, cardSearch]
  );

  // ---- Derived options & filtered rows: Figures ----
  const figureVehicleOptions = useMemo(
    () =>
      buildMonthlyVehicleOptions(
        allMonthlyVehicles,
        figureGroup,
        t.common.allVehicles,
        t.common.allInGroup,
        lang
      ),
    [allMonthlyVehicles, figureGroup, lang, t]
  );

  const figureFilteredVehicleRows = useMemo(
    () =>
      filterMonthlyVehicleRows(
        allMonthlyVehicles,
        figureMonthLabel,
        figureGroup,
        figureVehicle,
        figureSearch
      ),
    [allMonthlyVehicles, figureMonthLabel, figureGroup, figureVehicle, figureSearch]
  );

  const figureFilteredTripRows = useMemo(
    () =>
      filterMonthlyTripRows(
        allCompletedTrips,
        figureMonthCode,
        figureGroup,
        figureVehicle,
        figureSearch
      ),
    [allCompletedTrips, figureMonthCode, figureGroup, figureVehicle, figureSearch]
  );

  // ---- Derived options & filtered rows: Table ----
  const vehicleOptions = useMemo(
    () =>
      buildMonthlyVehicleOptions(
        allMonthlyVehicles,
        selectedGroup,
        t.common.allVehicles,
        t.common.allInGroup,
        lang
      ),
    [allMonthlyVehicles, selectedGroup, lang, t]
  );

  const filteredVehicleRows = useMemo(
    () =>
      filterMonthlyVehicleRows(
        allMonthlyVehicles,
        selectedMonth,
        selectedGroup,
        selectedVehicle,
        searchQuery
      ),
    [allMonthlyVehicles, selectedMonth, selectedGroup, selectedVehicle, searchQuery]
  );

  const filteredTripRows = useMemo(
    () =>
      filterMonthlyTripRows(
        allCompletedTrips,
        monthCode,
        selectedGroup,
        selectedVehicle,
        searchQuery
      ),
    [allCompletedTrips, monthCode, selectedGroup, selectedVehicle, searchQuery]
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [viewMode, selectedMonthNum, selectedYear, selectedGroup, selectedVehicle, searchQuery]);

  const activeTotalCount =
    viewMode === 'vehicle' ? filteredVehicleRows.length : filteredTripRows.length;
  const totalPages = Math.max(1, Math.ceil(activeTotalCount / PAGE_SIZE));

  const paginatedVehicleRows = useMemo(() => {
    const startIdx = (currentPage - 1) * PAGE_SIZE;
    return filteredVehicleRows.slice(startIdx, startIdx + PAGE_SIZE);
  }, [filteredVehicleRows, currentPage]);

  const paginatedTripRows = useMemo(() => {
    const startIdx = (currentPage - 1) * PAGE_SIZE;
    return filteredTripRows.slice(startIdx, startIdx + PAGE_SIZE);
  }, [filteredTripRows, currentPage]);

  const summaryMetrics = useMemo(() => {
    const sourceRows =
      cardViewMode === 'vehicle' ? cardFilteredVehicleRows : cardFilteredTripRows;

    const totals = sourceRows.reduce(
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
      operatingHours:
        cardViewMode === 'vehicle'
          ? Math.round(totals.operatingHours)
          : Number(totals.operatingHours.toFixed(1)),
      totalDistance: totals.totalDistance,
      fuelRateKmPerL,
      refuelCount: totals.refuelCount,
      totalRefueledLiters: totals.totalRefueledLiters,
      leakEvents: totals.leakEvents,
      leakedLiters: totals.leakedLiters,
      totalRefuelCostEgp: totals.totalRefuelCostEgp,
      totalLeakCostEgp: totals.totalLeakCostEgp,
    };
  }, [cardViewMode, cardFilteredVehicleRows, cardFilteredTripRows]);

  const figuresSeries = useMemo<ReportFiguresSeries>(() => {
    if (figureViewMode === 'trip') {
      const byDate = new Map<
        string,
        {
          operatingHours: number;
          totalDistance: number;
          fuelConsumedLiters: number;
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
          refuelCount: 0,
          totalRefueledLiters: 0,
          leakedLiters: 0,
          totalRefuelCostEgp: 0,
          totalLeakCostEgp: 0,
        };
        cur.operatingHours += row.operatingHours;
        cur.totalDistance += row.totalDistance;
        cur.fuelConsumedLiters += row.fuelConsumedLiters;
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
    }

    if (figureFilteredVehicleRows.length === 1) {
      const row = figureFilteredVehicleRows[0];
      const weeks = [
        { label: 'Week 1', f: 0.24, r: 0.98, l: 0.25 },
        { label: 'Week 2', f: 0.26, r: 1.01, l: 0.45 },
        { label: 'Week 3', f: 0.25, r: 0.99, l: 0.15 },
        { label: 'Week 4', f: 0.25, r: 1.02, l: 0.15 },
      ];
      return {
        operatingHours: weeks.map((w) => ({
          date: w.label,
          value: Number((row.operatingHours * w.f).toFixed(1)),
        })),
        totalDistance: weeks.map((w) => ({
          date: w.label,
          value: Math.round(row.totalDistance * w.f),
        })),
        fuelRateKmPerL: weeks.map((w) => ({
          date: w.label,
          value: Number((row.fuelRateKmPerL * w.r).toFixed(2)),
        })),
        refuelCount: weeks.map((w) => ({
          date: w.label,
          value: Math.round(row.refuelCount * w.f),
        })),
        totalRefueledLiters: weeks.map((w) => ({
          date: w.label,
          value: Number((row.totalRefueledLiters * w.f).toFixed(1)),
        })),
        leakedLiters: weeks.map((w) => ({
          date: w.label,
          value: row.leakedLiters > 0 ? Number((row.leakedLiters * w.l).toFixed(1)) : 0,
        })),
        totalRefuelCostEgp: weeks.map((w) => ({
          date: w.label,
          value: Math.round(row.totalRefuelCostEgp * w.f),
        })),
        totalLeakCostEgp: weeks.map((w) => ({
          date: w.label,
          value: row.totalLeakCostEgp > 0 ? Math.round(row.totalLeakCostEgp * w.l) : 0,
        })),
      };
    }

    return {
      operatingHours: figureFilteredVehicleRows.map((r) => ({
        date: r.name,
        value: r.operatingHours,
      })),
      totalDistance: figureFilteredVehicleRows.map((r) => ({
        date: r.name,
        value: r.totalDistance,
      })),
      fuelRateKmPerL: figureFilteredVehicleRows.map((r) => ({
        date: r.name,
        value: r.fuelRateKmPerL,
      })),
      refuelCount: figureFilteredVehicleRows.map((r) => ({
        date: r.name,
        value: r.refuelCount,
      })),
      totalRefueledLiters: figureFilteredVehicleRows.map((r) => ({
        date: r.name,
        value: Number(r.totalRefueledLiters.toFixed(1)),
      })),
      leakedLiters: figureFilteredVehicleRows.map((r) => ({
        date: r.name,
        value: Number(r.leakedLiters.toFixed(1)),
      })),
      totalRefuelCostEgp: figureFilteredVehicleRows.map((r) => ({
        date: r.name,
        value: r.totalRefuelCostEgp,
      })),
      totalLeakCostEgp: figureFilteredVehicleRows.map((r) => ({
        date: r.name,
        value: r.totalLeakCostEgp,
      })),
    };
  }, [figureViewMode, figureFilteredVehicleRows, figureFilteredTripRows]);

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
  const cardVehicleExport = useExport(
    cardFilteredVehicleRows,
    `monthly-cards-fuel-report-vehicles-${cardMonthCode}.csv`,
    vehicleExportColumns
  );
  const cardTripExport = useExport(
    cardFilteredTripRows,
    `monthly-cards-fuel-report-trips-${cardMonthCode}.csv`,
    tripExportColumns
  );
  const activeCardExport = cardViewMode === 'vehicle' ? cardVehicleExport : cardTripExport;
  const activeCardCount =
    cardViewMode === 'vehicle' ? cardFilteredVehicleRows.length : cardFilteredTripRows.length;

  const figureVehicleExport = useExport(
    figureFilteredVehicleRows,
    `monthly-figures-fuel-report-vehicles-${figureMonthCode}.csv`,
    vehicleExportColumns
  );
  const figureTripExport = useExport(
    figureFilteredTripRows,
    `monthly-figures-fuel-report-trips-${figureMonthCode}.csv`,
    tripExportColumns
  );
  const activeFigureExport =
    figureViewMode === 'vehicle' ? figureVehicleExport : figureTripExport;
  const activeFigureCount =
    figureViewMode === 'vehicle'
      ? figureFilteredVehicleRows.length
      : figureFilteredTripRows.length;

  const vehicleExport = useExport(
    filteredVehicleRows,
    `monthly-fuel-report-vehicles-${monthCode}.csv`,
    vehicleExportColumns
  );

  const tripExport = useExport(
    filteredTripRows,
    `monthly-fuel-report-trips-${monthCode}.csv`,
    tripExportColumns
  );

  const activeExport = viewMode === 'vehicle' ? vehicleExport : tripExport;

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

  const vehicleColumns = useMemo<DataTableColumn<MonthlyReportRow>[]>(
    () => [
      { key: 'index', header: '#', width: '52px', align: 'center' },
      {
        key: 'name',
        header: isAr ? 'المركبة' : 'Vehicle',
        sortable: true,
        render: (val, row) => (
          <div>
            <span className="font-mono text-xs font-semibold text-ink">{String(val)}</span>
            <p className="text-[11px] text-ink-muted">
              {row.completedTrips} {isAr ? 'رحلة مكتملة' : 'completed trips'}
            </p>
          </div>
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
        key: 'month',
        header: isAr ? 'الشهر' : 'Month',
        sortable: true,
        render: (val) => (
          <span className="whitespace-nowrap text-ink-muted">
            {translateMonthLabel(String(val), lang)}
          </span>
        ),
      },
      {
        key: 'operatingHours',
        header: isAr ? 'ساعات التشغيل' : 'Operating Hours',
        align: 'right',
        sortable: true,
        render: (val) => `${formatNumber(Number(val), 0)} ${t.common.hrs}`,
      },
      {
        key: 'totalDistance',
        header: isAr ? 'إجمالي المسافة (كم)' : 'Total Distance (km)',
        align: 'right',
        sortable: true,
        render: (val) => `${formatNumber(Number(val), 0)} ${t.common.km}`,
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
              <Tooltip
                content={
                  isAr
                    ? `تم تسجيل ${row.leakEvents} حالة تسريب بإجمالي ${formatNumber(liters, 1)} لتر`
                    : row.remarks
                }
                position={isRTL ? 'right' : 'left'}
              >
                <div className="inline-flex cursor-help">
                  <Badge
                    variant="danger"
                    size="sm"
                    icon={<AlertTriangle className="h-3 w-3" />}
                  >
                    {formatNumber(liters, 1)} {t.common.ltr} ({row.leakEvents})
                  </Badge>
                </div>
              </Tooltip>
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
    [isAr, isRTL, lang, t]
  );

  const tripColumns = useMemo<DataTableColumn<DailyReportRow>[]>(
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
        viewMode === 'vehicle'
          ? isAr
            ? 'تحليلات شهرية مستندة إلى الرحلات ومجمّعة حسب المركبة — بدّل إلى «حسب الرحلة» لعرض كل رحلة مكتملة.'
            : 'Trip-based monthly analytics grouped by vehicle — switch to By Trip to inspect individual completed trips.'
          : isAr
            ? `عرض الرحلات المكتملة الفردية المسجّلة في ${localizedSelectedMonth} — بدّل إلى «حسب المركبة» لعرض الإجماليات الشهرية.`
            : `Showing individual completed trips logged in ${localizedSelectedMonth} — switch to By Vehicle for rolled-up monthly totals.`
      }
      onExport={activeExport.exportCSV}
      onExportJSON={activeExport.exportJSON}
      exporting={activeExport.exporting}
      exportedFormat={activeExport.exportedFormat}
      exportDisabled={loading || activeTotalCount === 0}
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
              viewMode={cardViewMode}
              onViewModeChange={setCardViewMode}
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
              onExportCSV={activeCardExport.exportCSV}
              onExportJSON={activeCardExport.exportJSON}
              exporting={activeCardExport.exporting}
              exportedFormat={activeCardExport.exportedFormat}
              exportDisabled={loading || activeCardCount === 0}
              isAr={isAr}
              resetLabel={t.common.reset}
              jsonSavedLabel={t.common.jsonSaved}
              exportedCsvLabel={t.common.exportedCsv}
              flexibleExportLabel={t.common.flexibleExport}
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
              viewMode={figureViewMode}
              onViewModeChange={setFigureViewMode}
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
              onExportCSV={activeFigureExport.exportCSV}
              onExportJSON={activeFigureExport.exportJSON}
              exporting={activeFigureExport.exporting}
              exportedFormat={activeFigureExport.exportedFormat}
              exportDisabled={loading || activeFigureCount === 0}
              isAr={isAr}
              resetLabel={t.common.reset}
              jsonSavedLabel={t.common.jsonSaved}
              exportedCsvLabel={t.common.exportedCsv}
              flexibleExportLabel={t.common.flexibleExport}
            />
            <ReportFiguresGrid series={figuresSeries} subtitle={figuresSubtitle} />
          </div>
        ) : undefined
      }
      filterControls={
        <>
          <div
            role="tablist"
            aria-label={isAr ? 'وضع تجميع التقرير الشهري' : 'Monthly report grouping mode'}
            className="inline-flex h-10 items-center rounded-xl border border-line bg-mist p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'vehicle'}
              onClick={() => setViewMode('vehicle')}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors',
                viewMode === 'vehicle'
                  ? 'bg-white text-ocean-strong shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              )}
            >
              <Truck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isAr ? 'حسب المركبة' : 'By Vehicle'}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'trip'}
              onClick={() => setViewMode('trip')}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors',
                viewMode === 'trip'
                  ? 'bg-white text-ocean-strong shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              )}
            >
              <Route className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isAr ? 'حسب الرحلة' : 'By Trip'}</span>
            </button>
          </div>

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
              viewMode === 'vehicle'
                ? isAr
                  ? 'ابحث بالمركبة أو المجموعة أو الملاحظات...'
                  : 'Search vehicle, group, remarks...'
                : isAr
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
        !loading && !error && activeTotalCount > 0 ? (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={activeTotalCount}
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
      ) : viewMode === 'vehicle' ? (
        <DataTable
          columns={vehicleColumns}
          data={paginatedVehicleRows}
          rowKey={(row) => `${row.index}-${row.deviceId}-${row.month}`}
          caption={
            isAr
              ? `التقرير الشهري لوقود الأسطول حسب المركبة لشهر ${localizedSelectedMonth}`
              : `Monthly fleet fuel report by vehicle for ${localizedSelectedMonth}`
          }
          emptyMessage={
            isAr
              ? `لا توجد رحلات مكتملة مسجّلة لشهر ${localizedSelectedMonth}. اختر مايو 2025 أو أبريل 2025 لعرض البيانات الشهرية.`
              : `No completed trips recorded for ${localizedSelectedMonth}. Select May 2025 or April 2025 to view logged monthly trip data.`
          }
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

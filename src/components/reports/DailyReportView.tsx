'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { format, isValid, parseISO } from 'date-fns';
import {
  AlertTriangle,
  Calendar,
  Check,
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
  type Language,
} from '@/lib/i18n';
import { formatEgp, formatNumber } from '@/lib/utils';
import { api } from '@/services/api';
import type { DailyReportRow } from '@/types';
import { ReportPageLayout } from './ReportPageLayout';
import { ReportSummaryStrip } from './ReportSummaryStrip';
import { ReportFiguresGrid, type ReportFiguresSeries } from './ReportFiguresGrid';

const PAGE_SIZE = 15;
const FUEL_PRICE_EGP_PER_LITER = 15.5;

interface DailyReportRowWithCost extends DailyReportRow {
  totalFuelConsumedCostEgp: number;
}

const VEHICLE_GROUP_VALUES = [
  'all',
  'Heavy Vehicles',
  'Light Vehicles',
  'Group A',
  'Group B',
] as const;

function formatReportDate(isoDate: string, lang: Language): string {
  try {
    const parsed = parseISO(isoDate);
    if (!isValid(parsed)) return isoDate;
    return localizeDateString(format(parsed, 'MMM dd, yyyy'), lang);
  } catch {
    return isoDate;
  }
}

function filterDailyRows(
  rows: DailyReportRowWithCost[],
  selectedDay: string,
  selectedGroup: string,
  selectedVehicle: string,
  searchQuery: string
): DailyReportRowWithCost[] {
  const q = searchQuery.trim().toLowerCase();
  return rows.filter((row) => {
    if (selectedDay && row.date !== selectedDay) return false;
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

function buildDailyVehicleOptions(
  rows: DailyReportRow[],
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

interface DailyFilterExportBarProps {
  sectionLabel: string;
  ariaLabel: string;
  selectedDay: string;
  onDayChange: (day: string) => void;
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

function DailyFilterExportBar({
  sectionLabel,
  ariaLabel,
  selectedDay,
  onDayChange,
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
}: DailyFilterExportBarProps) {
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
          <label className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white px-3 text-sm font-medium text-ink shadow-sm transition-colors hover:border-slate focus-within:border-ocean focus-within:ring-2 focus-within:ring-ocean/20">
            <Calendar className="h-4 w-4 shrink-0 text-ocean-strong" aria-hidden="true" />
            <span className="sr-only">{isAr ? 'تصفية حسب اليوم' : 'Filter by Day'}</span>
            <input
              type="date"
              aria-label={isAr ? 'تصفية حسب اليوم' : 'Filter by Day'}
              value={selectedDay}
              onChange={(e) => onDayChange(e.target.value)}
              className="bg-transparent text-sm font-medium text-ink focus:outline-none"
            />
          </label>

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
            aria-label={isAr ? 'بحث في الرحلات اليومية' : 'Search daily trips'}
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
            {exportedFormat === 'csv' ? exportedCsvLabel : flexibleExportLabel}
          </Button>
        </div>
      </div>
    </section>
  );
}

export function DailyReportView() {
  const { lang, t } = useTranslation();
  const isAr = lang === 'ar';

  // ---- Independent filter state: Summary Cards ----
  const [cardDay, setCardDay] = useState('2025-05-31');
  const [cardGroup, setCardGroup] = useState('all');
  const [cardVehicle, setCardVehicle] = useState('all');
  const [cardSearch, setCardSearch] = useState('');

  // ---- Independent filter state: Figures ----
  const [figureDay, setFigureDay] = useState('2025-05-31');
  const [figureGroup, setFigureGroup] = useState('all');
  const [figureVehicle, setFigureVehicle] = useState('all');
  const [figureSearch, setFigureSearch] = useState('');

  // ---- Independent filter state: Table ----
  const [selectedDay, setSelectedDay] = useState('2025-05-31');
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [selectedVehicle, setSelectedVehicle] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const { data, loading, error, refetch } = useSimulatedFetch(() => api.getDailyReport(), []);

  const allRows = useMemo<DailyReportRowWithCost[]>(
    () =>
      (data ?? []).map((row) => ({
        ...row,
        totalFuelConsumedCostEgp: Math.round(row.fuelConsumedLiters * FUEL_PRICE_EGP_PER_LITER),
      })),
    [data]
  );

  const vehicleGroupOptions = useMemo(
    () =>
      VEHICLE_GROUP_VALUES.map((value) => ({
        value,
        label: translateGroupOption(value, lang),
      })),
    [lang]
  );

  const exportColumns = useMemo<ExportColumn<DailyReportRowWithCost>[]>(
    () => [
      { key: 'tripId', header: isAr ? 'رقم الرحلة' : 'Trip ID' },
      { key: 'date', header: isAr ? 'اليوم' : 'Day' },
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

  // ---- Derived rows & vehicle options per section ----
  const cardVehicleOptions = useMemo(
    () =>
      buildDailyVehicleOptions(
        allRows,
        cardGroup,
        t.common.allVehicles,
        t.common.allInGroup,
        lang
      ),
    [allRows, cardGroup, lang, t]
  );

  const cardFilteredRows = useMemo(
    () => filterDailyRows(allRows, cardDay, cardGroup, cardVehicle, cardSearch),
    [allRows, cardDay, cardGroup, cardVehicle, cardSearch]
  );

  const figureVehicleOptions = useMemo(
    () =>
      buildDailyVehicleOptions(
        allRows,
        figureGroup,
        t.common.allVehicles,
        t.common.allInGroup,
        lang
      ),
    [allRows, figureGroup, lang, t]
  );

  const figureFilteredRows = useMemo(
    () => filterDailyRows(allRows, figureDay, figureGroup, figureVehicle, figureSearch),
    [allRows, figureDay, figureGroup, figureVehicle, figureSearch]
  );

  const vehicleOptions = useMemo(
    () =>
      buildDailyVehicleOptions(
        allRows,
        selectedGroup,
        t.common.allVehicles,
        t.common.allInGroup,
        lang
      ),
    [allRows, selectedGroup, lang, t]
  );

  const filteredRows = useMemo(
    () => filterDailyRows(allRows, selectedDay, selectedGroup, selectedVehicle, searchQuery),
    [allRows, selectedDay, selectedGroup, selectedVehicle, searchQuery]
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedDay, selectedGroup, selectedVehicle, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const paginatedRows = useMemo(() => {
    const startIdx = (currentPage - 1) * PAGE_SIZE;
    return filteredRows.slice(startIdx, startIdx + PAGE_SIZE);
  }, [filteredRows, currentPage]);

  const summaryMetrics = useMemo(() => {
    const totals = cardFilteredRows.reduce(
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
  }, [cardFilteredRows]);

  const figuresSeries = useMemo<ReportFiguresSeries>(() => {
    const bySlot = new Map<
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

    for (const row of figureFilteredRows) {
      const slot = `${row.date}T${row.startTime}`;
      const cur = bySlot.get(slot) ?? {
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
      bySlot.set(slot, cur);
    }

    const sortedSlots = Array.from(bySlot.entries()).sort(([a], [b]) => a.localeCompare(b));

    return {
      operatingHours: sortedSlots.map(([date, v]) => ({
        date,
        value: Number(v.operatingHours.toFixed(1)),
      })),
      totalDistance: sortedSlots.map(([date, v]) => ({ date, value: v.totalDistance })),
      totalFuelConsumedLiters: sortedSlots.map(([date, v]) => ({
        date,
        value: Number(v.fuelConsumedLiters.toFixed(1)),
      })),
      totalFuelConsumedCostEgp: sortedSlots.map(([date, v]) => ({
        date,
        value: Math.round(v.totalFuelConsumedCostEgp),
      })),
      fuelRateKmPerL: sortedSlots.map(([date, v]) => ({
        date,
        value:
          v.fuelConsumedLiters > 0
            ? Number((v.totalDistance / v.fuelConsumedLiters).toFixed(2))
            : 0,
      })),
      refuelCount: sortedSlots.map(([date, v]) => ({ date, value: v.refuelCount })),
      totalRefueledLiters: sortedSlots.map(([date, v]) => ({
        date,
        value: Number(v.totalRefueledLiters.toFixed(1)),
      })),
      leakedLiters: sortedSlots.map(([date, v]) => ({
        date,
        value: Number(v.leakedLiters.toFixed(1)),
      })),
      totalRefuelCostEgp: sortedSlots.map(([date, v]) => ({
        date,
        value: Math.round(v.totalRefuelCostEgp),
      })),
      totalLeakCostEgp: sortedSlots.map(([date, v]) => ({
        date,
        value: Math.round(v.totalLeakCostEgp),
      })),
    };
  }, [figureFilteredRows]);

  const figuresSubtitle = useMemo(() => {
    const scope =
      figureVehicle !== 'all'
        ? figureVehicle
        : figureGroup !== 'all'
          ? translateFleetGroup(figureGroup, lang)
          : t.common.allVehicles;
    return `${scope} · ${formatReportDate(figureDay, lang)}`;
  }, [figureVehicle, figureGroup, figureDay, lang, t]);

  const cardsExport = useExport(
    cardFilteredRows,
    `daily-cards-fuel-report-${cardDay || 'day'}.csv`,
    exportColumns
  );

  const figuresExport = useExport(
    figureFilteredRows,
    `daily-figures-fuel-report-${figureDay || 'day'}.csv`,
    exportColumns
  );

  const { exportCSV, exportJSON, exporting, exportedFormat } = useExport(
    filteredRows,
    `daily-trips-fuel-report-${selectedDay || 'day'}.csv`,
    exportColumns
  );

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

  const columns = useMemo<DataTableColumn<DailyReportRowWithCost>[]>(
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
                {row.startTime} – {row.endTime}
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
      title={t.nav.dailyReport}
      subtitle={
        isAr
          ? 'تحليلات يومية تفصيلية لكل رحلة — يمثل كل صف رحلة مكتملة، مع إمكانية التصفية حسب اليوم أو مجموعة المركبات أو مركبة محددة.'
          : 'Trip-by-trip daily analytics — each row represents a single completed trip, filtered by day, vehicle group, or specific vehicle.'
      }
      onExport={exportCSV}
      onExportJSON={exportJSON}
      exporting={exporting}
      exportedFormat={exportedFormat}
      exportDisabled={loading || filteredRows.length === 0}
      mlBadge
      mlBadgeTooltip={t.reports.daily.mlTooltip}
      summaryStats={
        !loading && !error ? (
          <div className="space-y-4">
            <DailyFilterExportBar
              sectionLabel={isAr ? 'عناصر تحكم بطاقات الملخص' : 'Summary Cards Controls'}
              ariaLabel={
                isAr
                  ? 'فلاتر وتصدير بطاقات الملخص للتقرير اليومي'
                  : 'Daily report summary cards filters and export actions'
              }
              selectedDay={cardDay}
              onDayChange={setCardDay}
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
              exportDisabled={loading || cardFilteredRows.length === 0}
              isAr={isAr}
              resetLabel={t.common.reset}
              jsonSavedLabel={t.common.jsonSaved}
              exportedCsvLabel={t.common.exportedCsv}
              flexibleExportLabel={t.common.exportReport}
            />
            <ReportSummaryStrip metrics={summaryMetrics} />
          </div>
        ) : undefined
      }
      figures={
        !loading && !error ? (
          <div className="space-y-4">
            <DailyFilterExportBar
              sectionLabel={isAr ? 'عناصر تحكم الرسوم البيانية' : 'Figures Controls'}
              ariaLabel={
                isAr
                  ? 'فلاتر وتصدير الرسوم البيانية للتقرير اليومي'
                  : 'Daily report figures filters and export actions'
              }
              selectedDay={figureDay}
              onDayChange={setFigureDay}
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
              exportDisabled={loading || figureFilteredRows.length === 0}
              isAr={isAr}
              resetLabel={t.common.reset}
              jsonSavedLabel={t.common.jsonSaved}
              exportedCsvLabel={t.common.exportedCsv}
              flexibleExportLabel={t.common.exportReport}
            />
            <ReportFiguresGrid series={figuresSeries} subtitle={figuresSubtitle} />
          </div>
        ) : undefined
      }
      filterControls={
        <>
          <label className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white px-3 text-sm font-medium text-ink shadow-sm transition-colors hover:border-slate focus-within:border-ocean focus-within:ring-2 focus-within:ring-ocean/20">
            <Calendar className="h-4 w-4 shrink-0 text-ocean-strong" aria-hidden="true" />
            <span className="sr-only">{isAr ? 'تصفية حسب اليوم' : 'Filter by Day'}</span>
            <input
              type="date"
              aria-label={isAr ? 'تصفية حسب اليوم' : 'Filter by Day'}
              value={selectedDay}
              onChange={(e) => setSelectedDay(e.target.value)}
              className="bg-transparent text-sm font-medium text-ink focus:outline-none"
            />
          </label>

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
            aria-label={isAr ? 'بحث في الرحلات اليومية' : 'Search daily trips'}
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
        !loading && !error && filteredRows.length > 0 ? (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filteredRows.length}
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
          title={t.reports.daily.loadError}
          message={error}
          onRetry={refetch}
          className="border-0 shadow-none"
        />
      ) : (
        <DataTable
          columns={columns}
          data={paginatedRows}
          rowKey={(row) => row.tripId}
          caption={
            isAr
              ? `الرحلات المكتملة بتاريخ ${formatReportDate(selectedDay, lang)}`
              : `Completed trips for ${formatReportDate(selectedDay, lang)}`
          }
          emptyMessage={
            isAr
              ? `لا توجد رحلات مكتملة مسجّلة بتاريخ ${formatReportDate(selectedDay, lang)}. جرّب اختيار يوم بين 28 مايو و31 مايو 2025.`
              : `No completed trips logged for ${formatReportDate(selectedDay, lang)}. Try selecting a day between May 28 and May 31, 2025.`
          }
        />
      )}
    </ReportPageLayout>
  );
}

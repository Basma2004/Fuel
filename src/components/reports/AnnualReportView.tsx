'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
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
  translateFleetGroup,
  translateGroupOption,
  translateMonthLabel,
  type Language,
} from '@/lib/i18n';
import { formatEgp, formatNumber } from '@/lib/utils';
import { api } from '@/services/api';
import type { AnnualReportRow } from '@/types';
import { ReportPageLayout } from './ReportPageLayout';
import { ReportSummaryStrip } from './ReportSummaryStrip';
import { ReportFiguresGrid, type ReportFiguresSeries } from './ReportFiguresGrid';
import { TrendSparkline } from './TrendSparkline';

const MONTH_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const PAGE_SIZE = 10;

const VEHICLE_GROUP_VALUES = [
  'all',
  'Heavy Vehicles',
  'Light Vehicles',
  'Group A',
  'Group B',
] as const;

function filterAnnualRows(
  rows: AnnualReportRow[],
  selectedYear: string,
  selectedGroup: string,
  selectedVehicle: string,
  searchQuery: string
): AnnualReportRow[] {
  const q = searchQuery.trim().toLowerCase();
  return rows.filter((row) => {
    if (selectedYear !== 'all' && String(row.year) !== selectedYear) return false;
    if (selectedGroup !== 'all' && row.fleetGroup !== selectedGroup) return false;
    if (selectedVehicle !== 'all' && row.objectId !== selectedVehicle) return false;
    if (q) {
      const matchesId = row.objectId.toLowerCase().includes(q);
      const matchesGroup = row.fleetGroup.toLowerCase().includes(q);
      const matchesInvoice = row.invoiceRef.toLowerCase().includes(q);
      const matchesYear = String(row.year).includes(q);
      if (!matchesId && !matchesGroup && !matchesInvoice && !matchesYear) return false;
    }
    return true;
  });
}

function buildAnnualVehicleOptions(
  rows: AnnualReportRow[],
  selectedGroup: string,
  allVehiclesLabel: string,
  allInGroupLabel: string,
  lang: Language
): SelectOption[] {
  const pool =
    selectedGroup === 'all'
      ? rows
      : rows.filter((row) => row.fleetGroup === selectedGroup);
  const ids = Array.from(new Set(pool.map((row) => row.objectId))).sort();
  return [
    {
      value: 'all',
      label:
        selectedGroup === 'all'
          ? allVehiclesLabel
          : `${allInGroupLabel} ${translateFleetGroup(selectedGroup, lang)}`,
    },
    ...ids.map((id) => ({ value: id, label: id })),
  ];
}

interface AnnualFilterExportBarProps {
  sectionLabel: string;
  ariaLabel: string;
  selectedYear: string;
  onYearChange: (year: string) => void;
  yearOptions: SelectOption[];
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

function AnnualFilterExportBar({
  sectionLabel,
  ariaLabel,
  selectedYear,
  onYearChange,
  yearOptions,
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
}: AnnualFilterExportBarProps) {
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
          <Select
            aria-label={isAr ? 'تصفية حسب السنة' : 'Filter by year'}
            value={selectedYear}
            onChange={(e) => onYearChange(e.target.value)}
            options={yearOptions}
            wrapperClassName="w-full sm:w-36"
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
            aria-label={isAr ? 'بحث في التقرير السنوي' : 'Search yearly report'}
            placeholder={
              isAr
                ? 'ابحث بالمركبة أو المجموعة أو الفاتورة...'
                : 'Search vehicle, group, invoice...'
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

export function AnnualReportView() {
  const { lang, t } = useTranslation();
  const isAr = lang === 'ar';

  // ---- Independent filter state: Summary Cards ----
  const [cardYear, setCardYear] = useState('2025');
  const [cardGroup, setCardGroup] = useState('all');
  const [cardVehicle, setCardVehicle] = useState('all');
  const [cardSearch, setCardSearch] = useState('');

  // ---- Independent filter state: Figures ----
  const [figureYear, setFigureYear] = useState('2025');
  const [figureGroup, setFigureGroup] = useState('all');
  const [figureVehicle, setFigureVehicle] = useState('all');
  const [figureSearch, setFigureSearch] = useState('');

  // ---- Independent filter state: Table ----
  const [selectedYear, setSelectedYear] = useState('2025');
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [selectedVehicle, setSelectedVehicle] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const { data, loading, error, refetch } = useSimulatedFetch(() => api.getAnnualReport(), []);

  const allRows = useMemo(() => data ?? [], [data]);

  const yearOptions = useMemo(
    () => [
      { value: '2025', label: '2025' },
      { value: '2024', label: '2024' },
      { value: '2023', label: '2023' },
      { value: 'all', label: isAr ? 'جميع السنوات' : 'All Years' },
    ],
    [isAr]
  );

  const vehicleGroupOptions = useMemo(
    () =>
      VEHICLE_GROUP_VALUES.map((value) => ({
        value,
        label: translateGroupOption(value, lang),
      })),
    [lang]
  );

  const exportColumns = useMemo<ExportColumn<AnnualReportRow>[]>(
    () => [
      { key: 'objectId', header: isAr ? 'المركبة' : 'Vehicle' },
      {
        key: 'fleetGroup',
        header: isAr ? 'مجموعة المركبات' : 'Vehicle Group',
        format: (val) => translateFleetGroup(String(val), lang),
      },
      { key: 'year', header: isAr ? 'السنة' : 'Year' },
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
      {
        key: 'monthlyTrend',
        header: isAr ? 'اتجاه 12 شهرًا (لتر)' : '12-Month Trend (Ltr)',
        format: (val) => (Array.isArray(val) ? val.join(' | ') : String(val)),
      },
      { key: 'invoiceRef', header: isAr ? 'مرجع الفاتورة' : 'Invoice Ref' },
    ],
    [isAr, lang]
  );

  // ---- Derived rows & vehicle options per section ----
  const cardVehicleOptions = useMemo(
    () =>
      buildAnnualVehicleOptions(
        allRows,
        cardGroup,
        t.common.allVehicles,
        t.common.allInGroup,
        lang
      ),
    [allRows, cardGroup, lang, t]
  );

  const cardFilteredRows = useMemo(
    () => filterAnnualRows(allRows, cardYear, cardGroup, cardVehicle, cardSearch),
    [allRows, cardYear, cardGroup, cardVehicle, cardSearch]
  );

  const figureVehicleOptions = useMemo(
    () =>
      buildAnnualVehicleOptions(
        allRows,
        figureGroup,
        t.common.allVehicles,
        t.common.allInGroup,
        lang
      ),
    [allRows, figureGroup, lang, t]
  );

  const figureFilteredRows = useMemo(
    () => filterAnnualRows(allRows, figureYear, figureGroup, figureVehicle, figureSearch),
    [allRows, figureYear, figureGroup, figureVehicle, figureSearch]
  );

  const vehicleOptions = useMemo(
    () =>
      buildAnnualVehicleOptions(
        allRows,
        selectedGroup,
        t.common.allVehicles,
        t.common.allInGroup,
        lang
      ),
    [allRows, selectedGroup, lang, t]
  );

  const filteredRows = useMemo(
    () => filterAnnualRows(allRows, selectedYear, selectedGroup, selectedVehicle, searchQuery),
    [allRows, selectedYear, selectedGroup, selectedVehicle, searchQuery]
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedYear, selectedGroup, selectedVehicle, searchQuery]);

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
      operatingHours: totals.operatingHours,
      totalDistance: totals.totalDistance,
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
    const monthlyBuckets = MONTH_LABELS.map((month) => ({
      month: translateMonthLabel(month, lang),
      operatingHours: 0,
      totalDistance: 0,
      fuelConsumedLiters: 0,
      refuelCount: 0,
      totalRefueledLiters: 0,
      leakedLiters: 0,
      totalRefuelCostEgp: 0,
      totalLeakCostEgp: 0,
    }));

    for (const row of figureFilteredRows) {
      const trend: number[] =
        Array.isArray(row.monthlyTrend) && row.monthlyTrend.length === 12
          ? row.monthlyTrend
          : Array<number>(12).fill(1);
      const trendSum = trend.reduce((sum, val) => sum + val, 0) || 12;

      for (let m = 0; m < 12; m += 1) {
        const weight = trend[m] / trendSum;
        const rateVariation = 1 + 0.03 * Math.sin(m * 0.7 + row.year);
        const monthFuel = row.fuelConsumedLiters * weight;
        const monthDist = row.totalDistance * weight * rateVariation;

        monthlyBuckets[m].operatingHours += row.operatingHours * weight;
        monthlyBuckets[m].totalDistance += monthDist;
        monthlyBuckets[m].fuelConsumedLiters += monthFuel;
        monthlyBuckets[m].refuelCount += row.refuelCount * weight;
        monthlyBuckets[m].totalRefueledLiters += row.totalRefueledLiters * weight;
        monthlyBuckets[m].leakedLiters += row.leakedLiters * weight;
        monthlyBuckets[m].totalRefuelCostEgp += row.totalRefuelCostEgp * weight;
        monthlyBuckets[m].totalLeakCostEgp += row.totalLeakCostEgp * weight;
      }
    }

    return {
      operatingHours: monthlyBuckets.map((b) => ({
        date: b.month,
        value: Math.round(b.operatingHours),
      })),
      totalDistance: monthlyBuckets.map((b) => ({
        date: b.month,
        value: Math.round(b.totalDistance),
      })),
      fuelRateKmPerL: monthlyBuckets.map((b) => ({
        date: b.month,
        value:
          b.fuelConsumedLiters > 0
            ? Number((b.totalDistance / b.fuelConsumedLiters).toFixed(2))
            : 0,
      })),
      refuelCount: monthlyBuckets.map((b) => ({
        date: b.month,
        value: Math.round(b.refuelCount),
      })),
      totalRefueledLiters: monthlyBuckets.map((b) => ({
        date: b.month,
        value: Number(b.totalRefueledLiters.toFixed(1)),
      })),
      leakedLiters: monthlyBuckets.map((b) => ({
        date: b.month,
        value: Number(b.leakedLiters.toFixed(1)),
      })),
      totalRefuelCostEgp: monthlyBuckets.map((b) => ({
        date: b.month,
        value: Math.round(b.totalRefuelCostEgp),
      })),
      totalLeakCostEgp: monthlyBuckets.map((b) => ({
        date: b.month,
        value: Math.round(b.totalLeakCostEgp),
      })),
    };
  }, [figureFilteredRows, lang]);

  const figuresSubtitle = useMemo(() => {
    const scope =
      figureVehicle !== 'all'
        ? figureVehicle
        : figureGroup !== 'all'
          ? translateFleetGroup(figureGroup, lang)
          : t.common.allVehicles;
    const periodLabel =
      figureYear === 'all' ? (isAr ? 'جميع السنوات' : 'All Years') : figureYear;
    return `${scope} · ${periodLabel}`;
  }, [figureVehicle, figureGroup, figureYear, isAr, lang, t]);

  const cardExportSuffix = cardYear === 'all' ? 'all-years' : cardYear;
  const cardsExport = useExport(
    cardFilteredRows,
    `yearly-cards-fuel-report-${cardExportSuffix}.csv`,
    exportColumns
  );

  const figureExportSuffix = figureYear === 'all' ? 'all-years' : figureYear;
  const figuresExport = useExport(
    figureFilteredRows,
    `yearly-figures-fuel-report-${figureExportSuffix}.csv`,
    exportColumns
  );

  const exportSuffix = selectedYear === 'all' ? 'all-years' : selectedYear;
  const { exportCSV, exportJSON, exporting, exportedFormat } = useExport(
    filteredRows,
    `yearly-fuel-report-${exportSuffix}.csv`,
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

  const columns = useMemo<DataTableColumn<AnnualReportRow>[]>(
    () => [
      {
        key: 'objectId',
        header: isAr ? 'المركبة' : 'Vehicle',
        sortable: true,
        render: (val, row) => (
          <div>
            <span className="font-mono text-xs font-semibold text-ink">{String(val)}</span>
            <p className="text-[11px] text-ink-muted">
              {formatNumber(row.completedTrips, 0)}{' '}
              {isAr ? 'رحلة مكتملة' : 'completed trips'}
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
        key: 'year',
        header: isAr ? 'السنة' : 'Year',
        align: 'center',
        sortable: true,
        render: (val) => (
          <Badge variant="info" size="sm">
            {String(val)}
          </Badge>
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
              <Badge variant="danger" size="sm" icon={<AlertTriangle className="h-3 w-3" />}>
                {formatNumber(liters, 1)} {t.common.ltr} ({row.leakEvents})
              </Badge>
            );
          }
          return <span className="text-ink-muted">0 {t.common.ltr}</span>;
        },
      },
      {
        key: 'monthlyTrend',
        header: t.reports.annual.cols.trend,
        align: 'center',
        render: (val) => (
          <TrendSparkline
            values={Array.isArray(val) ? (val as number[]) : []}
            color="#2A7EBD"
          />
        ),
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
      title={isAr ? t.nav.annualReport : 'Yearly Fuel Report'}
      subtitle={
        isAr
          ? 'تحليلات سنوية مستندة إلى الرحلات المكتملة فقط — يمكنك التصفية حسب السنة أو مجموعة المركبات أو مركبة محددة.'
          : 'Trip-based yearly analytics compiled from completed trips only — filter by year, vehicle group, or specific vehicle.'
      }
      onExport={exportCSV}
      onExportJSON={exportJSON}
      exporting={exporting}
      exportedFormat={exportedFormat}
      exportDisabled={loading || filteredRows.length === 0}
      mlBadge
      mlBadgeTooltip={t.reports.annual.mlTooltip}
      summaryStats={
        !loading && !error ? (
          <div className="space-y-4">
            <AnnualFilterExportBar
              sectionLabel={isAr ? 'عناصر تحكم بطاقات الملخص' : 'Summary Cards Controls'}
              ariaLabel={
                isAr
                  ? 'فلاتر وتصدير بطاقات الملخص للتقرير السنوي'
                  : 'Annual report summary cards filters and export actions'
              }
              selectedYear={cardYear}
              onYearChange={setCardYear}
              yearOptions={yearOptions}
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
              flexibleExportLabel={t.common.flexibleExport}
            />
            <ReportSummaryStrip metrics={summaryMetrics} />
          </div>
        ) : undefined
      }
      figures={
        !loading && !error ? (
          <div className="space-y-4">
            <AnnualFilterExportBar
              sectionLabel={isAr ? 'عناصر تحكم الرسوم البيانية' : 'Figures Controls'}
              ariaLabel={
                isAr
                  ? 'فلاتر وتصدير الرسوم البيانية للتقرير السنوي'
                  : 'Annual report figures filters and export actions'
              }
              selectedYear={figureYear}
              onYearChange={setFigureYear}
              yearOptions={yearOptions}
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
              flexibleExportLabel={t.common.flexibleExport}
            />
            <ReportFiguresGrid series={figuresSeries} subtitle={figuresSubtitle} />
          </div>
        ) : undefined
      }
      filterControls={
        <>
          <Select
            aria-label={isAr ? 'تصفية حسب السنة' : 'Filter by year'}
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            options={yearOptions}
            wrapperClassName="w-full sm:w-36"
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
            aria-label={isAr ? 'بحث في التقرير السنوي' : 'Search yearly report'}
            placeholder={
              isAr
                ? 'ابحث بالمركبة أو المجموعة أو الفاتورة...'
                : 'Search vehicle, group, invoice...'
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
          title={t.reports.annual.loadError}
          message={error}
          onRetry={refetch}
          className="border-0 shadow-none"
        />
      ) : (
        <DataTable
          columns={columns}
          data={paginatedRows}
          rowKey={(row) => `${row.objectId}-${row.year}`}
          caption={
            isAr
              ? 'التقرير السنوي لاستهلاك الوقود حسب الرحلات المكتملة'
              : 'Yearly trip-based fleet fuel consumption report'
          }
          emptyMessage={
            isAr
              ? 'لا توجد سجلات رحلات سنوية مكتملة تطابق الفلاتر الحالية.'
              : 'No completed yearly trip records match your current filters.'
          }
        />
      )}
    </ReportPageLayout>
  );
}

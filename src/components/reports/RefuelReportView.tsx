'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { format, isValid, parseISO } from 'date-fns';
import {
  ArrowRight,
  Banknote,
  Bell,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Droplets,
  ExternalLink,
  FileJson,
  Fuel,
  MapPin,
  Receipt,
  RotateCcw,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { AreaChart } from '@/components/charts';
import {
  Badge,
  Button,
  Card,
  DataTable,
  DateRangePicker,
  ErrorState,
  Input,
  Pagination,
  Select,
  Skeleton,
  toast,
  type DataTableColumn,
  type SelectOption,
} from '@/components/ui';
import { useTranslation } from '@/components/providers/LanguageProvider';
import { useExport, type ExportColumn } from '@/hooks/useExport';
import { useSimulatedFetch } from '@/hooks/useSimulatedFetch';
import { ROUTES } from '@/lib/constants';
import {
  localizeDateString,
  translateFleetGroup,
  translateGroupOption,
  type Language,
} from '@/lib/i18n';
import { formatEgp, formatNumber } from '@/lib/utils';
import { api } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';
import type { RefuelEventRow, RefuelResolutionStatus, TimeSeriesDataPoint } from '@/types';

const PAGE_SIZE = 10;
const DEFAULT_DATE_RANGE = { start: '2025-05-01', end: '2025-05-31' };

const VEHICLE_GROUP_VALUES = [
  'all',
  'Heavy Vehicles',
  'Light Vehicles',
  'Group A',
  'Group B',
] as const;

function formatEventTimestamp(iso: string, lang: Language): string {
  try {
    const parsed = parseISO(iso);
    if (!isValid(parsed)) return iso;
    return localizeDateString(format(parsed, 'dd MMM yyyy, hh:mm a'), lang);
  } catch {
    return iso;
  }
}

function translateRefuelStatus(status: RefuelResolutionStatus, isAr: boolean): string {
  if (!isAr) return status.charAt(0).toUpperCase() + status.slice(1);
  if (status === 'resolved') return 'تمت المعالجة';
  if (status === 'investigating') return 'قيد التحقيق';
  return 'غير معالَجة';
}

function buildRefuelVehicleOptions(
  rows: RefuelEventRow[],
  selectedGroup: string,
  allVehiclesLabel: string,
  allInGroupLabel: string,
  lang: Language
): SelectOption[] {
  const pool =
    selectedGroup === 'all' ? rows : rows.filter((r) => r.fleetGroup === selectedGroup);
  const names = Array.from(new Set(pool.map((r) => r.vehicleNo))).sort();
  return [
    {
      value: 'all',
      label:
        selectedGroup === 'all'
          ? allVehiclesLabel
          : `${allInGroupLabel} ${translateFleetGroup(selectedGroup, lang)}`,
    },
    ...names.map((v) => ({ value: v, label: v })),
  ];
}

function filterRefuelRows(
  rows: RefuelEventRow[],
  dateRange: { start: string; end: string },
  selectedGroup: string,
  selectedVehicle: string,
  searchQuery: string,
  lang: Language
): RefuelEventRow[] {
  const q = searchQuery.trim().toLowerCase();
  return rows.filter((row) => {
    if (row.date < dateRange.start || row.date > dateRange.end) return false;
    if (selectedGroup !== 'all' && row.fleetGroup !== selectedGroup) return false;
    if (selectedVehicle !== 'all' && row.vehicleNo !== selectedVehicle) return false;
    if (q) {
      const matches =
        row.vehicleNo.toLowerCase().includes(q) ||
        row.fleetGroup.toLowerCase().includes(q) ||
        translateFleetGroup(row.fleetGroup, lang).toLowerCase().includes(q) ||
        row.stationName.toLowerCase().includes(q) ||
        row.location.toLowerCase().includes(q) ||
        row.receiptRef.toLowerCase().includes(q) ||
        row.id.toLowerCase().includes(q) ||
        (row.linkedAlertId?.toLowerCase().includes(q) ?? false);
      if (!matches) return false;
    }
    return true;
  });
}

interface RefuelFilterExportBarProps {
  sectionLabel: string;
  ariaLabel: string;
  dateRange: { start: string; end: string };
  onDateRangeChange: (start: string, end: string) => void;
  selectedGroup: string;
  onGroupChange: (group: string) => void;
  groupOptions: SelectOption[];
  selectedVehicle: string;
  onVehicleChange: (vehicle: string) => void;
  vehicleOptions: SelectOption[];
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

function RefuelFilterExportBar({
  sectionLabel,
  ariaLabel,
  dateRange,
  onDateRangeChange,
  selectedGroup,
  onGroupChange,
  groupOptions,
  selectedVehicle,
  onVehicleChange,
  vehicleOptions,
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
}: RefuelFilterExportBarProps) {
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
          <DateRangePicker
            startDate={dateRange.start}
            endDate={dateRange.end}
            onChange={onDateRangeChange}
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
            aria-label={isAr ? 'بحث في عمليات التزود' : 'Search refuel events'}
            placeholder={
              isAr
                ? 'ابحث بالمركبة أو المحطة أو الموقع...'
                : 'Search vehicle, station, location...'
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

export function RefuelReportView() {
  const { lang, t } = useTranslation();
  const isAr = lang === 'ar';

  // ---- Independent state: Summary Cards ----
  const [cardDateRange, setCardDateRange] = useState(DEFAULT_DATE_RANGE);
  const [cardGroup, setCardGroup] = useState('all');
  const [cardVehicle, setCardVehicle] = useState('all');
  const [cardSearch, setCardSearch] = useState('');

  // ---- Independent state: Figures ----
  const [figureDateRange, setFigureDateRange] = useState(DEFAULT_DATE_RANGE);
  const [figureGroup, setFigureGroup] = useState('all');
  const [figureVehicle, setFigureVehicle] = useState('all');
  const [figureSearch, setFigureSearch] = useState('');

  // ---- Independent state: Table ----
  const [tableDateRange, setTableDateRange] = useState(DEFAULT_DATE_RANGE);
  const [tableGroup, setTableGroup] = useState('all');
  const [tableVehicle, setTableVehicle] = useState('all');
  const [tableSearch, setTableSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const allRows = useAppStore((s) => s.refuelEvents);
  const setRefuelAcknowledged = useAppStore((s) => s.setRefuelAcknowledged);
  const focusedRecord = useAppStore((s) => s.focusedRecord);
  const setFocusedRecord = useAppStore((s) => s.setFocusedRecord);

  const focusedRefuelId = focusedRecord?.target === 'refuel' ? focusedRecord.id : null;

  const { loading, error, refetch } = useSimulatedFetch(() => api.getRefuelReport(), []);

  const vehicleGroupOptions = useMemo(
    () =>
      VEHICLE_GROUP_VALUES.map((value) => ({
        value,
        label: translateGroupOption(value, lang),
      })),
    [lang]
  );

  const exportColumns = useMemo<ExportColumn<RefuelEventRow>[]>(
    () => [
      { key: 'id', header: isAr ? 'رقم الحدث' : 'Event ID' },
      { key: 'timestamp', header: isAr ? 'التاريخ والوقت' : 'Timestamp' },
      { key: 'vehicleNo', header: isAr ? 'المركبة' : 'Vehicle' },
      {
        key: 'fleetGroup',
        header: isAr ? 'مجموعة المركبات' : 'Vehicle Group',
        format: (val) => translateFleetGroup(String(val), lang),
      },
      { key: 'stationName', header: isAr ? 'المحطة' : 'Station' },
      { key: 'location', header: isAr ? 'الموقع' : 'Location' },
      {
        key: 'volumeAddedLiters',
        header: isAr ? 'الكمية المضافة (لتر)' : 'Volume Added (Ltr)',
        format: (val) => Number(val).toFixed(1),
      },
      {
        key: 'unitPriceEgp',
        header: isAr ? 'سعر اللتر (ج.م/لتر)' : 'Unit Price (EGP/L)',
        format: (val) => Number(val).toFixed(2),
      },
      { key: 'totalCostEgp', header: isAr ? 'التكلفة الإجمالية (ج.م)' : 'Total Cost (EGP)' },
      {
        key: 'tankBeforePercent',
        header: isAr ? 'الخزان قبل (%)' : 'Tank Before (%)',
        format: (val, row) => `${val}% (${row.tankBeforeLiters}${isAr ? ' لتر' : 'L'})`,
      },
      {
        key: 'tankAfterPercent',
        header: isAr ? 'الخزان بعد (%)' : 'Tank After (%)',
        format: (val, row) => `${val}% (${row.tankAfterLiters}${isAr ? ' لتر' : 'L'})`,
      },
      { key: 'receiptRef', header: isAr ? 'مرجع الإيصال' : 'Receipt Ref' },
      {
        key: 'linkedAlertId',
        header: isAr ? 'معرّف تنبيه التزود' : 'Linked Alert ID',
        format: (val) => (val ? String(val) : '—'),
      },
      {
        key: 'resolutionStatus',
        header: isAr ? 'الحالة' : 'Status',
        format: (val) => translateRefuelStatus(String(val) as RefuelResolutionStatus, isAr),
      },
    ],
    [isAr, lang]
  );

  // ---- Summary Cards Derived Data ----
  const cardVehicleOptions = useMemo(
    () =>
      buildRefuelVehicleOptions(
        allRows,
        cardGroup,
        t.common.allVehicles,
        t.common.allInGroup,
        lang
      ),
    [allRows, cardGroup, lang, t]
  );

  const cardRows = useMemo(
    () => filterRefuelRows(allRows, cardDateRange, cardGroup, cardVehicle, cardSearch, lang),
    [allRows, cardDateRange, cardGroup, cardVehicle, cardSearch, lang]
  );

  const kpis = useMemo(() => {
    const totalVolume = cardRows.reduce((sum, r) => sum + r.volumeAddedLiters, 0);
    const totalEvents = cardRows.length;
    const totalCostEgp = cardRows.reduce((sum, r) => sum + r.totalCostEgp, 0);
    const avgUnitPrice = totalVolume > 0 ? totalCostEgp / totalVolume : 0;
    const activeUnresolvedCount = cardRows.filter(
      (r) => r.resolutionStatus !== 'resolved'
    ).length;

    return {
      totalVolume,
      totalEvents,
      totalCostEgp,
      avgUnitPrice,
      activeUnresolvedCount,
    };
  }, [cardRows]);

  // ---- Figures Derived Data ----
  const figureVehicleOptions = useMemo(
    () =>
      buildRefuelVehicleOptions(
        allRows,
        figureGroup,
        t.common.allVehicles,
        t.common.allInGroup,
        lang
      ),
    [allRows, figureGroup, lang, t]
  );

  const figureRows = useMemo(
    () =>
      filterRefuelRows(allRows, figureDateRange, figureGroup, figureVehicle, figureSearch, lang),
    [allRows, figureDateRange, figureGroup, figureVehicle, figureSearch, lang]
  );

  const chartSeries = useMemo(() => {
    const byDate = new Map<
      string,
      { date: string; volumeLiters: number; costEgp: number; events: number }
    >();
    for (const row of figureRows) {
      const existing = byDate.get(row.date) ?? {
        date: row.date,
        volumeLiters: 0,
        costEgp: 0,
        events: 0,
      };
      existing.volumeLiters += row.volumeAddedLiters;
      existing.costEgp += row.totalCostEgp;
      existing.events += 1;
      byDate.set(row.date, existing);
    }

    const sorted = Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
    const volume: TimeSeriesDataPoint[] = sorted.map((d) => ({
      date: d.date,
      value: Number(d.volumeLiters.toFixed(1)),
    }));
    const events: TimeSeriesDataPoint[] = sorted.map((d) => ({
      date: d.date,
      value: d.events,
    }));
    const cost: TimeSeriesDataPoint[] = sorted.map((d) => ({
      date: d.date,
      value: Math.round(d.costEgp),
    }));

    return { volume, events, cost };
  }, [figureRows]);

  // ---- Table Derived Data ----
  const tableVehicleOptions = useMemo(
    () =>
      buildRefuelVehicleOptions(
        allRows,
        tableGroup,
        t.common.allVehicles,
        t.common.allInGroup,
        lang
      ),
    [allRows, tableGroup, lang, t]
  );

  const tableRows = useMemo(
    () => filterRefuelRows(allRows, tableDateRange, tableGroup, tableVehicle, tableSearch, lang),
    [allRows, tableDateRange, tableGroup, tableVehicle, tableSearch, lang]
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [tableDateRange.start, tableDateRange.end, tableGroup, tableVehicle, tableSearch]);

  // Auto-locate focused refuel event when arriving from Fuel Alerts (Refuel Event)
  useEffect(() => {
    if (!focusedRefuelId || allRows.length === 0) return;
    const idxInTable = tableRows.findIndex((r) => r.id === focusedRefuelId);
    if (idxInTable >= 0) {
      setCurrentPage(Math.floor(idxInTable / PAGE_SIZE) + 1);
    } else {
      setTableDateRange(DEFAULT_DATE_RANGE);
      setTableGroup('all');
      setTableVehicle('all');
      setTableSearch('');
    }
  }, [focusedRefuelId, allRows.length, tableRows]);

  const totalPages = Math.max(1, Math.ceil(tableRows.length / PAGE_SIZE));
  const paginatedRows = useMemo(() => {
    const startIdx = (currentPage - 1) * PAGE_SIZE;
    return tableRows.slice(startIdx, startIdx + PAGE_SIZE);
  }, [tableRows, currentPage]);

  // ---- Independent Exports ----
  const cardsExport = useExport(
    cardRows,
    `refuel-cards-${cardDateRange.start}_to_${cardDateRange.end}.csv`,
    exportColumns
  );
  const figuresExport = useExport(
    figureRows,
    `refuel-figures-${figureDateRange.start}_to_${figureDateRange.end}.csv`,
    exportColumns
  );
  const tableExport = useExport(
    tableRows,
    `refuel-report-${tableDateRange.start}_to_${tableDateRange.end}.csv`,
    exportColumns
  );

  // ---- Filter Handlers & Active Checks ----
  const handleCardGroupChange = (group: string) => {
    setCardGroup(group);
    setCardVehicle('all');
  };
  const handleResetCardFilters = () => {
    setCardDateRange(DEFAULT_DATE_RANGE);
    setCardGroup('all');
    setCardVehicle('all');
    setCardSearch('');
  };
  const hasActiveCardFilters =
    cardDateRange.start !== DEFAULT_DATE_RANGE.start ||
    cardDateRange.end !== DEFAULT_DATE_RANGE.end ||
    cardGroup !== 'all' ||
    cardVehicle !== 'all' ||
    cardSearch.trim() !== '';

  const handleFigureGroupChange = (group: string) => {
    setFigureGroup(group);
    setFigureVehicle('all');
  };
  const handleResetFigureFilters = () => {
    setFigureDateRange(DEFAULT_DATE_RANGE);
    setFigureGroup('all');
    setFigureVehicle('all');
    setFigureSearch('');
  };
  const hasActiveFigureFilters =
    figureDateRange.start !== DEFAULT_DATE_RANGE.start ||
    figureDateRange.end !== DEFAULT_DATE_RANGE.end ||
    figureGroup !== 'all' ||
    figureVehicle !== 'all' ||
    figureSearch.trim() !== '';

  const handleTableGroupChange = (group: string) => {
    setTableGroup(group);
    setTableVehicle('all');
  };
  const handleResetTableFilters = () => {
    setTableDateRange(DEFAULT_DATE_RANGE);
    setTableGroup('all');
    setTableVehicle('all');
    setTableSearch('');
  };
  const hasActiveTableFilters =
    tableDateRange.start !== DEFAULT_DATE_RANGE.start ||
    tableDateRange.end !== DEFAULT_DATE_RANGE.end ||
    tableGroup !== 'all' ||
    tableVehicle !== 'all' ||
    tableSearch.trim() !== '';

  const currencyUnit = isAr ? 'ج.م' : 'EGP';
  const perLUnit = isAr ? '/لتر' : '/L';

  const columns = useMemo<DataTableColumn<RefuelEventRow>[]>(
    () => [
      {
        key: 'timestamp',
        header: isAr ? 'التاريخ والوقت' : 'Timestamp',
        sortable: true,
        render: (val, row) => (
          <div>
            <span className="whitespace-nowrap text-xs font-semibold text-ink">
              {formatEventTimestamp(String(val), lang)}
            </span>
            <p className="font-mono text-[11px] text-ink-muted">{row.id}</p>
          </div>
        ),
      },
      {
        key: 'vehicleNo',
        header: isAr ? 'المركبة' : 'Vehicle',
        sortable: true,
        render: (val, row) => (
          <div>
            <span className="font-mono text-xs font-semibold text-ink">{String(val)}</span>
            <div className="mt-0.5">
              <Badge variant="neutral" size="sm">
                {translateFleetGroup(row.fleetGroup, lang)}
              </Badge>
            </div>
          </div>
        ),
      },
      {
        key: 'location',
        header: isAr ? 'الموقع / المحطة' : 'Location / Station',
        sortable: true,
        render: (val, row) => (
          <div className="max-w-[230px]">
            <p className="truncate text-xs font-semibold text-ink">{row.stationName}</p>
            <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-ink-muted">
              <MapPin className="h-3 w-3 shrink-0 text-ocean" aria-hidden="true" />
              <span className="truncate">{String(val)}</span>
            </p>
          </div>
        ),
      },
      {
        key: 'volumeAddedLiters',
        header: isAr ? 'الكمية المضافة' : 'Volume Added',
        align: 'right',
        sortable: true,
        render: (val) => (
          <span className="font-semibold text-ocean-strong">
            +{formatNumber(Number(val), 1)} {t.common.ltr}
          </span>
        ),
      },
      {
        key: 'totalCostEgp',
        header: isAr ? 'التكلفة (ج.م)' : 'Cost (EGP)',
        align: 'right',
        sortable: true,
        render: (val, row) => (
          <div className="text-end">
            <span className="font-semibold text-ink">{formatEgp(Number(val), 0, lang)}</span>
            <p className="text-[11px] text-ink-muted">
              {currencyUnit} {row.unitPriceEgp.toFixed(2)}
              {perLUnit}
            </p>
          </div>
        ),
      },
      {
        key: 'tankAfterPercent',
        header: isAr ? 'مستوى الخزان (قبل ← بعد)' : 'Tank Level (Before → After)',
        sortable: true,
        render: (_val, row) => (
          <div className="min-w-[165px]">
            <div className="flex items-center justify-between gap-2 text-[11px] font-medium">
              <span className="text-ink-muted">{row.tankBeforePercent}%</span>
              <ArrowRight className="h-3 w-3 text-slate rtl:rotate-180" aria-hidden="true" />
              <span className="font-semibold text-success-dark">{row.tankAfterPercent}%</span>
              <span className="text-ink-muted">
                ({row.tankBeforeLiters}
                {isAr ? ' لتر' : 'L'} {isAr ? '←' : '→'} {row.tankAfterLiters}
                {isAr ? ' لتر' : 'L'})
              </span>
            </div>
            <div className="relative mt-1.5 h-2 w-full overflow-hidden rounded-full bg-mist">
              <div
                className="absolute inset-y-0 start-0 rounded-full bg-ocean/35"
                style={{ width: `${Math.min(100, row.tankAfterPercent)}%` }}
              />
              <div
                className="absolute inset-y-0 start-0 rounded-full bg-ocean-strong"
                style={{ width: `${Math.min(100, row.tankBeforePercent)}%` }}
              />
            </div>
          </div>
        ),
      },
      {
        key: 'receiptRef',
        header: isAr ? 'الإيصال' : 'Receipt',
        render: (val) => (
          <Badge variant="neutral" size="sm" icon={<Receipt className="h-3 w-3" />}>
            <span className="font-mono text-[11px]">{String(val)}</span>
          </Badge>
        ),
      },
      {
        key: 'linkedAlertId',
        header: isAr ? 'تنبيه التزود بالوقود' : 'Refuel Alert',
        render: (_val, row) => {
          const isAcknowledged = row.resolutionStatus === 'resolved';

          return (
            <div className="space-y-1.5">
              <label className="inline-flex cursor-pointer items-center gap-2 select-none">
                <input
                  type="checkbox"
                  checked={isAcknowledged}
                  onChange={(e) => {
                    const nextChecked = e.target.checked;
                    setRefuelAcknowledged(row.id, nextChecked);
                    toast.success(
                      nextChecked
                        ? isAr
                          ? `تمت مراجعة عملية التزود ${row.id} (${row.vehicleNo}) ومزامنة تنبيه الوقود.`
                          : `Refuel ${row.id} (${row.vehicleNo}) marked as acknowledged & synced with Fuel Alerts.`
                        : isAr
                          ? `تمت إعادة عملية التزود ${row.id} (${row.vehicleNo}) إلى «غير مراجَع».`
                          : `Refuel ${row.id} (${row.vehicleNo}) marked as unacknowledged in Refuel Report & Fuel Alerts.`
                    );
                  }}
                  aria-label={
                    isAr
                      ? `مراجعة عملية التزود ${row.id}`
                      : `Acknowledge refuel event ${row.id}`
                  }
                  className="h-4 w-4 cursor-pointer rounded border-line text-ocean-strong accent-ocean-strong focus:ring-2 focus:ring-ocean focus:ring-offset-1"
                />
                {isAcknowledged ? (
                  <Badge variant="success" size="sm">
                    {t.alerts.acknowledged}
                  </Badge>
                ) : (
                  <Badge variant="danger" size="sm" dot pulse>
                    {t.alerts.unacknowledged}
                  </Badge>
                )}
              </label>

              {row.linkedAlertId ? (
                <div>
                  <Link
                    href={ROUTES.ALERTS}
                    onClick={() =>
                      setFocusedRecord({ target: 'alert', id: row.linkedAlertId! })
                    }
                    className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-ocean-strong transition-colors hover:text-royal hover:underline"
                  >
                    <Bell className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>{row.linkedAlertId}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </Link>
                </div>
              ) : null}
            </div>
          );
        },
      },
      {
        key: 'resolutionStatus',
        header: isAr ? 'الحالة' : 'Status',
        sortable: true,
        render: (val, row) => {
          const status = val as RefuelResolutionStatus;
          if (status === 'resolved') {
            return (
              <Badge variant="success" size="sm" icon={<CheckCircle2 className="h-3 w-3" />}>
                {translateRefuelStatus(status, isAr)}
              </Badge>
            );
          }
          return (
            <div className="flex items-center gap-2">
              {status === 'investigating' ? (
                <Badge variant="warning" size="sm" icon={<Clock className="h-3 w-3" />}>
                  {translateRefuelStatus(status, isAr)}
                </Badge>
              ) : (
                <Badge variant="danger" size="sm" dot pulse>
                  {translateRefuelStatus(status, isAr)}
                </Badge>
              )}
              <button
                type="button"
                onClick={() => {
                  setRefuelAcknowledged(row.id, true);
                  toast.success(
                    isAr
                      ? `تمت مراجعة عملية التزود ${row.id} (${row.vehicleNo}) ومزامنة تنبيه الوقود.`
                      : `Refuel ${row.id} (${row.vehicleNo}) acknowledged & synced with Fuel Alerts.`
                  );
                }}
                className="rounded-lg border border-line bg-white px-2 py-1 text-[11px] font-semibold text-ocean-strong transition-colors hover:border-ocean hover:bg-primary-50"
              >
                {t.alerts.acknowledge}
              </button>
            </div>
          );
        },
      },
    ],
    [isAr, lang, t, currencyUnit, perLUnit, setRefuelAcknowledged, setFocusedRecord]
  );

  return (
    <div className="space-y-8">
      {/* Page Title */}
      <div>
        <h2 className="text-xl font-bold text-ink">{t.nav.refuelReport}</h2>
        <p className="mt-1 text-sm text-ink-muted">
          {isAr
            ? 'تتبّع عمليات التزود بالوقود الموثّقة ومواقع المحطات والكمية المضافة وتكلفة التزود بالجنيه المصري وارتفاع مستوى الخزان قبل وبعد كل تعبئة.'
            : 'Track verified refueling events, station locations, volume added, EGP refuel cost, and tank level jumps before vs. after each fill-up.'}
        </p>
      </div>

      {loading ? (
        <section
          aria-label={isAr ? 'مؤشرات ملخص التزود بالوقود' : 'Refuel summary KPIs'}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <Skeleton variant="card" />
          <Skeleton variant="card" />
          <Skeleton variant="card" />
          <Skeleton variant="card" />
        </section>
      ) : error ? (
        <ErrorState
          compact
          title={isAr ? 'تعذّر تحميل تقرير التزود بالوقود' : 'Unable to load refuel report'}
          message={error}
          onRetry={refetch}
        />
      ) : (
        <>
          {/* ================= Section 1: Summary KPI Cards + Independent Controls ================= */}
          <div className="space-y-4">
            <RefuelFilterExportBar
              sectionLabel={isAr ? 'عناصر تحكم بطاقات الملخص' : 'Summary Cards Controls'}
              ariaLabel={
                isAr
                  ? 'فلاتر وتصدير بطاقات ملخص التزود بالوقود'
                  : 'Refuel summary cards filters and export actions'
              }
              dateRange={cardDateRange}
              onDateRangeChange={(start, end) => setCardDateRange({ start, end })}
              selectedGroup={cardGroup}
              onGroupChange={handleCardGroupChange}
              groupOptions={vehicleGroupOptions}
              selectedVehicle={cardVehicle}
              onVehicleChange={setCardVehicle}
              vehicleOptions={cardVehicleOptions}
              searchQuery={cardSearch}
              onSearchChange={setCardSearch}
              hasActiveFilters={hasActiveCardFilters}
              onReset={handleResetCardFilters}
              onExportJSON={cardsExport.exportJSON}
              onExportCSV={cardsExport.exportCSV}
              exporting={cardsExport.exporting}
              exportedFormat={cardsExport.exportedFormat}
              exportDisabled={cardRows.length === 0}
              isAr={isAr}
              resetLabel={t.common.reset}
              jsonSavedLabel={t.common.jsonSaved}
              exportedCsvLabel={t.common.exportedCsv}
              exportReportLabel={t.common.exportReport}
            />

            <section
              aria-label={isAr ? 'مؤشرات ملخص التزود بالوقود' : 'Refuel summary KPIs'}
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
            >
              <div className="rounded-card border border-line/80 bg-white p-5 shadow-card">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                    {isAr ? 'إجمالي الوقود المُزوَّد' : 'Total Refueled Volume'}
                  </p>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-ocean-strong">
                    <Fuel className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-3 text-2xl font-bold tracking-tight text-ink">
                  {formatNumber(kpis.totalVolume, 1)} {t.common.ltr}
                </p>
                <p className="mt-2 text-xs text-ink-muted">
                  {isAr
                    ? 'الوقود الموثّق المضاف خلال الفترة المحددة'
                    : 'Verified fuel added across selected period'}
                </p>
              </div>

              <div className="rounded-card border border-line/80 bg-white p-5 shadow-card">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                    {isAr ? 'إجمالي عمليات التزود' : 'Total Refuel Events'}
                  </p>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ECEFFA] text-royal">
                    <Droplets className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-3 text-2xl font-bold tracking-tight text-ink">
                  {formatNumber(kpis.totalEvents, 0)}{' '}
                  <span className="text-sm font-semibold text-ink-muted">{t.common.events}</span>
                </p>
                <p className="mt-2 text-xs text-ink-muted">
                  {isAr
                    ? 'عمليات التعبئة المسجّلة المطابقة للفلاتر'
                    : 'Logged station fill-ups matching filters'}
                </p>
              </div>

              <div className="rounded-card border border-line/80 bg-white p-5 shadow-card">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                    {isAr ? 'إجمالي تكلفة التزود' : 'Total Refuel Cost'}
                  </p>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-success-light text-success-dark">
                    <Banknote className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-3 text-2xl font-bold tracking-tight text-ink">
                  {formatEgp(kpis.totalCostEgp, 0, lang)}
                </p>
                <p className="mt-2 text-xs text-ink-muted">
                  {isAr ? 'متوسط سعر الوحدة:' : 'Avg unit price:'} {currencyUnit}{' '}
                  {kpis.avgUnitPrice.toFixed(2)}
                  {perLUnit}
                </p>
              </div>

              <div className="rounded-card border border-line/80 bg-white p-5 shadow-card">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                    {isAr ? 'عمليات التزود النشطة / غير المعالَجة' : 'Active / Unresolved Refuels'}
                  </p>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ECEFFA] text-royal">
                    <ShieldAlert className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-2.5">
                  <p
                    className={
                      kpis.activeUnresolvedCount > 0
                        ? 'text-2xl font-bold tracking-tight text-danger-dark'
                        : 'text-2xl font-bold tracking-tight text-success-dark'
                    }
                  >
                    {formatNumber(kpis.activeUnresolvedCount, 0)}
                  </p>
                  <Badge
                    variant={kpis.activeUnresolvedCount > 0 ? 'danger' : 'success'}
                    size="sm"
                    dot
                    pulse={kpis.activeUnresolvedCount > 0}
                  >
                    {kpis.activeUnresolvedCount > 0
                      ? isAr
                        ? 'يلزم إجراء'
                        : 'Action Required'
                      : isAr
                        ? 'تمت معالجة الكل'
                        : 'All Resolved'}
                  </Badge>
                </div>
                <p className="mt-2 text-xs text-ink-muted">
                  {isAr
                    ? 'يشمل عمليات التزود غير المعالَجة وقيد التحقيق'
                    : 'Includes open unresolved & investigating refuels'}
                </p>
              </div>
            </section>
          </div>

          {/* ================= Section 2: Refuel Trend Figures + Independent Controls ================= */}
          <div className="space-y-4">
            <RefuelFilterExportBar
              sectionLabel={isAr ? 'عناصر تحكم الرسوم البيانية' : 'Figures Controls'}
              ariaLabel={
                isAr
                  ? 'فلاتر وتصدير الرسوم البيانية لتقرير التزود'
                  : 'Refuel figures filters and export actions'
              }
              dateRange={figureDateRange}
              onDateRangeChange={(start, end) => setFigureDateRange({ start, end })}
              selectedGroup={figureGroup}
              onGroupChange={handleFigureGroupChange}
              groupOptions={vehicleGroupOptions}
              selectedVehicle={figureVehicle}
              onVehicleChange={setFigureVehicle}
              vehicleOptions={figureVehicleOptions}
              searchQuery={figureSearch}
              onSearchChange={setFigureSearch}
              hasActiveFilters={hasActiveFigureFilters}
              onReset={handleResetFigureFilters}
              onExportJSON={figuresExport.exportJSON}
              onExportCSV={figuresExport.exportCSV}
              exporting={figuresExport.exporting}
              exportedFormat={figuresExport.exportedFormat}
              exportDisabled={figureRows.length === 0}
              isAr={isAr}
              resetLabel={t.common.reset}
              jsonSavedLabel={t.common.jsonSaved}
              exportedCsvLabel={t.common.exportedCsv}
              exportReportLabel={t.common.exportReport}
            />

            <section
              aria-label={
                isAr
                  ? 'الرسوم البيانية لإجمالي كمية التزود وعدد العمليات وإجمالي التكلفة'
                  : 'Total refueled volume, total refuel events, and total refuel cost figures'
              }
              className="grid grid-cols-1 gap-6 xl:grid-cols-3"
            >
              <AreaChart
                title={isAr ? 'إجمالي الوقود المُزوَّد' : 'Total Refueled Volume'}
                subtitle={
                  isAr
                    ? 'حجم الوقود الموثّق المضاف يوميًا (لتر)'
                    : 'Daily verified fuel volume added (Liters)'
                }
                data={chartSeries.volume}
                color="#2A7EBD"
                valueType="liters"
                showTimeframeToggle={false}
              />
              <AreaChart
                title={isAr ? 'إجمالي عمليات التزود' : 'Total Refuel Events'}
                subtitle={
                  isAr
                    ? 'العدد اليومي لعمليات التزود بالوقود المسجّلة'
                    : 'Daily count of recorded refueling stops'
                }
                data={chartSeries.events}
                color="#283A88"
                valueType="count"
                showTimeframeToggle={false}
              />
              <AreaChart
                title={isAr ? 'إجمالي تكلفة التزود' : 'Total Refuel Cost'}
                subtitle={
                  isAr
                    ? 'إجمالي تكلفة التزود اليومية (ج.م)'
                    : 'Daily total refueling cost (EGP)'
                }
                data={chartSeries.cost}
                color="#1E6A4C"
                valueType="egp"
                showTimeframeToggle={false}
              />
            </section>
          </div>

          {/* ================= Section 3: Refuel Events Log Table + Independent Controls ================= */}
          <div className="space-y-4">
            <RefuelFilterExportBar
              sectionLabel={isAr ? 'عناصر تحكم جدول عمليات التزود' : 'Table Controls'}
              ariaLabel={
                isAr
                  ? 'فلاتر وتصدير جدول سجل عمليات التزود بالوقود'
                  : 'Refuel events table filters and export actions'
              }
              dateRange={tableDateRange}
              onDateRangeChange={(start, end) => setTableDateRange({ start, end })}
              selectedGroup={tableGroup}
              onGroupChange={handleTableGroupChange}
              groupOptions={vehicleGroupOptions}
              selectedVehicle={tableVehicle}
              onVehicleChange={setTableVehicle}
              vehicleOptions={tableVehicleOptions}
              searchQuery={tableSearch}
              onSearchChange={setTableSearch}
              hasActiveFilters={hasActiveTableFilters}
              onReset={handleResetTableFilters}
              onExportJSON={tableExport.exportJSON}
              onExportCSV={tableExport.exportCSV}
              exporting={tableExport.exporting}
              exportedFormat={tableExport.exportedFormat}
              exportDisabled={tableRows.length === 0}
              isAr={isAr}
              resetLabel={t.common.reset}
              jsonSavedLabel={t.common.jsonSaved}
              exportedCsvLabel={t.common.exportedCsv}
              exportReportLabel={t.common.exportReport}
            />

            {focusedRefuelId ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ocean/30 bg-primary-50/70 px-4 py-2.5 text-xs text-ink">
                <span className="font-medium">
                  {isAr
                    ? `عرض عملية التزود المرتبطة من تنبيهات الوقود: `
                    : `Viewing refuel event linked from Fuel Alerts: `}
                  <strong className="font-mono text-ocean-strong">{focusedRefuelId}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setFocusedRecord(null)}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-ocean-strong transition-colors hover:bg-primary-100"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isAr ? 'إلغاء التمييز' : 'Clear highlight'}</span>
                </button>
              </div>
            ) : null}

            <Card
              title={isAr ? 'سجل عمليات التزود بالوقود' : 'Refuel Events Log'}
              subtitle={
                isAr
                  ? `عرض ${tableRows.length} عملية تزود موثّقة مع مستويات الخزان قبل وبعد التعبئة وتنبيهات الوقود المرتبطة.`
                  : `Showing ${tableRows.length} verified refueling ${tableRows.length === 1 ? 'event' : 'events'} with tank levels before/after refueling and linked Fuel Alerts.`
              }
              noPadding
            >
              <DataTable
                columns={columns}
                data={paginatedRows}
                rowKey={(row) => row.id}
                rowClassName={(row) =>
                  row.id === focusedRefuelId
                    ? 'bg-primary-50/85 ring-1 ring-inset ring-ocean/40'
                    : ''
                }
                caption={isAr ? 'سجل عمليات التزود بالوقود للأسطول' : 'Fleet refueling event log'}
                emptyMessage={
                  isAr
                    ? 'لا توجد عمليات تزود بالوقود تطابق الفلاتر الحالية.'
                    : 'No refueling events match your current filters.'
                }
              />
              {tableRows.length > 0 ? (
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
        </>
      )}
    </div>
  );
}

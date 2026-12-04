'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { format, isValid, parseISO } from 'date-fns';
import {
  AlertTriangle,
  Banknote,
  Bell,
  Check,
  CheckCircle2,
  Cpu,
  Download,
  Droplets,
  ExternalLink,
  FileJson,
  MapPin,
  RotateCcw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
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
  Tooltip,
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
import type { LeakIncidentRow, LeakResolutionStatus, TimeSeriesDataPoint } from '@/types';

const PAGE_SIZE = 10;
const DEFAULT_DATE_RANGE = { start: '2025-05-01', end: '2025-05-31' };

const VEHICLE_GROUP_VALUES = [
  'all',
  'Heavy Vehicles',
  'Light Vehicles',
  'Group A',
  'Group B',
] as const;

function formatIncidentTimestamp(iso: string, lang: Language): string {
  try {
    const parsed = parseISO(iso);
    if (!isValid(parsed)) return iso;
    return localizeDateString(format(parsed, 'dd MMM yyyy, hh:mm a'), lang);
  } catch {
    return iso;
  }
}

function translateLeakLevel(sev: string, isAr: boolean): string {
  if (!isAr) return sev.charAt(0).toUpperCase() + sev.slice(1);
  if (sev === 'high') return 'مرتفع';
  if (sev === 'medium') return 'متوسط';
  return 'منخفض';
}

function translateLeakStatus(status: LeakResolutionStatus, isAr: boolean): string {
  if (!isAr) return status.charAt(0).toUpperCase() + status.slice(1);
  if (status === 'resolved') return 'تمت المعالجة';
  if (status === 'investigating') return 'قيد التحقيق';
  return 'غير معالَج';
}

function buildLeakVehicleOptions(
  incidents: LeakIncidentRow[],
  selectedGroup: string,
  allVehiclesLabel: string,
  allInGroupLabel: string,
  lang: Language
): SelectOption[] {
  const pool =
    selectedGroup === 'all'
      ? incidents
      : incidents.filter((r) => r.fleetGroup === selectedGroup);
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

function filterLeakRows(
  incidents: LeakIncidentRow[],
  dateRange: { start: string; end: string },
  selectedSeverity: string,
  selectedStatus: string,
  selectedGroup: string,
  selectedVehicle: string,
  searchQuery: string,
  lang: Language
): LeakIncidentRow[] {
  const q = searchQuery.trim().toLowerCase();
  return incidents.filter((row) => {
    if (row.date < dateRange.start || row.date > dateRange.end) return false;
    if (selectedSeverity !== 'all' && row.severity !== selectedSeverity) return false;
    if (selectedStatus === 'active' && row.resolutionStatus === 'resolved') return false;
    if (
      selectedStatus !== 'all' &&
      selectedStatus !== 'active' &&
      row.resolutionStatus !== selectedStatus
    ) {
      return false;
    }
    if (selectedGroup !== 'all' && row.fleetGroup !== selectedGroup) return false;
    if (selectedVehicle !== 'all' && row.vehicleNo !== selectedVehicle) return false;
    if (q) {
      const matches =
        row.id.toLowerCase().includes(q) ||
        row.vehicleNo.toLowerCase().includes(q) ||
        row.fleetGroup.toLowerCase().includes(q) ||
        translateFleetGroup(row.fleetGroup, lang).toLowerCase().includes(q) ||
        row.location.toLowerCase().includes(q) ||
        row.notes.toLowerCase().includes(q) ||
        (row.linkedAlertId?.toLowerCase().includes(q) ?? false);
      if (!matches) return false;
    }
    return true;
  });
}

interface LeakFilterExportBarProps {
  sectionLabel: string;
  ariaLabel: string;
  matchCount: number;
  dateRange: { start: string; end: string };
  onDateRangeChange: (start: string, end: string) => void;
  selectedSeverity: string;
  onSeverityChange: (severity: string) => void;
  leakLevelOptions: SelectOption[];
  selectedStatus: string;
  onStatusChange: (status: string) => void;
  statusOptions: SelectOption[];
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

function LeakFilterExportBar({
  sectionLabel,
  ariaLabel,
  matchCount,
  dateRange,
  onDateRangeChange,
  selectedSeverity,
  onSeverityChange,
  leakLevelOptions,
  selectedStatus,
  onStatusChange,
  statusOptions,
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
}: LeakFilterExportBarProps) {
  const matchCountLabel = isAr
    ? `${formatNumber(matchCount, 0)} ${matchCount === 1 ? 'حادثة' : 'حوادث'}`
    : `${formatNumber(matchCount, 0)} ${matchCount === 1 ? 'incident' : 'incidents'}`;

  return (
    <section
      aria-label={ariaLabel}
      className="rounded-card border border-line/80 bg-white p-4 shadow-card"
    >
      {/* Top Header Row: Section Title + Match Pill + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/60 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-ocean-strong">
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span className="text-xs font-semibold uppercase tracking-wider text-ink">
            {sectionLabel}
          </span>
          <Badge variant="neutral" size="sm">
            {matchCountLabel}
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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

          <Button
            variant="secondary"
            size="sm"
            disabled={exportDisabled || exporting}
            onClick={onExportJSON}
            leftIcon={
              exportedFormat === 'json' ? (
                <Check className="h-3.5 w-3.5 text-success-dark" />
              ) : (
                <FileJson className="h-3.5 w-3.5" />
              )
            }
          >
            {exportedFormat === 'json' ? jsonSavedLabel : 'JSON'}
          </Button>

          <Button
            variant="primary"
            size="sm"
            loading={exporting}
            disabled={exportDisabled}
            onClick={onExportCSV}
            leftIcon={
              exportedFormat === 'csv' ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )
            }
          >
            {exportedFormat === 'csv' ? exportedCsvLabel : exportReportLabel}
          </Button>
        </div>
      </div>

      {/* Row 1: Date Range + Full-Width Search */}
      <div className="mt-3 flex flex-col gap-2.5 lg:flex-row lg:items-center">
        <DateRangePicker
          startDate={dateRange.start}
          endDate={dateRange.end}
          onChange={onDateRangeChange}
          className="shrink-0"
        />

        <Input
          aria-label={isAr ? 'بحث في حوادث التسريب' : 'Search leak incidents'}
          placeholder={
            isAr
              ? 'ابحث بالمركبة أو الموقع أو الملاحظات...'
              : 'Search vehicle, location, notes...'
          }
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          leftIcon={<Search className="h-4 w-4" />}
          wrapperClassName="w-full lg:flex-1"
        />
      </div>

      {/* Row 2: Balanced 4-Column Filter Grid */}
      <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <Select
          aria-label={isAr ? 'تصفية حسب مستوى التسريب' : 'Filter by leak level'}
          value={selectedSeverity}
          onChange={(e) => onSeverityChange(e.target.value)}
          options={leakLevelOptions}
          wrapperClassName="w-full"
        />

        <Select
          aria-label={isAr ? 'تصفية حسب حالة المعالجة' : 'Filter by resolution status'}
          value={selectedStatus}
          onChange={(e) => onStatusChange(e.target.value)}
          options={statusOptions}
          wrapperClassName="w-full"
        />

        <Select
          aria-label={isAr ? 'تصفية حسب مجموعة المركبات' : 'Filter by vehicle group'}
          value={selectedGroup}
          onChange={(e) => onGroupChange(e.target.value)}
          options={groupOptions}
          wrapperClassName="w-full"
        />

        <Select
          aria-label={isAr ? 'تصفية حسب مركبة محددة' : 'Filter by specific vehicle'}
          value={selectedVehicle}
          onChange={(e) => onVehicleChange(e.target.value)}
          options={vehicleOptions}
          wrapperClassName="w-full"
        />
      </div>
    </section>
  );
}

export function LeakReportView() {
  const { lang, t } = useTranslation();
  const isAr = lang === 'ar';

  // ---- Independent state: Summary Cards ----
  const [cardDateRange, setCardDateRange] = useState(DEFAULT_DATE_RANGE);
  const [cardSeverity, setCardSeverity] = useState('all');
  const [cardStatus, setCardStatus] = useState('all');
  const [cardGroup, setCardGroup] = useState('all');
  const [cardVehicle, setCardVehicle] = useState('all');
  const [cardSearch, setCardSearch] = useState('');

  // ---- Independent state: Figures ----
  const [figureDateRange, setFigureDateRange] = useState(DEFAULT_DATE_RANGE);
  const [figureSeverity, setFigureSeverity] = useState('all');
  const [figureStatus, setFigureStatus] = useState('all');
  const [figureGroup, setFigureGroup] = useState('all');
  const [figureVehicle, setFigureVehicle] = useState('all');
  const [figureSearch, setFigureSearch] = useState('');

  // ---- Independent state: Table ----
  const [tableDateRange, setTableDateRange] = useState(DEFAULT_DATE_RANGE);
  const [tableSeverity, setTableSeverity] = useState('all');
  const [tableStatus, setTableStatus] = useState('all');
  const [tableGroup, setTableGroup] = useState('all');
  const [tableVehicle, setTableVehicle] = useState('all');
  const [tableSearch, setTableSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const incidents = useAppStore((s) => s.leakIncidents);
  const setLeakAcknowledged = useAppStore((s) => s.setLeakAcknowledged);
  const focusedRecord = useAppStore((s) => s.focusedRecord);
  const setFocusedRecord = useAppStore((s) => s.setFocusedRecord);

  const focusedLeakId = focusedRecord?.target === 'leak' ? focusedRecord.id : null;

  const { loading, error, refetch } = useSimulatedFetch(() => api.getLeakReport(), []);

  const leakLevelOptions = useMemo<SelectOption[]>(
    () => [
      { value: 'all', label: isAr ? 'جميع مستويات التسريب' : 'All Leak Levels' },
      { value: 'high', label: isAr ? 'مستوى تسريب مرتفع' : 'High Leak Level' },
      { value: 'medium', label: isAr ? 'مستوى تسريب متوسط' : 'Medium Leak Level' },
      { value: 'low', label: isAr ? 'مستوى تسريب منخفض' : 'Low Leak Level' },
    ],
    [isAr]
  );

  const statusOptions = useMemo<SelectOption[]>(
    () => [
      { value: 'all', label: isAr ? 'جميع الحالات' : 'All Statuses' },
      { value: 'active', label: isAr ? 'نشط / غير معالَج' : 'Active / Unresolved' },
      { value: 'unresolved', label: isAr ? 'غير معالَج فقط' : 'Unresolved Only' },
      { value: 'investigating', label: isAr ? 'قيد التحقيق' : 'Investigating' },
      { value: 'resolved', label: isAr ? 'تمت المعالجة' : 'Resolved' },
    ],
    [isAr]
  );

  const vehicleGroupOptions = useMemo<SelectOption[]>(
    () =>
      VEHICLE_GROUP_VALUES.map((value) => ({
        value,
        label: translateGroupOption(value, lang),
      })),
    [lang]
  );

  const exportColumns = useMemo<ExportColumn<LeakIncidentRow>[]>(
    () => [
      { key: 'id', header: isAr ? 'رقم الحدث' : 'Event ID' },
      { key: 'timestamp', header: isAr ? 'التاريخ والوقت' : 'Timestamp' },
      { key: 'vehicleNo', header: isAr ? 'المركبة' : 'Vehicle' },
      {
        key: 'fleetGroup',
        header: isAr ? 'مجموعة المركبات' : 'Vehicle Group',
        format: (val) => translateFleetGroup(String(val), lang),
      },
      { key: 'location', header: isAr ? 'الموقع' : 'Location' },
      {
        key: 'severity',
        header: isAr ? 'مستوى التسريب' : 'Leak Level',
        format: (val) =>
          isAr ? translateLeakLevel(String(val), true) : String(val).toUpperCase(),
      },
      {
        key: 'dropRateLitersPerMin',
        header: isAr ? 'معدل الانخفاض (لتر/دقيقة)' : 'Drop Rate (L/min)',
        format: (val) => Number(val).toFixed(1),
      },
      {
        key: 'volumeLostLiters',
        header: isAr ? 'الكمية المفقودة (لتر)' : 'Volume Lost (Ltr)',
        format: (val) => Number(val).toFixed(1),
      },
      {
        key: 'estimatedLossEgp',
        header: isAr ? 'إجمالي تكلفة التسريب (ج.م)' : 'Total Leak Cost (EGP)',
      },
      {
        key: 'detectionSource',
        header: isAr ? 'طريقة الاكتشاف' : 'Detection Method',
        format: (val) =>
          val === 'ml_sidecar'
            ? isAr
              ? 'ذكاء اصطناعي / ML'
              : 'ML / Sidecar'
            : isAr
              ? 'قواعد تلقائية'
              : 'Rule-Based',
      },
      {
        key: 'resolutionStatus',
        header: isAr ? 'حالة المعالجة' : 'Resolution Status',
        format: (val) => translateLeakStatus(String(val) as LeakResolutionStatus, isAr),
      },
      {
        key: 'linkedAlertId',
        header: isAr ? 'معرّف التنبيه المرتبط' : 'Linked Alert ID',
        format: (val) => (val ? String(val) : '—'),
      },
      { key: 'notes', header: isAr ? 'الملاحظات' : 'Notes' },
    ],
    [isAr, lang]
  );

  // ---- Summary Cards Derived Data ----
  const cardVehicleOptions = useMemo(
    () =>
      buildLeakVehicleOptions(
        incidents,
        cardGroup,
        t.common.allVehicles,
        t.common.allInGroup,
        lang
      ),
    [incidents, cardGroup, lang, t]
  );

  const cardRows = useMemo(
    () =>
      filterLeakRows(
        incidents,
        cardDateRange,
        cardSeverity,
        cardStatus,
        cardGroup,
        cardVehicle,
        cardSearch,
        lang
      ),
    [
      incidents,
      cardDateRange,
      cardSeverity,
      cardStatus,
      cardGroup,
      cardVehicle,
      cardSearch,
      lang,
    ]
  );

  const kpis = useMemo(() => {
    const totalLeakedVolume = cardRows.reduce((sum, r) => sum + r.volumeLostLiters, 0);
    const totalEvents = cardRows.length;
    const totalLeakCostEgp = cardRows.reduce((sum, r) => sum + r.estimatedLossEgp, 0);
    const activeUnresolvedCount = cardRows.filter(
      (r) => r.resolutionStatus !== 'resolved'
    ).length;
    const highSeverityCount = cardRows.filter((r) => r.severity === 'high').length;

    return {
      totalLeakedVolume,
      totalEvents,
      totalLeakCostEgp,
      activeUnresolvedCount,
      highSeverityCount,
    };
  }, [cardRows]);

  // ---- Figures Derived Data ----
  const figureVehicleOptions = useMemo(
    () =>
      buildLeakVehicleOptions(
        incidents,
        figureGroup,
        t.common.allVehicles,
        t.common.allInGroup,
        lang
      ),
    [incidents, figureGroup, lang, t]
  );

  const figureRows = useMemo(
    () =>
      filterLeakRows(
        incidents,
        figureDateRange,
        figureSeverity,
        figureStatus,
        figureGroup,
        figureVehicle,
        figureSearch,
        lang
      ),
    [
      incidents,
      figureDateRange,
      figureSeverity,
      figureStatus,
      figureGroup,
      figureVehicle,
      figureSearch,
      lang,
    ]
  );

  const chartSeries = useMemo(() => {
    const byDate = new Map<
      string,
      { date: string; volumeLostLiters: number; costEgp: number; events: number }
    >();
    for (const row of figureRows) {
      const existing = byDate.get(row.date) ?? {
        date: row.date,
        volumeLostLiters: 0,
        costEgp: 0,
        events: 0,
      };
      existing.volumeLostLiters += row.volumeLostLiters;
      existing.costEgp += row.estimatedLossEgp;
      existing.events += 1;
      byDate.set(row.date, existing);
    }

    const sorted = Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
    const volume: TimeSeriesDataPoint[] = sorted.map((d) => ({
      date: d.date,
      value: Number(d.volumeLostLiters.toFixed(1)),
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
      buildLeakVehicleOptions(
        incidents,
        tableGroup,
        t.common.allVehicles,
        t.common.allInGroup,
        lang
      ),
    [incidents, tableGroup, lang, t]
  );

  const tableRows = useMemo(
    () =>
      filterLeakRows(
        incidents,
        tableDateRange,
        tableSeverity,
        tableStatus,
        tableGroup,
        tableVehicle,
        tableSearch,
        lang
      ),
    [
      incidents,
      tableDateRange,
      tableSeverity,
      tableStatus,
      tableGroup,
      tableVehicle,
      tableSearch,
      lang,
    ]
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [
    tableDateRange.start,
    tableDateRange.end,
    tableSeverity,
    tableStatus,
    tableGroup,
    tableVehicle,
    tableSearch,
  ]);

  // Auto-locate focused leak incident when arriving from Fuel Alerts (Sudden Decrease)
  useEffect(() => {
    if (!focusedLeakId || incidents.length === 0) return;
    const idxInTable = tableRows.findIndex((r) => r.id === focusedLeakId);
    if (idxInTable >= 0) {
      setCurrentPage(Math.floor(idxInTable / PAGE_SIZE) + 1);
    } else {
      setTableDateRange(DEFAULT_DATE_RANGE);
      setTableSeverity('all');
      setTableStatus('all');
      setTableGroup('all');
      setTableVehicle('all');
      setTableSearch('');
    }
  }, [focusedLeakId, incidents.length, tableRows]);

  const totalPages = Math.max(1, Math.ceil(tableRows.length / PAGE_SIZE));
  const paginatedRows = useMemo(() => {
    const startIdx = (currentPage - 1) * PAGE_SIZE;
    return tableRows.slice(startIdx, startIdx + PAGE_SIZE);
  }, [tableRows, currentPage]);

  // ---- Independent Exports ----
  const cardsExport = useExport(
    cardRows,
    `leak-cards-${cardDateRange.start}_to_${cardDateRange.end}.csv`,
    exportColumns
  );
  const figuresExport = useExport(
    figureRows,
    `leak-figures-${figureDateRange.start}_to_${figureDateRange.end}.csv`,
    exportColumns
  );
  const tableExport = useExport(
    tableRows,
    `leak-report-${tableDateRange.start}_to_${tableDateRange.end}.csv`,
    exportColumns
  );

  // ---- Handlers & Active Checks ----
  const handleCardGroupChange = (group: string) => {
    setCardGroup(group);
    setCardVehicle('all');
  };
  const handleResetCardFilters = () => {
    setCardDateRange(DEFAULT_DATE_RANGE);
    setCardSeverity('all');
    setCardStatus('all');
    setCardGroup('all');
    setCardVehicle('all');
    setCardSearch('');
  };
  const hasActiveCardFilters =
    cardDateRange.start !== DEFAULT_DATE_RANGE.start ||
    cardDateRange.end !== DEFAULT_DATE_RANGE.end ||
    cardSeverity !== 'all' ||
    cardStatus !== 'all' ||
    cardGroup !== 'all' ||
    cardVehicle !== 'all' ||
    cardSearch.trim() !== '';

  const handleFigureGroupChange = (group: string) => {
    setFigureGroup(group);
    setFigureVehicle('all');
  };
  const handleResetFigureFilters = () => {
    setFigureDateRange(DEFAULT_DATE_RANGE);
    setFigureSeverity('all');
    setFigureStatus('all');
    setFigureGroup('all');
    setFigureVehicle('all');
    setFigureSearch('');
  };
  const hasActiveFigureFilters =
    figureDateRange.start !== DEFAULT_DATE_RANGE.start ||
    figureDateRange.end !== DEFAULT_DATE_RANGE.end ||
    figureSeverity !== 'all' ||
    figureStatus !== 'all' ||
    figureGroup !== 'all' ||
    figureVehicle !== 'all' ||
    figureSearch.trim() !== '';

  const handleTableGroupChange = (group: string) => {
    setTableGroup(group);
    setTableVehicle('all');
  };
  const handleResetTableFilters = () => {
    setTableDateRange(DEFAULT_DATE_RANGE);
    setTableSeverity('all');
    setTableStatus('all');
    setTableGroup('all');
    setTableVehicle('all');
    setTableSearch('');
  };
  const hasActiveTableFilters =
    tableDateRange.start !== DEFAULT_DATE_RANGE.start ||
    tableDateRange.end !== DEFAULT_DATE_RANGE.end ||
    tableSeverity !== 'all' ||
    tableStatus !== 'all' ||
    tableGroup !== 'all' ||
    tableVehicle !== 'all' ||
    tableSearch.trim() !== '';

  const handleMarkResolved = (incidentId: string, vehicleNo: string) => {
    setLeakAcknowledged(incidentId, true);
    toast.success(
      isAr
        ? `تمت مراجعة ومعالجة حادثة التسريب ${incidentId} (${vehicleNo}) ومزامنة التنبيه المرتبط.`
        : `Leak incident ${incidentId} (${vehicleNo}) marked as acknowledged & resolved (synced with Fuel Alerts).`
    );
  };

  const columns = useMemo<DataTableColumn<LeakIncidentRow>[]>(
    () => [
      {
        key: 'timestamp',
        header: isAr ? 'التاريخ والوقت' : 'Timestamp',
        sortable: true,
        render: (val, row) => (
          <div>
            <span className="whitespace-nowrap text-xs font-semibold text-ink">
              {formatIncidentTimestamp(String(val), lang)}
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
        header: isAr ? 'الموقع' : 'Location',
        sortable: true,
        render: (val, row) => (
          <Tooltip
            content={
              isAr
                ? `انخفاض ${formatNumber(row.volumeLostLiters, 1)} لتر بمعدل ${row.dropRateLitersPerMin.toFixed(1)} لتر/دقيقة (${row.confidencePercent}% ثقة)`
                : row.notes
            }
            position="top"
          >
            <div className="max-w-[220px] cursor-help">
              <p className="flex items-center gap-1 truncate text-xs font-medium text-ink">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-danger" aria-hidden="true" />
                <span className="truncate">{String(val)}</span>
              </p>
              <p className="mt-0.5 truncate text-[11px] text-ink-muted">
                {isAr
                  ? `انخفاض ${formatNumber(row.volumeLostLiters, 1)} لتر — ثقة ${row.confidencePercent}%`
                  : row.notes}
              </p>
            </div>
          </Tooltip>
        ),
      },
      {
        key: 'severity',
        header: isAr ? 'مستوى التسريب' : 'Leak Level',
        sortable: true,
        render: (val) => {
          const sev = String(val);
          const variant =
            sev === 'high' ? 'danger' : sev === 'medium' ? 'warning' : 'info';
          return (
            <Badge variant={variant} size="sm" dot pulse={sev === 'high'}>
              {translateLeakLevel(sev, isAr)}
            </Badge>
          );
        },
      },
      {
        key: 'volumeLostLiters',
        header: isAr ? 'معدل الانخفاض / الكمية المفقودة' : 'Drop Rate / Volume Lost',
        align: 'right',
        sortable: true,
        render: (val, row) => (
          <div className="text-end">
            <span className="font-semibold text-danger-dark">
              -{formatNumber(Number(val), 1)} {t.common.ltr}
            </span>
            <p className="text-[11px] text-ink-muted">
              {row.dropRateLitersPerMin.toFixed(1)} {isAr ? 'لتر/دقيقة' : 'L/min'}
            </p>
          </div>
        ),
      },
      {
        key: 'estimatedLossEgp',
        header: isAr ? 'الخسارة المقدّرة' : 'Estimated Loss',
        align: 'right',
        sortable: true,
        render: (val) => (
          <span className="font-semibold text-ink">{formatEgp(Number(val), 0, lang)}</span>
        ),
      },
      {
        key: 'detectionSource',
        header: isAr ? 'الاكتشاف' : 'Detection',
        sortable: true,
        render: (val, row) =>
          val === 'ml_sidecar' ? (
            <Badge variant="info" size="sm" icon={<Cpu className="h-3 w-3" />}>
              {isAr ? 'ذكاء اصطناعي / ML' : 'ML / Sidecar'} ({row.confidencePercent}%)
            </Badge>
          ) : (
            <Badge variant="warning" size="sm" icon={<ShieldAlert className="h-3 w-3" />}>
              {isAr ? 'قواعد تلقائية' : 'Rule-Based'} ({row.confidencePercent}%)
            </Badge>
          ),
      },
      {
        key: 'linkedAlertId',
        header: isAr ? 'تنبيه الانخفاض المفاجئ' : 'Sudden Decrease Alert',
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
                    setLeakAcknowledged(row.id, nextChecked);
                    toast.success(
                      nextChecked
                        ? isAr
                          ? `تمت مراجعة حادثة التسريب ${row.id} (${row.vehicleNo}) ومزامنة تنبيه الوقود.`
                          : `Leak ${row.id} (${row.vehicleNo}) marked as acknowledged & synced with Fuel Alerts.`
                        : isAr
                          ? `تمت إعادة حادثة التسريب ${row.id} (${row.vehicleNo}) إلى «غير مراجَع».`
                          : `Leak ${row.id} (${row.vehicleNo}) marked as unacknowledged in Leak Report & Fuel Alerts.`
                    );
                  }}
                  aria-label={
                    isAr
                      ? `مراجعة حادثة التسريب ${row.id}`
                      : `Acknowledge leak incident ${row.id}`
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
        header: isAr ? 'حالة المعالجة' : 'Resolution Status',
        sortable: true,
        render: (val, row) => {
          const status = String(val) as LeakResolutionStatus;
          if (status === 'resolved') {
            return (
              <Badge variant="success" size="sm" icon={<CheckCircle2 className="h-3 w-3" />}>
                {translateLeakStatus(status, isAr)}
              </Badge>
            );
          }
          return (
            <div className="flex items-center gap-2">
              <Badge
                variant={status === 'unresolved' ? 'danger' : 'warning'}
                size="sm"
                dot
                pulse={status === 'unresolved'}
              >
                {translateLeakStatus(status, isAr)}
              </Badge>
              <button
                type="button"
                onClick={() => handleMarkResolved(row.id, row.vehicleNo)}
                className="rounded-lg border border-line bg-white px-2 py-1 text-[11px] font-semibold text-ocean-strong transition-colors hover:border-ocean hover:bg-primary-50"
              >
                {isAr ? 'معالجة' : 'Resolve'}
              </button>
            </div>
          );
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isAr, lang, t, setLeakAcknowledged, setFocusedRecord]
  );

  return (
    <div className="space-y-8">
      {/* Page Title */}
      <div>
        <h2 className="text-xl font-bold text-ink">{t.nav.leakReport}</h2>
        <p className="mt-1 text-sm text-ink-muted">
          {isAr
            ? 'مراقبة تسريبات الوقود المشتبه بها والسحب غير المصرح به المكتشف عبر القواعد التلقائية ونماذج الذكاء الاصطناعي، مع تقدير الخسارة بالجنيه المصري ومتابعة المعالجة.'
            : 'Monitor suspected fuel leaks and unauthorized drains detected by rule-based thresholds and ML sidecar models, with estimated EGP loss and resolution tracking.'}
        </p>
      </div>

      {loading ? (
        <section
          aria-label={isAr ? 'مؤشرات ملخص التسريبات' : 'Leak summary KPIs'}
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
          title={isAr ? 'تعذّر تحميل تقرير التسريبات' : 'Unable to load leak report'}
          message={error}
          onRetry={refetch}
        />
      ) : (
        <>
          {/* ================= Section 1: Summary KPI Cards + Independent Controls ================= */}
          <div className="space-y-4">
            <LeakFilterExportBar
              sectionLabel={isAr ? 'عناصر تحكم بطاقات الملخص' : 'Summary Cards Controls'}
              ariaLabel={
                isAr
                  ? 'فلاتر وتصدير بطاقات ملخص التسريبات'
                  : 'Leak summary cards filters and export actions'
              }
              matchCount={cardRows.length}
              dateRange={cardDateRange}
              onDateRangeChange={(start, end) => setCardDateRange({ start, end })}
              selectedSeverity={cardSeverity}
              onSeverityChange={setCardSeverity}
              leakLevelOptions={leakLevelOptions}
              selectedStatus={cardStatus}
              onStatusChange={setCardStatus}
              statusOptions={statusOptions}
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
              aria-label={isAr ? 'مؤشرات ملخص التسريبات' : 'Leak summary KPIs'}
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
            >
              <div className="rounded-card border border-line/80 bg-white p-5 shadow-card">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                    {isAr ? 'إجمالي الكمية المسرَّبة المقدّرة' : 'Total Estimated Leaked Volume'}
                  </p>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-danger-light text-danger-dark">
                    <Droplets className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-3 text-2xl font-bold tracking-tight text-danger-dark">
                  {formatNumber(kpis.totalLeakedVolume, 1)} {t.common.ltr}
                </p>
                <p className="mt-2 text-xs text-ink-muted">
                  {isAr
                    ? 'إجمالي الانخفاضات غير المبررة في الخزان خلال الفترة'
                    : 'Cumulative unexplained tank drops in range'}
                </p>
              </div>

              <div className="rounded-card border border-line/80 bg-white p-5 shadow-card">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                    {isAr ? 'إجمالي حالات التسريب' : 'Total Leak Events'}
                  </p>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-warning-light text-warning-dark">
                    <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-3 text-2xl font-bold tracking-tight text-ink">
                  {formatNumber(kpis.totalEvents, 0)}{' '}
                  <span className="text-sm font-semibold text-ink-muted">{t.common.events}</span>
                </p>
                <p className="mt-2 text-xs text-ink-muted">
                  {isAr
                    ? `${kpis.highSeverityCount} حالة عالية الخطورة`
                    : `${kpis.highSeverityCount} high-level ${kpis.highSeverityCount === 1 ? 'event' : 'events'}`}
                </p>
              </div>

              <div className="rounded-card border border-line/80 bg-white p-5 shadow-card">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                    {isAr ? 'إجمالي تكلفة التسريب' : 'Total Leak Cost'}
                  </p>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-danger-light text-danger-dark">
                    <Banknote className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-3 text-2xl font-bold tracking-tight text-ink">
                  {formatEgp(kpis.totalLeakCostEgp, 0, lang)}
                </p>
                <p className="mt-2 text-xs text-ink-muted">
                  {isAr
                    ? 'محسوبة وفق السعر المرجعي الحالي للديزل بالجنيه المصري'
                    : 'Calculated at current EGP diesel benchmark'}
                </p>
              </div>

              <div className="rounded-card border border-line/80 bg-white p-5 shadow-card">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                    {isAr ? 'التسريبات النشطة / غير المعالَجة' : 'Active / Unresolved Leaks'}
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
                    ? 'يشمل الحالات المفتوحة غير المعالَجة وقيد التحقيق'
                    : 'Includes open unresolved & investigating cases'}
                </p>
              </div>
            </section>
          </div>

          {/* ================= Section 2: Leak Trend Figures + Independent Controls ================= */}
          <div className="space-y-4">
            <LeakFilterExportBar
              sectionLabel={isAr ? 'عناصر تحكم الرسوم البيانية' : 'Figures Controls'}
              ariaLabel={
                isAr
                  ? 'فلاتر وتصدير الرسوم البيانية لتقرير التسريبات'
                  : 'Leak figures filters and export actions'
              }
              matchCount={figureRows.length}
              dateRange={figureDateRange}
              onDateRangeChange={(start, end) => setFigureDateRange({ start, end })}
              selectedSeverity={figureSeverity}
              onSeverityChange={setFigureSeverity}
              leakLevelOptions={leakLevelOptions}
              selectedStatus={figureStatus}
              onStatusChange={setFigureStatus}
              statusOptions={statusOptions}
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
                  ? 'الرسوم البيانية للكمية المسرَّبة وعدد الحالات وتكلفة التسريب'
                  : 'Total estimated leaked volume, total leak events, and total leak cost figures'
              }
              className="grid grid-cols-1 gap-6 xl:grid-cols-3"
            >
              <AreaChart
                title={isAr ? 'إجمالي الكمية المسرَّبة المقدّرة' : 'Total Estimated Leaked Volume'}
                subtitle={
                  isAr
                    ? 'حجم الوقود المفقود غير المبرر يوميًا (لتر)'
                    : 'Daily unexplained fuel volume lost (Liters)'
                }
                data={chartSeries.volume}
                color="#C2413A"
                valueType="liters"
                showTimeframeToggle={false}
              />
              <AreaChart
                title={isAr ? 'إجمالي حالات التسريب' : 'Total Leak Events'}
                subtitle={
                  isAr
                    ? 'العدد اليومي لحالات تسريب الوقود المكتشفة'
                    : 'Daily count of detected fuel leak events'
                }
                data={chartSeries.events}
                color="#C98A1B"
                valueType="count"
                showTimeframeToggle={false}
              />
              <AreaChart
                title={isAr ? 'إجمالي تكلفة التسريب' : 'Total Leak Cost'}
                subtitle={
                  isAr
                    ? 'الخسارة المالية اليومية المقدّرة من التسريبات (ج.م)'
                    : 'Daily estimated financial loss from leaks (EGP)'
                }
                data={chartSeries.cost}
                color="#283A88"
                valueType="egp"
                showTimeframeToggle={false}
              />
            </section>
          </div>

          {/* ================= Section 3: Leak Incident Log Table + Independent Controls ================= */}
          <div className="space-y-4">
            <LeakFilterExportBar
              sectionLabel={isAr ? 'عناصر تحكم جدول حوادث التسريب' : 'Table Controls'}
              ariaLabel={
                isAr
                  ? 'فلاتر وتصدير جدول سجل حوادث التسريب'
                  : 'Leak incidents table filters and export actions'
              }
              matchCount={tableRows.length}
              dateRange={tableDateRange}
              onDateRangeChange={(start, end) => setTableDateRange({ start, end })}
              selectedSeverity={tableSeverity}
              onSeverityChange={setTableSeverity}
              leakLevelOptions={leakLevelOptions}
              selectedStatus={tableStatus}
              onStatusChange={setTableStatus}
              statusOptions={statusOptions}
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

            {focusedLeakId ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ocean/30 bg-primary-50/70 px-4 py-2.5 text-xs text-ink">
                <span className="font-medium">
                  {isAr
                    ? `عرض حادثة التسريب المرتبطة من تنبيهات الوقود: `
                    : `Viewing leak incident linked from Fuel Alerts: `}
                  <strong className="font-mono text-ocean-strong">{focusedLeakId}</strong>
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
              title={isAr ? 'سجل حوادث التسريب' : 'Leak Incident Log'}
              subtitle={
                isAr
                  ? `عرض ${tableRows.length} حادثة تسريب — مرّر المؤشر على الموقع لعرض التشخيص أو راجع تنبيه الانخفاض المفاجئ أو انقر «معالجة» لإغلاق حالة نشطة.`
                  : `Showing ${tableRows.length} leak ${tableRows.length === 1 ? 'incident' : 'incidents'} — hover a location to read diagnostics, toggle linked alert acknowledgment, or click Resolve to close an active case.`
              }
              noPadding
            >
              <DataTable
                columns={columns}
                data={paginatedRows}
                rowKey={(row) => row.id}
                rowClassName={(row) =>
                  row.id === focusedLeakId
                    ? 'bg-primary-50/85 ring-1 ring-inset ring-ocean/40'
                    : row.resolutionStatus === 'unresolved' && row.severity === 'high'
                      ? 'bg-danger-light/25 hover:bg-danger-light/40'
                      : ''
                }
                caption={isAr ? 'سجل حوادث تسريب الوقود للأسطول' : 'Fleet fuel leak incident log'}
                emptyMessage={
                  isAr
                    ? 'لا توجد حوادث تسريب تطابق الفلاتر الحالية.'
                    : 'No leak incidents match your current filters.'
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

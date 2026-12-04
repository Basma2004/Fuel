'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { differenceInMinutes, format, isValid, parseISO } from 'date-fns';
import {
  CalendarClock,
  Check,
  Cpu,
  Database,
  Download,
  FileJson,
  Radio,
  RotateCcw,
  Search,
  Signal,
  Smartphone,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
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
  ProgressBar,
  Select,
  Skeleton,
  formatDateTimePeriod,
  getDefaultTodayPeriod,
  type DataTableColumn,
} from '@/components/ui';
import { useExport, type ExportColumn } from '@/hooks/useExport';
import { useSimulatedFetch } from '@/hooks/useSimulatedFetch';
import { translateFleetGroup } from '@/lib/i18n';
import { formatNumber } from '@/lib/utils';
import { api } from '@/services/api';
import type { MobileUsageRow } from '@/types';

const PAGE_SIZE = 10;

interface QuotaBarPoint {
  vehicleNo: string;
  consumedGb: number;
  remainingGb: number;
  limitGb: number;
  usedPercent: number;
}

interface QuotaTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload?: QuotaBarPoint;
  }>;
  consumedLabel: string;
  remainingLabel: string;
}

function QuotaBarTooltip({
  active,
  payload,
  consumedLabel,
  remainingLabel,
}: QuotaTooltipProps) {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) return null;

  const point = payload[0].payload;
  return (
    <div className="rounded-xl border border-line bg-white px-3.5 py-2.5 shadow-panel">
      <p className="font-mono text-xs font-bold text-ink">{point.vehicleNo}</p>
      <div className="mt-1.5 space-y-1 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-ink-muted">
            <span className="h-2.5 w-2.5 rounded-full bg-ocean" aria-hidden="true" />
            {consumedLabel}
          </span>
          <span className="font-semibold text-ink">{point.consumedGb.toFixed(2)} GB</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-ink-muted">
            <span className="h-2.5 w-2.5 rounded-full bg-mint" aria-hidden="true" />
            {remainingLabel}
          </span>
          <span className="font-semibold text-ink">{point.remainingGb.toFixed(2)} GB</span>
        </div>
        <div className="border-t border-line/70 pt-1 text-end text-[11px] font-semibold text-ocean-strong">
          {point.usedPercent}% / {point.limitGb.toFixed(1)} GB
        </div>
      </div>
    </div>
  );
}

interface PlanSlice {
  name: string;
  value: number;
  color: string;
}

interface PlanDonutTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload?: PlanSlice;
  }>;
}

function PlanDonutTooltip({ active, payload }: PlanDonutTooltipProps) {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-xl border border-line bg-white px-3 py-2 shadow-panel">
      <div className="flex items-center gap-2 text-xs">
        <span
          className="h-2.5 w-2.5 rounded-full shrink-0"
          style={{ backgroundColor: item.color }}
          aria-hidden="true"
        />
        <span className="font-semibold text-ink">{item.name}:</span>
        <span className="font-bold text-ink">{item.value}</span>
      </div>
    </div>
  );
}

interface DataLimitTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload?: QuotaBarPoint;
  }>;
  consumedLabel: string;
  remainingLabel: string;
  limitLabel: string;
}

function DataLimitBarTooltip({
  active,
  payload,
  consumedLabel,
  remainingLabel,
  limitLabel,
}: DataLimitTooltipProps) {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) return null;
  const point = payload[0].payload;
  const statusColor =
    point.usedPercent >= 90
      ? 'text-danger-dark'
      : point.usedPercent >= 75
        ? 'text-warning-dark'
        : 'text-success-dark';

  return (
    <div className="rounded-xl border border-line bg-white px-3.5 py-2.5 shadow-panel">
      <div className="flex items-center justify-between gap-4">
        <p className="font-mono text-xs font-bold text-ink">{point.vehicleNo}</p>
        <span className={`text-xs font-bold ${statusColor}`}>{point.usedPercent}%</span>
      </div>
      <div className="mt-1.5 space-y-1 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="text-ink-muted">{consumedLabel}</span>
          <span className="font-semibold text-ink">{point.consumedGb.toFixed(2)} GB</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-ink-muted">{limitLabel}</span>
          <span className="font-semibold text-ink">{point.limitGb.toFixed(1)} GB</span>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-line/70 pt-1">
          <span className="text-ink-muted">{remainingLabel}</span>
          <span className="font-semibold text-success-dark">{point.remainingGb.toFixed(2)} GB</span>
        </div>
      </div>
    </div>
  );
}

function formatExpiryDate(isoDate: string): string {
  try {
    const parsed = parseISO(isoDate);
    if (!isValid(parsed)) return isoDate;
    return format(parsed, 'dd MMM yyyy');
  } catch {
    return isoDate;
  }
}

const EXPORT_COLUMNS: ExportColumn<MobileUsageRow>[] = [
  { key: 'id', header: 'Record ID' },
  { key: 'vehicleNo', header: 'Vehicle No.' },
  { key: 'fleetGroup', header: 'Fleet Group' },
  { key: 'deviceName', header: 'Device Model' },
  {
    key: 'deviceType',
    header: 'Device Type',
    format: (val) => (val === 'gps_modem' ? 'GPS Modem' : 'Driver Phone'),
  },
  { key: 'deviceImei', header: 'Device IMEI' },
  { key: 'simNumber', header: 'SIM Card Number' },
  { key: 'carrier', header: 'Carrier' },
  { key: 'planName', header: 'Plan Name' },
  {
    key: 'dataUsedGb',
    header: 'Consumed (GB)',
    format: (val) => Number(val).toFixed(2),
  },
  {
    key: 'dataRemainingGb',
    header: 'Remaining (GB)',
    format: (val) => Number(val).toFixed(2),
  },
  {
    key: 'dataLimitGb',
    header: 'Data Limit (GB)',
    format: (val) => Number(val).toFixed(2),
  },
  { key: 'planExpiryDate', header: 'Plan Expiration Date' },
  { key: 'planStatus', header: 'Plan Status' },
  { key: 'modemStatus', header: 'Modem Connectivity' },
  { key: 'signalStrengthPercent', header: 'Signal (%)' },
];

function getUsagePeriodFactor(start: string, end: string): number {
  if (!start || !end) return 1;
  const s = parseISO(start);
  const e = parseISO(end);
  if (!isValid(s) || !isValid(e) || e <= s) return 1;
  const days = Math.max(0.25, differenceInMinutes(e, s) / (60 * 24));
  // Keep partial-period usage realistic while capping at full monthly cycle (30 days)
  return Math.max(0.35, Math.min(1, 0.35 + (days / 30) * 0.65));
}

export function MobileUsageReportView() {
  const { lang, t } = useTranslation();
  const [startDateTime, setStartDateTime] = useState<string>('');
  const [endDateTime, setEndDateTime] = useState<string>('');
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [selectedPlanStatus, setSelectedPlanStatus] = useState('all');
  const [selectedModemStatus, setSelectedModemStatus] = useState('all');
  const [selectedDeviceType, setSelectedDeviceType] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const { start, end } = getDefaultTodayPeriod();
    setStartDateTime(start);
    setEndDateTime(end);
  }, []);

  const { data, loading, error, refetch } = useSimulatedFetch(
    () => api.getMobileUsageReport(),
    [startDateTime, endDateTime]
  );

  const periodDisplayLabel = useMemo(
    () => formatDateTimePeriod(startDateTime, endDateTime),
    [startDateTime, endDateTime]
  );

  const periodUsageFactor = useMemo(
    () => getUsagePeriodFactor(startDateTime, endDateTime),
    [startDateTime, endDateTime]
  );

  const groupOptions = useMemo(
    () => [
      { value: 'all', label: t.common.allGroups },
      { value: 'Heavy Vehicles', label: translateFleetGroup('Heavy Vehicles', lang) },
      { value: 'Light Vehicles', label: translateFleetGroup('Light Vehicles', lang) },
      { value: 'Group A', label: translateFleetGroup('Group A', lang) },
      { value: 'Group B', label: translateFleetGroup('Group B', lang) },
    ],
    [lang, t]
  );

  const planStatusOptions = useMemo(
    () => [
      { value: 'all', label: t.mobileUsage.allPlanStatuses },
      { value: 'active', label: t.mobileUsage.activeLabel },
      { value: 'expiring_soon', label: t.mobileUsage.expiringLabel },
      { value: 'expired', label: t.mobileUsage.expiredLabel },
    ],
    [t]
  );

  const modemStatusOptions = useMemo(
    () => [
      { value: 'all', label: t.mobileUsage.allConnectivity },
      { value: 'online', label: t.mobileUsage.onlineLabel },
      { value: 'offline', label: t.mobileUsage.offlineLabel },
    ],
    [t]
  );

  const deviceTypeOptions = useMemo(
    () => [
      { value: 'all', label: t.mobileUsage.allDeviceTypes },
      { value: 'gps_modem', label: t.mobileUsage.gpsModem },
      { value: 'driver_phone', label: t.mobileUsage.driverPhone },
    ],
    [t]
  );

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (data ?? [])
      .filter((row) => {
        if (selectedGroup !== 'all' && row.fleetGroup !== selectedGroup) return false;
        if (selectedPlanStatus !== 'all' && row.planStatus !== selectedPlanStatus) return false;
        if (selectedModemStatus !== 'all' && row.modemStatus !== selectedModemStatus) return false;
        if (selectedDeviceType !== 'all' && row.deviceType !== selectedDeviceType) return false;
        if (q) {
          const matches =
            row.vehicleNo.toLowerCase().includes(q) ||
            row.simNumber.toLowerCase().includes(q) ||
            row.deviceName.toLowerCase().includes(q) ||
            row.deviceImei.toLowerCase().includes(q) ||
            row.carrier.toLowerCase().includes(q) ||
            row.planName.toLowerCase().includes(q) ||
            row.fleetGroup.toLowerCase().includes(q) ||
            translateFleetGroup(row.fleetGroup, lang).toLowerCase().includes(q);
          if (!matches) return false;
        }
        return true;
      })
      .map((row) => {
        const scaledUsed = Number(
          Math.min(row.dataLimitGb, row.dataUsedGb * periodUsageFactor).toFixed(2)
        );
        const scaledRemaining = Number(Math.max(0, row.dataLimitGb - scaledUsed).toFixed(2));
        return {
          ...row,
          dataUsedGb: scaledUsed,
          dataRemainingGb: scaledRemaining,
        };
      });
  }, [
    data,
    selectedGroup,
    selectedPlanStatus,
    selectedModemStatus,
    selectedDeviceType,
    searchQuery,
    lang,
    periodUsageFactor,
  ]);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    startDateTime,
    endDateTime,
    selectedGroup,
    selectedPlanStatus,
    selectedModemStatus,
    selectedDeviceType,
    searchQuery,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const paginatedRows = useMemo(() => {
    const startIdx = (currentPage - 1) * PAGE_SIZE;
    return filteredRows.slice(startIdx, startIdx + PAGE_SIZE);
  }, [filteredRows, currentPage]);

  // Summary KPIs
  const kpis = useMemo(() => {
    const totalSims = filteredRows.length;
    const carrierCount = new Set(filteredRows.map((r) => r.carrier)).size;
    const gpsModems = filteredRows.filter((r) => r.deviceType === 'gps_modem').length;
    const driverPhones = filteredRows.filter((r) => r.deviceType === 'driver_phone').length;
    const activePlans = filteredRows.filter((r) => r.planStatus === 'active').length;
    const expiringPlans = filteredRows.filter((r) => r.planStatus === 'expiring_soon').length;
    const expiredPlans = filteredRows.filter((r) => r.planStatus === 'expired').length;
    const onlineModems = filteredRows.filter((r) => r.modemStatus === 'online').length;
    const offlineModems = filteredRows.filter((r) => r.modemStatus === 'offline').length;
    const onlineRatio = totalSims > 0 ? Math.round((onlineModems / totalSims) * 100) : 0;
    const totalDataLimitGb = filteredRows.reduce((sum, r) => sum + r.dataLimitGb, 0);
    const totalDataUsedGb = filteredRows.reduce((sum, r) => sum + r.dataUsedGb, 0);
    const totalDataRemainingGb = filteredRows.reduce((sum, r) => sum + r.dataRemainingGb, 0);
    const dataUtilizationPercent =
      totalDataLimitGb > 0 ? Math.round((totalDataUsedGb / totalDataLimitGb) * 100) : 0;
    const nearLimitCount = filteredRows.filter(
      (r) => r.dataLimitGb > 0 && (r.dataUsedGb / r.dataLimitGb) * 100 >= 85
    ).length;

    return {
      totalSims,
      carrierCount,
      connectedDevices: totalSims,
      gpsModems,
      driverPhones,
      activePlans,
      expiringPlans,
      expiredPlans,
      onlineModems,
      offlineModems,
      onlineRatio,
      totalDataLimitGb,
      totalDataUsedGb,
      totalDataRemainingGb,
      dataUtilizationPercent,
      nearLimitCount,
    };
  }, [filteredRows]);

  // All filtered vehicles sorted by Data Limit utilization (%) for Data Limit Figure
  const dataLimitChartData = useMemo<QuotaBarPoint[]>(() => {
    return [...filteredRows]
      .map((row) => ({
        vehicleNo: row.vehicleNo,
        consumedGb: row.dataUsedGb,
        remainingGb: row.dataRemainingGb,
        limitGb: row.dataLimitGb,
        usedPercent:
          row.dataLimitGb > 0 ? Math.round((row.dataUsedGb / row.dataLimitGb) * 100) : 0,
      }))
      .sort((a, b) => b.usedPercent - a.usedPercent);
  }, [filteredRows]);

  // Chart 1: Top 10 vehicles by quota utilization (%) showing Consumed vs Remaining GB
  const quotaChartData = useMemo<QuotaBarPoint[]>(
    () => dataLimitChartData.slice(0, 10),
    [dataLimitChartData]
  );

  // Chart 2: Plan health donut slices
  const planSlices = useMemo<PlanSlice[]>(
    () => [
      { name: t.mobileUsage.activeLabel, value: kpis.activePlans, color: '#7FC4A5' },
      { name: t.mobileUsage.expiringLabel, value: kpis.expiringPlans, color: '#C98A1B' },
      { name: t.mobileUsage.expiredLabel, value: kpis.expiredPlans, color: '#C2413A' },
    ],
    [kpis.activePlans, kpis.expiringPlans, kpis.expiredPlans, t]
  );

  const exportStamp = startDateTime ? startDateTime.replace(':', '-') : 'period';
  const { exportCSV, exportJSON, exporting, exportedFormat } = useExport(
    filteredRows,
    `mobile-usage-report-${exportStamp}.csv`,
    EXPORT_COLUMNS
  );

  const handleResetFilters = () => {
    setSelectedGroup('all');
    setSelectedPlanStatus('all');
    setSelectedModemStatus('all');
    setSelectedDeviceType('all');
    setSearchQuery('');
  };

  const hasActiveFilters =
    selectedGroup !== 'all' ||
    selectedPlanStatus !== 'all' ||
    selectedModemStatus !== 'all' ||
    selectedDeviceType !== 'all' ||
    searchQuery.trim() !== '';

  const columns = useMemo<DataTableColumn<MobileUsageRow>[]>(
    () => [
      {
        key: 'vehicleNo',
        header: t.mobileUsage.cols.vehicleDevice,
        sortable: true,
        render: (val, row) => (
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-xs font-bold text-ink">{String(val)}</span>
              <Badge
                variant={row.deviceType === 'gps_modem' ? 'info' : 'neutral'}
                size="sm"
                icon={
                  row.deviceType === 'gps_modem' ? (
                    <Cpu className="h-3 w-3" />
                  ) : (
                    <Smartphone className="h-3 w-3" />
                  )
                }
              >
                {row.deviceType === 'gps_modem'
                  ? t.mobileUsage.gpsModem
                  : t.mobileUsage.driverPhone}
              </Badge>
            </div>
            <p className="mt-1 text-[11px] text-ink-muted">
              {row.deviceName} &middot; {translateFleetGroup(row.fleetGroup, lang)}
            </p>
          </div>
        ),
      },
      {
        key: 'simNumber',
        header: t.mobileUsage.cols.simNumber,
        sortable: true,
        render: (val, row) => (
          <div>
            <span className="font-mono text-xs font-semibold text-ink">{String(val)}</span>
            <p className="mt-0.5 text-[11px] text-ink-muted">
              {row.carrier} &middot; {row.planName}
            </p>
          </div>
        ),
      },
      {
        key: 'dataUsedGb',
        header: t.mobileUsage.cols.dataQuota,
        sortable: true,
        width: '260px',
        render: (_val, row) => {
          const pct =
            row.dataLimitGb > 0 ? Math.round((row.dataUsedGb / row.dataLimitGb) * 100) : 0;
          const barColor =
            pct >= 90 ? 'danger' : pct >= 75 ? 'warning' : 'primary';

          return (
            <div className="min-w-[210px] space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-ink">
                  {row.dataUsedGb.toFixed(2)} GB {t.mobileUsage.used}
                </span>
                <span
                  className={
                    pct >= 90
                      ? 'font-bold text-danger-dark'
                      : pct >= 75
                        ? 'font-semibold text-warning-dark'
                        : 'font-medium text-ink-muted'
                  }
                >
                  {pct}%
                </span>
              </div>
              <ProgressBar
                value={row.dataUsedGb}
                max={row.dataLimitGb}
                color={barColor}
                size="sm"
                aria-label={`${row.vehicleNo} data usage ${pct}%`}
              />
              <p className="text-[11px] text-ink-muted">
                <span className="font-semibold text-success-dark">
                  {row.dataRemainingGb.toFixed(2)} GB {t.mobileUsage.remaining}
                </span>{' '}
                ({t.mobileUsage.ofQuota} {row.dataLimitGb.toFixed(1)} GB)
              </p>
            </div>
          );
        },
      },
      {
        key: 'planExpiryDate',
        header: t.mobileUsage.cols.planExpiry,
        sortable: true,
        render: (val, row) => (
          <div className="space-y-1">
            <span className="block text-xs font-semibold text-ink">
              {formatExpiryDate(String(val))}
            </span>
            {row.planStatus === 'expired' ? (
              <Badge variant="danger" size="sm" dot pulse>
                {t.mobileUsage.expiredLabel}
              </Badge>
            ) : row.planStatus === 'expiring_soon' ? (
              <Badge variant="warning" size="sm" dot>
                {t.mobileUsage.expiringLabel}
              </Badge>
            ) : (
              <Badge variant="success" size="sm" dot>
                {t.mobileUsage.activeLabel}
              </Badge>
            )}
          </div>
        ),
      },
      {
        key: 'modemStatus',
        header: t.mobileUsage.cols.modemStatus,
        sortable: true,
        render: (val, row) => (
          <div className="space-y-1">
            {val === 'online' ? (
              <Badge variant="success" size="sm" dot pulse icon={<Wifi className="h-3 w-3" />}>
                {t.mobileUsage.onlineLabel}
              </Badge>
            ) : (
              <Badge variant="danger" size="sm" dot icon={<WifiOff className="h-3 w-3" />}>
                {t.mobileUsage.offlineLabel}
              </Badge>
            )}
            <p className="text-[11px] text-ink-muted">
              {t.mobileUsage.signal}: {row.signalStrengthPercent}%
            </p>
          </div>
        ),
      },
    ],
    [lang, t]
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-xl font-bold text-ink">{t.mobileUsage.title}</h2>
          <Badge variant="info" size="md" icon={<CalendarClock className="h-3.5 w-3.5" />}>
            {periodDisplayLabel}
          </Badge>
        </div>
        <p className="mt-1 text-sm text-ink-muted">{t.mobileUsage.subtitle}</p>
      </div>

      {loading ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Skeleton key={idx} variant="card" />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <Skeleton variant="chart" className="xl:col-span-2" />
            <Skeleton variant="chart" />
          </div>
          <Card noPadding>
            <Skeleton variant="table-row" count={8} />
          </Card>
        </>
      ) : error ? (
        <ErrorState
          compact
          title={t.mobileUsage.loadError}
          message={error}
          onRetry={refetch}
        />
      ) : (
        <>
          {/* 1. SUMMARY KPI CARDS */}
          <section
            aria-label="Mobile usage summary KPIs"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
          >
            {/* Card 1: Total SIM Cards Count */}
            <div className="rounded-card border border-line/80 bg-white p-5 shadow-card transition-shadow hover:shadow-card-hover">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  {t.mobileUsage.totalSimsCard}
                </p>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-ocean-strong">
                  <Signal className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-ink">
                {formatNumber(kpis.totalSims, 0)}{' '}
                <span className="text-sm font-semibold text-ink-muted">SIMs</span>
              </p>
              <p className="mt-2 text-xs text-ink-muted">
                {t.mobileUsage.totalSimsSub} ({kpis.carrierCount})
              </p>
            </div>

            {/* Card 2: Total Connected Devices / Phones Count */}
            <div className="rounded-card border border-line/80 bg-white p-5 shadow-card transition-shadow hover:shadow-card-hover">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  {t.mobileUsage.connectedDevicesCard}
                </p>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ECEFFA] text-royal">
                  <Smartphone className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-ink">
                {formatNumber(kpis.connectedDevices, 0)}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                <span>
                  <strong className="text-ink">{kpis.gpsModems}</strong> {t.mobileUsage.gpsModemsLabel}
                </span>
                <span aria-hidden="true">&middot;</span>
                <span>
                  <strong className="text-ink">{kpis.driverPhones}</strong>{' '}
                  {t.mobileUsage.driverPhonesLabel}
                </span>
              </div>
            </div>

            {/* Card 3: Active vs. Expiring Plans */}
            <div className="rounded-card border border-line/80 bg-white p-5 shadow-card transition-shadow hover:shadow-card-hover">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  {t.mobileUsage.plansStatusCard}
                </p>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-warning-light text-warning-dark">
                  <CalendarClock className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl font-bold tracking-tight text-success-dark">
                  {kpis.activePlans}
                </span>
                <span className="text-xs font-medium text-ink-muted">
                  {t.mobileUsage.activeLabel}
                </span>
                <span className="text-sm text-line">/</span>
                <span className="text-2xl font-bold tracking-tight text-warning-dark">
                  {kpis.expiringPlans + kpis.expiredPlans}
                </span>
                <span className="text-xs font-medium text-ink-muted">
                  {t.mobileUsage.expiringLabel}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <Badge variant="warning" size="sm">
                  {kpis.expiringPlans} {t.mobileUsage.expiringLabel}
                </Badge>
                <Badge variant="danger" size="sm">
                  {kpis.expiredPlans} {t.mobileUsage.expiredLabel}
                </Badge>
              </div>
            </div>

            {/* Card 4: Online vs. Offline Modem / Module Status */}
            <div className="rounded-card border border-line/80 bg-white p-5 shadow-card transition-shadow hover:shadow-card-hover">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  {t.mobileUsage.modemStatusCard}
                </p>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-success-light text-success-dark">
                  <Radio className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-2xl font-bold tracking-tight text-success-dark">
                  {kpis.onlineModems}
                </span>
                <span className="text-xs font-medium text-ink-muted">
                  {t.mobileUsage.onlineLabel}
                </span>
                <span className="text-sm text-line">/</span>
                <span className="text-2xl font-bold tracking-tight text-danger-dark">
                  {kpis.offlineModems}
                </span>
                <span className="text-xs font-medium text-ink-muted">
                  {t.mobileUsage.offlineLabel}
                </span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <Badge variant="success" size="sm" dot pulse>
                  {kpis.onlineRatio}% {t.mobileUsage.onlineLabel}
                </Badge>
                {kpis.offlineModems > 0 ? (
                  <Badge variant="danger" size="sm" dot>
                    {kpis.offlineModems} {t.mobileUsage.offlineLabel}
                  </Badge>
                ) : null}
              </div>
            </div>

            {/* Card 5: Data Limit */}
            <div className="rounded-card border border-line/80 bg-white p-5 shadow-card transition-shadow hover:shadow-card-hover">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  {t.mobileUsage.dataLimitCard}
                </p>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E6F4F5] text-turquoise-deep">
                  <Database className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-ink">
                {kpis.totalDataLimitGb.toFixed(1)}{' '}
                <span className="text-sm font-semibold text-ink-muted">GB</span>
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
                <span>
                  <strong className="text-ink">{kpis.totalDataUsedGb.toFixed(1)} GB</strong>{' '}
                  {t.mobileUsage.used} ({kpis.dataUtilizationPercent}%)
                </span>
                <Badge
                  variant={kpis.nearLimitCount > 0 ? 'danger' : 'success'}
                  size="sm"
                  dot
                  pulse={kpis.nearLimitCount > 0}
                >
                  {kpis.nearLimitCount > 0
                    ? `${kpis.nearLimitCount} ${t.mobileUsage.nearLimitLabel}`
                    : t.mobileUsage.withinLimitLabel}
                </Badge>
              </div>
            </div>
          </section>

          {/* Filter & Export Bar */}
          <section
            aria-label="Mobile usage report filters and export"
            className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line/80 bg-white p-4 shadow-card"
          >
            <div className="flex flex-wrap items-center gap-3">
              <DateTimePeriodPicker
                startDateTime={startDateTime}
                endDateTime={endDateTime}
                onChange={(start, end) => {
                  setStartDateTime(start);
                  setEndDateTime(end);
                }}
                ariaLabel="Select Mobile Usage Report date and time period"
              />

              <Select
                aria-label="Filter by fleet group"
                value={selectedGroup}
                onChange={(e) => setSelectedGroup(e.target.value)}
                options={groupOptions}
                wrapperClassName="w-full sm:w-44"
              />

              <Select
                aria-label="Filter by plan status"
                value={selectedPlanStatus}
                onChange={(e) => setSelectedPlanStatus(e.target.value)}
                options={planStatusOptions}
                wrapperClassName="w-full sm:w-44"
              />

              <Select
                aria-label="Filter by modem connectivity"
                value={selectedModemStatus}
                onChange={(e) => setSelectedModemStatus(e.target.value)}
                options={modemStatusOptions}
                wrapperClassName="w-full sm:w-44"
              />

              <Select
                aria-label="Filter by device type"
                value={selectedDeviceType}
                onChange={(e) => setSelectedDeviceType(e.target.value)}
                options={deviceTypeOptions}
                wrapperClassName="w-full sm:w-44"
              />

              <Input
                aria-label="Search SIM cards and devices"
                placeholder={t.mobileUsage.searchPlaceholder}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftIcon={<Search className="h-4 w-4" />}
                wrapperClassName="w-full sm:w-56"
              />

              {hasActiveFilters ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleResetFilters}
                  leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                >
                  {t.common.reset}
                </Button>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="md"
                disabled={filteredRows.length === 0 || exporting}
                onClick={exportJSON}
                leftIcon={
                  exportedFormat === 'json' ? (
                    <Check className="h-4 w-4 text-success-dark" />
                  ) : (
                    <FileJson className="h-4 w-4" />
                  )
                }
              >
                {exportedFormat === 'json' ? t.common.jsonSaved : 'JSON'}
              </Button>

              <Button
                variant="primary"
                size="md"
                loading={exporting}
                disabled={filteredRows.length === 0}
                onClick={exportCSV}
                leftIcon={
                  exportedFormat === 'csv' ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )
                }
              >
                {exportedFormat === 'csv' ? t.common.exportedCsv : t.common.exportReport}
              </Button>
            </div>
          </section>

          {/* 2. FIGURES SECTION (Quota Usage BarChart + Plan & Modem Health Donut) */}
          <section
            aria-label="Mobile usage charts and figures"
            className="grid grid-cols-1 gap-6 xl:grid-cols-3"
          >
            {/* Figure 1: Consumed vs Remaining GB per Vehicle */}
            <Card
              title={t.mobileUsage.quotaChartTitle}
              subtitle={t.mobileUsage.quotaChartSubtitle}
              className="xl:col-span-2"
            >
              <div
                dir="ltr"
                role="img"
                aria-label={t.mobileUsage.quotaChartTitle}
                className="h-[300px] w-full"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={quotaChartData}
                    margin={{ top: 10, right: 12, left: 0, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#DDE3EA" vertical={false} />
                    <XAxis
                      dataKey="vehicleNo"
                      tick={{ fontSize: 10, fill: '#4A5872' }}
                      tickLine={false}
                      axisLine={{ stroke: '#DDE3EA' }}
                      interval={0}
                      angle={-18}
                      textAnchor="end"
                      height={48}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#4A5872' }}
                      tickLine={false}
                      axisLine={false}
                      width={46}
                      tickFormatter={(val: number) => `${val} GB`}
                    />
                    <Tooltip
                      content={
                        <QuotaBarTooltip
                          consumedLabel={t.mobileUsage.consumedGbSeries}
                          remainingLabel={t.mobileUsage.remainingGbSeries}
                        />
                      }
                      cursor={{ fill: '#EEF2F6', opacity: 0.6 }}
                    />
                    <Legend
                      wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }}
                      iconType="circle"
                      iconSize={8}
                    />
                    <Bar
                      dataKey="consumedGb"
                      name={t.mobileUsage.consumedGbSeries}
                      stackId="quota"
                      fill="#2A7EBD"
                      maxBarSize={28}
                    />
                    <Bar
                      dataKey="remainingGb"
                      name={t.mobileUsage.remainingGbSeries}
                      stackId="quota"
                      fill="#7FC4A5"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={28}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* Figure 2: Plan Health Donut + Modem Connectivity Ratio */}
            <Card
              title={t.mobileUsage.healthChartTitle}
              subtitle={t.mobileUsage.healthChartSubtitle}
            >
              <div
                role="img"
                aria-label={t.mobileUsage.healthChartTitle}
                className="flex flex-col gap-4"
              >
                <div dir="ltr" className="relative h-[185px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={planSlices}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius="62%"
                        outerRadius="86%"
                        paddingAngle={3}
                        stroke="none"
                      >
                        {planSlices.map((slice) => (
                          <Cell key={slice.name} fill={slice.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<PlanDonutTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>

                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center"
                  >
                    <span className="text-xl font-bold leading-tight text-ink">
                      {kpis.totalSims}
                    </span>
                    <span className="mt-0.5 text-[11px] font-medium text-ink-muted">SIMs</span>
                  </div>
                </div>

                <ul className="space-y-1.5 border-t border-line/70 pt-3">
                  {planSlices.map((slice) => (
                    <li
                      key={slice.name}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="flex items-center gap-2 font-medium text-ink">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: slice.color }}
                          aria-hidden="true"
                        />
                        {slice.name}
                      </span>
                      <span className="font-bold text-ink">{slice.value}</span>
                    </li>
                  ))}
                </ul>

                <div className="rounded-xl bg-offwhite p-3">
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-medium text-ink-muted">
                      {t.mobileUsage.modemConnectivityRatio}
                    </span>
                    <span className="font-bold text-success-dark">{kpis.onlineRatio}%</span>
                  </div>
                  <ProgressBar
                    value={kpis.onlineModems}
                    max={Math.max(1, kpis.totalSims)}
                    color="success"
                    size="sm"
                    aria-label={`${t.mobileUsage.modemConnectivityRatio}: ${kpis.onlineRatio}%`}
                  />
                </div>
              </div>
            </Card>

            {/* Figure 3: Data Limit Utilization (%) by Vehicle */}
            <Card
              title={t.mobileUsage.dataLimitChartTitle}
              subtitle={t.mobileUsage.dataLimitChartSubtitle}
              className="xl:col-span-3"
            >
              <div
                dir="ltr"
                role="img"
                aria-label={t.mobileUsage.dataLimitChartTitle}
                className="h-[290px] w-full"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={dataLimitChartData}
                    margin={{ top: 14, right: 16, left: 0, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#DDE3EA" vertical={false} />
                    <XAxis
                      dataKey="vehicleNo"
                      tick={{ fontSize: 10, fill: '#4A5872' }}
                      tickLine={false}
                      axisLine={{ stroke: '#DDE3EA' }}
                      interval={0}
                      angle={-20}
                      textAnchor="end"
                      height={50}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fontSize: 11, fill: '#4A5872' }}
                      tickLine={false}
                      axisLine={false}
                      width={44}
                      tickFormatter={(val: number) => `${val}%`}
                    />
                    <Tooltip
                      content={
                        <DataLimitBarTooltip
                          consumedLabel={t.mobileUsage.consumedGbSeries}
                          remainingLabel={t.mobileUsage.remainingGbSeries}
                          limitLabel={t.mobileUsage.dataLimitCard}
                        />
                      }
                      cursor={{ fill: '#EEF2F6', opacity: 0.6 }}
                    />
                    <ReferenceLine
                      y={85}
                      stroke="#C2413A"
                      strokeDasharray="5 4"
                      strokeWidth={1.75}
                      label={{
                        value: t.mobileUsage.limitThresholdLabel,
                        position: 'insideTopRight',
                        fill: '#C2413A',
                        fontSize: 11,
                        fontWeight: 600,
                      }}
                    />
                    <Bar
                      dataKey="usedPercent"
                      name={t.mobileUsage.dataLimitSeries}
                      radius={[6, 6, 0, 0]}
                      maxBarSize={28}
                    >
                      {dataLimitChartData.map((entry) => (
                        <Cell
                          key={entry.vehicleNo}
                          fill={
                            entry.usedPercent >= 90
                              ? '#C2413A'
                              : entry.usedPercent >= 75
                                ? '#C98A1B'
                                : '#2A7EBD'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </section>

          {/* 3. USAGE & DEVICE DETAILS TABLE */}
          <Card
            title={t.mobileUsage.tableTitle}
            subtitle={t.mobileUsage.tableSubtitle}
            noPadding
          >
            <DataTable
              columns={columns}
              data={paginatedRows}
              rowKey={(row) => row.id}
              rowClassName={(row) =>
                row.planStatus === 'expired' || row.modemStatus === 'offline'
                  ? 'bg-danger-light/25 hover:bg-danger-light/40'
                  : ''
              }
              caption={t.mobileUsage.tableTitle}
              emptyMessage={t.mobileUsage.emptyMessage}
            />

            {filteredRows.length > 0 ? (
              <Card.Footer className="bg-offwhite/60">
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalItems={filteredRows.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={setCurrentPage}
                  className="w-full"
                />
              </Card.Footer>
            ) : null}
          </Card>
        </>
      )}
    </div>
  );
}

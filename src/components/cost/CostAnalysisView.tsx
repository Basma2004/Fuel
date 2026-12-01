'use client';

import React, { useEffect, useId, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Check,
  Download,
  Gauge,
  PiggyBank,
  RotateCcw,
  Scale,
  Search,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  Bar,
  BarChart as RechartsBarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartCard } from '@/components/charts';
import {
  Badge,
  Button,
  Card,
  DataTable,
  ErrorState,
  Input,
  Pagination,
  Select,
  Skeleton,
  Tooltip,
  type DataTableColumn,
} from '@/components/ui';
import { useExport, type ExportColumn } from '@/hooks/useExport';
import { useSimulatedFetch } from '@/hooks/useSimulatedFetch';
import { cn, formatEgp, formatNumber, formatPercent } from '@/lib/utils';
import { api } from '@/services/api';
import type { VehicleCostEfficiencyRow } from '@/types';

const PAGE_SIZE = 10;

const PERIOD_OPTIONS = [
  { value: 'full_year', label: 'Full Year 2025' },
  { value: 'h1', label: 'H1 2025 (Jan – Jun)' },
  { value: 'h2', label: 'H2 2025 (Jul – Dec)' },
  { value: 'q2', label: 'Q2 2025 (Apr – Jun)' },
  { value: 'may', label: 'May 2025' },
];

const VEHICLE_GROUP_OPTIONS = [
  { value: 'all', label: 'All Vehicle Groups' },
  { value: 'Heavy Vehicles', label: 'Heavy Vehicles' },
  { value: 'Light Vehicles', label: 'Light Vehicles' },
  { value: 'Group A', label: 'Group A' },
  { value: 'Group B', label: 'Group B' },
];

const GROUP_COLORS: Record<string, string> = {
  'Heavy Vehicles': '#14213D',
  'Group A': '#2A7EBD',
  'Group B': '#48B0B8',
  'Light Vehicles': '#7FC4A5',
};

const BREAKDOWN_TABS = [
  { key: 'group', label: 'By Group' },
  { key: 'vehicle', label: 'By Vehicle' },
];

const SPEND_DISTANCE_TABS = [
  { key: 'monthly', label: 'Monthly' },
  { key: 'vehicle', label: 'By Vehicle' },
];

function getPeriodMonthRange(period: string): { start: number; end: number; scale: number } {
  switch (period) {
    case 'h1':
      return { start: 1, end: 6, scale: 0.5 };
    case 'h2':
      return { start: 7, end: 12, scale: 0.5 };
    case 'q2':
      return { start: 4, end: 6, scale: 0.25 };
    case 'may':
      return { start: 5, end: 5, scale: 1 / 12 };
    default:
      return { start: 1, end: 12, scale: 1 };
  }
}

function formatCompactEgpTick(value: number): string {
  if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
  if (value >= 1000) return `${Math.round(value / 1000)}k`;
  return String(Math.round(value));
}

function formatCompactKmTick(value: number): string {
  if (value >= 1000) return `${Math.round(value / 1000)}k km`;
  return `${Math.round(value)} km`;
}

interface TrendTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{
    dataKey?: string;
    value?: number;
    color?: string;
    name?: string;
  }>;
}

function MonthlyCostTrendTooltip({ active, label, payload }: TrendTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const actualEntry = payload.find((p) => p.dataKey === 'actualSpendEgp');
  const plannedEntry = payload.find((p) => p.dataKey === 'plannedBudgetEgp');
  const actual = Number(actualEntry?.value ?? 0);
  const planned = Number(plannedEntry?.value ?? 0);
  const variance = actual - planned;
  const variancePct = planned > 0 ? (variance / planned) * 100 : 0;

  return (
    <div className="rounded-xl border border-line bg-white px-3.5 py-2.5 shadow-panel">
      <p className="text-xs font-semibold text-ink">{label} 2025</p>
      <div className="mt-1.5 space-y-1">
        <div className="flex items-center justify-between gap-4 text-xs">
          <span className="flex items-center gap-1.5 text-ink-muted">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-ocean" aria-hidden="true" />
            Actual Spend
          </span>
          <span className="font-semibold text-ink">{formatEgp(actual)}</span>
        </div>
        <div className="flex items-center justify-between gap-4 text-xs">
          <span className="flex items-center gap-1.5 text-ink-muted">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-warn" aria-hidden="true" />
            Planned Budget
          </span>
          <span className="font-semibold text-ink">{formatEgp(planned)}</span>
        </div>
        <div className="mt-1 flex items-center justify-between gap-4 border-t border-line/70 pt-1 text-xs">
          <span className="text-ink-muted">Variance</span>
          <span
            className={cn(
              'font-semibold',
              variance > 0 ? 'text-danger-dark' : 'text-success-dark'
            )}
          >
            {variance > 0 ? '+' : ''}
            {formatEgp(variance)} ({formatPercent(variancePct)})
          </span>
        </div>
      </div>
    </div>
  );
}

interface SpendDistanceTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{
    dataKey?: string;
    value?: number;
    color?: string;
    name?: string;
  }>;
}

function SpendDistanceTooltip({ active, label, payload }: SpendDistanceTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const spend = Number(payload.find((p) => p.dataKey === 'spendEgp')?.value ?? 0);
  const distance = Number(payload.find((p) => p.dataKey === 'distanceKm')?.value ?? 0);
  const costPerKm = distance > 0 ? spend / distance : 0;

  return (
    <div className="rounded-xl border border-line bg-white px-3.5 py-2.5 shadow-panel">
      <p className="text-xs font-semibold text-ink">{label}</p>
      <div className="mt-1.5 space-y-1">
        <div className="flex items-center justify-between gap-4 text-xs">
          <span className="flex items-center gap-1.5 text-ink-muted">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-ocean" aria-hidden="true" />
            Fuel Spend
          </span>
          <span className="font-semibold text-ink">{formatEgp(spend)}</span>
        </div>
        <div className="flex items-center justify-between gap-4 text-xs">
          <span className="flex items-center gap-1.5 text-ink-muted">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-turquoise-deep" aria-hidden="true" />
            Distance Traveled
          </span>
          <span className="font-semibold text-ink">{formatNumber(distance, 0)} km</span>
        </div>
        <div className="mt-1 flex items-center justify-between gap-4 border-t border-line/70 pt-1 text-xs">
          <span className="text-ink-muted">Cost / km</span>
          <span className="font-semibold text-ocean-strong">
            EGP {costPerKm.toFixed(2)}/km
          </span>
        </div>
      </div>
    </div>
  );
}

interface BreakdownPieItem {
  name: string;
  costEgp: number;
  percentage: number;
  color: string;
  vehicleCount: number;
}

interface BreakdownTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload?: BreakdownPieItem;
  }>;
}

function BreakdownPieTooltip({ active, payload }: BreakdownTooltipProps) {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-xl border border-line bg-white px-3.5 py-2.5 shadow-panel">
      <div className="flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: item.color }}
          aria-hidden="true"
        />
        <span className="text-xs font-semibold text-ink">{item.name}</span>
      </div>
      <p className="mt-1 text-sm font-bold text-ink">
        {formatEgp(item.costEgp)}{' '}
        <span className="text-xs font-medium text-ink-muted">({item.percentage.toFixed(1)}%)</span>
      </p>
      <p className="mt-0.5 text-[11px] text-ink-muted">{item.vehicleCount} vehicles</p>
    </div>
  );
}

interface VehicleBarTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{
    value?: number;
    payload?: { fleetGroup?: string; costPerKmEgp?: number };
  }>;
}

function VehicleBarTooltip({ active, label, payload }: VehicleBarTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const val = Number(payload[0].value ?? 0);
  const meta = payload[0].payload;
  return (
    <div className="rounded-xl border border-line bg-white px-3.5 py-2.5 shadow-panel">
      <p className="font-mono text-xs font-semibold text-ink">{label}</p>
      {meta?.fleetGroup ? (
        <p className="text-[11px] text-ink-muted">{meta.fleetGroup}</p>
      ) : null}
      <p className="mt-1 text-sm font-bold text-ocean-strong">{formatEgp(val)}</p>
      {meta?.costPerKmEgp !== undefined ? (
        <p className="text-[11px] text-ink-muted">
          EGP {meta.costPerKmEgp.toFixed(2)}/km
        </p>
      ) : null}
    </div>
  );
}

const EXPORT_COLUMNS: ExportColumn<VehicleCostEfficiencyRow>[] = [
  { key: 'vehicleNo', header: 'Vehicle' },
  { key: 'fleetGroup', header: 'Vehicle Group' },
  { key: 'distanceKm', header: 'Distance (km)' },
  { key: 'totalFuelCostEgp', header: 'Total Fuel Cost (EGP)' },
  {
    key: 'costPerKmEgp',
    header: 'Cost per km (EGP/km)',
    format: (val) => Number(val).toFixed(2),
  },
  { key: 'idleHours', header: 'Idle Hours' },
  { key: 'idleWasteCostEgp', header: 'Idle Fuel Waste Cost (EGP)' },
  { key: 'leakLossCostEgp', header: 'Fuel Leak Loss (EGP)' },
  { key: 'potentialSavingsEgp', header: 'Potential Savings (EGP)' },
];

export function CostAnalysisView() {
  const [selectedPeriod, setSelectedPeriod] = useState('full_year');
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [selectedVehicle, setSelectedVehicle] = useState('all');
  const [breakdownMode, setBreakdownMode] = useState<'group' | 'vehicle'>('group');
  const [spendDistanceMode, setSpendDistanceMode] = useState<'monthly' | 'vehicle'>('monthly');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const rawGradientId = useId();
  const spendAreaGradientId = `cost-spend-grad-${rawGradientId.replace(/:/g, '')}`;

  const { data, loading, error, refetch } = useSimulatedFetch(() => api.getCostAnalysis(), []);

  const periodMeta = useMemo(() => getPeriodMonthRange(selectedPeriod), [selectedPeriod]);

  // Scale vehicle rows cleanly to match the chosen period
  const periodScaledVehicles = useMemo<VehicleCostEfficiencyRow[]>(() => {
    if (!data) return [];
    const scale = periodMeta.scale;
    return data.vehicles.map((v) => ({
      ...v,
      distanceKm: Math.round(v.distanceKm * scale),
      fuelConsumedLiters: Number((v.fuelConsumedLiters * scale).toFixed(1)),
      totalFuelCostEgp: Math.round(v.totalFuelCostEgp * scale),
      plannedBudgetEgp: Math.round(v.plannedBudgetEgp * scale),
      idleHours: Number((v.idleHours * scale).toFixed(1)),
      idleFuelLiters: Number((v.idleFuelLiters * scale).toFixed(1)),
      idleWasteCostEgp: Math.round(v.idleWasteCostEgp * scale),
      leakedLiters: Number((v.leakedLiters * scale).toFixed(1)),
      leakLossCostEgp: Math.round(v.leakLossCostEgp * scale),
      potentialSavingsEgp: Math.round(v.potentialSavingsEgp * scale),
    }));
  }, [data, periodMeta.scale]);

  const vehicleOptions = useMemo(() => {
    const pool =
      selectedGroup === 'all'
        ? periodScaledVehicles
        : periodScaledVehicles.filter((v) => v.fleetGroup === selectedGroup);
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
  }, [periodScaledVehicles, selectedGroup]);

  const scopedVehicles = useMemo(() => {
    return periodScaledVehicles.filter((v) => {
      if (selectedGroup !== 'all' && v.fleetGroup !== selectedGroup) return false;
      if (selectedVehicle !== 'all' && v.vehicleNo !== selectedVehicle) return false;
      return true;
    });
  }, [periodScaledVehicles, selectedGroup, selectedVehicle]);

  const tableRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return scopedVehicles;
    return scopedVehicles.filter(
      (v) =>
        v.vehicleNo.toLowerCase().includes(q) ||
        v.fleetGroup.toLowerCase().includes(q)
    );
  }, [scopedVehicles, searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedPeriod, selectedGroup, selectedVehicle, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(tableRows.length / PAGE_SIZE));
  const paginatedRows = useMemo(() => {
    const startIdx = (currentPage - 1) * PAGE_SIZE;
    return tableRows.slice(startIdx, startIdx + PAGE_SIZE);
  }, [tableRows, currentPage]);

  // Share of fleet represented by current group/vehicle filter (used to scale monthly trends accurately)
  const fleetCostShare = useMemo(() => {
    if (!data || periodScaledVehicles.length === 0) return 1;
    if (selectedGroup === 'all' && selectedVehicle === 'all') return 1;
    const totalAll = periodScaledVehicles.reduce((sum, v) => sum + v.totalFuelCostEgp, 0);
    const totalScoped = scopedVehicles.reduce((sum, v) => sum + v.totalFuelCostEgp, 0);
    return totalAll > 0 ? totalScoped / totalAll : 0;
  }, [data, periodScaledVehicles, scopedVehicles, selectedGroup, selectedVehicle]);

  const fleetDistanceShare = useMemo(() => {
    if (!data || periodScaledVehicles.length === 0) return 1;
    if (selectedGroup === 'all' && selectedVehicle === 'all') return 1;
    const totalAll = periodScaledVehicles.reduce((sum, v) => sum + v.distanceKm, 0);
    const totalScoped = scopedVehicles.reduce((sum, v) => sum + v.distanceKm, 0);
    return totalAll > 0 ? totalScoped / totalAll : 0;
  }, [data, periodScaledVehicles, scopedVehicles, selectedGroup, selectedVehicle]);

  // ---- Monthly Cost Trend Chart Data ----
  const monthlyTrendData = useMemo(() => {
    if (!data) return [];
    return data.monthlyTrends
      .filter((m) => m.monthIndex >= periodMeta.start && m.monthIndex <= periodMeta.end)
      .map((m) => ({
        month: m.month,
        actualSpendEgp: Math.round(m.actualSpendEgp * fleetCostShare),
        plannedBudgetEgp: Math.round(m.plannedBudgetEgp * fleetCostShare),
        distanceKm: Math.round(m.distanceKm * fleetDistanceShare),
        leakLossEgp: Math.round(m.leakLossEgp * fleetCostShare),
      }));
  }, [data, periodMeta.start, periodMeta.end, fleetCostShare, fleetDistanceShare]);

  // ---- Summary KPI Cards Calculations ----
  const kpis = useMemo(() => {
    const totalSpendEgp = scopedVehicles.reduce((sum, v) => sum + v.totalFuelCostEgp, 0);
    const plannedBudgetEgp = scopedVehicles.reduce((sum, v) => sum + v.plannedBudgetEgp, 0);
    const totalDistanceKm = scopedVehicles.reduce((sum, v) => sum + v.distanceKm, 0);
    const totalLiters = scopedVehicles.reduce((sum, v) => sum + v.fuelConsumedLiters, 0);
    const totalLeakLossEgp = scopedVehicles.reduce((sum, v) => sum + v.leakLossCostEgp, 0);
    const totalLeakedLiters = scopedVehicles.reduce((sum, v) => sum + v.leakedLiters, 0);
    const vehiclesWithLeaks = scopedVehicles.filter((v) => v.leakLossCostEgp > 0).length;
    const totalIdleWasteEgp = scopedVehicles.reduce((sum, v) => sum + v.idleWasteCostEgp, 0);
    const totalPotentialSavingsEgp = scopedVehicles.reduce(
      (sum, v) => sum + v.potentialSavingsEgp,
      0
    );

    const costPerKmEgp = totalDistanceKm > 0 ? totalSpendEgp / totalDistanceKm : 0;
    const budgetVarianceEgp = totalSpendEgp - plannedBudgetEgp;
    const budgetVariancePercent =
      plannedBudgetEgp > 0 ? (budgetVarianceEgp / plannedBudgetEgp) * 100 : 0;

    return {
      totalSpendEgp,
      plannedBudgetEgp,
      totalDistanceKm,
      totalLiters,
      costPerKmEgp,
      totalLeakLossEgp,
      totalLeakedLiters,
      vehiclesWithLeaks,
      totalIdleWasteEgp,
      totalPotentialSavingsEgp,
      budgetVarianceEgp,
      budgetVariancePercent,
    };
  }, [scopedVehicles]);

  // ---- Cost Breakdown Chart Data (By Group vs. By Vehicle) ----
  const groupBreakdownData = useMemo<BreakdownPieItem[]>(() => {
    const map = new Map<string, { costEgp: number; vehicleCount: number }>();
    for (const v of scopedVehicles) {
      const existing = map.get(v.fleetGroup) ?? { costEgp: 0, vehicleCount: 0 };
      existing.costEgp += v.totalFuelCostEgp;
      existing.vehicleCount += 1;
      map.set(v.fleetGroup, existing);
    }
    const grandTotal = Array.from(map.values()).reduce((sum, item) => sum + item.costEgp, 0);
    return Array.from(map.entries())
      .map(([name, stats]) => ({
        name,
        costEgp: stats.costEgp,
        vehicleCount: stats.vehicleCount,
        percentage: grandTotal > 0 ? (stats.costEgp / grandTotal) * 100 : 0,
        color: GROUP_COLORS[name] ?? '#8493A5',
      }))
      .sort((a, b) => b.costEgp - a.costEgp);
  }, [scopedVehicles]);

  const topVehicleBreakdownData = useMemo(() => {
    return [...scopedVehicles]
      .sort((a, b) => b.totalFuelCostEgp - a.totalFuelCostEgp)
      .slice(0, 8)
      .map((v) => ({
        vehicleNo: v.vehicleNo,
        costEgp: v.totalFuelCostEgp,
        fleetGroup: v.fleetGroup,
        costPerKmEgp: v.costPerKmEgp,
        color: GROUP_COLORS[v.fleetGroup] ?? '#2A7EBD',
      }));
  }, [scopedVehicles]);

  // ---- Fuel Spend vs. Distance Traveled Chart Data ----
  const spendVsDistanceData = useMemo(() => {
    if (spendDistanceMode === 'monthly') {
      return monthlyTrendData.map((m) => ({
        label: m.month,
        spendEgp: m.actualSpendEgp,
        distanceKm: m.distanceKm,
      }));
    }
    return [...scopedVehicles]
      .sort((a, b) => b.totalFuelCostEgp - a.totalFuelCostEgp)
      .slice(0, 12)
      .map((v) => ({
        label: v.vehicleNo,
        spendEgp: v.totalFuelCostEgp,
        distanceKm: v.distanceKm,
      }));
  }, [spendDistanceMode, monthlyTrendData, scopedVehicles]);

  const { exportCSV, exporting, exportedFormat } = useExport(
    tableRows,
    `cost-analysis-${selectedPeriod}.csv`,
    EXPORT_COLUMNS
  );

  const handleGroupChange = (group: string) => {
    setSelectedGroup(group);
    setSelectedVehicle('all');
  };

  const handleResetFilters = () => {
    setSelectedPeriod('full_year');
    setSelectedGroup('all');
    setSelectedVehicle('all');
    setSearchQuery('');
  };

  const hasActiveFilters =
    selectedPeriod !== 'full_year' ||
    selectedGroup !== 'all' ||
    selectedVehicle !== 'all' ||
    searchQuery.trim() !== '';

  const targetCostPerKm = data?.targetCostPerKmEgp ?? 2.35;

  const columns = useMemo<DataTableColumn<VehicleCostEfficiencyRow>[]>(
    () => [
      {
        key: 'vehicleNo',
        header: 'Vehicle',
        sortable: true,
        render: (val, row) => {
          const status =
            row.costPerKmEgp <= targetCostPerKm
              ? { label: 'Optimal', variant: 'success' as const }
              : row.costPerKmEgp <= targetCostPerKm + 0.2
                ? { label: 'Watch', variant: 'warning' as const }
                : { label: 'High Cost', variant: 'danger' as const };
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
        header: 'Vehicle Group',
        sortable: true,
        render: (val) => (
          <Badge variant="neutral" size="sm">
            {String(val)}
          </Badge>
        ),
      },
      {
        key: 'distanceKm',
        header: 'Distance (km)',
        align: 'right',
        sortable: true,
        render: (val) => `${formatNumber(Number(val), 0)} km`,
      },
      {
        key: 'totalFuelCostEgp',
        header: 'Total Fuel Cost (EGP)',
        align: 'right',
        sortable: true,
        render: (val) => (
          <span className="font-semibold text-ink">{formatEgp(Number(val))}</span>
        ),
      },
      {
        key: 'costPerKmEgp',
        header: 'Cost per km',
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
              EGP {rate.toFixed(2)}/km
            </span>
          );
        },
      },
      {
        key: 'idleWasteCostEgp',
        header: 'Idle Fuel Waste Cost',
        align: 'right',
        sortable: true,
        render: (val, row) => (
          <div className="text-right">
            <span className="font-semibold text-warning-dark">{formatEgp(Number(val))}</span>
            <p className="text-[11px] text-ink-muted">
              {formatNumber(row.idleHours, 1)} hrs · {formatNumber(row.idleFuelLiters, 1)} Ltr
            </p>
          </div>
        ),
      },
      {
        key: 'leakLossCostEgp',
        header: 'Fuel Leak Loss',
        align: 'right',
        sortable: true,
        render: (val, row) => {
          const loss = Number(val);
          if (loss > 0) {
            return (
              <Badge variant="danger" size="sm" icon={<AlertTriangle className="h-3 w-3" />}>
                {formatEgp(loss)} ({formatNumber(row.leakedLiters, 1)} L)
              </Badge>
            );
          }
          return <span className="text-ink-muted">EGP 0</span>;
        },
      },
      {
        key: 'potentialSavingsEgp',
        header: 'Potential Savings',
        align: 'right',
        sortable: true,
        render: (val, row) => (
          <Tooltip
            content={`Estimated savings from curbing idle waste (${formatEgp(row.idleWasteCostEgp)}), preventing leaks (${formatEgp(row.leakLossCostEgp)}), and optimizing route efficiency.`}
            position="left"
          >
            <div className="inline-flex cursor-help">
              <Badge variant="success" size="sm" icon={<PiggyBank className="h-3 w-3" />}>
                {formatEgp(Number(val))}
              </Badge>
            </div>
          </Tooltip>
        ),
      },
    ],
    [targetCostPerKm]
  );

  const isOverBudget = kpis.budgetVarianceEgp > 0;
  const isAboveTargetCostPerKm = kpis.costPerKmEgp > targetCostPerKm;

  return (
    <div className="space-y-6">
      {/* Page Header & Financial Scope Bar */}
      <section
        aria-label="Cost analysis filters and actions"
        className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line/80 bg-white p-4 shadow-card"
      >
        <div className="flex flex-wrap items-center gap-3">
          <Select
            aria-label="Select financial period"
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            options={PERIOD_OPTIONS}
            wrapperClassName="w-full sm:w-48"
          />

          <Select
            aria-label="Filter by vehicle group"
            value={selectedGroup}
            onChange={(e) => handleGroupChange(e.target.value)}
            options={VEHICLE_GROUP_OPTIONS}
            wrapperClassName="w-full sm:w-48"
          />

          <Select
            aria-label="Filter by specific vehicle"
            value={selectedVehicle}
            onChange={(e) => setSelectedVehicle(e.target.value)}
            options={vehicleOptions}
            wrapperClassName="w-full sm:w-44"
          />

          {hasActiveFilters ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              Reset
            </Button>
          ) : null}
        </div>

        <Button
          variant="primary"
          loading={exporting}
          disabled={loading || tableRows.length === 0}
          onClick={exportCSV}
          leftIcon={
            exportedFormat === 'csv' ? (
              <Check className="h-4 w-4" />
            ) : (
              <Download className="h-4 w-4" />
            )
          }
        >
          {exportedFormat === 'csv' ? 'Report Exported' : 'Export Cost Report'}
        </Button>
      </section>

      {/* 1. Summary Financial KPI Cards */}
      {loading ? (
        <section
          aria-label="Financial KPI summary"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <Skeleton variant="card" />
          <Skeleton variant="card" />
          <Skeleton variant="card" />
          <Skeleton variant="card" />
        </section>
      ) : error || !data ? (
        <ErrorState
          compact
          title="Unable to load cost analysis data"
          message={error ?? 'Failed to fetch fleet financial cost metrics.'}
          onRetry={refetch}
        />
      ) : (
        <>
          <section
            aria-label="Financial KPI summary"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            {/* Card 1: Total Fuel Spend */}
            <div className="flex flex-col justify-between rounded-card border border-line/80 bg-white p-5 shadow-card transition-shadow duration-200 hover:shadow-card-hover">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  Total Fuel Spend
                </p>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-ocean-strong">
                  <Banknote className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-ink">
                {formatEgp(kpis.totalSpendEgp)}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                <span className="font-semibold text-ink">
                  {formatNumber(kpis.totalLiters, 0)} Ltr
                </span>
                <span>·</span>
                <span>Avg EGP {data.fuelUnitPriceEgp.toFixed(2)}/L</span>
              </div>
            </div>

            {/* Card 2: Cost per Kilometer (EGP/km) */}
            <div className="flex flex-col justify-between rounded-card border border-line/80 bg-white p-5 shadow-card transition-shadow duration-200 hover:shadow-card-hover">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  Cost per Kilometer
                </p>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E6F4F5] text-turquoise-deep">
                  <Gauge className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-ink">
                EGP {kpis.costPerKmEgp.toFixed(2)}
                <span className="ml-1 text-sm font-semibold text-ink-muted">/km</span>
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
                  {isAboveTargetCostPerKm ? 'Above' : 'Within'} target
                </span>
                <span className="text-xs text-ink-muted">
                  Target: EGP {targetCostPerKm.toFixed(2)}/km
                </span>
              </div>
            </div>

            {/* Card 3: Estimated Fuel Leak Loss (EGP) */}
            <div className="flex flex-col justify-between rounded-card border border-line/80 bg-white p-5 shadow-card transition-shadow duration-200 hover:shadow-card-hover">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  Estimated Fuel Leak Loss
                </p>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-danger-light text-danger-dark">
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-danger-dark">
                {formatEgp(kpis.totalLeakLossEgp)}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                <Badge variant={kpis.vehiclesWithLeaks > 0 ? 'danger' : 'success'} size="sm">
                  {formatNumber(kpis.totalLeakedLiters, 1)} Ltr lost
                </Badge>
                <span>
                  {kpis.vehiclesWithLeaks}{' '}
                  {kpis.vehiclesWithLeaks === 1 ? 'vehicle' : 'vehicles'} impacted
                </span>
              </div>
            </div>

            {/* Card 4: Budget Variance (Actual vs. Planned) */}
            <div className="flex flex-col justify-between rounded-card border border-line/80 bg-white p-5 shadow-card transition-shadow duration-200 hover:shadow-card-hover">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                  Budget Variance
                </p>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ECEFFA] text-royal">
                  <Scale className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              <p
                className={cn(
                  'mt-3 text-2xl font-bold tracking-tight',
                  isOverBudget ? 'text-danger-dark' : 'text-success-dark'
                )}
              >
                {kpis.budgetVarianceEgp > 0 ? '+' : ''}
                {formatEgp(kpis.budgetVarianceEgp)}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold',
                    isOverBudget
                      ? 'bg-danger-light text-danger-dark'
                      : 'bg-success-light text-success-dark'
                  )}
                >
                  {isOverBudget ? (
                    <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {formatPercent(kpis.budgetVariancePercent)}
                </span>
                <span className="text-xs text-ink-muted">
                  vs. Planned {formatEgp(kpis.plannedBudgetEgp)}
                </span>
              </div>
            </div>
          </section>

          {/* 2. Visual Charts Row 1: Monthly Fuel Cost Trends + Cost Breakdown */}
          <section
            aria-label="Fuel cost trends and breakdown charts"
            className="grid grid-cols-1 gap-6 xl:grid-cols-3"
          >
            {/* Chart 1: Monthly Fuel Cost Trends (Actual vs. Planned) */}
            <ChartCard
              title="Monthly Fuel Cost Trends (EGP)"
              subtitle="Actual monthly fuel spend compared against planned fleet budget"
              className="xl:col-span-2"
              ariaLabel="Monthly fuel cost trends comparing actual spend and planned budget in EGP"
            >
              <ResponsiveContainer width="100%" height={300}>
                <ComposedChart
                  data={monthlyTrendData}
                  margin={{ top: 10, right: 12, left: 4, bottom: 4 }}
                >
                  <defs>
                    <linearGradient id={spendAreaGradientId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2A7EBD" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#2A7EBD" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#DDE3EA" vertical={false} />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 11, fill: '#4A5872' }}
                    tickLine={false}
                    axisLine={{ stroke: '#DDE3EA' }}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#4A5872' }}
                    tickLine={false}
                    axisLine={false}
                    width={62}
                    tickFormatter={(val: number) => `EGP ${formatCompactEgpTick(val)}`}
                  />
                  <RechartsTooltip content={<MonthlyCostTrendTooltip />} />
                  <Legend
                    wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}
                    iconType="circle"
                    iconSize={8}
                  />
                  <Area
                    type="monotone"
                    dataKey="actualSpendEgp"
                    name="Actual Spend (EGP)"
                    stroke="#2A7EBD"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill={`url(#${spendAreaGradientId})`}
                    activeDot={{ r: 5, strokeWidth: 2, stroke: '#FFFFFF', fill: '#2A7EBD' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="plannedBudgetEgp"
                    name="Planned Budget (EGP)"
                    stroke="#C98A1B"
                    strokeWidth={2}
                    strokeDasharray="6 4"
                    dot={false}
                    activeDot={{ r: 4, strokeWidth: 2, stroke: '#FFFFFF', fill: '#C98A1B' }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </ChartCard>

            {/* Chart 2: Cost Breakdown by Group or Vehicle */}
            <ChartCard
              title="Cost Breakdown"
              subtitle={
                breakdownMode === 'group'
                  ? 'Fuel spend distribution by vehicle group (EGP)'
                  : 'Top vehicles ranked by total fuel spend (EGP)'
              }
              tabs={BREAKDOWN_TABS}
              activeTab={breakdownMode}
              onTabChange={(key) => setBreakdownMode(key === 'vehicle' ? 'vehicle' : 'group')}
              ariaLabel={`Cost breakdown ${breakdownMode === 'group' ? 'by vehicle group' : 'by vehicle'}`}
            >
              {breakdownMode === 'group' ? (
                <div className="flex flex-col gap-3">
                  <div className="relative h-[200px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={groupBreakdownData}
                          dataKey="costEgp"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius="60%"
                          outerRadius="86%"
                          paddingAngle={2}
                          stroke="none"
                        >
                          {groupBreakdownData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <RechartsTooltip content={<BreakdownPieTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center"
                    >
                      <span className="text-base font-bold leading-tight text-ink">
                        EGP {formatCompactEgpTick(kpis.totalSpendEgp)}
                      </span>
                      <span className="mt-0.5 text-[11px] font-medium text-ink-muted">
                        Total Spend
                      </span>
                    </div>
                  </div>

                  <ul className="space-y-2 border-t border-line/70 pt-3">
                    {groupBreakdownData.map((item) => (
                      <li
                        key={item.name}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="flex min-w-0 items-center gap-2 text-ink">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: item.color }}
                            aria-hidden="true"
                          />
                          <span className="truncate font-medium">{item.name}</span>
                        </span>
                        <span className="shrink-0 font-semibold text-ink">
                          {formatEgp(item.costEgp)}{' '}
                          <span className="font-normal text-ink-muted">
                            ({item.percentage.toFixed(1)}%)
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <RechartsBarChart
                    data={topVehicleBreakdownData}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#DDE3EA" horizontal={false} />
                    <XAxis
                      type="number"
                      tick={{ fontSize: 10, fill: '#4A5872' }}
                      tickLine={false}
                      axisLine={{ stroke: '#DDE3EA' }}
                      tickFormatter={(val: number) => formatCompactEgpTick(val)}
                    />
                    <YAxis
                      type="category"
                      dataKey="vehicleNo"
                      width={86}
                      tick={{ fontSize: 10, fill: '#14213D' }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <RechartsTooltip
                      content={<VehicleBarTooltip />}
                      cursor={{ fill: '#EEF2F6', opacity: 0.6 }}
                    />
                    <Bar dataKey="costEgp" radius={[0, 6, 6, 0]} maxBarSize={18}>
                      {topVehicleBreakdownData.map((entry) => (
                        <Cell key={entry.vehicleNo} fill={entry.color} />
                      ))}
                    </Bar>
                  </RechartsBarChart>
                </ResponsiveContainer>
              )}
            </ChartCard>
          </section>

          {/* 3. Visual Charts Row 2: Fuel Spend vs. Distance Traveled */}
          <section aria-label="Fuel spend versus distance traveled">
            <ChartCard
              title="Fuel Spend vs. Distance Traveled"
              subtitle={
                spendDistanceMode === 'monthly'
                  ? 'Monthly correlation between total fuel spend (EGP) and total fleet distance covered (km)'
                  : 'Vehicle-level comparison of fuel spend (EGP) against distance traveled (km)'
              }
              tabs={SPEND_DISTANCE_TABS}
              activeTab={spendDistanceMode}
              onTabChange={(key) =>
                setSpendDistanceMode(key === 'vehicle' ? 'vehicle' : 'monthly')
              }
              ariaLabel="Fuel spend versus distance traveled chart"
            >
              <ResponsiveContainer width="100%" height={300}>
                <ComposedChart
                  data={spendVsDistanceData}
                  margin={{ top: 10, right: 12, left: 4, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#DDE3EA" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#4A5872' }}
                    tickLine={false}
                    axisLine={{ stroke: '#DDE3EA' }}
                  />
                  <YAxis
                    yAxisId="left"
                    tick={{ fontSize: 11, fill: '#4A5872' }}
                    tickLine={false}
                    axisLine={false}
                    width={62}
                    tickFormatter={(val: number) => `EGP ${formatCompactEgpTick(val)}`}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tick={{ fontSize: 11, fill: '#4A5872' }}
                    tickLine={false}
                    axisLine={false}
                    width={64}
                    tickFormatter={(val: number) => formatCompactKmTick(val)}
                  />
                  <RechartsTooltip
                    content={<SpendDistanceTooltip />}
                    cursor={{ fill: '#EEF2F6', opacity: 0.6 }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}
                    iconType="circle"
                    iconSize={8}
                  />
                  <Bar
                    yAxisId="left"
                    dataKey="spendEgp"
                    name="Fuel Spend (EGP)"
                    fill="#2A7EBD"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={28}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="distanceKm"
                    name="Distance Traveled (km)"
                    stroke="#48B0B8"
                    strokeWidth={2.5}
                    dot={{ r: 3.5, fill: '#48B0B8', strokeWidth: 1.5, stroke: '#FFFFFF' }}
                    activeDot={{ r: 5.5, fill: '#48B0B8', strokeWidth: 2, stroke: '#FFFFFF' }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </ChartCard>
          </section>

          {/* 4. Cost Efficiency Table */}
          <Card noPadding>
            <Card.Header>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="text-base font-semibold leading-snug text-ink">
                    Vehicle Cost Efficiency Breakdown
                  </h3>
                  <Badge variant="success" size="md" icon={<PiggyBank className="h-3.5 w-3.5" />}>
                    Potential Savings: {formatEgp(kpis.totalPotentialSavingsEgp)}
                  </Badge>
                </div>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Total fuel cost, cost per kilometer (target EGP {targetCostPerKm.toFixed(2)}/km),
                  idle fuel waste cost ({formatEgp(kpis.totalIdleWasteEgp)} total), and recoverable
                  savings per vehicle.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-3">
                <Input
                  aria-label="Search vehicles in cost efficiency table"
                  placeholder="Search vehicle or group..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  leftIcon={<Search className="h-4 w-4" />}
                  wrapperClassName="w-full sm:w-56"
                />
              </div>
            </Card.Header>
            <Card.Body noPadding>
              <DataTable
                columns={columns}
                data={paginatedRows}
                rowKey={(row) => row.vehicleNo}
                caption="Vehicle cost efficiency breakdown in EGP"
                emptyMessage="No vehicles match your current cost analysis filters."
              />
            </Card.Body>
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
        </>
      )}
    </div>
  );
}

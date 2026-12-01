'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import {
  Award,
  CalendarClock,
  Check,
  Download,
  Fuel,
  Gauge,
  RotateCcw,
  Route,
  Search,
  Timer,
  Truck,
} from 'lucide-react';
import { useTranslation } from '@/components/providers/LanguageProvider';
import {
  Badge,
  Button,
  Card,
  DataTable,
  ErrorState,
  Input,
  MetricCard,
  Select,
  Skeleton,
  toast,
  type DataTableColumn,
} from '@/components/ui';
import { useSimulatedFetch } from '@/hooks/useSimulatedFetch';
import { translateFleetGroup } from '@/lib/i18n';
import { formatNumber } from '@/lib/utils';
import { api } from '@/services/api';
import type { MovingFuelVehicle } from '@/types';

interface MovingVehicleRow extends MovingFuelVehicle {
  fleetGroup: string;
  efficiency: number;
  consumptionPer100km: number;
  isTopPerformer: boolean;
}

function getCurrentLocalDateTime(): string {
  return format(new Date(), "yyyy-MM-dd'T'HH:mm");
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function MovingFuelView() {
  const { lang, t } = useTranslation();
  const [selectedDateTime, setSelectedDateTime] = useState<string>('');
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [selectedVehicle, setSelectedVehicle] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [exporting, setExporting] = useState(false);
  const [exportedRecently, setExportedRecently] = useState(false);

  useEffect(() => {
    setSelectedDateTime(getCurrentLocalDateTime());
  }, []);

  const vehicleGroupOptions = useMemo(
    () => [
      { value: 'all', label: t.common.allGroups },
      { value: 'Heavy Vehicles', label: translateFleetGroup('Heavy Vehicles', lang) },
      { value: 'Light Vehicles', label: translateFleetGroup('Light Vehicles', lang) },
      { value: 'Group A', label: translateFleetGroup('Group A', lang) },
      { value: 'Group B', label: translateFleetGroup('Group B', lang) },
    ],
    [lang, t]
  );

  const { data, loading, error, refetch } = useSimulatedFetch(async () => {
    const [movingFuel, vehicleSummaries, kpis] = await Promise.all([
      api.getMovingFuelData(),
      api.getVehicleSummary(),
      api.getKPIs(),
    ]);

    const groupByVehicle = new Map(
      vehicleSummaries.map((v) => [v.vehicleNo, v.fleetGroup ?? 'General'])
    );
    const totalActiveVehicles =
      kpis.find((k) => k.id === 'total-vehicles')?.value ?? 120;

    return {
      movingFuel,
      groupByVehicle,
      totalActiveVehicles,
    };
  }, [selectedDateTime]);

  const allRows = useMemo<MovingVehicleRow[]>(() => {
    if (!data) return [];

    const withMetrics = data.movingFuel.vehicles.map((v) => ({
      ...v,
      fleetGroup: data.groupByVehicle.get(v.vehicleNo) ?? 'General',
      efficiency: v.fuel > 0 ? v.distance / v.fuel : 0,
      consumptionPer100km: v.distance > 0 ? (v.fuel / v.distance) * 100 : 0,
    }));

    const top3Ids = new Set(
      [...withMetrics]
        .sort((a, b) => b.efficiency - a.efficiency)
        .slice(0, 3)
        .map((v) => v.vehicleNo)
    );

    return withMetrics.map((v) => ({
      ...v,
      isTopPerformer: top3Ids.has(v.vehicleNo),
    }));
  }, [data]);

  const vehicleOptions = useMemo(() => {
    const pool =
      selectedGroup === 'all'
        ? allRows
        : allRows.filter((v) => v.fleetGroup === selectedGroup);

    return [
      {
        value: 'all',
        label:
          selectedGroup === 'all'
            ? t.common.allVehicles
            : `${t.common.allInGroup} ${translateFleetGroup(selectedGroup, lang)}`,
      },
      ...pool
        .map((v) => v.vehicleNo)
        .sort()
        .map((vehicleNo) => ({ value: vehicleNo, label: vehicleNo })),
    ];
  }, [allRows, selectedGroup, lang, t]);

  const scopedRows = useMemo(() => {
    return allRows.filter((row) => {
      if (selectedGroup !== 'all' && row.fleetGroup !== selectedGroup) return false;
      if (selectedVehicle !== 'all' && row.vehicleNo !== selectedVehicle) return false;
      return true;
    });
  }, [allRows, selectedGroup, selectedVehicle]);

  const tableRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return scopedRows;
    return scopedRows.filter(
      (row) =>
        row.vehicleNo.toLowerCase().includes(q) ||
        row.fleetGroup.toLowerCase().includes(q) ||
        translateFleetGroup(row.fleetGroup, lang).toLowerCase().includes(q)
    );
  }, [scopedRows, searchQuery, lang]);

  const summaryMetrics = useMemo(() => {
    if (!data) {
      return {
        operatingHours: 0,
        distance: 0,
        fuel: 0,
        efficiencyKmPerL: 0,
        consumptionLPer100km: 0,
        activeVehiclesLabel: '120',
      };
    }

    const isFleetWide = selectedGroup === 'all' && selectedVehicle === 'all';
    if (isFleetWide) {
      const efficiencyKmPerL = data.movingFuel.efficiencyRatio;
      return {
        operatingHours: data.movingFuel.totalOperatingHours,
        distance: data.movingFuel.totalDistance,
        fuel: data.movingFuel.totalFuel,
        efficiencyKmPerL,
        consumptionLPer100km: efficiencyKmPerL > 0 ? 100 / efficiencyKmPerL : 0,
        activeVehiclesLabel: String(data.totalActiveVehicles),
      };
    }

    const operatingHours = scopedRows.reduce((sum, r) => sum + r.operatingHours, 0);
    const distance = scopedRows.reduce((sum, r) => sum + r.distance, 0);
    const fuel = scopedRows.reduce((sum, r) => sum + r.fuel, 0);
    const efficiencyKmPerL = fuel > 0 ? distance / fuel : 0;
    const consumptionLPer100km = distance > 0 ? (fuel / distance) * 100 : 0;

    return {
      operatingHours,
      distance,
      fuel,
      efficiencyKmPerL,
      consumptionLPer100km,
      activeVehiclesLabel: `${scopedRows.length} / ${data.totalActiveVehicles}`,
    };
  }, [data, scopedRows, selectedGroup, selectedVehicle]);

  const handleGroupChange = (group: string) => {
    setSelectedGroup(group);
    setSelectedVehicle('all');
  };

  const handleResetToNow = () => {
    setSelectedDateTime(getCurrentLocalDateTime());
    toast.info(t.common.dateTimeResetToast);
  };

  const handleResetFilters = () => {
    setSelectedGroup('all');
    setSelectedVehicle('all');
    setSearchQuery('');
  };

  const handleExportReport = () => {
    if (tableRows.length === 0) return;
    setExporting(true);

    setTimeout(() => {
      const dateStamp = selectedDateTime ? selectedDateTime.replace(':', '-') : 'current';
      const lines: string[] = [
        `Snapshot Date & Time,${escapeCsvCell(selectedDateTime || 'Current')}`,
        `Vehicle Group,${escapeCsvCell(selectedGroup === 'all' ? 'All Groups' : selectedGroup)}`,
        `Selected Vehicle,${escapeCsvCell(selectedVehicle === 'all' ? 'All Vehicles' : selectedVehicle)}`,
        `Total Active Vehicles,${escapeCsvCell(summaryMetrics.activeVehiclesLabel)}`,
        `Operating Hours,${summaryMetrics.operatingHours} hrs`,
        `Distance Traveled,${summaryMetrics.distance} km`,
        `Fuel Efficiency (km/L),${summaryMetrics.efficiencyKmPerL.toFixed(2)}`,
        `Fuel Consumption (L/100km),${summaryMetrics.consumptionLPer100km.toFixed(2)}`,
        '',
        'Vehicle No.,Fleet Group,Operating Hours,Distance (km),Fuel (Ltr),Efficiency (km/L),Consumption (L/100km)',
      ];

      tableRows.forEach((row) => {
        lines.push(
          [
            escapeCsvCell(row.vehicleNo),
            escapeCsvCell(row.fleetGroup),
            row.operatingHours,
            row.distance,
            row.fuel.toFixed(1),
            row.efficiency.toFixed(2),
            row.consumptionPer100km.toFixed(2),
          ].join(',')
        );
      });

      const blob = new Blob([`\uFEFF${lines.join('\n')}`], {
        type: 'text/csv;charset=utf-8;',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `fuel-consumption-report-${dateStamp}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setExporting(false);
      setExportedRecently(true);
      toast.success(t.fuelConsumption.exportSuccessToast);
      setTimeout(() => setExportedRecently(false), 2500);
    }, 300);
  };

  const hasActiveScope = selectedGroup !== 'all' || selectedVehicle !== 'all';

  const columns = useMemo<DataTableColumn<MovingVehicleRow>[]>(
    () => [
      {
        key: 'vehicleNo',
        header: t.fuelConsumption.cols.vehicleNo,
        sortable: true,
        render: (val, row) => (
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-semibold text-ink">{String(val)}</span>
            {row.isTopPerformer ? (
              <Badge variant="success" size="sm" icon={<Award className="h-3 w-3" />}>
                {t.fuelConsumption.topEfficiency}
              </Badge>
            ) : null}
          </div>
        ),
      },
      {
        key: 'fleetGroup',
        header: t.fuelConsumption.cols.fleetGroup,
        sortable: true,
        render: (val) => (
          <Badge variant="neutral" size="sm">
            {translateFleetGroup(String(val), lang)}
          </Badge>
        ),
      },
      {
        key: 'operatingHours',
        header: t.fuelConsumption.cols.operatingHours,
        align: 'right',
        sortable: true,
        render: (val) => `${formatNumber(Number(val))} ${t.common.hrs}`,
      },
      {
        key: 'distance',
        header: t.fuelConsumption.cols.distance,
        align: 'right',
        sortable: true,
        render: (val) => `${formatNumber(Number(val))} ${t.common.km}`,
      },
      {
        key: 'fuel',
        header: t.fuelConsumption.cols.fuel,
        align: 'right',
        sortable: true,
        render: (val) => `${formatNumber(Number(val), 1)} ${t.common.ltr}`,
      },
      {
        key: 'efficiency',
        header: t.fuelConsumption.cols.efficiency,
        align: 'right',
        sortable: true,
        render: (val, row) => (
          <span
            className={
              row.isTopPerformer
                ? 'inline-flex items-center rounded-full bg-success-light px-2.5 py-0.5 text-xs font-semibold text-success-dark'
                : 'font-semibold text-ink'
            }
          >
            {Number(val).toFixed(2)} {t.common.kmPerL}
          </span>
        ),
      },
      {
        key: 'consumptionPer100km',
        header: t.fuelConsumption.cols.consumption,
        align: 'right',
        sortable: true,
        render: (val) => (
          <span className="font-medium text-ink">
            {Number(val).toFixed(2)} {t.common.lPer100km}
          </span>
        ),
      },
    ],
    [lang, t]
  );

  return (
    <div className="space-y-6">
      <section
        aria-label="Fuel consumption report controls"
        className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line/80 bg-white p-4 shadow-card"
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex h-10 items-center gap-2 rounded-xl border border-line bg-white px-3 shadow-sm focus-within:border-ocean focus-within:ring-2 focus-within:ring-ocean/20">
            <CalendarClock className="h-4 w-4 shrink-0 text-ocean-strong" aria-hidden="true" />
            <label htmlFor="consumption-datetime" className="sr-only">
              {t.liveMonitoring.selectDateTime}
            </label>
            <input
              id="consumption-datetime"
              type="datetime-local"
              value={selectedDateTime}
              onChange={(e) => setSelectedDateTime(e.target.value)}
              className="bg-transparent text-sm font-medium text-ink focus:outline-none focus-visible:ring-0"
            />
            <button
              type="button"
              onClick={handleResetToNow}
              className="rounded-lg bg-primary-50 px-2 py-0.5 text-xs font-semibold text-ocean-strong transition-colors hover:bg-primary-100"
            >
              {t.common.now}
            </button>
          </div>

          <Select
            aria-label="Select vehicle group"
            value={selectedGroup}
            onChange={(e) => handleGroupChange(e.target.value)}
            options={vehicleGroupOptions}
            wrapperClassName="w-full sm:w-44"
          />

          <Select
            aria-label="Select specific vehicle"
            value={selectedVehicle}
            onChange={(e) => setSelectedVehicle(e.target.value)}
            options={vehicleOptions}
            wrapperClassName="w-full sm:w-44"
          />

          <div
            aria-label={`${t.common.activeVehicles} ${summaryMetrics.activeVehiclesLabel}`}
            className="inline-flex h-10 items-center gap-2.5 rounded-xl border border-ocean/20 bg-primary-50/70 px-3.5"
          >
            <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-success" />
            </span>
            <Truck className="h-4 w-4 shrink-0 text-ocean-strong" aria-hidden="true" />
            <span className="text-xs font-medium text-ink-muted">{t.common.activeVehicles}</span>
            <span className="text-sm font-bold text-ink">{summaryMetrics.activeVehiclesLabel}</span>
          </div>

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
        </div>

        <Button
          variant="primary"
          loading={exporting}
          disabled={loading || tableRows.length === 0}
          onClick={handleExportReport}
          leftIcon={
            exportedRecently ? (
              <Check className="h-4 w-4" />
            ) : (
              <Download className="h-4 w-4" />
            )
          }
        >
          {exportedRecently ? t.common.reportExported : t.common.exportReport}
        </Button>
      </section>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Skeleton variant="card" />
          <Skeleton variant="card" />
          <Skeleton variant="card" />
          <Skeleton variant="card" />
        </div>
      ) : error || !data ? (
        <ErrorState
          compact
          title={t.fuelConsumption.loadError}
          message={error ?? t.common.errorMessage}
          onRetry={refetch}
        />
      ) : (
        <section
          aria-label="Fuel consumption summary metrics"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <MetricCard
            title={t.fuelConsumption.operatingHours}
            value={`${formatNumber(summaryMetrics.operatingHours)} ${t.common.hrs}`}
            subtitle={t.fuelConsumption.operatingHoursSub}
            icon={<Timer className="h-6 w-6" />}
            color="primary"
            trend={{ value: 4.2, direction: 'up', label: t.fuelConsumption.utilization }}
          />
          <MetricCard
            title={t.fuelConsumption.distanceTraveled}
            value={`${formatNumber(summaryMetrics.distance)} ${t.common.km}`}
            subtitle={t.fuelConsumption.distanceTraveledSub}
            icon={<Route className="h-6 w-6" />}
            color="success"
            trend={{ value: 6.1, direction: 'up', label: t.liveMonitoring.vsLastMonth }}
          />
          <MetricCard
            title={t.fuelConsumption.fuelEfficiency}
            value={`${summaryMetrics.efficiencyKmPerL.toFixed(2)} ${t.common.kmPerL}`}
            subtitle={t.fuelConsumption.fuelEfficiencySub}
            icon={<Gauge className="h-6 w-6" />}
            color="info"
            trend={{ value: 2.4, direction: 'up', label: t.fuelConsumption.efficiencyLabel }}
          />
          <MetricCard
            title={t.fuelConsumption.fuelConsumption}
            value={`${summaryMetrics.consumptionLPer100km.toFixed(2)} ${t.common.lPer100km}`}
            subtitle={`${t.fuelConsumption.fuelConsumptionSubPrefix} (${formatNumber(summaryMetrics.fuel, 1)} ${t.common.ltr} ${t.fuelConsumption.totalSuffix})`}
            icon={<Fuel className="h-6 w-6" />}
            color="warning"
            trend={{ value: -1.8, direction: 'down', label: t.fuelConsumption.per100km }}
          />
        </section>
      )}

      <Card
        title={t.fuelConsumption.tableTitle}
        subtitle={
          selectedVehicle !== 'all'
            ? `${t.fuelConsumption.tableSubVehicle} ${selectedVehicle}`
            : selectedGroup !== 'all'
              ? `${t.fuelConsumption.tableSubGroup} ${translateFleetGroup(selectedGroup, lang)} (${tableRows.length})`
              : t.fuelConsumption.tableSubDefault
        }
        action={
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant="success" dot>
              {t.fuelConsumption.top3Highlighted}
            </Badge>
            <Input
              aria-label="Search vehicles"
              placeholder={t.fuelConsumption.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
              wrapperClassName="w-full sm:w-52"
            />
          </div>
        }
        noPadding
      >
        {loading ? (
          <Skeleton variant="table-row" count={6} />
        ) : (
          <DataTable
            columns={columns}
            data={tableRows}
            rowKey={(row) => row.vehicleNo}
            rowClassName={(row) =>
              row.isTopPerformer ? 'bg-success-light/35 hover:bg-success-light/55' : ''
            }
            caption={t.fuelConsumption.tableTitle}
            emptyMessage={t.fuelConsumption.emptyMessage}
          />
        )}
      </Card>
    </div>
  );
}

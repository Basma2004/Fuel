'use client';

import React, { useMemo } from 'react';
import { Check, Download, RotateCcw } from 'lucide-react';
import { useTranslation } from '@/components/providers/LanguageProvider';
import { Button, DateRangePicker, Select } from '@/components/ui';
import { translateFleetGroup } from '@/lib/i18n';
import { useAppStore } from '@/store/useAppStore';

export interface FleetFilterBarProps {
  onExport: () => void;
  exporting?: boolean;
  exportedRecently?: boolean;
  ariaLabel?: string;
}

export function FleetFilterBar({
  onExport,
  exporting = false,
  exportedRecently = false,
  ariaLabel = 'Filters and report actions',
}: FleetFilterBarProps) {
  const filters = useAppStore((s) => s.filters);
  const setDateRange = useAppStore((s) => s.setDateRange);
  const setVehicleGroup = useAppStore((s) => s.setVehicleGroup);
  const setCustomFilter = useAppStore((s) => s.setCustomFilter);
  const resetFilters = useAppStore((s) => s.resetFilters);
  const { lang, t } = useTranslation();

  const vehicleGroupOptions = useMemo(
    () => [
      { value: 'all', label: t.common.allVehicles },
      { value: 'Group A', label: translateFleetGroup('Group A', lang) },
      { value: 'Group B', label: translateFleetGroup('Group B', lang) },
      { value: 'Heavy Vehicles', label: translateFleetGroup('Heavy Vehicles', lang) },
      { value: 'Light Vehicles', label: translateFleetGroup('Light Vehicles', lang) },
    ],
    [lang, t]
  );

  const customFilterOptions = useMemo(
    () => [
      { value: 'none', label: t.common.filterNone },
      { value: 'high_consumption', label: t.common.highConsumption },
      { value: 'low_mileage', label: t.common.lowMileage },
      { value: 'idle_gt_2hrs', label: t.common.idleGt2Hrs },
    ],
    [t]
  );

  const hasActiveFilters =
    filters.vehicleGroup !== 'all' ||
    filters.customFilter !== 'none' ||
    filters.dateRange.start !== '2025-05-01' ||
    filters.dateRange.end !== '2025-05-31';

  return (
    <section
      aria-label={ariaLabel}
      className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line/80 bg-white p-4 shadow-card"
    >
      <div className="flex flex-wrap items-center gap-3">
        <DateRangePicker
          startDate={filters.dateRange.start}
          endDate={filters.dateRange.end}
          onChange={setDateRange}
        />

        <Select
          aria-label="Vehicle Group"
          value={filters.vehicleGroup}
          onChange={(e) => setVehicleGroup(e.target.value)}
          options={vehicleGroupOptions}
          wrapperClassName="w-full sm:w-44"
        />

        <Select
          aria-label="Filter"
          value={filters.customFilter}
          onChange={(e) => setCustomFilter(e.target.value)}
          options={customFilterOptions}
          wrapperClassName="w-full sm:w-44"
        />

        {hasActiveFilters ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={resetFilters}
            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
          >
            {t.common.reset}
          </Button>
        ) : null}
      </div>

      <Button
        variant="primary"
        loading={exporting}
        onClick={onExport}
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
  );
}

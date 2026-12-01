'use client';

import React from 'react';
import { Check, Download, RotateCcw } from 'lucide-react';
import { Button, DateRangePicker, Select } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';

const VEHICLE_GROUP_OPTIONS = [
  { value: 'all', label: 'All Vehicles' },
  { value: 'Group A', label: 'Group A' },
  { value: 'Group B', label: 'Group B' },
  { value: 'Heavy Vehicles', label: 'Heavy Vehicles' },
  { value: 'Light Vehicles', label: 'Light Vehicles' },
];

const CUSTOM_FILTER_OPTIONS = [
  { value: 'none', label: 'Filter: None' },
  { value: 'high_consumption', label: 'High Consumption' },
  { value: 'low_mileage', label: 'Low Mileage' },
  { value: 'idle_gt_2hrs', label: 'Idle > 2hrs' },
];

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
          options={VEHICLE_GROUP_OPTIONS}
          wrapperClassName="w-full sm:w-44"
        />

        <Select
          aria-label="Filter"
          value={filters.customFilter}
          onChange={(e) => setCustomFilter(e.target.value)}
          options={CUSTOM_FILTER_OPTIONS}
          wrapperClassName="w-full sm:w-44"
        />

        {hasActiveFilters ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={resetFilters}
            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
          >
            Reset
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
        {exportedRecently ? 'Report Exported' : 'Export Report'}
      </Button>
    </section>
  );
}

'use client';

import React, { useState } from 'react';
import { Download, Info, Search, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DataTable,
  DateRangePicker,
  Input,
  Pagination,
  ProgressBar,
  Select,
  Skeleton,
  Tabs,
  Tooltip,
  type DataTableColumn,
} from '@/components/ui';
import { formatCurrency, formatNumber, formatPercent } from '@/lib/utils';

interface SampleVehicle {
  id: string;
  vehicleNo: string;
  distance: number;
  fuel: number;
  mileage: number;
  cost: number;
  status: 'online' | 'offline';
}

const SAMPLE_VEHICLES: SampleVehicle[] = [
  {
    id: '1',
    vehicleNo: 'MH12AB1234',
    distance: 642,
    fuel: 98.5,
    mileage: 6.52,
    cost: 9259,
    status: 'online',
  },
  {
    id: '2',
    vehicleNo: 'MH14CD5678',
    distance: 518,
    fuel: 86.0,
    mileage: 6.02,
    cost: 8084,
    status: 'online',
  },
  {
    id: '3',
    vehicleNo: 'GJ01EF9012',
    distance: 410,
    fuel: 78.2,
    mileage: 5.24,
    cost: 7351,
    status: 'offline',
  },
];

export default function TestUIPage() {
  const [dateRange, setDateRange] = useState({ start: '2025-05-01', end: '2025-05-31' });
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [activeTab, setActiveTab] = useState('daily');
  const [currentPage, setCurrentPage] = useState(2);
  const [searchValue, setSearchValue] = useState('');

  const columns: DataTableColumn<SampleVehicle>[] = [
    { key: 'vehicleNo', header: 'Vehicle No.', sortable: true },
    {
      key: 'distance',
      header: 'Distance (km)',
      align: 'right',
      sortable: true,
      render: (val) => formatNumber(Number(val)),
    },
    {
      key: 'fuel',
      header: 'Fuel (Ltr)',
      align: 'right',
      sortable: true,
      render: (val) => `${Number(val).toFixed(1)} Ltr`,
    },
    {
      key: 'mileage',
      header: 'Avg. Mileage',
      align: 'right',
      sortable: true,
      render: (val) => `${Number(val).toFixed(2)} km/l`,
    },
    {
      key: 'cost',
      header: 'Fuel Cost',
      align: 'right',
      sortable: true,
      render: (val) => formatCurrency(Number(val)),
    },
    {
      key: 'status',
      header: 'Status',
      render: (val) =>
        val === 'online' ? (
          <Badge variant="success" dot>
            Online
          </Badge>
        ) : (
          <Badge variant="danger" dot>
            Offline
          </Badge>
        ),
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Phase 1 — Atomic UI Showcase</h1>
        <p className="mt-1 text-sm text-gray-500">
          Verification page for Tailwind design tokens, utilities, and all 12 atomic UI components.
        </p>
      </div>

      {/* Utilities check */}
      <Card title="Formatting Utilities" subtitle="Indian currency, numbers, and percentages">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-btn bg-gray-50 p-3">
            <p className="text-xs text-gray-500">formatCurrency(2865430)</p>
            <p className="mt-1 text-lg font-bold text-gray-900">{formatCurrency(2865430)}</p>
          </div>
          <div className="rounded-btn bg-gray-50 p-3">
            <p className="text-xs text-gray-500">formatNumber(91246)</p>
            <p className="mt-1 text-lg font-bold text-gray-900">{formatNumber(91246)} Ltr</p>
          </div>
          <div className="rounded-btn bg-gray-50 p-3">
            <p className="text-xs text-gray-500">formatPercent(3.2) / formatPercent(-1.5)</p>
            <p className="mt-1 text-lg font-bold text-gray-900">
              <span className="text-success">{formatPercent(3.2)}</span> /{' '}
              <span className="text-danger">{formatPercent(-1.5)}</span>
            </p>
          </div>
        </div>
      </Card>

      {/* Buttons & Badges */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Buttons" subtitle="Variants, sizes, icons, and loading states">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" leftIcon={<Download className="h-4 w-4" />}>
              Export Report
            </Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost Action</Button>
            <Button variant="danger" leftIcon={<Trash2 className="h-4 w-4" />}>
              Delete
            </Button>
            <Button variant="primary" loading>
              Loading
            </Button>
            <Button variant="secondary" size="sm">
              Small
            </Button>
            <Button variant="primary" size="lg">
              Large
            </Button>
          </div>
        </Card>

        <Card title="Badges & Tooltips" subtitle="Semantic status pills and hover hints">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge variant="success" dot>
              Refuel Event
            </Badge>
            <Badge variant="danger" dot pulse>
              Sudden Decrease
            </Badge>
            <Badge variant="warning">Low Level Tank</Badge>
            <Badge variant="info">Full Tank</Badge>
            <Badge variant="neutral">Normal</Badge>
            <Tooltip content="Feeds AI trend & anomaly models">
              <span className="inline-flex cursor-help items-center gap-1 rounded-full bg-primary-50 px-2.5 py-1 text-xs font-medium text-primary-700">
                <Info className="h-3.5 w-3.5" aria-hidden="true" />
                ML Model Input
              </span>
            </Tooltip>
          </div>
        </Card>
      </div>

      {/* Form Controls */}
      <Card title="Form Controls & Date Range Picker" subtitle="Inputs, selects, and presets">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Input
            label="Search Vehicle"
            placeholder="e.g., MH12AB1234"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
            helperText="Filter by vehicle number or IMEI"
          />
          <Input
            label="Device IMEI"
            placeholder="15-digit numeric IMEI"
            defaultValue="12345"
            required
            error="IMEI must be exactly 15 digits"
          />
          <Select
            label="Vehicle Group"
            value={selectedGroup}
            onChange={(e) => setSelectedGroup(e.target.value)}
            options={[
              { value: 'all', label: 'All Vehicles' },
              { value: 'heavy', label: 'Heavy Vehicles' },
              { value: 'light', label: 'Light Vehicles' },
            ]}
          />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-gray-100 pt-4">
          <DateRangePicker
            startDate={dateRange.start}
            endDate={dateRange.end}
            onChange={(start, end) => setDateRange({ start, end })}
          />
          <Tabs
            tabs={[
              { key: 'daily', label: 'Daily' },
              { key: 'weekly', label: 'Weekly' },
              { key: 'monthly', label: 'Monthly', badge: 12 },
            ]}
            activeKey={activeTab}
            onChange={setActiveTab}
          />
        </div>
      </Card>

      {/* Progress Bars */}
      <Card title="Progress Bars" subtitle="Tank level auto-coloring and fixed variants">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <ProgressBar value={78} max={100} color="auto" label="Tank A (High)" showLabel />
          <ProgressBar value={38} max={100} color="auto" label="Tank B (Medium)" showLabel />
          <ProgressBar value={14} max={100} color="auto" label="Tank C (Low)" showLabel />
        </div>
      </Card>

      {/* DataTable & Pagination */}
      <Card title="Data Table & Pagination" subtitle="Sortable columns and responsive scroll" noPadding>
        <DataTable
          columns={columns}
          data={SAMPLE_VEHICLES}
          sortable
          rowKey={(row) => row.id}
          caption="Sample vehicle fuel summary"
        />
        <Card.Footer>
          <Pagination
            currentPage={currentPage}
            totalPages={10}
            totalItems={95}
            pageSize={10}
            onPageChange={setCurrentPage}
            className="w-full"
          />
        </Card.Footer>
      </Card>

      {/* Skeletons */}
      <Card title="Skeleton Placeholders" subtitle="Loading states for cards, text, and rows">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Skeleton variant="card" />
          <div className="space-y-3">
            <Skeleton variant="text" count={3} />
            <div className="overflow-hidden rounded-btn border border-gray-100">
              <Skeleton variant="table-row" count={2} />
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

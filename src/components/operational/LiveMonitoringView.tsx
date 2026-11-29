'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { format, formatDistance, formatDistanceToNow, isValid, parseISO } from 'date-fns';
import {
  Clock,
  Radio,
  RefreshCw,
  Search,
  Truck,
  User,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Input,
  ProgressBar,
  Skeleton,
  Tabs,
  toast,
} from '@/components/ui';
import { useSimulatedFetch } from '@/hooks/useSimulatedFetch';
import { API_CONFIG, api } from '@/services/api';
import type { LiveVehicle } from '@/types';

const AUTO_REFRESH_MS = 30_000;
// Reference clock matching the mock snapshot so relative ping times read naturally ("2 minutes ago")
const MOCK_SNAPSHOT_TIME = parseISO('2025-05-31T09:00:00Z');

function formatLastPing(isoTimestamp: string): string {
  try {
    const parsed = parseISO(isoTimestamp);
    if (!isValid(parsed)) return isoTimestamp;
    if (API_CONFIG.USE_MOCK) {
      return formatDistance(parsed, MOCK_SNAPSHOT_TIME, { addSuffix: true });
    }
    return formatDistanceToNow(parsed, { addSuffix: true });
  } catch {
    return isoTimestamp;
  }
}

type StatusFilter = 'all' | 'online' | 'offline' | 'low_fuel';

function VehicleStatusCard({ vehicle }: { vehicle: LiveVehicle }) {
  const isLowFuel = vehicle.tankPercentage < 20;

  return (
    <article
      aria-label={`Live telemetry for ${vehicle.vehicleNo}`}
      className="flex flex-col justify-between rounded-card border border-line/80 bg-white p-4 shadow-card transition-all duration-200 hover:shadow-card-hover"
    >
      {/* Header: Vehicle No + Online/Offline badge */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-ocean-strong"
          >
            <Truck className="h-4 w-4" />
          </span>
          <h3 className="truncate font-mono text-sm font-bold text-ink">
            {vehicle.vehicleNo}
          </h3>
        </div>

        {vehicle.isOnline ? (
          <Badge variant="success" size="sm" dot pulse>
            Online
          </Badge>
        ) : (
          <Badge variant="danger" size="sm" dot>
            Offline
          </Badge>
        )}
      </div>

      {/* Tank Level Progress */}
      <div className="mt-4 rounded-xl bg-offwhite p-3">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="font-medium text-ink-muted">Current Tank Level</span>
          <span
            className={
              isLowFuel
                ? 'font-bold text-danger-dark'
                : vehicle.tankPercentage <= 50
                  ? 'font-bold text-warning-dark'
                  : 'font-bold text-success-dark'
            }
          >
            {vehicle.tankPercentage}%
          </span>
        </div>

        <ProgressBar
          value={vehicle.currentTankLevel}
          max={vehicle.tankCapacity}
          color="auto"
          size="md"
          aria-label={`Tank level for ${vehicle.vehicleNo}: ${vehicle.tankPercentage}%`}
        />

        <p className="mt-1.5 text-right font-mono text-[11px] font-medium text-ink-muted">
          {vehicle.currentTankLevel} / {vehicle.tankCapacity} L
        </p>
      </div>

      {/* Driver & Last Ping */}
      <div className="mt-3.5 space-y-1.5 border-t border-line/70 pt-3 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-ink-muted min-w-0">
            <User className="h-3.5 w-3.5 shrink-0 text-slate" aria-hidden="true" />
            <span className="truncate font-medium text-ink">{vehicle.assignedDriver}</span>
          </span>
          <span className="shrink-0 font-mono text-[11px] text-ink-muted">{vehicle.driverId}</span>
        </div>

        <div className="flex items-center justify-between gap-2 text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 shrink-0 text-slate" aria-hidden="true" />
            <span>Last Ping</span>
          </span>
          <span className="font-medium text-ink">{formatLastPing(vehicle.lastPing)}</span>
        </div>
      </div>
    </article>
  );
}

export function LiveMonitoringView() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date | null>(null);

  const { data, loading, error, refetch } = useSimulatedFetch(async () => {
    const result = await api.getLiveMonitoring();
    setLastRefreshedAt(new Date());
    return result;
  }, []);

  // Simulated 30-second real-time polling (swap for WebSocket in future backend phase)
  useEffect(() => {
    const timer = setInterval(() => {
      refetch();
    }, AUTO_REFRESH_MS);

    return () => clearInterval(timer);
  }, [refetch]);

  const filteredVehicles = useMemo(() => {
    const list = data?.vehicles ?? [];
    const q = searchQuery.trim().toLowerCase();

    return list.filter((v) => {
      if (statusFilter === 'online' && !v.isOnline) return false;
      if (statusFilter === 'offline' && v.isOnline) return false;
      if (statusFilter === 'low_fuel' && v.tankPercentage >= 20) return false;

      if (q) {
        const matchesVehicle = v.vehicleNo.toLowerCase().includes(q);
        const matchesDriver = v.assignedDriver.toLowerCase().includes(q);
        const matchesDriverId = v.driverId.toLowerCase().includes(q);
        if (!matchesVehicle && !matchesDriver && !matchesDriverId) return false;
      }
      return true;
    });
  }, [data, statusFilter, searchQuery]);

  const lowFuelCount = useMemo(
    () => (data?.vehicles ?? []).filter((v) => v.tankPercentage < 20).length,
    [data]
  );

  const filterTabs = useMemo(
    () => [
      { key: 'all', label: 'All', badge: data?.vehicles.length ?? 0 },
      {
        key: 'online',
        label: 'Online',
        badge: (data?.vehicles ?? []).filter((v) => v.isOnline).length,
      },
      {
        key: 'offline',
        label: 'Offline',
        badge: (data?.vehicles ?? []).filter((v) => !v.isOnline).length,
      },
      { key: 'low_fuel', label: 'Low Fuel (<20%)', badge: lowFuelCount },
    ],
    [data, lowFuelCount]
  );

  return (
    <div className="space-y-6">
      {/* Page Header & Refresh Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-ink">Live Monitoring</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Real-time fleet tank levels, active driver assignments, and GPS device connectivity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="info" dot pulse icon={<Radio className="h-3 w-3" />}>
            Auto-refresh 30s &middot;{' '}
            {lastRefreshedAt ? `Updated ${format(lastRefreshedAt, 'HH:mm:ss')}` : 'Syncing...'}
          </Badge>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              refetch();
              toast.info('Refreshing live fleet telemetry...');
            }}
            disabled={loading}
            leftIcon={
              <RefreshCw
                className={loading ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'}
              />
            }
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Fleet & Driver Summary Stats Bar */}
      <section
        aria-label="Live fleet and driver summary counts"
        className="grid grid-cols-2 gap-4 lg:grid-cols-4"
      >
        <div className="flex items-center gap-3.5 rounded-card border border-line/80 bg-white p-4 shadow-card">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-ocean-strong">
            <Truck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-medium text-ink-muted">Active Vehicles</p>
            <p className="text-xl font-bold text-ink">{data?.totalActiveVehicles ?? 120}</p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-card border border-line/80 bg-white p-4 shadow-card">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy/10 text-navy">
            <Users className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-medium text-ink-muted">Active Drivers</p>
            <p className="text-xl font-bold text-ink">{data?.totalDrivers ?? 85}</p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-card border border-line/80 bg-white p-4 shadow-card">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-success-light text-success-dark">
            <Wifi className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-medium text-ink-muted">Devices Online</p>
            <div className="flex items-center gap-2">
              <p className="text-xl font-bold text-success-dark">{data?.onlineCount ?? 95}</p>
              <span className="h-2 w-2 rounded-full bg-success" aria-hidden="true" />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-card border border-line/80 bg-white p-4 shadow-card">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-danger-light text-danger-dark">
            <WifiOff className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-medium text-ink-muted">Devices Offline</p>
            <div className="flex items-center gap-2">
              <p className="text-xl font-bold text-danger-dark">{data?.offlineCount ?? 25}</p>
              <span className="h-2 w-2 rounded-full bg-danger" aria-hidden="true" />
            </div>
          </div>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line/80 bg-white p-4 shadow-card">
        <Tabs
          tabs={filterTabs}
          activeKey={statusFilter}
          onChange={(key) => setStatusFilter(key as StatusFilter)}
          variant="pill"
          ariaLabel="Filter live vehicles by status"
        />

        <Input
          aria-label="Search live vehicles or drivers"
          placeholder="Search vehicle or driver..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          leftIcon={<Search className="h-4 w-4" />}
          wrapperClassName="w-full sm:w-64"
        />
      </div>

      {/* Live Vehicle Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <Skeleton key={idx} variant="card" />
          ))}
        </div>
      ) : error ? (
        <ErrorState
          title="Unable to load live telemetry"
          message={error}
          onRetry={refetch}
        />
      ) : filteredVehicles.length === 0 ? (
        <div className="rounded-card border border-line/80 bg-white shadow-card">
          <EmptyState
            title="No matching vehicles"
            message="Try switching the status tab or clearing your search query."
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setStatusFilter('all');
                  setSearchQuery('');
                }}
              >
                Reset Filters
              </Button>
            }
          />
        </div>
      ) : (
        <section
          aria-label="Live vehicle status cards"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        >
          {filteredVehicles.map((vehicle) => (
            <VehicleStatusCard key={vehicle.vehicleNo} vehicle={vehicle} />
          ))}
        </section>
      )}
    </div>
  );
}

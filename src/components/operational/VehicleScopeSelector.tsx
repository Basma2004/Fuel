'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Layers, Search, Truck, Wifi, WifiOff, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export type VehicleScopeSelection =
  | { mode: 'all' }
  | { mode: 'group'; group: string }
  | { mode: 'status'; status: 'online' | 'offline' }
  | { mode: 'vehicles'; vehicleNos: string[] };

export interface SelectableVehicle {
  vehicleNo: string;
  fleetGroup: string;
  assignedDriver?: string;
  isOnline: boolean;
}

export interface VehicleScopeSelectorProps {
  value: VehicleScopeSelection;
  onChange: (next: VehicleScopeSelection) => void;
  vehicles: SelectableVehicle[];
  className?: string;
}

type PickerTab = 'all' | 'group' | 'vehicles';

export function VehicleScopeSelector({
  value,
  onChange,
  vehicles,
  className,
}: VehicleScopeSelectorProps) {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<PickerTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    if (value.mode === 'vehicles') {
      setActiveTab('vehicles');
    } else if (value.mode === 'group' || value.mode === 'status') {
      setActiveTab('group');
    } else {
      setActiveTab('all');
    }
  }, [open, value.mode]);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const groupSummaries = useMemo(() => {
    const counts = new Map<string, { total: number; online: number }>();
    for (const v of vehicles) {
      const existing = counts.get(v.fleetGroup) ?? { total: 0, online: 0 };
      existing.total += 1;
      if (v.isOnline) existing.online += 1;
      counts.set(v.fleetGroup, existing);
    }
    return Array.from(counts.entries())
      .map(([name, stats]) => ({ name, ...stats }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [vehicles]);

  const statusCounts = useMemo(() => {
    let online = 0;
    let offline = 0;
    for (const v of vehicles) {
      if (v.isOnline) online += 1;
      else offline += 1;
    }
    return { online, offline };
  }, [vehicles]);

  const filteredVehicles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return vehicles;
    return vehicles.filter(
      (v) =>
        v.vehicleNo.toLowerCase().includes(q) ||
        v.fleetGroup.toLowerCase().includes(q) ||
        (v.assignedDriver?.toLowerCase().includes(q) ?? false)
    );
  }, [vehicles, searchQuery]);

  const selectedVehicleSet = useMemo(() => {
    return new Set(value.mode === 'vehicles' ? value.vehicleNos : []);
  }, [value]);

  const triggerLabel = useMemo(() => {
    if (value.mode === 'all') {
      return 'All Vehicles';
    }
    if (value.mode === 'group') {
      return `Group: ${value.group}`;
    }
    if (value.mode === 'status') {
      return value.status === 'online' ? 'Online Vehicles' : 'Offline Vehicles';
    }
    if (value.vehicleNos.length === 1) {
      return value.vehicleNos[0];
    }
    return `${value.vehicleNos.length} Vehicles Selected`;
  }, [value]);

  const handleToggleVehicle = (vehicleNo: string) => {
    const current = value.mode === 'vehicles' ? value.vehicleNos : [];
    const exists = current.includes(vehicleNo);
    const nextList = exists
      ? current.filter((item) => item !== vehicleNo)
      : [...current, vehicleNo];

    if (nextList.length === 0) {
      onChange({ mode: 'all' });
    } else {
      onChange({ mode: 'vehicles', vehicleNos: nextList });
    }
  };

  const handleSelectSingleVehicle = (vehicleNo: string) => {
    onChange({ mode: 'vehicles', vehicleNos: [vehicleNo] });
    setOpen(false);
  };

  return (
    <div ref={containerRef} className={cn('relative inline-block', className)}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Select vehicles scope"
        aria-expanded={open}
        aria-haspopup="dialog"
        className={cn(
          'inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white px-3.5 text-sm font-medium text-ink shadow-sm',
          'transition-colors hover:border-slate hover:bg-offwhite',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean focus-visible:ring-offset-2',
          value.mode !== 'all' && 'border-ocean/60 bg-primary-50/40'
        )}
      >
        {value.mode === 'group' ? (
          <Layers className="h-4 w-4 shrink-0 text-primary-500" aria-hidden="true" />
        ) : value.mode === 'status' ? (
          value.status === 'online' ? (
            <Wifi className="h-4 w-4 shrink-0 text-success-dark" aria-hidden="true" />
          ) : (
            <WifiOff className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
          )
        ) : (
          <Truck className="h-4 w-4 shrink-0 text-primary-500" aria-hidden="true" />
        )}
        <span className="max-w-[180px] truncate whitespace-nowrap">{triggerLabel}</span>
        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 text-gray-400 transition-transform duration-150',
            open && 'rotate-180'
          )}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Vehicle selection options"
          className="absolute left-0 z-30 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-card border border-line bg-white p-3 shadow-lift animate-fadeIn sm:w-96"
        >
          {/* Mode Tabs */}
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-mist p-1">
            {(
              [
                { id: 'all', label: 'All Fleet' },
                { id: 'group', label: 'Groups' },
                { id: 'vehicles', label: 'Vehicles' },
              ] as const
            ).map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    if (tab.id === 'all') {
                      onChange({ mode: 'all' });
                    }
                  }}
                  className={cn(
                    'rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors',
                    isActive
                      ? 'bg-white text-ink shadow-sm'
                      : 'text-ink-muted hover:text-ink'
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Tab 1: All Vehicles */}
          {activeTab === 'all' ? (
            <div className="mt-3 space-y-2">
              <button
                type="button"
                onClick={() => {
                  onChange({ mode: 'all' });
                  setOpen(false);
                }}
                className={cn(
                  'flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition-colors',
                  value.mode === 'all'
                    ? 'border-ocean bg-primary-50/70 text-ink'
                    : 'border-line bg-white text-ink hover:bg-offwhite'
                )}
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-50 text-ocean-strong">
                    <Truck className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink">All Vehicles</p>
                    <p className="text-xs text-ink-muted">
                      Monitor the entire active fleet together
                    </p>
                  </div>
                </div>
                {value.mode === 'all' ? (
                  <Check className="h-4 w-4 shrink-0 text-ocean-strong" aria-hidden="true" />
                ) : null}
              </button>

              <p className="px-1 text-[11px] text-ink-muted">
                Switch to <span className="font-semibold text-ink">Groups</span> or{' '}
                <span className="font-semibold text-ink">Vehicles</span> above to narrow down to a
                fleet group, connectivity status, or specific vehicle(s).
              </p>
            </div>
          ) : null}

          {/* Tab 2: Fleet Groups & Status */}
          {activeTab === 'group' ? (
            <div className="mt-3 space-y-3">
              <div>
                <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Fleet Groups
                </p>
                <div className="mt-1.5 space-y-1">
                  {groupSummaries.map((group) => {
                    const isSelected = value.mode === 'group' && value.group === group.name;
                    return (
                      <button
                        key={group.name}
                        type="button"
                        onClick={() => {
                          onChange({ mode: 'group', group: group.name });
                          setOpen(false);
                        }}
                        className={cn(
                          'flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-colors',
                          isSelected
                            ? 'bg-primary-50 font-semibold text-ocean-strong ring-1 ring-primary-200'
                            : 'text-ink hover:bg-offwhite'
                        )}
                      >
                        <span className="flex items-center gap-2">
                          <Layers className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                          <span>{group.name}</span>
                        </span>
                        <span className="flex items-center gap-2 text-xs text-ink-muted">
                          <span>
                            {group.online}/{group.total} online
                          </span>
                          {isSelected ? (
                            <Check className="h-4 w-4 text-ocean-strong" aria-hidden="true" />
                          ) : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-line/70 pt-2.5">
                <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  By Status
                </p>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onChange({ mode: 'status', status: 'online' });
                      setOpen(false);
                    }}
                    className={cn(
                      'flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium transition-colors',
                      value.mode === 'status' && value.status === 'online'
                        ? 'border-success bg-success-light text-success-dark'
                        : 'border-line bg-white text-ink hover:bg-offwhite'
                    )}
                  >
                    <span className="flex items-center gap-1.5">
                      <Wifi className="h-3.5 w-3.5 text-success-dark" aria-hidden="true" />
                      Online
                    </span>
                    <span className="font-semibold">{statusCounts.online}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onChange({ mode: 'status', status: 'offline' });
                      setOpen(false);
                    }}
                    className={cn(
                      'flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium transition-colors',
                      value.mode === 'status' && value.status === 'offline'
                        ? 'border-slate bg-mist text-ink'
                        : 'border-line bg-white text-ink hover:bg-offwhite'
                    )}
                  >
                    <span className="flex items-center gap-1.5">
                      <WifiOff className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                      Offline
                    </span>
                    <span className="font-semibold">{statusCounts.offline}</span>
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {/* Tab 3: Specific Vehicle(s) */}
          {activeTab === 'vehicles' ? (
            <div className="mt-3">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search vehicle no., driver, or group..."
                  aria-label="Search vehicles"
                  className="h-9 w-full rounded-xl border border-line bg-offwhite pl-8 pr-8 text-xs text-ink placeholder:text-slate focus:border-ocean focus:bg-white focus:outline-none focus:ring-2 focus:ring-ocean/20"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear vehicle search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate hover:text-ink"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              <div className="mt-2 flex items-center justify-between px-1 text-[11px] text-ink-muted">
                <span>
                  {selectedVehicleSet.size > 0
                    ? `${selectedVehicleSet.size} selected`
                    : 'Pick one or multiple vehicles'}
                </span>
                {selectedVehicleSet.size > 0 ? (
                  <button
                    type="button"
                    onClick={() => onChange({ mode: 'all' })}
                    className="font-semibold text-ocean-strong hover:underline"
                  >
                    Clear selection
                  </button>
                ) : null}
              </div>

              <ul
                role="listbox"
                aria-multiselectable="true"
                aria-label="Available vehicles"
                className="mt-1.5 max-h-60 space-y-1 overflow-y-auto pr-1"
              >
                {filteredVehicles.length === 0 ? (
                  <li className="py-6 text-center text-xs text-ink-muted">
                    No vehicles match &ldquo;{searchQuery}&rdquo;
                  </li>
                ) : (
                  filteredVehicles.map((vehicle) => {
                    const isChecked = selectedVehicleSet.has(vehicle.vehicleNo);
                    return (
                      <li
                        key={vehicle.vehicleNo}
                        className={cn(
                          'group flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 transition-colors',
                          isChecked ? 'bg-primary-50/80' : 'hover:bg-offwhite'
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleVehicle(vehicle.vehicleNo)}
                          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                        >
                          <span
                            className={cn(
                              'flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors',
                              isChecked
                                ? 'border-ocean-strong bg-ocean-strong text-white'
                                : 'border-gray-300 bg-white'
                            )}
                          >
                            {isChecked ? <Check className="h-3 w-3" aria-hidden="true" /> : null}
                          </span>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={cn(
                                  'h-2 w-2 shrink-0 rounded-full',
                                  vehicle.isOnline ? 'bg-success-dark' : 'bg-gray-300'
                                )}
                                title={vehicle.isOnline ? 'Online' : 'Offline'}
                              />
                              <span className="truncate font-mono text-xs font-semibold text-ink">
                                {vehicle.vehicleNo}
                              </span>
                            </div>
                            <p className="truncate text-[11px] text-ink-muted">
                              {vehicle.assignedDriver ? `${vehicle.assignedDriver} · ` : ''}
                              {vehicle.fleetGroup}
                            </p>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSelectSingleVehicle(vehicle.vehicleNo)}
                          className="shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-ocean-strong opacity-0 transition-opacity hover:bg-primary-100 group-hover:opacity-100 focus:opacity-100"
                        >
                          Only
                        </button>
                      </li>
                    );
                  })
                )}
              </ul>
            </div>
          ) : null}

          {/* Footer quick reset when filtered */}
          {value.mode !== 'all' ? (
            <div className="mt-3 flex items-center justify-between border-t border-line/70 pt-2.5">
              <button
                type="button"
                onClick={() => {
                  onChange({ mode: 'all' });
                  setOpen(false);
                }}
                className="text-xs font-medium text-ink-muted hover:text-ink"
              >
                Reset to All Vehicles
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg bg-ocean-strong px-3 py-1 text-xs font-semibold text-white hover:bg-royal"
              >
                Done
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

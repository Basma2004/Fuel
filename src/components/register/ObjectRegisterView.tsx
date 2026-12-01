'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Check, ClipboardList, Pencil, Plus, Search } from 'lucide-react';
import { useTranslation } from '@/components/providers/LanguageProvider';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Skeleton,
  toast,
  type BadgeVariant,
} from '@/components/ui';
import { useSimulatedFetch } from '@/hooks/useSimulatedFetch';
import { translateFleetGroup, translateVehicleType } from '@/lib/i18n';
import { api } from '@/services/api';
import { cn } from '@/lib/utils';
import type { FuelTankConfig, VehicleProfile } from '@/types';
import { FLEET_DRIVERS, VehicleFormPanel } from './VehicleFormPanel';

function getVehicleTypeBadgeVariant(type: string): BadgeVariant {
  switch (type) {
    case 'Truck':
      return 'info';
    case 'Van':
      return 'warning';
    case 'Car':
      return 'success';
    default:
      return 'neutral';
  }
}

function createEmptyVehicle(nextIndex: number): {
  profile: VehicleProfile;
  tankConfig: FuelTankConfig;
} {
  const id = `VEH-${String(nextIndex).padStart(3, '0')}`;
  const defaultDriver = FLEET_DRIVERS[0];
  return {
    profile: {
      id,
      vehicleNo: '',
      vehicleType: 'Truck',
      mapIcon: 'Truck',
      fleetGroup: 'Heavy Vehicles',
      deviceIMEI: '',
      assignedDriver: defaultDriver.name,
      driverId: defaultDriver.id,
    },
    tankConfig: {
      vehicleId: id,
      tankCount: 'single',
      tankShape: 'regular',
      length: 120,
      width: 55,
      totalVolume: 200,
      sensors: [
        {
          sensorId: `SNS-${1050 + nextIndex}`,
          sensorType: 'Capacitive',
          installedDate: '2025-05-31',
        },
      ],
    },
  };
}

export function ObjectRegisterView() {
  const { lang, t } = useTranslation();
  const [profiles, setProfiles] = useState<VehicleProfile[]>([]);
  const [tankConfigs, setTankConfigs] = useState<FuelTankConfig[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const { data, loading, error, refetch } = useSimulatedFetch(async () => {
    const [loadedProfiles, loadedConfigs] = await Promise.all([
      api.getVehicleProfiles(),
      api.getTankConfigs(),
    ]);
    return { profiles: loadedProfiles, tankConfigs: loadedConfigs };
  }, []);

  useEffect(() => {
    if (!data) return;
    setProfiles(data.profiles);
    setTankConfigs(data.tankConfigs);
    if (data.profiles.length > 0) {
      setSelectedId((prev) => prev ?? data.profiles[0].id);
    }
  }, [data]);

  const showFeedback = (message: string, type: 'success' | 'info' = 'success') => {
    setFeedback(message);
    if (type === 'info') {
      toast.info(message);
    } else {
      toast.success(message);
    }
    setTimeout(() => {
      setFeedback((current) => (current === message ? null : current));
    }, 3200);
  };

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return profiles;
    return profiles.filter((p) => {
      return (
        p.vehicleNo.toLowerCase().includes(q) ||
        p.assignedDriver.toLowerCase().includes(q) ||
        p.fleetGroup.toLowerCase().includes(q) ||
        translateFleetGroup(p.fleetGroup, lang).toLowerCase().includes(q) ||
        p.deviceIMEI.includes(q) ||
        p.vehicleType.toLowerCase().includes(q) ||
        translateVehicleType(p.vehicleType, lang).toLowerCase().includes(q)
      );
    });
  }, [profiles, searchQuery, lang]);

  const activeDraft = useMemo(() => {
    if (isCreating) {
      return createEmptyVehicle(profiles.length + 1);
    }

    const profile = profiles.find((p) => p.id === selectedId);
    if (!profile) return null;

    const tankConfig = tankConfigs.find((c) => c.vehicleId === profile.id) ?? {
      vehicleId: profile.id,
      tankCount: 'single' as const,
      tankShape: 'regular' as const,
      length: 100,
      width: 50,
      totalVolume: 150,
      sensors: [],
    };

    return { profile, tankConfig };
  }, [isCreating, profiles, tankConfigs, selectedId]);

  const handleStartCreate = () => {
    setIsCreating(true);
    setSelectedId(null);
  };

  const handleSelectVehicle = (id: string) => {
    setIsCreating(false);
    setSelectedId(id);
  };

  const handleSave = (updatedProfile: VehicleProfile, updatedTank: FuelTankConfig) => {
    if (isCreating) {
      setProfiles((prev) => [updatedProfile, ...prev]);
      setTankConfigs((prev) => [updatedTank, ...prev]);
      setIsCreating(false);
      setSelectedId(updatedProfile.id);
      showFeedback(`${t.register.createSuccessToast} ${updatedProfile.vehicleNo}`);
    } else {
      setProfiles((prev) =>
        prev.map((p) => (p.id === updatedProfile.id ? updatedProfile : p))
      );
      setTankConfigs((prev) => {
        const exists = prev.some((c) => c.vehicleId === updatedTank.vehicleId);
        if (exists) {
          return prev.map((c) => (c.vehicleId === updatedTank.vehicleId ? updatedTank : c));
        }
        return [...prev, updatedTank];
      });
      showFeedback(`${t.register.saveSuccessToast} ${updatedProfile.vehicleNo}`);
    }
  };

  const handleCancel = () => {
    if (isCreating) {
      setIsCreating(false);
      setSelectedId(profiles[0]?.id ?? null);
    }
  };

  const handleDelete = (vehicleId: string) => {
    const removed = profiles.find((p) => p.id === vehicleId);
    const remaining = profiles.filter((p) => p.id !== vehicleId);
    setProfiles(remaining);
    setTankConfigs((prev) => prev.filter((c) => c.vehicleId !== vehicleId));
    setSelectedId(remaining[0]?.id ?? null);
    showFeedback(
      `${t.register.deleteToast} ${removed?.vehicleNo ?? ''}`.trim(),
      'info'
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-ink">{t.register.title}</h2>
          <p className="mt-1 text-sm text-ink-muted">{t.register.subtitle}</p>
        </div>

        <Button
          variant="primary"
          onClick={handleStartCreate}
          leftIcon={<Plus className="h-4 w-4" />}
        >
          {t.register.addVehicle}
        </Button>
      </div>

      {feedback ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-card border border-success/30 bg-success-light px-4 py-2.5 text-sm font-medium text-success-dark animate-fadeIn"
        >
          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      ) : null}

      {error ? (
        <ErrorState
          title={t.register.loadError}
          message={error}
          onRetry={refetch}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Card
              title={`${t.register.registeredVehicles} (${profiles.length})`}
              subtitle={t.register.listSubtitle}
              noPadding
            >
              <div className="border-b border-line/70 p-4">
                <Input
                  aria-label="Search registered vehicles"
                  placeholder={t.register.searchPlaceholder}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  leftIcon={<Search className="h-4 w-4" />}
                />
              </div>

              {loading ? (
                <Skeleton variant="table-row" count={7} />
              ) : filteredProfiles.length === 0 ? (
                <EmptyState
                  compact
                  title={t.register.emptyTitle}
                  message={t.register.emptyMessage}
                />
              ) : (
                <ul
                  aria-label="Vehicle profiles list"
                  className="max-h-[620px] divide-y divide-line/60 overflow-y-auto"
                >
                  {filteredProfiles.map((vehicle) => {
                    const isSelected = !isCreating && selectedId === vehicle.id;
                    return (
                      <li key={vehicle.id}>
                        <div
                          className={cn(
                            'flex items-center justify-between gap-3 px-4 py-3.5 transition-colors',
                            isSelected
                              ? 'border-s-2 border-ocean bg-primary-50/70'
                              : 'border-s-2 border-transparent hover:bg-offwhite'
                          )}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-sm font-bold text-ink">
                                {vehicle.vehicleNo}
                              </span>
                              <Badge
                                variant={getVehicleTypeBadgeVariant(vehicle.vehicleType)}
                                size="sm"
                              >
                                {translateVehicleType(vehicle.vehicleType, lang)}
                              </Badge>
                            </div>

                            <p className="mt-1 truncate text-xs text-ink-muted">
                              {translateFleetGroup(vehicle.fleetGroup, lang)} &middot;{' '}
                              {vehicle.assignedDriver}
                            </p>

                            <p className="mt-0.5 font-mono text-[11px] text-ink-muted">
                              IMEI: {vehicle.deviceIMEI.slice(0, 6)}&hellip;
                              {vehicle.deviceIMEI.slice(-4)}
                            </p>
                          </div>

                          <Button
                            variant={isSelected ? 'primary' : 'secondary'}
                            size="sm"
                            onClick={() => handleSelectVehicle(vehicle.id)}
                            leftIcon={<Pencil className="h-3 w-3" />}
                          >
                            {isSelected ? t.register.editing : t.register.viewEdit}
                          </Button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </div>

          <div className="lg:col-span-7">
            {loading ? (
              <Skeleton variant="chart" />
            ) : activeDraft ? (
              <VehicleFormPanel
                profile={activeDraft.profile}
                tankConfig={activeDraft.tankConfig}
                isCreating={isCreating}
                onSave={handleSave}
                onCancel={handleCancel}
                onDelete={handleDelete}
              />
            ) : (
              <Card className="flex min-h-[360px] flex-col items-center justify-center text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-mist text-slate">
                  <ClipboardList className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-ink">
                  {t.register.noSelectionTitle}
                </h3>
                <p className="mt-1 max-w-xs text-xs text-ink-muted">
                  {t.register.noSelectionMessage}
                </p>
                <div className="mt-5">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleStartCreate}
                    leftIcon={<Plus className="h-4 w-4" />}
                  >
                    {t.register.registerNewVehicle}
                  </Button>
                </div>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Bus,
  Car,
  Check,
  Gauge,
  MapPin,
  Plus,
  Save,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { useTranslation } from '@/components/providers/LanguageProvider';
import { Badge, Button, Card, Input, Select, Tabs } from '@/components/ui';
import {
  translateFleetGroup,
  translateMapIcon,
  translateSensorType,
  translateVehicleType,
} from '@/lib/i18n';
import { cn } from '@/lib/utils';
import type { FuelSensor, FuelTankConfig, VehicleProfile } from '@/types';

const RAW_VEHICLE_TYPES = ['Truck', 'Van', 'Car', 'Bus'] as const;
const RAW_MAP_ICONS = ['Truck', 'Van', 'Default'] as const;
const RAW_FLEET_GROUPS = ['Heavy Vehicles', 'Light Vehicles', 'Group A', 'Group B'] as const;
const RAW_SENSOR_TYPES = ['Capacitive', 'Ultrasonic', 'CAN-BUS', 'Flow Meter'] as const;

export const FLEET_DRIVERS = [
  { name: 'Rajesh Kumar', id: 'DRV-0042' },
  { name: 'Suresh Patil', id: 'DRV-0019' },
  { name: 'Vikram Desai', id: 'DRV-0027' },
  { name: 'Amit Sharma', id: 'DRV-0008' },
  { name: 'Manjunath Gowda', id: 'DRV-0054' },
  { name: 'Karthik Subramanian', id: 'DRV-0061' },
  { name: 'Mahendra Singh', id: 'DRV-0033' },
  { name: 'Deepak Verma', id: 'DRV-0072' },
  { name: 'Subhash Banerjee', id: 'DRV-0049' },
  { name: 'Rakesh Yadav', id: 'DRV-0014' },
  { name: 'Santosh Jadhav', id: 'DRV-0022' },
  { name: 'Nitin Patel', id: 'DRV-0038' },
];

interface FormErrors {
  vehicleNo?: string;
  deviceIMEI?: string;
  length?: string;
  width?: string;
  totalVolume?: string;
  sensors?: string;
}

export interface VehicleFormPanelProps {
  profile: VehicleProfile;
  tankConfig: FuelTankConfig;
  isCreating: boolean;
  onSave: (profile: VehicleProfile, tankConfig: FuelTankConfig) => void;
  onCancel: () => void;
  onDelete?: (vehicleId: string) => void;
}

function MapIconPreview({ icon }: { icon: string }) {
  return (
    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy text-turquoise shadow-sm">
      {icon === 'Truck' ? (
        <Truck className="h-5 w-5" aria-hidden="true" />
      ) : icon === 'Van' ? (
        <Car className="h-5 w-5" aria-hidden="true" />
      ) : (
        <MapPin className="h-5 w-5" aria-hidden="true" />
      )}
    </span>
  );
}

export function VehicleFormPanel({
  profile,
  tankConfig,
  isCreating,
  onSave,
  onCancel,
  onDelete,
}: VehicleFormPanelProps) {
  const { lang, t } = useTranslation();
  const [activeTab, setActiveTab] = useState<'profile' | 'tank'>('profile');
  const [draftProfile, setDraftProfile] = useState<VehicleProfile>(profile);
  const [draftTank, setDraftTank] = useState<FuelTankConfig>(tankConfig);
  const [errors, setErrors] = useState<FormErrors>({});
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const vehicleTypeOptions = useMemo(
    () => RAW_VEHICLE_TYPES.map((v) => ({ value: v, label: translateVehicleType(v, lang) })),
    [lang]
  );

  const mapIconOptions = useMemo(
    () => RAW_MAP_ICONS.map((v) => ({ value: v, label: translateMapIcon(v, lang) })),
    [lang]
  );

  const fleetGroupOptions = useMemo(
    () => RAW_FLEET_GROUPS.map((v) => ({ value: v, label: translateFleetGroup(v, lang) })),
    [lang]
  );

  const sensorTypeOptions = useMemo(
    () => RAW_SENSOR_TYPES.map((v) => ({ value: v, label: translateSensorType(v, lang) })),
    [lang]
  );

  useEffect(() => {
    setDraftProfile(profile);
    setDraftTank({
      ...tankConfig,
      sensors: tankConfig.sensors.map((s) => ({ ...s })),
    });
    setErrors({});
    setConfirmingDelete(false);
    setActiveTab('profile');
  }, [profile, tankConfig, isCreating]);

  const validate = (): FormErrors => {
    const nextErrors: FormErrors = {};

    const cleanPlate = draftProfile.vehicleNo.trim().toUpperCase();
    if (!cleanPlate) {
      nextErrors.vehicleNo = t.register.errors.vehicleNoRequired;
    } else if (!/^[A-Z]{2}\d{2}[A-Z]{1,2}\d{4}$/.test(cleanPlate)) {
      nextErrors.vehicleNo = t.register.errors.vehicleNoFormat;
    }

    const cleanImei = draftProfile.deviceIMEI.trim();
    if (!cleanImei) {
      nextErrors.deviceIMEI = t.register.errors.imeiRequired;
    } else if (!/^\d{15}$/.test(cleanImei)) {
      nextErrors.deviceIMEI = t.register.errors.imeiFormat;
    }

    if (!Number.isFinite(draftTank.length) || draftTank.length < 10 || draftTank.length > 500) {
      nextErrors.length = t.register.errors.lengthRange;
    }

    if (!Number.isFinite(draftTank.width) || draftTank.width < 10 || draftTank.width > 300) {
      nextErrors.width = t.register.errors.widthRange;
    }

    if (
      !Number.isFinite(draftTank.totalVolume) ||
      draftTank.totalVolume < 20 ||
      draftTank.totalVolume > 2000
    ) {
      nextErrors.totalVolume = t.register.errors.volumeRange;
    }

    const hasInvalidSensor = draftTank.sensors.some(
      (s) => !s.sensorId.trim() || !s.sensorType.trim() || !s.installedDate.trim()
    );
    if (hasInvalidSensor) {
      nextErrors.sensors = t.register.errors.sensorsIncomplete;
    }

    return nextErrors;
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      if (validationErrors.vehicleNo || validationErrors.deviceIMEI) {
        setActiveTab('profile');
      } else {
        setActiveTab('tank');
      }
      return;
    }

    onSave(
      {
        ...draftProfile,
        vehicleNo: draftProfile.vehicleNo.trim().toUpperCase(),
        deviceIMEI: draftProfile.deviceIMEI.trim(),
      },
      {
        ...draftTank,
        vehicleId: draftProfile.id,
        sensors: draftTank.sensors.map((s) => ({
          ...s,
          sensorId: s.sensorId.trim().toUpperCase(),
        })),
      }
    );
  };

  const handleDriverChange = (driverName: string) => {
    const found = FLEET_DRIVERS.find((d) => d.name === driverName);
    setDraftProfile((prev) => ({
      ...prev,
      assignedDriver: driverName,
      driverId: found?.id ?? prev.driverId,
    }));
  };

  const handleAddSensor = () => {
    const nextNum = 1020 + draftTank.sensors.length + Math.floor(Math.random() * 80);
    const newSensor: FuelSensor = {
      sensorId: `SNS-${nextNum}`,
      sensorType: 'Capacitive',
      installedDate: '2025-05-31',
    };
    setDraftTank((prev) => ({
      ...prev,
      sensors: [...prev.sensors, newSensor],
    }));
    setErrors((prev) => ({ ...prev, sensors: undefined }));
  };

  const handleUpdateSensor = (index: number, field: keyof FuelSensor, value: string) => {
    setDraftTank((prev) => ({
      ...prev,
      sensors: prev.sensors.map((sensor, idx) =>
        idx === index ? { ...sensor, [field]: value } : sensor
      ),
    }));
  };

  const handleRemoveSensor = (index: number) => {
    setDraftTank((prev) => ({
      ...prev,
      sensors: prev.sensors.filter((_, idx) => idx !== index),
    }));
  };

  const handleReset = () => {
    setDraftProfile(profile);
    setDraftTank({
      ...tankConfig,
      sensors: tankConfig.sensors.map((s) => ({ ...s })),
    });
    setErrors({});
    setConfirmingDelete(false);
    onCancel();
  };

  const profileErrorCount = Number(Boolean(errors.vehicleNo)) + Number(Boolean(errors.deviceIMEI));
  const tankErrorCount =
    Number(Boolean(errors.length)) +
    Number(Boolean(errors.width)) +
    Number(Boolean(errors.totalVolume)) +
    Number(Boolean(errors.sensors));

  return (
    <Card noPadding>
      <Card.Header>
        <div className="flex flex-wrap items-center justify-between gap-3 w-full">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-ocean-strong">
              {draftProfile.vehicleType === 'Bus' ? (
                <Bus className="h-5 w-5" aria-hidden="true" />
              ) : draftProfile.vehicleType === 'Car' ? (
                <Car className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Truck className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="truncate text-base font-bold text-ink">
                  {isCreating
                    ? t.register.registerNewVehicle
                    : draftProfile.vehicleNo || t.register.title}
                </h3>
                {isCreating ? (
                  <Badge variant="info" size="sm">
                    {t.register.newAsset}
                  </Badge>
                ) : (
                  <Badge variant="neutral" size="sm">
                    {draftProfile.id}
                  </Badge>
                )}
              </div>
              <p className="mt-0.5 text-xs text-ink-muted">{t.register.formSubtitle}</p>
            </div>
          </div>

          {!isCreating && onDelete ? (
            confirmingDelete ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-danger-dark">
                  {t.register.deleteConfirmPrompt}
                </span>
                <Button variant="danger" size="sm" onClick={() => onDelete(draftProfile.id)}>
                  {t.register.confirmDelete}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirmingDelete(false)}>
                  {t.register.keep}
                </Button>
              </div>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmingDelete(true)}
                className="text-danger hover:bg-danger-light hover:text-danger-dark"
                leftIcon={<Trash2 className="h-4 w-4" />}
              >
                {t.register.deleteVehicle}
              </Button>
            )
          ) : null}
        </div>
      </Card.Header>

      <form onSubmit={handleSubmit} noValidate>
        <div className="border-b border-line/70 px-5 pt-3">
          <Tabs
            tabs={[
              {
                key: 'profile',
                label: t.register.tabProfile,
                badge: profileErrorCount > 0 ? `${profileErrorCount}!` : undefined,
              },
              {
                key: 'tank',
                label: t.register.tabTank,
                badge: tankErrorCount > 0 ? `${tankErrorCount}!` : draftTank.sensors.length,
              },
            ]}
            activeKey={activeTab}
            onChange={(key) => setActiveTab(key === 'tank' ? 'tank' : 'profile')}
            ariaLabel="Object register sections"
          />
        </div>

        <Card.Body className="space-y-5">
          {activeTab === 'profile' ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label={t.register.vehicleNoLabel}
                placeholder="e.g., MH12AB1234"
                required
                value={draftProfile.vehicleNo}
                onChange={(e) => {
                  setDraftProfile((prev) => ({
                    ...prev,
                    vehicleNo: e.target.value.toUpperCase(),
                  }));
                  setErrors((prev) => ({ ...prev, vehicleNo: undefined }));
                }}
                error={errors.vehicleNo}
                helperText={t.register.vehicleNoHelper}
              />

              <Select
                label={t.register.vehicleTypeLabel}
                required
                value={draftProfile.vehicleType}
                onChange={(e) =>
                  setDraftProfile((prev) => ({ ...prev, vehicleType: e.target.value }))
                }
                options={vehicleTypeOptions}
              />

              <div className="flex items-end gap-3">
                <Select
                  label={t.register.mapIconLabel}
                  value={draftProfile.mapIcon}
                  onChange={(e) =>
                    setDraftProfile((prev) => ({ ...prev, mapIcon: e.target.value }))
                  }
                  options={mapIconOptions}
                  wrapperClassName="flex-1"
                />
                <MapIconPreview icon={draftProfile.mapIcon} />
              </div>

              <Select
                label={t.register.fleetGroupLabel}
                required
                value={draftProfile.fleetGroup}
                onChange={(e) =>
                  setDraftProfile((prev) => ({ ...prev, fleetGroup: e.target.value }))
                }
                options={fleetGroupOptions}
              />

              <Input
                label={t.register.imeiLabel}
                placeholder={t.register.imeiPlaceholder}
                required
                inputMode="numeric"
                maxLength={15}
                value={draftProfile.deviceIMEI}
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 15);
                  setDraftProfile((prev) => ({ ...prev, deviceIMEI: digitsOnly }));
                  setErrors((prev) => ({ ...prev, deviceIMEI: undefined }));
                }}
                error={errors.deviceIMEI}
                helperText={`${draftProfile.deviceIMEI.length}/15 ${t.register.imeiDigitsHelper}`}
              />

              <Select
                label={t.register.driverLabel}
                value={draftProfile.assignedDriver}
                onChange={(e) => handleDriverChange(e.target.value)}
                options={FLEET_DRIVERS.map((d) => ({
                  value: d.name,
                  label: `${d.name} (${d.id})`,
                }))}
                helperText={`${t.register.linkedIdPrefix} ${draftProfile.driverId}`}
              />
            </div>
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <fieldset className="space-y-2">
                  <legend className="text-sm font-medium text-gray-700">
                    {t.register.tankCountLabel} <span className="text-danger">*</span>
                  </legend>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(['single', 'multi'] as const).map((option) => {
                      const checked = draftTank.tankCount === option;
                      return (
                        <label
                          key={option}
                          className={cn(
                            'flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors focus-within:ring-2 focus-within:ring-ocean focus-within:ring-offset-1',
                            checked
                              ? 'border-ocean bg-primary-50 text-ocean-strong'
                              : 'border-line bg-white text-ink-muted hover:bg-offwhite'
                          )}
                        >
                          <input
                            type="radio"
                            name="tankCount"
                            value={option}
                            checked={checked}
                            onChange={() =>
                              setDraftTank((prev) => ({ ...prev, tankCount: option }))
                            }
                            className="sr-only"
                          />
                          {checked ? <Check className="h-4 w-4" aria-hidden="true" /> : null}
                          <span>
                            {option === 'single' ? t.register.singleTank : t.register.multiTank}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                <fieldset className="space-y-2">
                  <legend className="text-sm font-medium text-gray-700">
                    {t.register.tankShapeLabel} <span className="text-danger">*</span>
                  </legend>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(['regular', 'irregular'] as const).map((option) => {
                      const checked = draftTank.tankShape === option;
                      return (
                        <label
                          key={option}
                          className={cn(
                            'flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors focus-within:ring-2 focus-within:ring-ocean focus-within:ring-offset-1',
                            checked
                              ? 'border-ocean bg-primary-50 text-ocean-strong'
                              : 'border-line bg-white text-ink-muted hover:bg-offwhite'
                          )}
                        >
                          <input
                            type="radio"
                            name="tankShape"
                            value={option}
                            checked={checked}
                            onChange={() =>
                              setDraftTank((prev) => ({ ...prev, tankShape: option }))
                            }
                            className="sr-only"
                          />
                          {checked ? <Check className="h-4 w-4" aria-hidden="true" /> : null}
                          <span>
                            {option === 'regular' ? t.register.regular : t.register.irregular}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Input
                  label={t.register.lengthLabel}
                  type="number"
                  min={10}
                  max={500}
                  required
                  value={draftTank.length}
                  onChange={(e) => {
                    setDraftTank((prev) => ({ ...prev, length: Number(e.target.value) }));
                    setErrors((prev) => ({ ...prev, length: undefined }));
                  }}
                  error={errors.length}
                  helperText="10 – 500 cm"
                />

                <Input
                  label={t.register.widthLabel}
                  type="number"
                  min={10}
                  max={300}
                  required
                  value={draftTank.width}
                  onChange={(e) => {
                    setDraftTank((prev) => ({ ...prev, width: Number(e.target.value) }));
                    setErrors((prev) => ({ ...prev, width: undefined }));
                  }}
                  error={errors.width}
                  helperText="10 – 300 cm"
                />

                <Input
                  label={t.register.volumeLabel}
                  type="number"
                  min={20}
                  max={2000}
                  required
                  value={draftTank.totalVolume}
                  onChange={(e) => {
                    setDraftTank((prev) => ({ ...prev, totalVolume: Number(e.target.value) }));
                    setErrors((prev) => ({ ...prev, totalVolume: undefined }));
                  }}
                  error={errors.totalVolume}
                  helperText="20 – 2,000 L"
                />
              </div>

              <div className="rounded-xl border border-line/80 bg-offwhite p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Gauge className="h-4 w-4 text-ocean-strong" aria-hidden="true" />
                    <h4 className="text-sm font-semibold text-ink">
                      {t.register.sensorsTitle} ({draftTank.sensors.length})
                    </h4>
                  </div>

                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleAddSensor}
                    leftIcon={<Plus className="h-3.5 w-3.5" />}
                  >
                    {t.register.addSensor}
                  </Button>
                </div>

                {errors.sensors ? (
                  <p role="alert" className="mt-2 text-xs font-medium text-danger">
                    {errors.sensors}
                  </p>
                ) : null}

                {draftTank.sensors.length === 0 ? (
                  <p className="mt-3 py-4 text-center text-xs text-ink-muted">
                    {t.register.noSensorsMessage}
                  </p>
                ) : (
                  <div className="mt-3 space-y-3">
                    {draftTank.sensors.map((sensor, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-1 items-end gap-3 rounded-xl border border-line bg-white p-3 sm:grid-cols-12"
                      >
                        <Input
                          label={t.register.sensorIdLabel}
                          value={sensor.sensorId}
                          onChange={(e) =>
                            handleUpdateSensor(idx, 'sensorId', e.target.value.toUpperCase())
                          }
                          placeholder="SNS-1001"
                          wrapperClassName="sm:col-span-4"
                        />

                        <Select
                          label={t.register.sensorTypeLabel}
                          value={sensor.sensorType}
                          onChange={(e) => handleUpdateSensor(idx, 'sensorType', e.target.value)}
                          options={sensorTypeOptions}
                          wrapperClassName="sm:col-span-4"
                        />

                        <Input
                          label={t.register.installedDateLabel}
                          type="date"
                          value={sensor.installedDate}
                          onChange={(e) =>
                            handleUpdateSensor(idx, 'installedDate', e.target.value)
                          }
                          wrapperClassName="sm:col-span-3"
                        />

                        <div className="flex justify-end sm:col-span-1">
                          <button
                            type="button"
                            onClick={() => handleRemoveSensor(idx)}
                            aria-label={`Remove sensor ${sensor.sensorId || idx + 1}`}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line text-ink-muted transition-colors hover:border-danger/30 hover:bg-danger-light hover:text-danger-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
                          >
                            <X className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </Card.Body>

        <Card.Footer className="bg-offwhite/60">
          <Button variant="secondary" onClick={handleReset}>
            {t.common.cancel}
          </Button>
          <Button type="submit" variant="primary" leftIcon={<Save className="h-4 w-4" />}>
            {isCreating ? t.register.registerNewVehicle : t.common.saveChanges}
          </Button>
        </Card.Footer>
      </form>
    </Card>
  );
}

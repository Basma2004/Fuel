'use client';

import React, { useEffect, useState } from 'react';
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
import { Badge, Button, Card, Input, Select, Tabs } from '@/components/ui';
import { cn } from '@/lib/utils';
import type { FuelSensor, FuelTankConfig, VehicleProfile } from '@/types';

const VEHICLE_TYPE_OPTIONS = [
  { value: 'Truck', label: 'Truck' },
  { value: 'Van', label: 'Van' },
  { value: 'Car', label: 'Car' },
  { value: 'Bus', label: 'Bus' },
];

const MAP_ICON_OPTIONS = [
  { value: 'Truck', label: 'Truck Marker' },
  { value: 'Van', label: 'Van Marker' },
  { value: 'Default', label: 'Default GPS Pin' },
];

const FLEET_GROUP_OPTIONS = [
  { value: 'Heavy Vehicles', label: 'Heavy Vehicles' },
  { value: 'Light Vehicles', label: 'Light Vehicles' },
  { value: 'Group A', label: 'Group A' },
  { value: 'Group B', label: 'Group B' },
];

const SENSOR_TYPE_OPTIONS = [
  { value: 'Capacitive', label: 'Capacitive Probe' },
  { value: 'Ultrasonic', label: 'Ultrasonic Sensor' },
  { value: 'CAN-BUS', label: 'CAN-BUS Reader' },
  { value: 'Flow Meter', label: 'Inline Flow Meter' },
];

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
  const [activeTab, setActiveTab] = useState<'profile' | 'tank'>('profile');
  const [draftProfile, setDraftProfile] = useState<VehicleProfile>(profile);
  const [draftTank, setDraftTank] = useState<FuelTankConfig>(tankConfig);
  const [errors, setErrors] = useState<FormErrors>({});
  const [confirmingDelete, setConfirmingDelete] = useState(false);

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
      nextErrors.vehicleNo = 'Vehicle number is required.';
    } else if (!/^[A-Z]{2}\d{2}[A-Z]{1,2}\d{4}$/.test(cleanPlate)) {
      nextErrors.vehicleNo = 'Use standard format (e.g., MH12AB1234).';
    }

    const cleanImei = draftProfile.deviceIMEI.trim();
    if (!cleanImei) {
      nextErrors.deviceIMEI = 'Device IMEI is required.';
    } else if (!/^\d{15}$/.test(cleanImei)) {
      nextErrors.deviceIMEI = 'Device IMEI must be exactly 15 numeric digits.';
    }

    if (!Number.isFinite(draftTank.length) || draftTank.length < 10 || draftTank.length > 500) {
      nextErrors.length = 'Length must be between 10 and 500 cm.';
    }

    if (!Number.isFinite(draftTank.width) || draftTank.width < 10 || draftTank.width > 300) {
      nextErrors.width = 'Width must be between 10 and 300 cm.';
    }

    if (
      !Number.isFinite(draftTank.totalVolume) ||
      draftTank.totalVolume < 20 ||
      draftTank.totalVolume > 2000
    ) {
      nextErrors.totalVolume = 'Total volume must be between 20 and 2000 liters.';
    }

    const hasInvalidSensor = draftTank.sensors.some(
      (s) => !s.sensorId.trim() || !s.sensorType.trim() || !s.installedDate.trim()
    );
    if (hasInvalidSensor) {
      nextErrors.sensors = 'Complete Sensor ID, Type, and Install Date for every sensor row.';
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
      {/* Panel Header */}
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
                    ? 'Register New Vehicle'
                    : draftProfile.vehicleNo || 'Vehicle Details'}
                </h3>
                {isCreating ? (
                  <Badge variant="info" size="sm">
                    New Asset
                  </Badge>
                ) : (
                  <Badge variant="neutral" size="sm">
                    {draftProfile.id}
                  </Badge>
                )}
              </div>
              <p className="mt-0.5 text-xs text-ink-muted">
                Configure fleet assignment, GPS IMEI, tank dimensions, and fuel sensors.
              </p>
            </div>
          </div>

          {!isCreating && onDelete ? (
            confirmingDelete ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-danger-dark">Delete asset?</span>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => onDelete(draftProfile.id)}
                >
                  Confirm Delete
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmingDelete(false)}
                >
                  Keep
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
                Delete Vehicle
              </Button>
            )
          ) : null}
        </div>
      </Card.Header>

      <form onSubmit={handleSubmit} noValidate>
        {/* Tab Switcher */}
        <div className="border-b border-line/70 px-5 pt-3">
          <Tabs
            tabs={[
              {
                key: 'profile',
                label: '1. Vehicle Profile & Assignment',
                badge: profileErrorCount > 0 ? `${profileErrorCount}!` : undefined,
              },
              {
                key: 'tank',
                label: '2. Fuel Tank & Sensor Config',
                badge:
                  tankErrorCount > 0
                    ? `${tankErrorCount}!`
                    : draftTank.sensors.length,
              },
            ]}
            activeKey={activeTab}
            onChange={(key) => setActiveTab(key === 'tank' ? 'tank' : 'profile')}
            ariaLabel="Object register sections"
          />
        </div>

        {/* Form Body */}
        <Card.Body className="space-y-5">
          {activeTab === 'profile' ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Vehicle No."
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
                helperText="Format: XX00XX0000"
              />

              <Select
                label="Vehicle Type"
                required
                value={draftProfile.vehicleType}
                onChange={(e) =>
                  setDraftProfile((prev) => ({ ...prev, vehicleType: e.target.value }))
                }
                options={VEHICLE_TYPE_OPTIONS}
              />

              <div className="flex items-end gap-3">
                <Select
                  label="Custom Map Icon"
                  value={draftProfile.mapIcon}
                  onChange={(e) =>
                    setDraftProfile((prev) => ({ ...prev, mapIcon: e.target.value }))
                  }
                  options={MAP_ICON_OPTIONS}
                  wrapperClassName="flex-1"
                />
                <MapIconPreview icon={draftProfile.mapIcon} />
              </div>

              <Select
                label="Fleet Grouping"
                required
                value={draftProfile.fleetGroup}
                onChange={(e) =>
                  setDraftProfile((prev) => ({ ...prev, fleetGroup: e.target.value }))
                }
                options={FLEET_GROUP_OPTIONS}
              />

              <Input
                label="Device IMEI (Connectivity)"
                placeholder="15-digit GPS IMEI"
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
                helperText={`${draftProfile.deviceIMEI.length}/15 numeric digits`}
              />

              <Select
                label="Assigned Driver Link"
                value={draftProfile.assignedDriver}
                onChange={(e) => handleDriverChange(e.target.value)}
                options={FLEET_DRIVERS.map((d) => ({
                  value: d.name,
                  label: `${d.name} (${d.id})`,
                }))}
                helperText={`Linked ID: ${draftProfile.driverId}`}
              />
            </div>
          ) : (
            <div className="space-y-5">
              {/* Tank Count & Shape Radios */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <fieldset className="space-y-2">
                  <legend className="text-sm font-medium text-gray-700">
                    Tank Count <span className="text-danger">*</span>
                  </legend>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(['single', 'multi'] as const).map((option) => {
                      const checked = draftTank.tankCount === option;
                      return (
                        <label
                          key={option}
                          className={cn(
                            'flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium capitalize transition-colors focus-within:ring-2 focus-within:ring-ocean focus-within:ring-offset-1',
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
                          <span>{option === 'single' ? 'Single Tank' : 'Multi Tank'}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                <fieldset className="space-y-2">
                  <legend className="text-sm font-medium text-gray-700">
                    Tank Shape <span className="text-danger">*</span>
                  </legend>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(['regular', 'irregular'] as const).map((option) => {
                      const checked = draftTank.tankShape === option;
                      return (
                        <label
                          key={option}
                          className={cn(
                            'flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium capitalize transition-colors focus-within:ring-2 focus-within:ring-ocean focus-within:ring-offset-1',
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
                          <span>{option}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              </div>

              {/* Dimensions & Volume */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Input
                  label="Length (cm)"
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
                  label="Width (cm)"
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
                  label="Total Volume (L)"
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

              {/* Installed Fuel Sensors Sub-form */}
              <div className="rounded-xl border border-line/80 bg-offwhite p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Gauge className="h-4 w-4 text-ocean-strong" aria-hidden="true" />
                    <h4 className="text-sm font-semibold text-ink">
                      Installed Fuel Sensors ({draftTank.sensors.length})
                    </h4>
                  </div>

                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleAddSensor}
                    leftIcon={<Plus className="h-3.5 w-3.5" />}
                  >
                    Add Sensor
                  </Button>
                </div>

                {errors.sensors ? (
                  <p role="alert" className="mt-2 text-xs font-medium text-danger">
                    {errors.sensors}
                  </p>
                ) : null}

                {draftTank.sensors.length === 0 ? (
                  <p className="mt-3 text-center text-xs text-ink-muted py-4">
                    No sensors registered yet. Click &ldquo;Add Sensor&rdquo; to register an installed fuel sensor.
                  </p>
                ) : (
                  <div className="mt-3 space-y-3">
                    {draftTank.sensors.map((sensor, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-1 items-end gap-3 rounded-xl border border-line bg-white p-3 sm:grid-cols-12"
                      >
                        <Input
                          label="Sensor ID"
                          value={sensor.sensorId}
                          onChange={(e) =>
                            handleUpdateSensor(idx, 'sensorId', e.target.value.toUpperCase())
                          }
                          placeholder="SNS-1001"
                          wrapperClassName="sm:col-span-4"
                        />

                        <Select
                          label="Sensor Type"
                          value={sensor.sensorType}
                          onChange={(e) => handleUpdateSensor(idx, 'sensorType', e.target.value)}
                          options={SENSOR_TYPE_OPTIONS}
                          wrapperClassName="sm:col-span-4"
                        />

                        <Input
                          label="Installed Date"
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

        {/* Form Footer Actions */}
        <Card.Footer className="bg-offwhite/60">
          <Button variant="secondary" onClick={handleReset}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" leftIcon={<Save className="h-4 w-4" />}>
            {isCreating ? 'Register Vehicle' : 'Save Changes'}
          </Button>
        </Card.Footer>
      </form>
    </Card>
  );
}

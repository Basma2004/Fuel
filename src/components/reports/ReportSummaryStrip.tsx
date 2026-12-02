'use client';

import React from 'react';
import {
  AlertTriangle,
  Banknote,
  Droplets,
  Fuel,
  Gauge,
  Route,
  Timer,
} from 'lucide-react';
import { formatEgp, formatNumber } from '@/lib/utils';

export interface ReportMetricsSummary {
  operatingHours: number;
  totalDistance: number;
  fuelRateKmPerL: number;
  refuelCount: number;
  totalRefueledLiters: number;
  leakEvents: number;
  leakedLiters: number;
  totalRefuelCostEgp: number;
  totalLeakCostEgp: number;
}

export interface ReportSummaryStripProps {
  metrics: ReportMetricsSummary;
}

export function ReportSummaryStrip({ metrics }: ReportSummaryStripProps) {
  return (
    <section
      aria-label="Report summary metrics"
      className="grid grid-cols-2 gap-3 sm:grid-cols-4"
    >
      <div className="rounded-card border border-line/80 bg-white px-4 py-3 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-ink-muted">Operating Hours</p>
          <Timer className="h-4 w-4 shrink-0 text-ocean-strong" aria-hidden="true" />
        </div>
        <p className="mt-1.5 text-lg font-bold text-ink">
          {formatNumber(metrics.operatingHours, Number.isInteger(metrics.operatingHours) ? 0 : 1)} hrs
        </p>
      </div>

      <div className="rounded-card border border-line/80 bg-white px-4 py-3 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-ink-muted">Total Distance</p>
          <Route className="h-4 w-4 shrink-0 text-ocean" aria-hidden="true" />
        </div>
        <p className="mt-1.5 text-lg font-bold text-ink">
          {formatNumber(metrics.totalDistance, 0)} km
        </p>
      </div>

      <div className="rounded-card border border-line/80 bg-white px-4 py-3 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-ink-muted">Fuel Rate (km/L)</p>
          <Gauge className="h-4 w-4 shrink-0 text-success-dark" aria-hidden="true" />
        </div>
        <p className="mt-1.5 text-lg font-bold text-success-dark">
          {metrics.fuelRateKmPerL.toFixed(2)} km/L
        </p>
      </div>

      <div className="rounded-card border border-line/80 bg-white px-4 py-3 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-ink-muted">Refueling Count</p>
          <Droplets className="h-4 w-4 shrink-0 text-royal" aria-hidden="true" />
        </div>
        <p className="mt-1.5 text-lg font-bold text-ink">
          {formatNumber(metrics.refuelCount, 0)} Events
        </p>
      </div>

      <div className="rounded-card border border-line/80 bg-white px-4 py-3 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-ink-muted">Total Refueled</p>
          <Fuel className="h-4 w-4 shrink-0 text-ocean-strong" aria-hidden="true" />
        </div>
        <p className="mt-1.5 text-lg font-bold text-ocean-strong">
          {formatNumber(metrics.totalRefueledLiters, 1)} Ltr
        </p>
      </div>

      <div className="rounded-card border border-line/80 bg-white px-4 py-3 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-ink-muted">Fuel Leak</p>
          <AlertTriangle
            className={
              metrics.leakEvents > 0
                ? 'h-4 w-4 shrink-0 text-danger'
                : 'h-4 w-4 shrink-0 text-ink-muted'
            }
            aria-hidden="true"
          />
        </div>
        <p
          className={
            metrics.leakEvents > 0
              ? 'mt-1.5 text-lg font-bold text-danger-dark'
              : 'mt-1.5 text-lg font-bold text-ink'
          }
        >
          {formatNumber(metrics.leakedLiters, 1)} Ltr
          <span className="ml-1.5 text-xs font-medium text-ink-muted">
            ({metrics.leakEvents} {metrics.leakEvents === 1 ? 'event' : 'events'})
          </span>
        </p>
      </div>

      <div className="rounded-card border border-line/80 bg-white px-4 py-3 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-ink-muted">Total Refuel Cost</p>
          <Banknote className="h-4 w-4 shrink-0 text-success-dark" aria-hidden="true" />
        </div>
        <p className="mt-1.5 text-lg font-bold text-ink">
          {formatEgp(metrics.totalRefuelCostEgp)}
        </p>
      </div>

      <div className="rounded-card border border-line/80 bg-white px-4 py-3 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-ink-muted">Total Leak Cost</p>
          <Banknote
            className={
              metrics.totalLeakCostEgp > 0
                ? 'h-4 w-4 shrink-0 text-danger'
                : 'h-4 w-4 shrink-0 text-ink-muted'
            }
            aria-hidden="true"
          />
        </div>
        <p
          className={
            metrics.totalLeakCostEgp > 0
              ? 'mt-1.5 text-lg font-bold text-danger-dark'
              : 'mt-1.5 text-lg font-bold text-ink'
          }
        >
          {formatEgp(metrics.totalLeakCostEgp)}
        </p>
      </div>
    </section>
  );
}

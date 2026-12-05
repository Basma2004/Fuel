'use client';

import React from 'react';
import {
  AlertTriangle,
  Banknote,
  Droplets,
  Flame,
  Fuel,
  Gauge,
  Route,
  Timer,
} from 'lucide-react';
import { useTranslation } from '@/components/providers/LanguageProvider';
import { formatEgp, formatNumber } from '@/lib/utils';

export interface ReportMetricsSummary {
  operatingHours: number;
  totalDistance: number;
  totalFuelConsumedLiters: number;
  totalFuelConsumedCostEgp: number;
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
  const { lang, t } = useTranslation();
  const isAr = lang === 'ar';

  return (
    <section
      aria-label={isAr ? 'ملخص مؤشرات التقرير' : 'Report summary metrics'}
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
    >
      <div className="rounded-card border border-line/80 bg-white px-4 py-3 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-ink-muted">
            {isAr ? 'ساعات التشغيل' : 'Operating Hours'}
          </p>
          <Timer className="h-4 w-4 shrink-0 text-ocean-strong" aria-hidden="true" />
        </div>
        <p className="mt-1.5 text-lg font-bold text-ink">
          {formatNumber(metrics.operatingHours, Number.isInteger(metrics.operatingHours) ? 0 : 1)}{' '}
          {t.common.hrs}
        </p>
      </div>

      <div className="rounded-card border border-line/80 bg-white px-4 py-3 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-ink-muted">
            {isAr ? 'إجمالي المسافة' : 'Total Distance'}
          </p>
          <Route className="h-4 w-4 shrink-0 text-ocean" aria-hidden="true" />
        </div>
        <p className="mt-1.5 text-lg font-bold text-ink">
          {formatNumber(metrics.totalDistance, 0)} {t.common.km}
        </p>
      </div>

      <div className="rounded-card border border-line/80 bg-white px-4 py-3 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-ink-muted">
            {isAr ? 'إجمالي الوقود المستهلك' : 'Total Fuel Consumed'}
          </p>
          <Flame className="h-4 w-4 shrink-0 text-warning-dark" aria-hidden="true" />
        </div>
        <p className="mt-1.5 text-lg font-bold text-ink">
          {formatNumber(metrics.totalFuelConsumedLiters, 1)} {t.common.ltr}
        </p>
      </div>

      <div className="rounded-card border border-line/80 bg-white px-4 py-3 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-ink-muted">
            {isAr ? 'إجمالي تكلفة الوقود المستهلك' : 'Total Fuel Consumed Cost'}
          </p>
          <Banknote className="h-4 w-4 shrink-0 text-ocean-strong" aria-hidden="true" />
        </div>
        <p className="mt-1.5 text-lg font-bold text-ocean-strong">
          {formatEgp(metrics.totalFuelConsumedCostEgp, 0, lang)}
        </p>
      </div>

      <div className="rounded-card border border-line/80 bg-white px-4 py-3 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-ink-muted">
            {isAr ? 'معدل استهلاك الوقود (كم/لتر)' : 'Fuel Rate (km/L)'}
          </p>
          <Gauge className="h-4 w-4 shrink-0 text-success-dark" aria-hidden="true" />
        </div>
        <p className="mt-1.5 text-lg font-bold text-success-dark">
          {metrics.fuelRateKmPerL.toFixed(2)} {t.common.kmPerL}
        </p>
      </div>

      <div className="rounded-card border border-line/80 bg-white px-4 py-3 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-ink-muted">
            {isAr ? 'عدد عمليات التزود' : 'Refueling Count'}
          </p>
          <Droplets className="h-4 w-4 shrink-0 text-royal" aria-hidden="true" />
        </div>
        <p className="mt-1.5 text-lg font-bold text-ink">
          {formatNumber(metrics.refuelCount, 0)} {t.common.events}
        </p>
      </div>

      <div className="rounded-card border border-line/80 bg-white px-4 py-3 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-ink-muted">
            {isAr ? 'إجمالي الوقود المُزوَّد' : 'Total Refueled'}
          </p>
          <Fuel className="h-4 w-4 shrink-0 text-ocean-strong" aria-hidden="true" />
        </div>
        <p className="mt-1.5 text-lg font-bold text-ocean-strong">
          {formatNumber(metrics.totalRefueledLiters, 1)} {t.common.ltr}
        </p>
      </div>

      <div className="rounded-card border border-line/80 bg-white px-4 py-3 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-ink-muted">
            {isAr ? 'تسريب الوقود' : 'Fuel Leak'}
          </p>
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
          {formatNumber(metrics.leakedLiters, 1)} {t.common.ltr}
          <span className="ms-1.5 text-xs font-medium text-ink-muted">
            ({metrics.leakEvents}{' '}
            {isAr
              ? metrics.leakEvents === 1
                ? 'حالة'
                : 'حالات'
              : metrics.leakEvents === 1
                ? 'event'
                : 'events'}
            )
          </span>
        </p>
      </div>

      <div className="rounded-card border border-line/80 bg-white px-4 py-3 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-ink-muted">
            {isAr ? 'إجمالي تكلفة التزود' : 'Total Refuel Cost'}
          </p>
          <Banknote className="h-4 w-4 shrink-0 text-success-dark" aria-hidden="true" />
        </div>
        <p className="mt-1.5 text-lg font-bold text-ink">
          {formatEgp(metrics.totalRefuelCostEgp, 0, lang)}
        </p>
      </div>

      <div className="rounded-card border border-line/80 bg-white px-4 py-3 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-ink-muted">
            {isAr ? 'إجمالي تكلفة التسريب' : 'Total Leak Cost'}
          </p>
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
          {formatEgp(metrics.totalLeakCostEgp, 0, lang)}
        </p>
      </div>
    </section>
  );
}

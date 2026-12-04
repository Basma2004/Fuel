'use client';

import React, { useId, useMemo, useState } from 'react';
import { format, isValid, parseISO } from 'date-fns';
import {
  Area,
  AreaChart as RechartsAreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTranslation } from '@/components/providers/LanguageProvider';
import { localizeDateString, type Language } from '@/lib/i18n';
import type { TimeSeriesDataPoint } from '@/types';
import { formatCurrency, formatEgp, formatNumber } from '@/lib/utils';
import { ChartCard } from './ChartCard';

export type AreaChartValueType =
  | 'liters'
  | 'currency'
  | 'egp'
  | 'egpPerKm'
  | 'egpPerHr'
  | 'hours'
  | 'km'
  | 'kmPerL'
  | 'lPer100km'
  | 'count';

export interface AreaChartProps {
  title: string;
  subtitle?: string;
  data: TimeSeriesDataPoint[];
  color?: string;
  valueType?: AreaChartValueType;
  aggregation?: 'sum' | 'average';
  showTimeframeToggle?: boolean;
  loading?: boolean;
  className?: string;
}

interface ChartPoint {
  label: string;
  fullLabel: string;
  value: number;
}

interface UnitLabels {
  ltr: string;
  hrs: string;
  km: string;
  kmPerL: string;
  lPer100km: string;
  events: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    value?: number;
    payload?: ChartPoint;
  }>;
  valueType: AreaChartValueType;
  color: string;
  units: UnitLabels;
  lang: Language;
}

function isDateTimeString(raw: string): boolean {
  return raw.includes('T');
}

function formatDateLabel(isoDate: string, lang: Language): string {
  try {
    const parsed = parseISO(isoDate);
    if (!isValid(parsed)) return localizeDateString(isoDate, lang);
    if (isDateTimeString(isoDate)) {
      return format(parsed, 'HH:mm');
    }
    return localizeDateString(format(parsed, 'MMM d'), lang);
  } catch {
    return localizeDateString(isoDate, lang);
  }
}

function formatFullDateLabel(isoDate: string, lang: Language): string {
  try {
    const parsed = parseISO(isoDate);
    if (!isValid(parsed)) return localizeDateString(isoDate, lang);
    if (isDateTimeString(isoDate)) {
      return localizeDateString(format(parsed, 'dd MMM yyyy, hh:mm a'), lang);
    }
    return localizeDateString(format(parsed, 'dd MMM yyyy'), lang);
  } catch {
    return localizeDateString(isoDate, lang);
  }
}

function formatYAxisTick(
  value: number,
  valueType: AreaChartValueType,
  lang: Language
): string {
  const isAr = lang === 'ar';
  const egp = isAr ? 'ج.م' : 'EGP';
  const kSuffix = isAr ? 'ألف' : 'k';
  const mSuffix = isAr ? 'م' : 'M';
  if (valueType === 'currency') {
    if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
    if (value >= 1000) return `₹${Math.round(value / 1000)}k`;
    return `₹${value}`;
  }
  if (valueType === 'egp') {
    if (value >= 1000000) return `${egp} ${(value / 1000000).toFixed(1)}${mSuffix}`;
    if (value >= 1000) return `${egp} ${(value / 1000).toFixed(1)}${kSuffix}`;
    return `${egp} ${Math.round(value)}`;
  }
  if (valueType === 'egpPerKm') {
    return `${egp} ${value.toFixed(2)}`;
  }
  if (valueType === 'egpPerHr') {
    return `${egp} ${Math.round(value)}`;
  }
  if (valueType === 'kmPerL' || valueType === 'lPer100km') {
    return Number.isInteger(value) ? String(value) : value.toFixed(1);
  }
  if (valueType === 'hours') {
    if (value >= 1000) return `${(value / 1000).toFixed(1)}${kSuffix}`;
    return isAr ? `${Math.round(value)} س` : `${Math.round(value)}h`;
  }
  if (value >= 1000) return `${(value / 1000).toFixed(1)}${kSuffix}`;
  return String(Math.round(value));
}

function formatValueWithUnit(
  value: number,
  valueType: AreaChartValueType,
  units: UnitLabels,
  lang: Language
): string {
  const isAr = lang === 'ar';
  switch (valueType) {
    case 'currency':
      return formatCurrency(value);
    case 'egp':
      return formatEgp(value, 0, lang);
    case 'egpPerKm':
      return isAr
        ? `ج.م ${value.toFixed(2)}/كم`
        : `EGP ${value.toFixed(2)}/km`;
    case 'egpPerHr':
      return isAr
        ? `ج.م ${value.toFixed(2)}/ساعة`
        : `EGP ${value.toFixed(2)}/hr`;
    case 'liters':
      return `${formatNumber(value)} ${units.ltr}`;
    case 'hours':
      return `${formatNumber(value, 1)} ${units.hrs}`;
    case 'km':
      return `${formatNumber(value, 0)} ${units.km}`;
    case 'kmPerL':
      return `${value.toFixed(2)} ${units.kmPerL}`;
    case 'lPer100km':
      return `${value.toFixed(2)} ${units.lPer100km}`;
    case 'count':
      return `${formatNumber(value, 0)} ${units.events}`;
  }
}

function AreaTooltip({ active, payload, valueType, color, units, lang }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const point = payload[0];
  const rawVal = Number(point.value ?? 0);
  const formatted = formatValueWithUnit(rawVal, valueType, units, lang);

  return (
    <div
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className="rounded-xl border border-line bg-white px-3.5 py-2.5 shadow-panel"
    >
      <p className="text-xs font-medium text-ink-muted">{point.payload?.fullLabel}</p>
      <div className="mt-1 flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: color }}
          aria-hidden="true"
        />
        <span className="text-sm font-bold text-ink">{formatted}</span>
      </div>
    </div>
  );
}

export function AreaChart({
  title,
  subtitle,
  data,
  color = '#2A7EBD',
  valueType = 'liters',
  aggregation,
  showTimeframeToggle = true,
  loading = false,
  className,
}: AreaChartProps) {
  const { lang, t } = useTranslation();
  const isAr = lang === 'ar';
  const [timeframe, setTimeframe] = useState<'daily' | 'weekly'>('daily');
  const rawId = useId();
  const gradientId = `area-grad-${rawId.replace(/:/g, '')}`;

  const units = useMemo<UnitLabels>(
    () => ({
      ltr: t.common.ltr,
      hrs: t.common.hrs,
      km: t.common.km,
      kmPerL: t.common.kmPerL,
      lPer100km: t.common.lPer100km,
      events: t.common.events,
    }),
    [t]
  );

  const timeframeTabs = useMemo(
    () => [
      { key: 'daily', label: t.dashboard.daily },
      { key: 'weekly', label: t.dashboard.weekly },
    ],
    [t]
  );

  const effectiveAggregation: 'sum' | 'average' =
    aggregation ??
    (valueType === 'kmPerL' ||
    valueType === 'lPer100km' ||
    valueType === 'egpPerKm' ||
    valueType === 'egpPerHr'
      ? 'average'
      : 'sum');

  const chartData = useMemo<ChartPoint[]>(() => {
    if (!showTimeframeToggle || timeframe === 'daily') {
      return data.map((point) => ({
        label: formatDateLabel(point.date, lang),
        fullLabel: formatFullDateLabel(point.date, lang),
        value: point.value,
      }));
    }

    if (data.length === 0) return [];

    const isIntraday = isDateTimeString(data[0].date);
    const bucketSize = isIntraday ? Math.max(2, Math.ceil(data.length / 4)) : 7;
    const buckets: ChartPoint[] = [];

    for (let i = 0; i < data.length; i += bucketSize) {
      const slice = data.slice(i, i + bucketSize);
      const sum = slice.reduce((acc, item) => acc + item.value, 0);
      const aggregated =
        effectiveAggregation === 'average'
          ? Number((sum / slice.length).toFixed(2))
          : valueType === 'hours'
            ? Number(sum.toFixed(1))
            : Math.round(sum);

      const groupNum = Math.floor(i / bucketSize) + 1;
      const startLabel = formatDateLabel(slice[0].date, lang);
      const endLabel = formatDateLabel(slice[slice.length - 1].date, lang);
      const weekCode = isAr ? `أ${groupNum}` : `W${groupNum}`;

      buckets.push({
        label: isIntraday ? `${startLabel}–${endLabel}` : weekCode,
        fullLabel: isIntraday
          ? `${formatFullDateLabel(slice[0].date, lang)} – ${formatDateLabel(slice[slice.length - 1].date, lang)}`
          : `${weekCode} (${startLabel} – ${endLabel})`,
        value: aggregated,
      });
    }
    return buckets;
  }, [data, timeframe, showTimeframeToggle, effectiveAggregation, valueType, lang, isAr]);

  const activeTimeframeLabel = timeframe === 'weekly' ? t.dashboard.weekly : t.dashboard.daily;

  return (
    <ChartCard
      title={title}
      subtitle={subtitle}
      tabs={showTimeframeToggle ? timeframeTabs : undefined}
      activeTab={showTimeframeToggle ? timeframe : undefined}
      onTabChange={
        showTimeframeToggle
          ? (key) => setTimeframe(key === 'weekly' ? 'weekly' : 'daily')
          : undefined
      }
      loading={loading}
      ariaLabel={
        showTimeframeToggle
          ? `${title} (${activeTimeframeLabel})`
          : title
      }
      className={className}
    >
      <div dir="ltr" className="w-full">
        <ResponsiveContainer width="100%" height={290}>
          <RechartsAreaChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 4 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.28} />
                <stop offset="95%" stopColor={color} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#DDE3EA" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: '#4A5872' }}
              tickLine={false}
              axisLine={{ stroke: '#DDE3EA' }}
              minTickGap={24}
            />
            <YAxis
              tick={{ fontSize: 11, fill: '#4A5872' }}
              tickLine={false}
              axisLine={false}
              width={
                valueType === 'egp' || valueType === 'egpPerKm' || valueType === 'egpPerHr'
                  ? 76
                  : 56
              }
              tickFormatter={(val: number) => formatYAxisTick(val, valueType, lang)}
            />
            <Tooltip
              content={
                <AreaTooltip valueType={valueType} color={color} units={units} lang={lang} />
              }
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke={color}
              strokeWidth={2.5}
              fillOpacity={1}
              fill={`url(#${gradientId})`}
              activeDot={{ r: 5, strokeWidth: 2, stroke: '#FFFFFF', fill: color }}
            />
          </RechartsAreaChart>
        </ResponsiveContainer>
      </div>

      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">{isAr ? 'الفترة' : 'Period'}</th>
            <th scope="col">
              {valueType === 'currency' ||
              valueType === 'egp' ||
              valueType === 'egpPerKm' ||
              valueType === 'egpPerHr'
                ? isAr
                  ? 'التكلفة'
                  : 'Cost'
                : isAr
                  ? 'القيمة'
                  : 'Value'}
            </th>
          </tr>
        </thead>
        <tbody>
          {chartData.map((point) => (
            <tr key={point.fullLabel}>
              <td>{point.fullLabel}</td>
              <td>{formatValueWithUnit(point.value, valueType, units, lang)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ChartCard>
  );
}

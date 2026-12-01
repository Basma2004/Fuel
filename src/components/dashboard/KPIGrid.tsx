'use client';

import React from 'react';
import { FileText, Fuel, Gauge, IndianRupee, Truck } from 'lucide-react';
import { useTranslation } from '@/components/providers/LanguageProvider';
import { ErrorState, Skeleton } from '@/components/ui';
import { useSimulatedFetch } from '@/hooks/useSimulatedFetch';
import {
  translateKpiSubtitle,
  translateKpiTitle,
  translateKpiValue,
} from '@/lib/i18n';
import { api } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';
import type { KPICard as KPICardData } from '@/types';
import { KPICard } from './KPICard';

interface KPIVisualMeta {
  icon: React.ReactNode;
  iconBg: string;
  positiveIsGood: boolean;
}

const KPI_VISUAL_MAP: Record<string, KPIVisualMeta> = {
  'total-fuel-cost': {
    icon: <IndianRupee className="h-5 w-5" />,
    iconBg: 'bg-primary-50 text-ocean-strong',
    positiveIsGood: false,
  },
  'total-fuel-consumption': {
    icon: <Fuel className="h-5 w-5" />,
    iconBg: 'bg-[#E6F4F5] text-turquoise-deep',
    positiveIsGood: false,
  },
  'average-mileage': {
    icon: <Gauge className="h-5 w-5" />,
    iconBg: 'bg-success-light text-success-dark',
    positiveIsGood: true,
  },
  'total-vehicles': {
    icon: <Truck className="h-5 w-5" />,
    iconBg: 'bg-navy/10 text-navy',
    positiveIsGood: true,
  },
  'total-fuel-entries': {
    icon: <FileText className="h-5 w-5" />,
    iconBg: 'bg-[#ECEFFA] text-royal',
    positiveIsGood: true,
  },
};

export interface KPIGridProps {
  onDataLoaded?: (kpis: KPICardData[]) => void;
}

export function KPIGrid({ onDataLoaded }: KPIGridProps) {
  const filters = useAppStore((s) => s.filters);
  const { lang, t } = useTranslation();

  const { data, loading, error, refetch } = useSimulatedFetch(async () => {
    const result = await api.getKPIs(filters);
    onDataLoaded?.(result);
    return result;
  }, [filters.dateRange.start, filters.dateRange.end, filters.vehicleGroup, filters.customFilter]);

  if (loading) {
    return (
      <section aria-label="Key Performance Indicators" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, idx) => (
          <Skeleton key={idx} variant="card" />
        ))}
      </section>
    );
  }

  if (error || !data) {
    return (
      <ErrorState
        compact
        title={t.dashboard.loadKpisError}
        message={error ?? t.common.errorMessage}
        onRetry={refetch}
      />
    );
  }

  return (
    <section
      aria-label="Key Performance Indicators"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
    >
      {data.map((kpi) => {
        const visual = KPI_VISUAL_MAP[kpi.id] ?? {
          icon: <Fuel className="h-5 w-5" />,
          iconBg: 'bg-primary-50 text-ocean-strong',
          positiveIsGood: true,
        };

        return (
          <KPICard
            key={kpi.id}
            title={translateKpiTitle(kpi.id, kpi.title, lang)}
            value={translateKpiValue(kpi.id, kpi.formattedValue, lang)}
            changePercent={kpi.changePercent}
            changeDirection={kpi.changeDirection}
            subtitle={translateKpiSubtitle(kpi.comparedTo, lang)}
            icon={visual.icon}
            iconContainerClassName={visual.iconBg}
            positiveIsGood={visual.positiveIsGood}
          />
        );
      })}
    </section>
  );
}

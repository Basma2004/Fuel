'use client';

import React from 'react';
import { Check, CheckCircle2, Cpu, Download, FileJson } from 'lucide-react';
import { Badge, Button, Card, Tooltip } from '@/components/ui';

export interface ReportPageLayoutProps {
  title: string;
  subtitle: string;
  onExport: () => void;
  onExportJSON?: () => void;
  exporting?: boolean;
  exportedFormat?: 'csv' | 'json' | null;
  exportDisabled?: boolean;
  mlBadge?: boolean;
  mlBadgeTooltip?: string;
  filterControls?: React.ReactNode;
  summaryStats?: React.ReactNode;
  pagination?: React.ReactNode;
  children: React.ReactNode;
}

export function ReportPageLayout({
  title,
  subtitle,
  onExport,
  onExportJSON,
  exporting = false,
  exportedFormat = null,
  exportDisabled = false,
  mlBadge = true,
  mlBadgeTooltip = 'This structured dataset feeds AI fuel forecasting and anomaly detection models.',
  filterControls,
  summaryStats,
  pagination,
  children,
}: ReportPageLayoutProps) {
  return (
    <div className="space-y-5">
      {/* Page Title & Badges */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-ink">{title}</h2>
          <p className="mt-1 text-sm text-ink-muted">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Tooltip
            content="Trip-based reporting: analytical data is logged and included only after each trip is completed."
            position="left"
          >
            <Badge
              variant="success"
              icon={<CheckCircle2 className="h-3.5 w-3.5" />}
              className="cursor-help border border-success/30 px-3 py-1.5 text-xs font-semibold"
            >
              Completed Trips Only
            </Badge>
          </Tooltip>

          {mlBadge ? (
            <Tooltip content={mlBadgeTooltip} position="left">
              <Badge
                variant="info"
                icon={<Cpu className="h-3.5 w-3.5" />}
                className="cursor-help border border-ocean/20 px-3 py-1.5 text-xs font-semibold"
              >
                + ML Model Input
              </Badge>
            </Tooltip>
          ) : null}
        </div>
      </div>

      {/* Optional Quick Summary Row */}
      {summaryStats ? <div>{summaryStats}</div> : null}

      {/* Filter & Export Controls Bar */}
      <section
        aria-label="Report filters and export actions"
        className="flex flex-wrap items-end justify-between gap-3 rounded-card border border-line/80 bg-white p-4 shadow-card"
      >
        <div className="flex flex-wrap items-end gap-3">{filterControls}</div>

        <div className="flex flex-wrap items-center gap-2">
          {onExportJSON ? (
            <Button
              variant="secondary"
              size="md"
              disabled={exportDisabled || exporting}
              onClick={onExportJSON}
              leftIcon={
                exportedFormat === 'json' ? (
                  <Check className="h-4 w-4 text-success-dark" />
                ) : (
                  <FileJson className="h-4 w-4" />
                )
              }
            >
              {exportedFormat === 'json' ? 'JSON Saved' : 'JSON'}
            </Button>
          ) : null}

          <Button
            variant="primary"
            size="md"
            loading={exporting}
            disabled={exportDisabled}
            onClick={onExport}
            leftIcon={
              exportedFormat === 'csv' ? (
                <Check className="h-4 w-4" />
              ) : (
                <Download className="h-4 w-4" />
              )
            }
          >
            {exportedFormat === 'csv' ? 'Exported CSV' : '+ Flexible Export'}
          </Button>
        </div>
      </section>

      {/* Main Data Table Card */}
      <Card noPadding>
        {children}
        {pagination ? <Card.Footer className="bg-offwhite/60">{pagination}</Card.Footer> : null}
      </Card>
    </div>
  );
}

'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Calendar, ChevronDown } from 'lucide-react';
import { format, parseISO, isValid } from 'date-fns';
import { useTranslation } from '@/components/providers/LanguageProvider';
import { localizeDateString, type Language } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export interface DateRangePickerProps {
  startDate: string; // ISO date string: YYYY-MM-DD
  endDate: string;   // ISO date string: YYYY-MM-DD
  onChange: (start: string, end: string) => void;
  className?: string;
  ariaLabel?: string;
}

const PRESETS = [
  { labelEn: 'May 2025 (Default)', labelAr: 'مايو 2025 (الافتراضي)', start: '2025-05-01', end: '2025-05-31' },
  { labelEn: 'Last 7 Days of May', labelAr: 'آخر 7 أيام من مايو', start: '2025-05-25', end: '2025-05-31' },
  { labelEn: 'April 2025', labelAr: 'أبريل 2025', start: '2025-04-01', end: '2025-04-30' },
  { labelEn: 'Q2 2025', labelAr: 'الربع الثاني 2025', start: '2025-04-01', end: '2025-06-30' },
  { labelEn: 'Full Year 2025', labelAr: 'عام 2025 بالكامل', start: '2025-01-01', end: '2025-12-31' },
] as const;

function formatDisplayDate(isoDate: string, lang: Language): string {
  try {
    const parsed = parseISO(isoDate);
    if (!isValid(parsed)) return isoDate;
    return localizeDateString(format(parsed, 'dd MMM yyyy'), lang);
  } catch {
    return isoDate;
  }
}

export function DateRangePicker({
  startDate,
  endDate,
  onChange,
  className,
  ariaLabel,
}: DateRangePickerProps) {
  const { lang, t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [draftStart, setDraftStart] = useState(startDate);
  const [draftEnd, setDraftEnd] = useState(endDate);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraftStart(startDate);
    setDraftEnd(endDate);
  }, [startDate, endDate]);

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

  const handleApply = () => {
    if (draftStart && draftEnd) {
      if (draftStart <= draftEnd) {
        onChange(draftStart, draftEnd);
      } else {
        onChange(draftEnd, draftStart);
      }
    }
    setOpen(false);
  };

  const handlePresetSelect = (start: string, end: string) => {
    setDraftStart(start);
    setDraftEnd(end);
    onChange(start, end);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className={cn('relative inline-block', className)}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={ariaLabel ?? (lang === 'ar' ? 'اختر نطاق التاريخ' : 'Select date range')}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={cn(
          'inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white px-3.5 text-sm font-medium text-ink shadow-sm',
          'transition-colors hover:border-slate hover:bg-offwhite',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean focus-visible:ring-offset-2'
        )}
      >
        <Calendar className="h-4 w-4 text-primary-500 shrink-0" aria-hidden="true" />
        <span className="whitespace-nowrap">
          {formatDisplayDate(startDate, lang)} - {formatDisplayDate(endDate, lang)}
        </span>
        <ChevronDown
          className={cn(
            'h-4 w-4 text-gray-400 transition-transform duration-150 shrink-0',
            open && 'rotate-180'
          )}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label={lang === 'ar' ? 'منتقي نطاق التاريخ' : 'Date range selector'}
          className="absolute start-0 z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-card border border-line bg-white p-4 shadow-lift animate-fadeIn sm:w-80"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
            {t.common.quickRanges}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {PRESETS.map((preset) => {
              const isSelected = startDate === preset.start && endDate === preset.end;
              const label = lang === 'ar' ? preset.labelAr : preset.labelEn;
              return (
                <button
                  key={preset.labelEn}
                  type="button"
                  onClick={() => handlePresetSelect(preset.start, preset.end)}
                  className={cn(
                    'rounded-btn px-2.5 py-1 text-xs font-medium transition-colors',
                    isSelected
                      ? 'bg-primary-50 text-primary-600 ring-1 ring-primary-200'
                      : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="mt-4 border-t border-gray-100 pt-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              {t.common.customRange}
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1 text-xs text-gray-600">
                {t.common.startDate}
                <input
                  type="date"
                  value={draftStart}
                  onChange={(e) => setDraftStart(e.target.value)}
                  className="h-9 rounded-btn border border-gray-300 px-2 text-xs text-gray-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-gray-600">
                {t.common.endDate}
                <input
                  type="date"
                  value={draftEnd}
                  onChange={(e) => setDraftEnd(e.target.value)}
                  className="h-9 rounded-btn border border-gray-300 px-2 text-xs text-gray-900 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                />
              </label>
            </div>
            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-btn px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                onClick={handleApply}
                className="rounded-btn bg-ocean-strong px-3 py-1.5 text-xs font-medium text-white hover:bg-royal"
              >
                {t.common.apply}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

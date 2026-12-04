'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  format,
  isSameDay,
  isValid,
  parseISO,
  startOfDay,
  startOfMonth,
  subDays,
  subHours,
} from 'date-fns';
import { CalendarClock, ChevronDown } from 'lucide-react';
import { useTranslation } from '@/components/providers/LanguageProvider';
import { localizeDateString, type Language } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export interface DateTimePeriodPickerProps {
  startDateTime: string; // yyyy-MM-dd'T'HH:mm
  endDateTime: string;   // yyyy-MM-dd'T'HH:mm
  onChange: (start: string, end: string) => void;
  className?: string;
  ariaLabel?: string;
}

const INPUT_FORMAT = "yyyy-MM-dd'T'HH:mm";

export function formatDateTimePeriod(
  start: string,
  end: string,
  lang: Language = 'en'
): string {
  if (!start || !end) return lang === 'ar' ? 'الفترة الحالية' : 'Current Period';
  try {
    const startParsed = parseISO(start);
    const endParsed = parseISO(end);
    if (!isValid(startParsed) || !isValid(endParsed)) {
      return `${start} – ${end}`;
    }
    if (isSameDay(startParsed, endParsed)) {
      const formatted = `${format(startParsed, 'dd MMM yyyy')} · ${format(startParsed, 'hh:mm a')} – ${format(endParsed, 'hh:mm a')}`;
      return localizeDateString(formatted, lang);
    }
    const formatted = `${format(startParsed, 'dd MMM yyyy, hh:mm a')} – ${format(endParsed, 'dd MMM yyyy, hh:mm a')}`;
    return localizeDateString(formatted, lang);
  } catch {
    return `${start} – ${end}`;
  }
}

export function getDefaultTodayPeriod(): { start: string; end: string } {
  const now = new Date();
  return {
    start: format(startOfDay(now), INPUT_FORMAT),
    end: format(now, INPUT_FORMAT),
  };
}

interface PeriodPreset {
  id: string;
  labelEn: string;
  labelAr: string;
  getRange: () => { start: string; end: string };
}

const PERIOD_PRESETS: PeriodPreset[] = [
  {
    id: 'today',
    labelEn: 'Today',
    labelAr: 'اليوم',
    getRange: () => {
      const now = new Date();
      return {
        start: format(startOfDay(now), INPUT_FORMAT),
        end: format(now, INPUT_FORMAT),
      };
    },
  },
  {
    id: 'last-6h',
    labelEn: 'Last 6 Hours',
    labelAr: 'آخر 6 ساعات',
    getRange: () => {
      const now = new Date();
      return {
        start: format(subHours(now, 6), INPUT_FORMAT),
        end: format(now, INPUT_FORMAT),
      };
    },
  },
  {
    id: 'last-24h',
    labelEn: 'Last 24 Hours',
    labelAr: 'آخر 24 ساعة',
    getRange: () => {
      const now = new Date();
      return {
        start: format(subHours(now, 24), INPUT_FORMAT),
        end: format(now, INPUT_FORMAT),
      };
    },
  },
  {
    id: 'last-7d',
    labelEn: 'Last 7 Days',
    labelAr: 'آخر 7 أيام',
    getRange: () => {
      const now = new Date();
      return {
        start: format(subDays(now, 7), INPUT_FORMAT),
        end: format(now, INPUT_FORMAT),
      };
    },
  },
  {
    id: 'last-30d',
    labelEn: 'Last 30 Days',
    labelAr: 'آخر 30 يومًا',
    getRange: () => {
      const now = new Date();
      return {
        start: format(subDays(now, 30), INPUT_FORMAT),
        end: format(now, INPUT_FORMAT),
      };
    },
  },
  {
    id: 'this-month',
    labelEn: 'This Month',
    labelAr: 'هذا الشهر',
    getRange: () => {
      const now = new Date();
      return {
        start: format(startOfMonth(now), INPUT_FORMAT),
        end: format(now, INPUT_FORMAT),
      };
    },
  },
];

export function DateTimePeriodPicker({
  startDateTime,
  endDateTime,
  onChange,
  className,
  ariaLabel,
}: DateTimePeriodPickerProps) {
  const { lang, t } = useTranslation();
  const isAr = lang === 'ar';
  const [open, setOpen] = useState(false);
  const [activePreset, setActivePreset] = useState<string>('today');
  const [draftStart, setDraftStart] = useState(startDateTime);
  const [draftEnd, setDraftEnd] = useState(endDateTime);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraftStart(startDateTime);
    setDraftEnd(endDateTime);
  }, [startDateTime, endDateTime]);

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

  const handlePresetClick = (preset: PeriodPreset) => {
    const { start, end } = preset.getRange();
    setDraftStart(start);
    setDraftEnd(end);
    setActivePreset(preset.id);
    onChange(start, end);
    setOpen(false);
  };

  const handleApply = () => {
    if (draftStart && draftEnd) {
      setActivePreset('custom');
      if (draftStart <= draftEnd) {
        onChange(draftStart, draftEnd);
      } else {
        onChange(draftEnd, draftStart);
      }
    }
    setOpen(false);
  };

  return (
    <div ref={containerRef} className={cn('relative inline-block', className)}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={ariaLabel ?? (isAr ? 'اختر الفترة الزمنية بالتاريخ والوقت' : 'Select date and time period')}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={cn(
          'inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white px-3.5 text-sm font-medium text-ink shadow-sm',
          'transition-colors hover:border-slate hover:bg-offwhite',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean focus-visible:ring-offset-2'
        )}
      >
        <CalendarClock className="h-4 w-4 shrink-0 text-ocean-strong" aria-hidden="true" />
        <span className="whitespace-nowrap">
          {formatDateTimePeriod(startDateTime, endDateTime, lang)}
        </span>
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
          aria-label={isAr ? 'اختيار الفترة الزمنية' : 'Date and time period selector'}
          className="absolute start-0 z-30 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-card border border-line bg-white p-4 shadow-lift animate-fadeIn sm:w-[26rem]"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            {isAr ? 'فترات زمنية سريعة' : 'Quick Time Periods'}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {PERIOD_PRESETS.map((preset) => {
              const isSelected = activePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePresetClick(preset)}
                  className={cn(
                    'rounded-btn px-2.5 py-1 text-xs font-medium transition-colors',
                    isSelected
                      ? 'bg-primary-50 text-ocean-strong ring-1 ring-primary-200'
                      : 'bg-gray-50 text-ink-muted hover:bg-gray-100 hover:text-ink'
                  )}
                >
                  {isAr ? preset.labelAr : preset.labelEn}
                </button>
              );
            })}
          </div>

          <div className="mt-4 border-t border-line/70 pt-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              {isAr ? 'فترة مخصصة' : 'Custom Period'}
            </p>
            <div className="mt-2.5 space-y-2.5">
              <label className="flex flex-col gap-1 text-xs font-medium text-ink-muted">
                {isAr ? 'من (التاريخ والوقت)' : 'From (Date & Time)'}
                <input
                  type="datetime-local"
                  value={draftStart}
                  onChange={(e) => setDraftStart(e.target.value)}
                  className="h-9 rounded-btn border border-line bg-white px-2.5 text-xs font-medium text-ink focus:border-ocean focus:outline-none focus:ring-2 focus:ring-ocean/20"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs font-medium text-ink-muted">
                {isAr ? 'إلى (التاريخ والوقت)' : 'To (Date & Time)'}
                <input
                  type="datetime-local"
                  value={draftEnd}
                  onChange={(e) => setDraftEnd(e.target.value)}
                  className="h-9 rounded-btn border border-line bg-white px-2.5 text-xs font-medium text-ink focus:border-ocean focus:outline-none focus:ring-2 focus:ring-ocean/20"
                />
              </label>
            </div>

            <div className="mt-3.5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-btn px-3 py-1.5 text-xs font-medium text-ink-muted hover:bg-gray-100 hover:text-ink"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                onClick={handleApply}
                className="rounded-btn bg-ocean-strong px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-royal"
              >
                {isAr ? 'تطبيق الفترة' : 'Apply Period'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

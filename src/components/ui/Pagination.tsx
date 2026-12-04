'use client';

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from '@/components/providers/LanguageProvider';
import { cn } from '@/lib/utils';

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalItems?: number;
  pageSize?: number;
  className?: string;
}

function getVisiblePages(currentPage: number, totalPages: number): (number | 'ellipsis')[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages: (number | 'ellipsis')[] = [1];

  if (currentPage > 3) {
    pages.push('ellipsis');
  }

  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  for (let p = start; p <= end; p++) {
    pages.push(p);
  }

  if (currentPage < totalPages - 2) {
    pages.push('ellipsis');
  }

  pages.push(totalPages);
  return pages;
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  pageSize,
  className,
}: PaginationProps) {
  const { lang, t } = useTranslation();

  if (totalPages <= 1 && totalItems === undefined) {
    return null;
  }

  const safeTotalPages = Math.max(1, totalPages);
  const pages = getVisiblePages(currentPage, safeTotalPages);

  const rangeStart =
    totalItems !== undefined && pageSize !== undefined
      ? totalItems === 0
        ? 0
        : (currentPage - 1) * pageSize + 1
      : null;
  const rangeEnd =
    totalItems !== undefined && pageSize !== undefined
      ? Math.min(currentPage * pageSize, totalItems)
      : null;

  return (
    <nav
      aria-label={lang === 'ar' ? 'التنقل بين الصفحات' : 'Pagination'}
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 px-1 py-2 text-sm',
        className
      )}
    >
      {rangeStart !== null && rangeEnd !== null && totalItems !== undefined ? (
        <p className="text-xs text-gray-500">
          {t.common.showing} <span className="font-medium text-gray-700">{rangeStart}</span>{' '}
          {t.common.to} <span className="font-medium text-gray-700">{rangeEnd}</span>{' '}
          {t.common.of} <span className="font-medium text-gray-700">{totalItems}</span>{' '}
          {t.common.results}
        </p>
      ) : (
        <p className="text-xs text-gray-500">
          {t.common.page} <span className="font-medium text-gray-700">{currentPage}</span>{' '}
          {t.common.of} <span className="font-medium text-gray-700">{safeTotalPages}</span>
        </p>
      )}

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          aria-label={t.common.previous}
          className={cn(
            'inline-flex h-8 items-center gap-1 rounded-btn border border-gray-300 bg-white px-2.5 text-xs font-medium text-gray-700',
            'transition-colors hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
            'disabled:pointer-events-none disabled:opacity-40'
          )}
        >
          <ChevronLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
          <span className="hidden sm:inline">{t.common.previous}</span>
        </button>

        <div className="flex items-center gap-1">
          {pages.map((item, idx) =>
            item === 'ellipsis' ? (
              <span
                key={`ellipsis-${idx}`}
                className="inline-flex h-8 w-8 items-center justify-center text-xs text-gray-400"
                aria-hidden="true"
              >
                &hellip;
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => onPageChange(item)}
                aria-label={`${t.common.page} ${item}`}
                aria-current={item === currentPage ? 'page' : undefined}
                className={cn(
                  'inline-flex h-8 min-w-[2rem] items-center justify-center rounded-btn px-2 text-xs font-medium transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
                  item === currentPage
                    ? 'bg-primary-500 text-white shadow-sm'
                    : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                )}
              >
                {item}
              </button>
            )
          )}
        </div>

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= safeTotalPages}
          aria-label={t.common.next}
          className={cn(
            'inline-flex h-8 items-center gap-1 rounded-btn border border-gray-300 bg-white px-2.5 text-xs font-medium text-gray-700',
            'transition-colors hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
            'disabled:pointer-events-none disabled:opacity-40'
          )}
        >
          <span className="hidden sm:inline">{t.common.next}</span>
          <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}

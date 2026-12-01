'use client';

import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { useTranslation } from '@/components/providers/LanguageProvider';
import { cn } from '@/lib/utils';
import { EmptyState } from './EmptyState';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  accessor?: keyof T | ((row: T) => unknown);
  render?: (value: unknown, row: T, index: number) => React.ReactNode;
  sortable?: boolean;
  align?: 'left' | 'center' | 'right';
  width?: string;
  className?: string;
  headerClassName?: string;
}

export type Column<T> = DataTableColumn<T>;

export type SortDirection = 'asc' | 'desc';

export interface SortState {
  key: string;
  direction: SortDirection;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  sortable?: boolean;
  defaultSort?: SortState;
  rowKey?: (row: T, index: number) => string | number;
  rowClassName?: (row: T, index: number) => string;
  onRowClick?: (row: T) => void;
  emptyMessage?: string;
  caption?: string;
  className?: string;
}

function getCellValue<T>(row: T, col: DataTableColumn<T>): unknown {
  if (typeof col.accessor === 'function') {
    return col.accessor(row);
  }
  const key = (col.accessor ?? col.key) as keyof T;
  return row[key];
}

function compareValues(a: unknown, b: unknown, direction: SortDirection): number {
  if (a === b) return 0;
  if (a === null || a === undefined) return 1;
  if (b === null || b === undefined) return -1;

  let result = 0;
  if (typeof a === 'number' && typeof b === 'number') {
    result = a - b;
  } else if (typeof a === 'boolean' && typeof b === 'boolean') {
    result = Number(a) - Number(b);
  } else {
    result = String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
  }

  return direction === 'asc' ? result : -result;
}

const alignClasses = {
  left: 'text-start',
  center: 'text-center',
  right: 'text-end',
} as const;

export function DataTable<T>({
  columns,
  data,
  sortable = false,
  defaultSort,
  rowKey,
  rowClassName,
  onRowClick,
  emptyMessage,
  caption,
  className,
}: DataTableProps<T>) {
  const { t } = useTranslation();
  const [sortState, setSortState] = useState<SortState | null>(defaultSort ?? null);

  const handleSort = (col: DataTableColumn<T>) => {
    const canSort = col.sortable ?? sortable;
    if (!canSort) return;

    setSortState((prev) => {
      if (prev && prev.key === col.key) {
        if (prev.direction === 'asc') {
          return { key: col.key, direction: 'desc' };
        }
        return null;
      }
      return { key: col.key, direction: 'asc' };
    });
  };

  const sortedData = useMemo(() => {
    if (!sortState) return data;
    const sortCol = columns.find((c) => c.key === sortState.key);
    if (!sortCol) return data;

    return [...data].sort((rowA, rowB) =>
      compareValues(getCellValue(rowA, sortCol), getCellValue(rowB, sortCol), sortState.direction)
    );
  }, [data, columns, sortState]);

  return (
    <div className={cn('w-full overflow-x-auto', className)}>
      <table className="w-full border-collapse text-sm">
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        <thead>
          <tr className="border-b border-line bg-mist">
            {columns.map((col) => {
              const isColSortable = col.sortable ?? sortable;
              const activeDirection = sortState?.key === col.key ? sortState.direction : null;
              const ariaSort = isColSortable
                ? activeDirection === 'asc'
                  ? 'ascending'
                  : activeDirection === 'desc'
                    ? 'descending'
                    : 'none'
                : undefined;

              return (
                <th
                  key={col.key}
                  scope="col"
                  style={col.width ? { width: col.width } : undefined}
                  aria-sort={ariaSort}
                  className={cn(
                    'whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-500',
                    alignClasses[col.align ?? 'left'],
                    col.headerClassName
                  )}
                >
                  {isColSortable ? (
                    <button
                      type="button"
                      onClick={() => handleSort(col)}
                      className={cn(
                        'inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider text-gray-500 transition-colors hover:text-gray-800',
                        'focus-visible:outline-none focus-visible:text-primary-600',
                        col.align === 'right' && 'flex-row-reverse'
                      )}
                    >
                      <span>{col.header}</span>
                      {activeDirection === 'asc' ? (
                        <ArrowUp className="h-3.5 w-3.5 text-primary-500" aria-hidden="true" />
                      ) : activeDirection === 'desc' ? (
                        <ArrowDown className="h-3.5 w-3.5 text-primary-500" aria-hidden="true" />
                      ) : (
                        <ArrowUpDown className="h-3.5 w-3.5 text-gray-400" aria-hidden="true" />
                      )}
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-line/60 bg-white">
          {sortedData.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="p-2">
                <EmptyState
                  compact
                  title={t.common.noDataTitle}
                  message={emptyMessage ?? t.common.noRecords}
                />
              </td>
            </tr>
          ) : (
            sortedData.map((row, index) => {
              const key = rowKey ? rowKey(row, index) : index;
              return (
                <tr
                  key={key}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    'transition-colors duration-100 hover:bg-offwhite',
                    onRowClick && 'cursor-pointer',
                    rowClassName?.(row, index)
                  )}
                >
                  {columns.map((col) => {
                    const value = getCellValue(row, col);
                    return (
                      <td
                        key={col.key}
                        className={cn(
                          'whitespace-nowrap px-4 py-3 text-ink',
                          alignClasses[col.align ?? 'left'],
                          col.className
                        )}
                      >
                        {col.render
                          ? col.render(value, row, index)
                          : value !== null && value !== undefined
                            ? String(value)
                            : '—'}
                      </td>
                    );
                  })}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

'use client';

import { useCallback, useState } from 'react';
import { toast } from '@/components/ui/Toast';
import { DICTIONARY } from '@/lib/i18n';
import { useAppStore } from '@/store/useAppStore';

export interface ExportColumn<T> {
  key: keyof T;
  header: string;
  format?: (value: T[keyof T], row: T) => string | number;
}

export interface UseExportResult {
  exportCSV: () => void;
  exportJSON: () => void;
  exporting: boolean;
  exportedFormat: 'csv' | 'json' | null;
}

function escapeCsvValue(value: unknown): string {
  if (value === null || value === undefined) return '';
  const str = Array.isArray(value) ? value.join(' | ') : String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Generates client-side CSV and JSON downloads from tabular state data.
 */
export function useExport<T extends object>(
  data: T[],
  filename: string,
  columns: ExportColumn<T>[]
): UseExportResult {
  const [exporting, setExporting] = useState(false);
  const [exportedFormat, setExportedFormat] = useState<'csv' | 'json' | null>(null);

  const exportCSV = useCallback(() => {
    if (data.length === 0) return;
    setExporting(true);

    setTimeout(() => {
      const headerRow = columns.map((col) => escapeCsvValue(col.header)).join(',');
      const dataRows = data.map((row) =>
        columns
          .map((col) => {
            const raw = row[col.key];
            const formatted = col.format ? col.format(raw, row) : raw;
            return escapeCsvValue(formatted);
          })
          .join(',')
      );

      // Include UTF-8 BOM so Excel displays currency symbols (₹) properly
      const csvContent = `\uFEFF${[headerRow, ...dataRows].join('\n')}`;
      const normalizedName = filename.endsWith('.csv') ? filename : `${filename}.csv`;
      triggerDownload(csvContent, normalizedName, 'text/csv;charset=utf-8;');

      setExporting(false);
      setExportedFormat('csv');
      const currentLang = useAppStore.getState().language;
      toast.success(DICTIONARY[currentLang].common.exportCsvToast);
      setTimeout(() => setExportedFormat(null), 2500);
    }, 300);
  }, [data, filename, columns]);

  const exportJSON = useCallback(() => {
    if (data.length === 0) return;
    setExporting(true);

    setTimeout(() => {
      const jsonContent = JSON.stringify(data, null, 2);
      const baseName = filename.replace(/\.(csv|json)$/i, '');
      triggerDownload(jsonContent, `${baseName}.json`, 'application/json;charset=utf-8;');

      setExporting(false);
      setExportedFormat('json');
      const currentLang = useAppStore.getState().language;
      toast.success(DICTIONARY[currentLang].common.exportJsonToast);
      setTimeout(() => setExportedFormat(null), 2500);
    }, 300);
  }, [data, filename]);

  return { exportCSV, exportJSON, exporting, exportedFormat };
}

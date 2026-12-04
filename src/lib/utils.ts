import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Merges conditional Tailwind CSS classes safely, resolving conflicting utility classes.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Formats a numeric value in Indian Rupee (INR) currency format using Indian numbering groups.
 * Example: formatCurrency(2865430) => "₹ 28,65,430"
 */
export function formatCurrency(value: number, decimals: number = 0): string {
  if (!Number.isFinite(value)) {
    return '₹ 0';
  }
  const isNegative = value < 0;
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Math.abs(value));

  return isNegative ? `-₹ ${formatted}` : `₹ ${formatted}`;
}

/**
 * Formats a numeric value in Egyptian Pounds (EGP).
 * Example: formatEgp(2865430) => "EGP 2,865,430" (EN) or "ج.م 2,865,430" (AR)
 */
export function formatEgp(
  value: number,
  decimals: number = 0,
  lang: 'en' | 'ar' = 'en'
): string {
  const unit = lang === 'ar' ? 'ج.م' : 'EGP';
  if (!Number.isFinite(value)) {
    return `${unit} 0`;
  }
  const isNegative = value < 0;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Math.abs(value));

  return isNegative ? `-${unit} ${formatted}` : `${unit} ${formatted}`;
}

/**
 * Formats a number with standard comma separators.
 * Example: formatNumber(91246) => "91,246", formatNumber(145000) => "145,000"
 */
export function formatNumber(value: number, decimals?: number): string {
  if (!Number.isFinite(value)) {
    return '0';
  }
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals ?? 2,
  }).format(value);
}

/**
 * Formats a signed percentage value.
 * Example: formatPercent(3.2) => "+3.2%", formatPercent(-1.5) => "-1.5%"
 */
export function formatPercent(value: number, decimals: number = 1): string {
  if (!Number.isFinite(value)) {
    return '0.0%';
  }
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(decimals)}%`;
}

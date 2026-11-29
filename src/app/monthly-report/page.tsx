import type { Metadata } from 'next';
import { MonthlyReportView } from '@/components/reports/MonthlyReportView';

export const metadata: Metadata = {
  title: 'Monthly Fuel Report | AWA Fuel Analytics',
  description: '30-day fleet fuel usage, mileage benchmarks, refuel/leak flags, and billing totals',
};

export default function MonthlyReportPage() {
  return <MonthlyReportView />;
}

import type { Metadata } from 'next';
import { MonthlyReportView } from '@/components/reports/MonthlyReportView';

export const metadata: Metadata = {
  title: 'Monthly Fuel Report | AWA Fuel Analytics',
  description: 'Trip-based monthly fuel analytics (completed trips only) with distance, fuel rate, refuels, leaks, and EGP spend',
};

export default function MonthlyReportPage() {
  return <MonthlyReportView />;
}

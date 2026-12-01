import type { Metadata } from 'next';
import { DailyReportView } from '@/components/reports/DailyReportView';

export const metadata: Metadata = {
  title: 'Daily Fuel Report | Fox Company',
  description: 'Trip-based daily fuel analytics (completed trips only) with distance, fuel rate, refuels, leaks, and EGP spend',
};

export default function DailyReportPage() {
  return <DailyReportView />;
}

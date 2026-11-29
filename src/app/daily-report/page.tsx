import type { Metadata } from 'next';
import { DailyReportView } from '@/components/reports/DailyReportView';

export const metadata: Metadata = {
  title: 'Daily Fuel Report | AWA Fuel Analytics',
  description: 'End-of-day fleet fuel logs, driving fuel, idle burn waste, and station receipts',
};

export default function DailyReportPage() {
  return <DailyReportView />;
}

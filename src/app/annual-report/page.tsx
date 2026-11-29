import type { Metadata } from 'next';
import { AnnualReportView } from '@/components/reports/AnnualReportView';

export const metadata: Metadata = {
  title: 'Annual Fuel Report | AWA Fuel Analytics',
  description: 'Yearly fleet consumption analytics, 12-month sparklines, and YoY variance comparisons',
};

export default function AnnualReportPage() {
  return <AnnualReportView />;
}

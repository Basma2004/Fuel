import type { Metadata } from 'next';
import { AnnualReportView } from '@/components/reports/AnnualReportView';

export const metadata: Metadata = {
  title: 'Yearly Fuel Report | AWA Fuel Analytics',
  description: 'Trip-based yearly fuel analytics (completed trips only) with distance, fuel rate, refuels, leaks, and EGP spend',
};

export default function AnnualReportPage() {
  return <AnnualReportView />;
}

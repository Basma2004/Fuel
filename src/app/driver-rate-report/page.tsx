import type { Metadata } from 'next';
import { DriverRateReportView } from '@/components/reports/DriverRateReportView';

export const metadata: Metadata = {
  title: 'Driver Rate Report | Fox Company',
  description:
    'Driver fuel efficiency rankings from best to worst: KPI summary cards, efficiency and spend charts, and driver ranking table in EGP',
};

export default function DriverRateReportPage() {
  return <DriverRateReportView />;
}

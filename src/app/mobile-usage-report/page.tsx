import type { Metadata } from 'next';
import { MobileUsageReportView } from '@/components/reports/MobileUsageReportView';

export const metadata: Metadata = {
  title: 'Mobile Usage Report | Fox Company',
  description:
    'Fleet SIM cards count, connected GPS modems and driver phones, mobile data quota usage, plan expiration dates, and modem connectivity status',
};

export default function MobileUsageReportPage() {
  return <MobileUsageReportView />;
}

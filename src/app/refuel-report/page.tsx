import type { Metadata } from 'next';
import { RefuelReportView } from '@/components/reports/RefuelReportView';

export const metadata: Metadata = {
  title: 'Refuel Report | AWA Fuel Analytics',
  description:
    'Fleet refueling event logs, volume added, station locations, unit prices in EGP, and tank level before vs. after refueling',
};

export default function RefuelReportPage() {
  return <RefuelReportView />;
}

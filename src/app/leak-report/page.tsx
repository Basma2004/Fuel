import type { Metadata } from 'next';
import { LeakReportView } from '@/components/reports/LeakReportView';

export const metadata: Metadata = {
  title: 'Leak Report | AWA Fuel Analytics',
  description:
    'Fleet fuel leak incidents, drop rate and volume lost, estimated financial loss in EGP, rule-based and ML sidecar detection status, and resolution tracking',
};

export default function LeakReportPage() {
  return <LeakReportView />;
}

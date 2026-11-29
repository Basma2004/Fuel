import type { Metadata } from 'next';
import { LiveMonitoringView } from '@/components/operational/LiveMonitoringView';

export const metadata: Metadata = {
  title: 'Live Monitoring | AWA Fuel Analytics',
  description: 'Real-time fleet tank levels, active driver assignments, and GPS connectivity',
};

export default function LiveMonitoringPage() {
  return <LiveMonitoringView />;
}

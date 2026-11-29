import type { Metadata } from 'next';
import { AlertsView } from '@/components/alerts/AlertsView';

export const metadata: Metadata = {
  title: 'Alerts | AWA Fuel Analytics',
  description: 'Instant fuel anomaly notifications, severity filtering, and acknowledgement log',
};

export default function AlertsPage() {
  return <AlertsView />;
}

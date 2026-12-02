import type { Metadata } from 'next';
import { AlertsView } from '@/components/alerts/AlertsView';

export const metadata: Metadata = {
  title: 'Fuel Alerts | Fox Company',
  description: 'Instant fuel anomaly notifications, severity filtering, and acknowledgement log',
};

export default function AlertsPage() {
  return <AlertsView />;
}

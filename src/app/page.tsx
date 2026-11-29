import type { Metadata } from 'next';
import { DashboardView } from '@/components/dashboard';

export const metadata: Metadata = {
  title: 'Dashboard | AWA Fuel Analytics',
  description: 'High-level fleet fuel analytics, trends, vehicle summaries, and anomaly alerts',
};

export default function DashboardPage() {
  return <DashboardView />;
}

import type { Metadata } from 'next';
import { IdleFuelView } from '@/components/operational/IdleFuelView';

export const metadata: Metadata = {
  title: 'Idle Object Fuel | Fox Company',
  description: 'Stationary engine operation hours, idle liters burned, and fuel waste tracking',
};

export default function IdleFuelPage() {
  return <IdleFuelView />;
}

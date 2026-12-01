import type { Metadata } from 'next';
import { MovingFuelView } from '@/components/operational/MovingFuelView';

export const metadata: Metadata = {
  title: 'Fuel Consumption Report | AWA Fuel Analytics',
  description: 'Operating hours, distance traveled, fuel rate (km/L), and fuel rate (L/100km)',
};

export default function MovingFuelPage() {
  return <MovingFuelView />;
}

import type { Metadata } from 'next';
import { MovingFuelView } from '@/components/operational/MovingFuelView';

export const metadata: Metadata = {
  title: 'Moving Object Fuel | AWA Fuel Analytics',
  description: 'Active transit operating hours, distance traveled, and fuel consumption efficiency',
};

export default function MovingFuelPage() {
  return <MovingFuelView />;
}

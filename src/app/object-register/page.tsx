import type { Metadata } from 'next';
import { ObjectRegisterView } from '@/components/register/ObjectRegisterView';

export const metadata: Metadata = {
  title: 'Object Register | Fox Company',
  description: 'Manage fleet vehicle profiles, fleet groups, GPS IMEIs, and fuel tank sensor setups',
};

export default function ObjectRegisterPage() {
  return <ObjectRegisterView />;
}

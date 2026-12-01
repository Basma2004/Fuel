import type { Metadata } from 'next';
import { CostAnalysisView } from '@/components/cost';

export const metadata: Metadata = {
  title: 'Cost Analysis | AWA Fuel Analytics',
  description:
    'Fleet fuel financial analytics in EGP: total spend, cost per kilometer, leak loss, budget variance, cost trends, and vehicle savings breakdown',
};

export default function CostAnalysisPage() {
  return <CostAnalysisView />;
}

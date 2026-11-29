import Link from 'next/link';
import { Compass } from 'lucide-react';
import { Card, EmptyState } from '@/components/ui';
import { ROUTES } from '@/lib/constants';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl py-12">
      <Card>
        <EmptyState
          icon={<Compass className="h-6 w-6" />}
          title="Page not found"
          message="The fuel analytics module you requested does not exist or has been moved."
          action={
            <Link
              href={ROUTES.DASHBOARD}
              className="inline-flex h-10 items-center justify-center rounded-full bg-ocean-strong px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-royal"
            >
              Return to Dashboard
            </Link>
          }
        />
      </Card>
    </div>
  );
}

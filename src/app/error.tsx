'use client';

import React, { useEffect } from 'react';
import { ErrorState } from '@/components/ui';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Unhandled route error:', error);
  }, [error]);

  return (
    <div className="mx-auto max-w-xl py-12">
      <ErrorState
        title="Unable to render this view"
        message={error.message || 'An unexpected application error occurred.'}
        onRetry={reset}
        retryLabel="Try Again"
      />
    </div>
  );
}

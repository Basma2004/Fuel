import React from 'react';
import { cn } from '@/lib/utils';

export interface MainContentProps {
  children: React.ReactNode;
  className?: string;
}

export function MainContent({ children, className }: MainContentProps) {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className={cn(
        'flex-1 overflow-y-auto overflow-x-hidden bg-offwhite p-4 sm:p-6 focus:outline-none',
        className
      )}
    >
      <div className="mx-auto w-full max-w-[1600px] animate-fadeIn">{children}</div>
    </main>
  );
}

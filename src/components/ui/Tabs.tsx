'use client';

import React, { useRef } from 'react';
import { cn } from '@/lib/utils';

export interface TabItem {
  key: string;
  label: string;
  badge?: string | number;
  disabled?: boolean;
}

export interface TabsProps {
  tabs: TabItem[];
  activeKey: string;
  onChange: (key: string) => void;
  variant?: 'underline' | 'pill';
  ariaLabel?: string;
  className?: string;
}

export function Tabs({
  tabs,
  activeKey,
  onChange,
  variant = 'underline',
  ariaLabel = 'Section tabs',
  className,
}: TabsProps) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const enabledIndices = tabs
      .map((tab, idx) => (!tab.disabled ? idx : -1))
      .filter((idx) => idx !== -1);

    if (enabledIndices.length === 0) return;

    const currentPos = enabledIndices.indexOf(index);
    let nextIndex: number | null = null;

    if (event.key === 'ArrowRight') {
      nextIndex = enabledIndices[(currentPos + 1) % enabledIndices.length];
    } else if (event.key === 'ArrowLeft') {
      nextIndex = enabledIndices[(currentPos - 1 + enabledIndices.length) % enabledIndices.length];
    } else if (event.key === 'Home') {
      nextIndex = enabledIndices[0];
    } else if (event.key === 'End') {
      nextIndex = enabledIndices[enabledIndices.length - 1];
    }

    if (nextIndex !== null) {
      event.preventDefault();
      onChange(tabs[nextIndex].key);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex items-center',
        variant === 'underline'
          ? 'gap-4 border-b border-gray-200'
          : 'gap-1 rounded-btn bg-gray-100 p-1',
        className
      )}
    >
      {tabs.map((tab, idx) => {
        const isActive = tab.key === activeKey;

        return (
          <button
            key={tab.key}
            ref={(el) => {
              tabRefs.current[idx] = el;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            disabled={tab.disabled}
            onClick={() => onChange(tab.key)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={cn(
              'inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium transition-all duration-150',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-1',
              'disabled:pointer-events-none disabled:opacity-40',
              variant === 'underline'
                ? cn(
                    '-mb-px border-b-2 px-1 pb-2.5 pt-1',
                    isActive
                      ? 'border-primary-500 text-primary-600 font-semibold'
                      : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
                  )
                : cn(
                    'rounded-[6px] px-3 py-1.5',
                    isActive
                      ? 'bg-white text-primary-600 font-semibold shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  )
            )}
          >
            <span>{tab.label}</span>
            {tab.badge !== undefined ? (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none',
                  isActive ? 'bg-primary-100 text-primary-700' : 'bg-gray-200 text-gray-600'
                )}
              >
                {tab.badge}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

'use client';

import React from 'react';
import { create } from 'zustand';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
  duration?: number;
}

interface ToastStore {
  toasts: ToastItem[];
  addToast: (type: ToastType, message: string, duration?: number) => string;
  removeToast: (id: string) => void;
}

let toastSeq = 0;

export const useToastStore = create<ToastStore>((set) => ({
  toasts: [],
  addToast: (type, message, duration = 3000) => {
    const id = `toast-${++toastSeq}-${Date.now()}`;
    set((state) => ({
      toasts: [...state.toasts.slice(-4), { id, type, message, duration }],
    }));

    if (duration > 0) {
      setTimeout(() => {
        set((state) => ({
          toasts: state.toasts.filter((t) => t.id !== id),
        }));
      }, duration);
    }

    return id;
  },
  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
}));

export const toast = {
  success: (message: string, duration?: number) =>
    useToastStore.getState().addToast('success', message, duration),
  error: (message: string, duration?: number) =>
    useToastStore.getState().addToast('error', message, duration),
  info: (message: string, duration?: number) =>
    useToastStore.getState().addToast('info', message, duration),
  dismiss: (id: string) => useToastStore.getState().removeToast(id),
};

export function useToast() {
  const addToast = useToastStore((s) => s.addToast);
  const removeToast = useToastStore((s) => s.removeToast);

  return {
    success: (message: string, duration?: number) => addToast('success', message, duration),
    error: (message: string, duration?: number) => addToast('error', message, duration),
    info: (message: string, duration?: number) => addToast('info', message, duration),
    dismiss: removeToast,
  };
}

const toastStyles: Record<
  ToastType,
  { container: string; icon: React.ReactNode }
> = {
  success: {
    container: 'border-success/40 bg-white text-ink',
    icon: <CheckCircle2 className="h-5 w-5 shrink-0 text-success-dark" aria-hidden="true" />,
  },
  error: {
    container: 'border-danger/40 bg-white text-ink',
    icon: <AlertCircle className="h-5 w-5 shrink-0 text-danger" aria-hidden="true" />,
  },
  info: {
    container: 'border-ocean/35 bg-white text-ink',
    icon: <Info className="h-5 w-5 shrink-0 text-ocean-strong" aria-hidden="true" />,
  },
};

export function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts);
  const removeToast = useToastStore((s) => s.removeToast);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-label="Notifications"
      className="pointer-events-none fixed right-4 top-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5"
    >
      {toasts.map((item) => {
        const style = toastStyles[item.type];
        const isError = item.type === 'error';

        return (
          <div
            key={item.id}
            role={isError ? 'alert' : 'status'}
            aria-live={isError ? 'assertive' : 'polite'}
            className={cn(
              'pointer-events-auto flex items-start gap-3 rounded-card border px-4 py-3 shadow-lift animate-slideIn',
              style.container
            )}
          >
            {style.icon}
            <p className="flex-1 text-sm font-medium leading-snug text-ink">{item.message}</p>
            <button
              type="button"
              onClick={() => removeToast(item.id)}
              aria-label="Dismiss notification"
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-mist hover:text-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

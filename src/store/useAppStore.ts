'use client';

import { create } from 'zustand';
import type { FilterState } from '@/types';

export type Language = 'en' | 'ar';

const DEFAULT_FILTERS: FilterState = {
  dateRange: {
    start: '2025-05-01',
    end: '2025-05-31',
  },
  vehicleGroup: 'all',
  customFilter: 'none',
};

export interface AppState {
  // Desktop sidebar
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;

  // Mobile sidebar
  mobileSidebarOpen: boolean;
  setMobileSidebarOpen: (open: boolean) => void;
  toggleMobileSidebar: () => void;

  // Language (EN default, AR RTL)
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;

  // Global filters
  filters: FilterState;
  setDateRange: (start: string, end: string) => void;
  setVehicleGroup: (group: string) => void;
  setCustomFilter: (filter: string) => void;
  resetFilters: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  // Sidebar
  sidebarCollapsed: false,
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),

  // Mobile sidebar
  mobileSidebarOpen: false,
  setMobileSidebarOpen: (open) => set({ mobileSidebarOpen: open }),
  toggleMobileSidebar: () => set((state) => ({ mobileSidebarOpen: !state.mobileSidebarOpen })),

  // Language
  language: 'en',
  setLanguage: (language) => set({ language }),
  toggleLanguage: () =>
    set((state) => ({ language: state.language === 'en' ? 'ar' : 'en' })),

  // Filters
  filters: {
    dateRange: { ...DEFAULT_FILTERS.dateRange },
    vehicleGroup: DEFAULT_FILTERS.vehicleGroup,
    customFilter: DEFAULT_FILTERS.customFilter,
  },
  setDateRange: (start, end) =>
    set((state) => ({
      filters: {
        ...state.filters,
        dateRange: { start, end },
      },
    })),
  setVehicleGroup: (vehicleGroup) =>
    set((state) => ({
      filters: {
        ...state.filters,
        vehicleGroup,
      },
    })),
  setCustomFilter: (customFilter) =>
    set((state) => ({
      filters: {
        ...state.filters,
        customFilter,
      },
    })),
  resetFilters: () =>
    set({
      filters: {
        dateRange: { ...DEFAULT_FILTERS.dateRange },
        vehicleGroup: DEFAULT_FILTERS.vehicleGroup,
        customFilter: DEFAULT_FILTERS.customFilter,
      },
    }),
}));

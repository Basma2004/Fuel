'use client';

import { create } from 'zustand';
import alertsRaw from '@/mockData/alerts.json';
import leakReportRaw from '@/mockData/leakReport.json';
import refuelReportRaw from '@/mockData/refuelReport.json';
import vehiclesRaw from '@/mockData/vehicles.json';
import type {
  AlertItem,
  AlertStatus,
  AlertsMockFile,
  FilterState,
  LeakIncidentRow,
  LeakResolutionStatus,
  RefuelEventRow,
  RefuelResolutionStatus,
  VehicleSummary,
} from '@/types';

export type Language = 'en' | 'ar';
export type NotificationSectionKey = 'alerts' | 'refuels' | 'leaks';
export type FocusedRecordTarget = 'alert' | 'leak' | 'refuel';

export interface FocusedRecord {
  target: FocusedRecordTarget;
  id: string;
}

const DEFAULT_EGP_PER_LITER = 15.5;

const vehicleGroupLookup: Record<string, string> = Object.fromEntries(
  ((vehiclesRaw as VehicleSummary[]) ?? []).map((v) => [
    v.vehicleNo,
    v.fleetGroup ?? 'Heavy Vehicles',
  ])
);

function parseLitersFromMessage(message: string, fallback: number): number {
  const match = message.match(/(\d+(?:\.\d+)?)\s*(?:L|Ltr|liters?)/i);
  if (!match) return fallback;
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function extractDateFromTimestamp(timestamp: string): string {
  const isoDate = timestamp.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(isoDate) ? isoDate : '2025-05-31';
}

function synthesizeLeakFromAlert(alert: AlertItem): LeakIncidentRow {
  const date = extractDateFromTimestamp(alert.timestamp);
  const volumeLostLiters = parseLitersFromMessage(alert.message, 18.5);
  const estimatedLossEgp = Math.round(volumeLostLiters * DEFAULT_EGP_PER_LITER);
  const dropRateLitersPerMin = Number(Math.max(0.5, volumeLostLiters / 10).toFixed(1));
  const leakId = alert.linkedLeakId ?? `LEAK-${alert.id.replace(/[^A-Za-z0-9]/g, '')}`;

  return {
    id: leakId,
    timestamp: alert.timestamp.replace(/Z$/, ''),
    date,
    vehicleNo: alert.vehicleNo,
    fleetGroup: vehicleGroupLookup[alert.vehicleNo] ?? 'Heavy Vehicles',
    location: 'Synced from Fuel Alerts Telemetry',
    severity: alert.severity,
    dropRateLitersPerMin,
    volumeLostLiters,
    estimatedLossEgp,
    detectionSource: 'rule_based',
    confidencePercent: alert.severity === 'high' ? 95 : 88,
    resolutionStatus: alert.status === 'acknowledged' ? 'resolved' : 'unresolved',
    notes: alert.message,
    linkedAlertId: alert.id,
  };
}

function synthesizeRefuelFromAlert(alert: AlertItem): RefuelEventRow {
  const date = extractDateFromTimestamp(alert.timestamp);
  const volumeAddedLiters = parseLitersFromMessage(alert.message, 85.0);
  const totalCostEgp = Math.round(volumeAddedLiters * DEFAULT_EGP_PER_LITER);
  const refuelId = alert.linkedRefuelId ?? `RFL-${alert.id.replace(/[^A-Za-z0-9]/g, '')}`;
  const tankCapacityLiters = volumeAddedLiters >= 140 ? 300 : 180;
  const tankBeforeLiters = Math.round(tankCapacityLiters * 0.2);
  const tankAfterLiters = Math.min(tankCapacityLiters, Math.round(tankBeforeLiters + volumeAddedLiters));
  const tankBeforePercent = Math.round((tankBeforeLiters / tankCapacityLiters) * 100);
  const tankAfterPercent = Math.min(100, Math.round((tankAfterLiters / tankCapacityLiters) * 100));

  return {
    id: refuelId,
    timestamp: alert.timestamp.replace(/Z$/, ''),
    date,
    vehicleNo: alert.vehicleNo,
    fleetGroup: vehicleGroupLookup[alert.vehicleNo] ?? 'Heavy Vehicles',
    driverName: 'Fleet Driver',
    location: 'Synced from Fuel Alerts Telemetry',
    stationName: 'Verified Fleet Station',
    tankCapacityLiters,
    tankBeforeLiters,
    tankAfterLiters,
    tankBeforePercent,
    tankAfterPercent,
    volumeAddedLiters,
    unitPriceEgp: DEFAULT_EGP_PER_LITER,
    totalCostEgp,
    receiptRef: `RCP-${alert.id.replace(/[^A-Za-z0-9]/g, '')}`,
    resolutionStatus: alert.status === 'acknowledged' ? 'resolved' : 'unresolved',
    linkedAlertId: alert.id,
  };
}

function computeNotifications(
  alerts: AlertItem[],
  leakIncidents: LeakIncidentRow[],
  refuelEvents: RefuelEventRow[]
): Record<NotificationSectionKey, number> {
  return {
    alerts: alerts.filter((a) => a.status === 'unacknowledged').length,
    leaks: leakIncidents.filter((l) => l.resolutionStatus !== 'resolved').length,
    refuels: refuelEvents.filter((r) => r.resolutionStatus !== 'resolved').length,
  };
}

/**
 * Reconciles Fuel Alerts, Leak Report incidents, and Refuel Report events into a
 * single synchronized dataset:
 * - Every `sudden_decrease` alert is guaranteed to appear in `leakIncidents`.
 * - Every `refuel` alert is guaranteed to appear in `refuelEvents`.
 * - Linked records always share consistent acknowledgment/resolution status.
 */
function reconcileSynchronizedData(
  rawAlerts: AlertItem[],
  rawLeaks: LeakIncidentRow[],
  rawRefuels: RefuelEventRow[]
): {
  alerts: AlertItem[];
  leakIncidents: LeakIncidentRow[];
  refuelEvents: RefuelEventRow[];
  sectionNotifications: Record<NotificationSectionKey, number>;
} {
  const leaks = rawLeaks.map((l) => ({ ...l }));
  const refuels = rawRefuels.map((r) => ({ ...r }));
  const alerts = rawAlerts.map((a) => ({ ...a }));

  for (let i = 0; i < alerts.length; i += 1) {
    const alert = alerts[i];

    if (alert.type === 'sudden_decrease') {
      let leakIdx = leaks.findIndex(
        (l) =>
          (alert.linkedLeakId && l.id === alert.linkedLeakId) ||
          l.linkedAlertId === alert.id
      );

      if (leakIdx === -1) {
        const synthesized = synthesizeLeakFromAlert(alert);
        leaks.push(synthesized);
        leakIdx = leaks.length - 1;
      }

      const leak = leaks[leakIdx];
      alert.linkedLeakId = leak.id;
      leak.linkedAlertId = alert.id;

      // Keep acknowledgment/resolution status synchronized
      if (alert.status === 'acknowledged') {
        leak.resolutionStatus = 'resolved';
      } else if (leak.resolutionStatus === 'resolved') {
        leak.resolutionStatus = 'unresolved';
      }
    }

    if (alert.type === 'refuel') {
      let refuelIdx = refuels.findIndex(
        (r) =>
          (alert.linkedRefuelId && r.id === alert.linkedRefuelId) ||
          r.linkedAlertId === alert.id
      );

      if (refuelIdx === -1) {
        const synthesized = synthesizeRefuelFromAlert(alert);
        refuels.push(synthesized);
        refuelIdx = refuels.length - 1;
      }

      const refuel = refuels[refuelIdx];
      alert.linkedRefuelId = refuel.id;
      refuel.linkedAlertId = alert.id;

      // Keep acknowledgment/resolution status synchronized
      if (alert.status === 'acknowledged') {
        refuel.resolutionStatus = 'resolved';
      } else if (refuel.resolutionStatus === 'resolved') {
        refuel.resolutionStatus = 'unresolved';
      }
    }
  }

  alerts.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  leaks.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  refuels.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  return {
    alerts,
    leakIncidents: leaks,
    refuelEvents: refuels,
    sectionNotifications: computeNotifications(alerts, leaks, refuels),
  };
}

const initialSynced = reconcileSynchronizedData(
  (alertsRaw as AlertsMockFile).alerts ?? [],
  (leakReportRaw as LeakIncidentRow[]) ?? [],
  (refuelReportRaw as RefuelEventRow[]) ?? []
);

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

  // Unified synchronized datasets (Single Source of Truth)
  alerts: AlertItem[];
  leakIncidents: LeakIncidentRow[];
  refuelEvents: RefuelEventRow[];
  sectionNotifications: Record<NotificationSectionKey, number>;
  focusedRecord: FocusedRecord | null;

  // Synchronized actions across Fuel Alerts <-> Leak Report & Refuel Report
  setAlertStatus: (alertId: string, status: AlertStatus) => void;
  markAlertsAcknowledged: (ids: string[]) => void;
  setLeakAcknowledged: (leakId: string, acknowledged: boolean) => void;
  setRefuelAcknowledged: (refuelId: string, acknowledged: boolean) => void;
  triggerAlert: (alert: AlertItem) => void;
  mergeExternalAlerts: (incoming: AlertItem[]) => void;
  setFocusedRecord: (record: FocusedRecord | null) => void;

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

  // Unified synchronized collections
  alerts: initialSynced.alerts,
  leakIncidents: initialSynced.leakIncidents,
  refuelEvents: initialSynced.refuelEvents,
  sectionNotifications: initialSynced.sectionNotifications,
  focusedRecord: null,

  setAlertStatus: (alertId, status) =>
    set((state) => {
      const targetAlert = state.alerts.find((a) => a.id === alertId);
      if (!targetAlert) return state;

      const nextAlerts = state.alerts.map((a) =>
        a.id === alertId ? { ...a, status } : a
      );

      let nextLeaks = state.leakIncidents;
      if (targetAlert.type === 'sudden_decrease' || targetAlert.linkedLeakId) {
        const nextLeakStatus: LeakResolutionStatus =
          status === 'acknowledged' ? 'resolved' : 'unresolved';
        const matchExists = state.leakIncidents.some(
          (l) => l.id === targetAlert.linkedLeakId || l.linkedAlertId === alertId
        );
        nextLeaks = matchExists
          ? state.leakIncidents.map((l) =>
              l.id === targetAlert.linkedLeakId || l.linkedAlertId === alertId
                ? { ...l, resolutionStatus: nextLeakStatus }
                : l
            )
          : [
              synthesizeLeakFromAlert({ ...targetAlert, status }),
              ...state.leakIncidents,
            ];
      }

      let nextRefuels = state.refuelEvents;
      if (targetAlert.type === 'refuel' || targetAlert.linkedRefuelId) {
        const nextRefuelStatus: RefuelResolutionStatus =
          status === 'acknowledged' ? 'resolved' : 'unresolved';
        const matchExists = state.refuelEvents.some(
          (r) => r.id === targetAlert.linkedRefuelId || r.linkedAlertId === alertId
        );
        nextRefuels = matchExists
          ? state.refuelEvents.map((r) =>
              r.id === targetAlert.linkedRefuelId || r.linkedAlertId === alertId
                ? { ...r, resolutionStatus: nextRefuelStatus }
                : r
            )
          : [
              synthesizeRefuelFromAlert({ ...targetAlert, status }),
              ...state.refuelEvents,
            ];
      }

      return {
        alerts: nextAlerts,
        leakIncidents: nextLeaks,
        refuelEvents: nextRefuels,
        sectionNotifications: computeNotifications(nextAlerts, nextLeaks, nextRefuels),
      };
    }),

  markAlertsAcknowledged: (ids) =>
    set((state) => {
      if (ids.length === 0) return state;
      const idSet = new Set(ids);

      const linkedLeakIds = new Set<string>();
      const linkedRefuelIds = new Set<string>();
      for (const a of state.alerts) {
        if (idSet.has(a.id)) {
          if (a.linkedLeakId) linkedLeakIds.add(a.linkedLeakId);
          if (a.linkedRefuelId) linkedRefuelIds.add(a.linkedRefuelId);
        }
      }

      const nextAlerts = state.alerts.map((a) =>
        idSet.has(a.id) ? { ...a, status: 'acknowledged' as AlertStatus } : a
      );

      const nextLeaks = state.leakIncidents.map((l) =>
        linkedLeakIds.has(l.id) || (l.linkedAlertId && idSet.has(l.linkedAlertId))
          ? { ...l, resolutionStatus: 'resolved' as LeakResolutionStatus }
          : l
      );

      const nextRefuels = state.refuelEvents.map((r) =>
        linkedRefuelIds.has(r.id) || (r.linkedAlertId && idSet.has(r.linkedAlertId))
          ? { ...r, resolutionStatus: 'resolved' as RefuelResolutionStatus }
          : r
      );

      return {
        alerts: nextAlerts,
        leakIncidents: nextLeaks,
        refuelEvents: nextRefuels,
        sectionNotifications: computeNotifications(nextAlerts, nextLeaks, nextRefuels),
      };
    }),

  setLeakAcknowledged: (leakId, acknowledged) =>
    set((state) => {
      const targetLeak = state.leakIncidents.find((l) => l.id === leakId);
      if (!targetLeak) return state;

      const nextLeakStatus: LeakResolutionStatus = acknowledged ? 'resolved' : 'unresolved';
      const nextAlertStatus: AlertStatus = acknowledged ? 'acknowledged' : 'unacknowledged';

      const nextLeaks = state.leakIncidents.map((l) =>
        l.id === leakId ? { ...l, resolutionStatus: nextLeakStatus } : l
      );

      const nextAlerts = state.alerts.map((a) =>
        a.id === targetLeak.linkedAlertId || a.linkedLeakId === leakId
          ? { ...a, status: nextAlertStatus }
          : a
      );

      return {
        alerts: nextAlerts,
        leakIncidents: nextLeaks,
        sectionNotifications: computeNotifications(nextAlerts, nextLeaks, state.refuelEvents),
      };
    }),

  setRefuelAcknowledged: (refuelId, acknowledged) =>
    set((state) => {
      const targetRefuel = state.refuelEvents.find((r) => r.id === refuelId);
      if (!targetRefuel) return state;

      const nextRefuelStatus: RefuelResolutionStatus = acknowledged ? 'resolved' : 'unresolved';
      const nextAlertStatus: AlertStatus = acknowledged ? 'acknowledged' : 'unacknowledged';

      const nextRefuels = state.refuelEvents.map((r) =>
        r.id === refuelId ? { ...r, resolutionStatus: nextRefuelStatus } : r
      );

      const nextAlerts = state.alerts.map((a) =>
        a.id === targetRefuel.linkedAlertId || a.linkedRefuelId === refuelId
          ? { ...a, status: nextAlertStatus }
          : a
      );

      return {
        alerts: nextAlerts,
        refuelEvents: nextRefuels,
        sectionNotifications: computeNotifications(nextAlerts, state.leakIncidents, nextRefuels),
      };
    }),

  triggerAlert: (alert) =>
    set((state) => {
      if (state.alerts.some((a) => a.id === alert.id)) return state;
      const synced = reconcileSynchronizedData(
        [alert, ...state.alerts],
        state.leakIncidents,
        state.refuelEvents
      );
      return synced;
    }),

  mergeExternalAlerts: (incoming) =>
    set((state) => {
      const existingIds = new Set(state.alerts.map((a) => a.id));
      const newOnes = incoming.filter((a) => !existingIds.has(a.id));
      if (newOnes.length === 0) return state;
      return reconcileSynchronizedData(
        [...newOnes, ...state.alerts],
        state.leakIncidents,
        state.refuelEvents
      );
    }),

  setFocusedRecord: (focusedRecord) => set({ focusedRecord }),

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

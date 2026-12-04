import kpisRaw from '@/mockData/kpis.json';
import chartsDataRaw from '@/mockData/chartsData.json';
import vehiclesRaw from '@/mockData/vehicles.json';
import dailyReportRaw from '@/mockData/dailyReport.json';
import monthlyReportRaw from '@/mockData/monthlyReport.json';
import annualReportRaw from '@/mockData/annualReport.json';
import idleFuelRaw from '@/mockData/idleFuel.json';
import movingFuelRaw from '@/mockData/movingFuel.json';
import liveMonitoringRaw from '@/mockData/liveMonitoring.json';
import alertsRaw from '@/mockData/alerts.json';
import objectRegisterRaw from '@/mockData/objectRegister.json';
import costAnalysisRaw from '@/mockData/costAnalysis.json';
import refuelReportRaw from '@/mockData/refuelReport.json';
import leakReportRaw from '@/mockData/leakReport.json';
import mobileUsageReportRaw from '@/mockData/mobileUsageReport.json';
import driverRateReportRaw from '@/mockData/driverRateReport.json';
import type {
  AbnormalAlert,
  AlertItem,
  AlertsMockFile,
  AnnualReportRow,
  ChartsData,
  CostAnalysisData,
  DailyReportRow,
  DriverRateRow,
  FilterState,
  FuelTankConfig,
  IdleFuelData,
  KPICard,
  LeakIncidentRow,
  LiveMonitoringData,
  MobileUsageRow,
  MonthlyReportRow,
  MovingFuelData,
  ObjectRegisterMockFile,
  RefuelEventRow,
  VehicleProfile,
  VehicleSummary,
} from '@/types';

export const API_CONFIG = {
  /**
   * Defaults to mock mode (`true`).
   * Set `NEXT_PUBLIC_USE_MOCK=false` in `.env.local` (or flip below) when connecting to the live backend API.
   */
  USE_MOCK: process.env.NEXT_PUBLIC_USE_MOCK !== 'false',
  BASE_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api',
  MOCK_DELAY_MS: 450,
} as const;

const simulateDelay = (ms: number = API_CONFIG.MOCK_DELAY_MS): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

function buildQueryString(filters?: Partial<FilterState>): string {
  if (!filters) return '';
  const params = new URLSearchParams();
  if (filters.dateRange?.start) params.set('startDate', filters.dateRange.start);
  if (filters.dateRange?.end) params.set('endDate', filters.dateRange.end);
  if (filters.vehicleGroup && filters.vehicleGroup !== 'all') {
    params.set('vehicleGroup', filters.vehicleGroup);
  }
  if (filters.customFilter && filters.customFilter !== 'none') {
    params.set('filter', filters.customFilter);
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

async function fetchFromApi<T>(endpoint: string): Promise<T> {
  const response = await fetch(`${API_CONFIG.BASE_URL}${endpoint}`, {
    headers: { 'Content-Type': 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`API request failed (${response.status}): ${endpoint}`);
  }
  return response.json() as Promise<T>;
}

const alertsData = alertsRaw as AlertsMockFile;
const registerData = objectRegisterRaw as ObjectRegisterMockFile;

export const api = {
  // ---- Dashboard ----
  async getKPIs(filters?: Partial<FilterState>): Promise<KPICard[]> {
    if (API_CONFIG.USE_MOCK) {
      await simulateDelay();
      return (kpisRaw as KPICard[]).map((item) => ({ ...item }));
    }
    return fetchFromApi<KPICard[]>(`/kpis${buildQueryString(filters)}`);
  },

  async getChartsData(filters?: Partial<FilterState>): Promise<ChartsData> {
    if (API_CONFIG.USE_MOCK) {
      await simulateDelay();
      const data = chartsDataRaw as ChartsData;
      let consumptionTrend = data.consumptionTrend.map((d) => ({ ...d }));
      let costTrend = data.costTrend.map((d) => ({ ...d }));

      if (filters?.dateRange?.start && filters?.dateRange?.end) {
        const { start, end } = filters.dateRange;
        const filteredConsumption = consumptionTrend.filter(
          (d) => d.date >= start && d.date <= end
        );
        const filteredCost = costTrend.filter((d) => d.date >= start && d.date <= end);
        if (filteredConsumption.length > 0) {
          consumptionTrend = filteredConsumption;
        }
        if (filteredCost.length > 0) {
          costTrend = filteredCost;
        }
      }

      return {
        consumptionTrend,
        costTrend,
        monthlyComparison: data.monthlyComparison.map((d) => ({ ...d })),
        fuelTypeBreakdown: data.fuelTypeBreakdown.map((d) => ({ ...d })),
      };
    }
    return fetchFromApi<ChartsData>(`/charts${buildQueryString(filters)}`);
  },

  async getVehicleSummary(filters?: Partial<FilterState>): Promise<VehicleSummary[]> {
    if (API_CONFIG.USE_MOCK) {
      await simulateDelay();
      let rows = (vehiclesRaw as VehicleSummary[]).map((v) => ({ ...v }));
      if (filters?.vehicleGroup && filters.vehicleGroup !== 'all') {
        rows = rows.filter((v) => v.fleetGroup === filters.vehicleGroup);
      }
      if (filters?.customFilter === 'high_consumption') {
        rows = rows.filter((v) => v.fuel >= 95);
      } else if (filters?.customFilter === 'low_mileage') {
        rows = rows.filter((v) => v.avgMileage < 6.3);
      }
      return rows;
    }
    return fetchFromApi<VehicleSummary[]>(`/vehicles/summary${buildQueryString(filters)}`);
  },

  async getAbnormalAlerts(filters?: Partial<FilterState>): Promise<AbnormalAlert[]> {
    if (API_CONFIG.USE_MOCK) {
      await simulateDelay();
      let rows = alertsData.abnormalAlerts.map((a) => ({ ...a }));
      if (filters?.dateRange?.start && filters?.dateRange?.end) {
        const { start, end } = filters.dateRange;
        rows = rows.filter((a) => a.date >= start && a.date <= end);
      }
      return rows;
    }
    return fetchFromApi<AbnormalAlert[]>(`/alerts/abnormal${buildQueryString(filters)}`);
  },

  // ---- Reports (Trip-Based: completed trips only) ----
  async getDailyReport(filters?: {
    day?: string;
    monthPrefix?: string;
    vehicleGroup?: string;
    vehicleNo?: string;
  }): Promise<DailyReportRow[]> {
    if (API_CONFIG.USE_MOCK) {
      await simulateDelay();
      // Trip-based rule: only log and include analytical data once a trip is completed
      let rows = (dailyReportRaw as DailyReportRow[])
        .filter((r) => r.tripStatus === 'completed')
        .map((r) => ({ ...r }));
      if (filters?.day) {
        rows = rows.filter((r) => r.date === filters.day);
      }
      if (filters?.monthPrefix) {
        rows = rows.filter((r) => r.date.startsWith(filters.monthPrefix!));
      }
      if (filters?.vehicleGroup && filters.vehicleGroup !== 'all') {
        rows = rows.filter((r) => r.fleetGroup === filters.vehicleGroup);
      }
      if (filters?.vehicleNo && filters.vehicleNo !== 'all') {
        rows = rows.filter((r) => r.name === filters.vehicleNo);
      }
      return rows;
    }
    const query = new URLSearchParams({ completedOnly: 'true' });
    if (filters?.day) query.set('day', filters.day);
    if (filters?.monthPrefix) query.set('month', filters.monthPrefix);
    if (filters?.vehicleGroup && filters.vehicleGroup !== 'all') {
      query.set('vehicleGroup', filters.vehicleGroup);
    }
    if (filters?.vehicleNo && filters.vehicleNo !== 'all') {
      query.set('vehicleNo', filters.vehicleNo);
    }
    return fetchFromApi<DailyReportRow[]>(`/reports/daily?${query.toString()}`);
  },

  async getMonthlyReport(filters?: {
    month?: string;
    vehicleGroup?: string;
    vehicleNo?: string;
  }): Promise<MonthlyReportRow[]> {
    if (API_CONFIG.USE_MOCK) {
      await simulateDelay();
      // Trip-based rule: only log and include analytical data once a trip is completed
      let rows = (monthlyReportRaw as MonthlyReportRow[])
        .filter((r) => r.tripStatus === 'completed' && r.completedTrips > 0)
        .map((r) => ({ ...r }));
      if (filters?.month) {
        rows = rows.filter((r) => r.month === filters.month);
      }
      if (filters?.vehicleGroup && filters.vehicleGroup !== 'all') {
        rows = rows.filter((r) => r.fleetGroup === filters.vehicleGroup);
      }
      if (filters?.vehicleNo && filters.vehicleNo !== 'all') {
        rows = rows.filter((r) => r.name === filters.vehicleNo);
      }
      return rows;
    }
    const query = new URLSearchParams({ completedOnly: 'true' });
    if (filters?.month) query.set('month', filters.month);
    if (filters?.vehicleGroup && filters.vehicleGroup !== 'all') {
      query.set('vehicleGroup', filters.vehicleGroup);
    }
    if (filters?.vehicleNo && filters.vehicleNo !== 'all') {
      query.set('vehicleNo', filters.vehicleNo);
    }
    return fetchFromApi<MonthlyReportRow[]>(`/reports/monthly?${query.toString()}`);
  },

  async getAnnualReport(filters?: {
    year?: string;
    vehicleGroup?: string;
    vehicleNo?: string;
  }): Promise<AnnualReportRow[]> {
    if (API_CONFIG.USE_MOCK) {
      await simulateDelay();
      // Trip-based rule: only log and include analytical data once a trip is completed
      let rows = (annualReportRaw as AnnualReportRow[])
        .filter((r) => r.tripStatus === 'completed' && r.completedTrips > 0)
        .map((r) => ({
          ...r,
          monthlyTrend: [...r.monthlyTrend],
        }));
      if (filters?.year && filters.year !== 'all') {
        rows = rows.filter((r) => String(r.year) === filters.year);
      }
      if (filters?.vehicleGroup && filters.vehicleGroup !== 'all') {
        rows = rows.filter((r) => r.fleetGroup === filters.vehicleGroup);
      }
      if (filters?.vehicleNo && filters.vehicleNo !== 'all') {
        rows = rows.filter((r) => r.objectId === filters.vehicleNo);
      }
      return rows;
    }
    const query = new URLSearchParams({ completedOnly: 'true' });
    if (filters?.year && filters.year !== 'all') query.set('year', filters.year);
    if (filters?.vehicleGroup && filters.vehicleGroup !== 'all') {
      query.set('vehicleGroup', filters.vehicleGroup);
    }
    if (filters?.vehicleNo && filters.vehicleNo !== 'all') {
      query.set('vehicleNo', filters.vehicleNo);
    }
    return fetchFromApi<AnnualReportRow[]>(`/reports/annual?${query.toString()}`);
  },

  // ---- Operational ----
  async getIdleFuelData(filters?: Partial<FilterState>): Promise<IdleFuelData> {
    if (API_CONFIG.USE_MOCK) {
      await simulateDelay();
      const data = idleFuelRaw as IdleFuelData;
      return {
        ...data,
        vehicles: data.vehicles.map((v) => ({ ...v })),
      };
    }
    return fetchFromApi<IdleFuelData>(`/operational/idle-fuel${buildQueryString(filters)}`);
  },

  async getMovingFuelData(filters?: Partial<FilterState>): Promise<MovingFuelData> {
    if (API_CONFIG.USE_MOCK) {
      await simulateDelay();
      const data = movingFuelRaw as MovingFuelData;
      return {
        ...data,
        vehicles: data.vehicles.map((v) => ({ ...v })),
      };
    }
    return fetchFromApi<MovingFuelData>(`/operational/moving-fuel${buildQueryString(filters)}`);
  },

  async getLiveMonitoring(params?: {
    date?: string;
    time?: string;
    vehicleGroup?: string;
    vehicleNos?: string[];
    status?: 'online' | 'offline';
  }): Promise<LiveMonitoringData> {
    if (API_CONFIG.USE_MOCK) {
      await simulateDelay(350);
      const data = liveMonitoringRaw as LiveMonitoringData;
      return {
        ...data,
        vehicles: data.vehicles.map((v) => ({ ...v })),
      };
    }
    const query = new URLSearchParams();
    if (params?.date) query.set('date', params.date);
    if (params?.time) query.set('time', params.time);
    if (params?.vehicleGroup && params.vehicleGroup !== 'all') {
      query.set('vehicleGroup', params.vehicleGroup);
    }
    if (params?.vehicleNos && params.vehicleNos.length > 0) {
      query.set('vehicles', params.vehicleNos.join(','));
    }
    if (params?.status) {
      query.set('status', params.status);
    }
    const qs = query.toString();
    return fetchFromApi<LiveMonitoringData>(
      `/operational/live-monitoring${qs ? `?${qs}` : ''}`
    );
  },

  // ---- Alerts & Object Register ----
  async getAlerts(filters?: Partial<FilterState>): Promise<AlertItem[]> {
    if (API_CONFIG.USE_MOCK) {
      await simulateDelay();
      return alertsData.alerts.map((a) => ({ ...a }));
    }
    return fetchFromApi<AlertItem[]>(`/alerts${buildQueryString(filters)}`);
  },

  async getVehicleProfiles(): Promise<VehicleProfile[]> {
    if (API_CONFIG.USE_MOCK) {
      await simulateDelay();
      return registerData.vehicleProfiles.map((p) => ({ ...p }));
    }
    return fetchFromApi<VehicleProfile[]>('/register/vehicles');
  },

  async getTankConfigs(): Promise<FuelTankConfig[]> {
    if (API_CONFIG.USE_MOCK) {
      await simulateDelay();
      return registerData.tankConfigs.map((c) => ({
        ...c,
        sensors: c.sensors.map((s) => ({ ...s })),
      }));
    }
    return fetchFromApi<FuelTankConfig[]>('/register/tank-configs');
  },

  // ---- Cost Analysis ----
  async getCostAnalysis(filters?: {
    period?: string;
    vehicleGroup?: string;
    vehicleNo?: string;
  }): Promise<CostAnalysisData> {
    if (API_CONFIG.USE_MOCK) {
      await simulateDelay();
      const data = costAnalysisRaw as CostAnalysisData;
      return {
        ...data,
        monthlyTrends: data.monthlyTrends.map((m) => ({ ...m })),
        vehicles: data.vehicles.map((v) => ({ ...v })),
      };
    }
    const query = new URLSearchParams();
    if (filters?.period && filters.period !== 'full_year') query.set('period', filters.period);
    if (filters?.vehicleGroup && filters.vehicleGroup !== 'all') {
      query.set('vehicleGroup', filters.vehicleGroup);
    }
    if (filters?.vehicleNo && filters.vehicleNo !== 'all') {
      query.set('vehicleNo', filters.vehicleNo);
    }
    const qs = query.toString();
    return fetchFromApi<CostAnalysisData>(`/cost-analysis${qs ? `?${qs}` : ''}`);
  },

  // ---- Refuel & Leak Reports ----
  async getRefuelReport(filters?: {
    startDate?: string;
    endDate?: string;
    vehicleGroup?: string;
    vehicleNo?: string;
  }): Promise<RefuelEventRow[]> {
    if (API_CONFIG.USE_MOCK) {
      await simulateDelay();
      let rows = (refuelReportRaw as RefuelEventRow[]).map((r) => ({ ...r }));
      if (filters?.startDate) {
        rows = rows.filter((r) => r.date >= filters.startDate!);
      }
      if (filters?.endDate) {
        rows = rows.filter((r) => r.date <= filters.endDate!);
      }
      if (filters?.vehicleGroup && filters.vehicleGroup !== 'all') {
        rows = rows.filter((r) => r.fleetGroup === filters.vehicleGroup);
      }
      if (filters?.vehicleNo && filters.vehicleNo !== 'all') {
        rows = rows.filter((r) => r.vehicleNo === filters.vehicleNo);
      }
      return rows;
    }
    const query = new URLSearchParams();
    if (filters?.startDate) query.set('startDate', filters.startDate);
    if (filters?.endDate) query.set('endDate', filters.endDate);
    if (filters?.vehicleGroup && filters.vehicleGroup !== 'all') {
      query.set('vehicleGroup', filters.vehicleGroup);
    }
    if (filters?.vehicleNo && filters.vehicleNo !== 'all') {
      query.set('vehicleNo', filters.vehicleNo);
    }
    const qs = query.toString();
    return fetchFromApi<RefuelEventRow[]>(`/reports/refuels${qs ? `?${qs}` : ''}`);
  },

  async getLeakReport(filters?: {
    startDate?: string;
    endDate?: string;
    severity?: string;
    vehicleGroup?: string;
    vehicleNo?: string;
  }): Promise<LeakIncidentRow[]> {
    if (API_CONFIG.USE_MOCK) {
      await simulateDelay();
      let rows = (leakReportRaw as LeakIncidentRow[]).map((r) => ({ ...r }));
      if (filters?.startDate) {
        rows = rows.filter((r) => r.date >= filters.startDate!);
      }
      if (filters?.endDate) {
        rows = rows.filter((r) => r.date <= filters.endDate!);
      }
      if (filters?.severity && filters.severity !== 'all') {
        rows = rows.filter((r) => r.severity === filters.severity);
      }
      if (filters?.vehicleGroup && filters.vehicleGroup !== 'all') {
        rows = rows.filter((r) => r.fleetGroup === filters.vehicleGroup);
      }
      if (filters?.vehicleNo && filters.vehicleNo !== 'all') {
        rows = rows.filter((r) => r.vehicleNo === filters.vehicleNo);
      }
      return rows;
    }
    const query = new URLSearchParams();
    if (filters?.startDate) query.set('startDate', filters.startDate);
    if (filters?.endDate) query.set('endDate', filters.endDate);
    if (filters?.severity && filters.severity !== 'all') query.set('severity', filters.severity);
    if (filters?.vehicleGroup && filters.vehicleGroup !== 'all') {
      query.set('vehicleGroup', filters.vehicleGroup);
    }
    if (filters?.vehicleNo && filters.vehicleNo !== 'all') {
      query.set('vehicleNo', filters.vehicleNo);
    }
    const qs = query.toString();
    return fetchFromApi<LeakIncidentRow[]>(`/reports/leaks${qs ? `?${qs}` : ''}`);
  },

  // ---- Mobile Usage Report ----
  async getMobileUsageReport(filters?: {
    vehicleGroup?: string;
    planStatus?: string;
    modemStatus?: string;
    deviceType?: string;
  }): Promise<MobileUsageRow[]> {
    if (API_CONFIG.USE_MOCK) {
      await simulateDelay();
      let rows = (mobileUsageReportRaw as MobileUsageRow[]).map((r) => ({ ...r }));
      if (filters?.vehicleGroup && filters.vehicleGroup !== 'all') {
        rows = rows.filter((r) => r.fleetGroup === filters.vehicleGroup);
      }
      if (filters?.planStatus && filters.planStatus !== 'all') {
        rows = rows.filter((r) => r.planStatus === filters.planStatus);
      }
      if (filters?.modemStatus && filters.modemStatus !== 'all') {
        rows = rows.filter((r) => r.modemStatus === filters.modemStatus);
      }
      if (filters?.deviceType && filters.deviceType !== 'all') {
        rows = rows.filter((r) => r.deviceType === filters.deviceType);
      }
      return rows;
    }
    const query = new URLSearchParams();
    if (filters?.vehicleGroup && filters.vehicleGroup !== 'all') {
      query.set('vehicleGroup', filters.vehicleGroup);
    }
    if (filters?.planStatus && filters.planStatus !== 'all') {
      query.set('planStatus', filters.planStatus);
    }
    if (filters?.modemStatus && filters.modemStatus !== 'all') {
      query.set('modemStatus', filters.modemStatus);
    }
    if (filters?.deviceType && filters.deviceType !== 'all') {
      query.set('deviceType', filters.deviceType);
    }
    const qs = query.toString();
    return fetchFromApi<MobileUsageRow[]>(`/reports/mobile-usage${qs ? `?${qs}` : ''}`);
  },

  // ---- Driver Rate Report ----
  async getDriverRateReport(filters?: {
    vehicleGroup?: string;
  }): Promise<DriverRateRow[]> {
    if (API_CONFIG.USE_MOCK) {
      await simulateDelay();
      let rows = (driverRateReportRaw as DriverRateRow[]).map((r) => ({ ...r }));
      if (filters?.vehicleGroup && filters.vehicleGroup !== 'all') {
        rows = rows.filter((r) => r.fleetGroup === filters.vehicleGroup);
      }
      return rows;
    }
    const query = new URLSearchParams();
    if (filters?.vehicleGroup && filters.vehicleGroup !== 'all') {
      query.set('vehicleGroup', filters.vehicleGroup);
    }
    const qs = query.toString();
    return fetchFromApi<DriverRateRow[]>(`/reports/driver-rate${qs ? `?${qs}` : ''}`);
  },
};

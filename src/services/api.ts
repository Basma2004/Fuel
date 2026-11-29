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
import type {
  AbnormalAlert,
  AlertItem,
  AlertsMockFile,
  AnnualReportRow,
  ChartsData,
  DailyReportRow,
  FilterState,
  FuelTankConfig,
  IdleFuelData,
  KPICard,
  LiveMonitoringData,
  MonthlyReportRow,
  MovingFuelData,
  ObjectRegisterMockFile,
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

  // ---- Reports ----
  async getDailyReport(filters?: Partial<FilterState>): Promise<DailyReportRow[]> {
    if (API_CONFIG.USE_MOCK) {
      await simulateDelay();
      let rows = (dailyReportRaw as DailyReportRow[]).map((r) => ({ ...r }));
      if (filters?.dateRange?.start && filters?.dateRange?.end) {
        const { start, end } = filters.dateRange;
        rows = rows.filter((r) => r.date >= start && r.date <= end);
      }
      if (filters?.vehicleGroup && filters.vehicleGroup !== 'all') {
        rows = rows.filter((r) => r.fleetGroup === filters.vehicleGroup);
      }
      if (filters?.customFilter === 'idle_gt_2hrs') {
        rows = rows.filter((r) => r.idleHours > 2);
      }
      return rows;
    }
    return fetchFromApi<DailyReportRow[]>(`/reports/daily${buildQueryString(filters)}`);
  },

  async getMonthlyReport(filters?: Partial<FilterState>): Promise<MonthlyReportRow[]> {
    if (API_CONFIG.USE_MOCK) {
      await simulateDelay();
      let rows = (monthlyReportRaw as MonthlyReportRow[]).map((r) => ({ ...r }));
      if (filters?.vehicleGroup && filters.vehicleGroup !== 'all') {
        rows = rows.filter((r) => r.fleetGroup === filters.vehicleGroup);
      }
      return rows;
    }
    return fetchFromApi<MonthlyReportRow[]>(`/reports/monthly${buildQueryString(filters)}`);
  },

  async getAnnualReport(filters?: Partial<FilterState>): Promise<AnnualReportRow[]> {
    if (API_CONFIG.USE_MOCK) {
      await simulateDelay();
      return (annualReportRaw as AnnualReportRow[]).map((r) => ({
        ...r,
        monthlyTrend: [...r.monthlyTrend],
      }));
    }
    return fetchFromApi<AnnualReportRow[]>(`/reports/annual${buildQueryString(filters)}`);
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

  async getLiveMonitoring(): Promise<LiveMonitoringData> {
    if (API_CONFIG.USE_MOCK) {
      await simulateDelay(350);
      const data = liveMonitoringRaw as LiveMonitoringData;
      return {
        ...data,
        vehicles: data.vehicles.map((v) => ({ ...v })),
      };
    }
    return fetchFromApi<LiveMonitoringData>('/operational/live-monitoring');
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
};

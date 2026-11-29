// ---- KPI Types ----
export interface KPICard {
  id: string;
  title: string;
  value: number;
  formattedValue: string;
  unit: string; // "₹", "Ltr", "km/l", "Vehicles", "Entries"
  changePercent: number; // +3.2 or -1.5
  changeDirection: 'up' | 'down' | 'neutral';
  comparedTo: string; // "vs last month"
}

// ---- Chart Types ----
export interface TimeSeriesDataPoint {
  date: string; // "2025-05-01"
  value: number;
}

export interface MonthlyComparison {
  month: string; // "Jan", "Feb", ...
  consumption: number; // Liters
  cost: number; // ₹
}

export interface FuelTypeBreakdown {
  type: string; // "Diesel", "Petrol", "CNG", "AdBlue", "Others"
  liters: number;
  percentage: number;
  color: string;
}

export interface ChartsData {
  consumptionTrend: TimeSeriesDataPoint[];
  costTrend: TimeSeriesDataPoint[];
  monthlyComparison: MonthlyComparison[];
  fuelTypeBreakdown: FuelTypeBreakdown[];
}

// ---- Vehicle / Report Types ----
export interface VehicleSummary {
  vehicleNo: string;
  distance: number;
  fuel: number;
  avgMileage: number;
  fuelCost: number;
  fleetGroup?: string;
}

export interface DailyReportRow {
  index: number;
  date: string;
  name: string;
  deviceId: string;
  runPer100km: number;
  fuelPer100km: number;
  mileage: number;
  totalDrivingFuel: number;
  idleFuel: number;
  idleHours: number;
  cost: number;
  invoiceRef: string;
  fleetGroup?: string;
}

export interface MonthlyReportRow {
  index: number;
  name: string;
  deviceId: string;
  month: string;
  avgRunPer100km: number;
  avgFuelPer100km: number;
  totalMileage: number;
  totalDrivingFuel: number;
  refuelFlag: boolean;
  leakFlag: boolean;
  remarks: string;
  totalCost: number;
  invoiceRef: string;
  fleetGroup?: string;
}

export interface AnnualReportRow {
  objectId: string;
  year: number;
  annualMileage: number;
  totalAnnualFuel: number;
  yearlyAvgPer100km: number;
  monthlyTrend: number[]; // 12 monthly values
  refuelCount: number;
  leakCount: number;
  yoyVariance: number; // percentage
  totalSpend: number;
  invoiceRef: string;
}

// ---- Idle & Moving Fuel ----
export interface IdleFuelVehicle {
  vehicleNo: string;
  idleHours: number;
  idleFuel: number;
  wastePercentage: number;
}

export interface IdleFuelData {
  totalIdleHours: number;
  totalIdleFuel: number;
  wastePercentage: number;
  vehicles: IdleFuelVehicle[];
}

export interface MovingFuelVehicle {
  vehicleNo: string;
  operatingHours: number;
  distance: number;
  fuel: number;
}

export interface MovingFuelData {
  totalOperatingHours: number;
  totalDistance: number;
  totalFuel: number;
  efficiencyRatio: number;
  vehicles: MovingFuelVehicle[];
}

// ---- Live Monitoring ----
export interface LiveVehicle {
  vehicleNo: string;
  currentTankLevel: number; // liters
  tankCapacity: number; // liters
  tankPercentage: number;
  assignedDriver: string;
  driverId: string;
  isOnline: boolean;
  lastPing: string; // ISO timestamp
}

export interface LiveMonitoringData {
  vehicles: LiveVehicle[];
  totalActiveVehicles: number;
  totalDrivers: number;
  onlineCount: number;
  offlineCount: number;
}

// ---- Alerts ----
export type AlertType = 'full_tank' | 'sudden_decrease' | 'low_level' | 'refuel';
export type AlertStatus = 'acknowledged' | 'unacknowledged';
export type AlertSeverity = 'high' | 'medium' | 'low';

export interface AlertItem {
  id: string;
  type: AlertType;
  vehicleNo: string;
  timestamp: string;
  status: AlertStatus;
  message: string;
  severity: AlertSeverity;
}

export interface AbnormalAlert {
  vehicleNo: string;
  date: string;
  expected: number;
  actual: number;
  variance: number;
}

export interface AlertsMockFile {
  alerts: AlertItem[];
  abnormalAlerts: AbnormalAlert[];
}

// ---- Object Register ----
export interface VehicleProfile {
  id: string;
  vehicleNo: string;
  vehicleType: string;
  mapIcon: string;
  fleetGroup: string;
  deviceIMEI: string;
  assignedDriver: string;
  driverId: string;
}

export interface FuelSensor {
  sensorId: string;
  sensorType: string;
  installedDate: string;
}

export interface FuelTankConfig {
  vehicleId: string;
  tankCount: 'single' | 'multi';
  tankShape: 'regular' | 'irregular';
  length: number;
  width: number;
  totalVolume: number;
  sensors: FuelSensor[];
}

export interface ObjectRegisterMockFile {
  vehicleProfiles: VehicleProfile[];
  tankConfigs: FuelTankConfig[];
}

// ---- Filters ----
export interface FilterState {
  dateRange: {
    start: string;
    end: string;
  };
  vehicleGroup: string;
  customFilter: string;
}

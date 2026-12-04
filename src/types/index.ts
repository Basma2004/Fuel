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

export type TripCompletionStatus = 'completed' | 'in_progress';

export interface DailyReportRow {
  index: number;
  tripId: string; // e.g., "TRP-20250531-001"
  date: string; // YYYY-MM-DD (single day)
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  name: string;
  deviceId: string;
  fleetGroup: string;
  tripStatus: TripCompletionStatus;
  operatingHours: number; // hrs
  totalDistance: number; // km
  fuelConsumedLiters: number; // Ltr (used for weighted fleet Fuel Rate)
  fuelRateKmPerL: number; // km/L
  refuelCount: number;
  totalRefueledLiters: number; // Liters
  leakEvents: number;
  leakedLiters: number; // Liters
  totalRefuelCostEgp: number; // EGP
  totalLeakCostEgp: number; // EGP
  invoiceRef: string;
}

export interface MonthlyReportRow {
  index: number;
  name: string;
  deviceId: string;
  fleetGroup: string;
  month: string; // e.g., "May 2025"
  tripStatus: TripCompletionStatus;
  completedTrips: number;
  operatingHours: number; // hrs
  totalDistance: number; // km
  fuelConsumedLiters: number; // Ltr
  fuelRateKmPerL: number; // km/L
  refuelCount: number;
  totalRefueledLiters: number; // Liters
  leakEvents: number;
  leakedLiters: number; // Liters
  totalRefuelCostEgp: number; // EGP
  totalLeakCostEgp: number; // EGP
  remarks: string;
  invoiceRef: string;
}

export interface AnnualReportRow {
  objectId: string;
  fleetGroup: string;
  year: number;
  tripStatus: TripCompletionStatus;
  completedTrips: number;
  operatingHours: number; // hrs
  totalDistance: number; // km
  fuelConsumedLiters: number; // Ltr
  fuelRateKmPerL: number; // km/L
  monthlyTrend: number[]; // 12 monthly values
  refuelCount: number;
  totalRefueledLiters: number; // Liters
  leakEvents: number;
  leakedLiters: number; // Liters
  totalRefuelCostEgp: number; // EGP
  totalLeakCostEgp: number; // EGP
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
export type AlertType =
  | 'full_tank'
  | 'sudden_decrease'
  | 'low_level'
  | 'refuel'
  | 'mobile_plan_expiration'
  | 'mobile_data_limit';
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
  simNumber?: string;
  planExpiryDate?: string;
  dataUsedGb?: number;
  dataLimitGb?: number;
  linkedLeakId?: string;
  linkedRefuelId?: string;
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

// ---- Cost Analysis (EGP) ----
export interface MonthlyCostTrendPoint {
  month: string; // "Jan" .. "Dec"
  monthIndex: number; // 1..12
  actualSpendEgp: number;
  plannedBudgetEgp: number;
  distanceKm: number;
  operatingHours: number;
  leakLossEgp: number;
}

export interface VehicleCostEfficiencyRow {
  vehicleNo: string;
  fleetGroup: string;
  distanceKm: number;
  operatingHours: number;
  fuelConsumedLiters: number;
  totalFuelCostEgp: number;
  plannedBudgetEgp: number;
  costPerKmEgp: number;
  costPerOperatingHourEgp: number;
  idleHours: number;
  idleFuelLiters: number;
  idleWasteCostEgp: number;
  leakedLiters: number;
  leakLossCostEgp: number;
  potentialSavingsEgp: number;
}

export interface CostAnalysisData {
  currency: 'EGP';
  fuelUnitPriceEgp: number;
  targetCostPerKmEgp: number;
  targetCostPerHourEgp?: number;
  monthlyTrends: MonthlyCostTrendPoint[];
  vehicles: VehicleCostEfficiencyRow[];
}

// ---- Refuel Report (EGP) ----
export type RefuelResolutionStatus = 'unresolved' | 'investigating' | 'resolved';

export interface RefuelEventRow {
  id: string;
  timestamp: string; // ISO datetime
  date: string; // YYYY-MM-DD
  vehicleNo: string;
  fleetGroup: string;
  driverName: string;
  location: string;
  stationName: string;
  tankCapacityLiters: number;
  tankBeforeLiters: number;
  tankAfterLiters: number;
  tankBeforePercent: number;
  tankAfterPercent: number;
  volumeAddedLiters: number;
  unitPriceEgp: number;
  totalCostEgp: number;
  receiptRef: string;
  resolutionStatus: RefuelResolutionStatus;
  linkedAlertId?: string;
}

// ---- Leak Report (EGP) ----
export type LeakDetectionSource = 'rule_based' | 'ml_sidecar';
export type LeakResolutionStatus = 'unresolved' | 'investigating' | 'resolved';

export interface LeakIncidentRow {
  id: string;
  timestamp: string; // ISO datetime
  date: string; // YYYY-MM-DD
  vehicleNo: string;
  fleetGroup: string;
  location: string;
  severity: AlertSeverity;
  dropRateLitersPerMin: number;
  volumeLostLiters: number;
  estimatedLossEgp: number;
  detectionSource: LeakDetectionSource;
  confidencePercent: number;
  resolutionStatus: LeakResolutionStatus;
  notes: string;
  linkedAlertId?: string;
}

// ---- Mobile Usage Report ----
export type MobileDeviceCategory = 'gps_modem' | 'driver_phone';
export type MobilePlanStatus = 'active' | 'expiring_soon' | 'expired';
export type ModemConnectivityStatus = 'online' | 'offline';

export interface MobileUsageRow {
  id: string;
  vehicleNo: string;
  fleetGroup: string;
  deviceName: string;
  deviceType: MobileDeviceCategory;
  deviceImei: string;
  simNumber: string;
  carrier: string;
  planName: string;
  dataLimitGb: number;
  dataUsedGb: number;
  dataRemainingGb: number;
  planExpiryDate: string; // YYYY-MM-DD
  planStatus: MobilePlanStatus;
  modemStatus: ModemConnectivityStatus;
  signalStrengthPercent: number;
  lastSync: string; // ISO timestamp
}

// ---- Driver Rate Report (EGP) ----
export interface DriverRateRow {
  driverId: string;
  driverName: string;
  vehicleNo: string;
  fleetGroup: string;
  completedTrips: number;
  totalDistanceKm: number;
  totalFuelConsumedLiters: number;
  efficiencyKmPerL: number;
  totalFuelCostEgp: number;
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

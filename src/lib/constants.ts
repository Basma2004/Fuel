export const ROUTES = {
  DASHBOARD: '/',
  DAILY_REPORT: '/daily-report',
  MONTHLY_REPORT: '/monthly-report',
  ANNUAL_REPORT: '/annual-report',
  IDLE_FUEL: '/idle-fuel',
  MOVING_FUEL: '/moving-fuel',
  LIVE_MONITORING: '/live-monitoring',
  ALERTS: '/alerts',
  COST_ANALYSIS: '/cost-analysis',
  REFUEL_REPORT: '/refuel-report',
  LEAK_REPORT: '/leak-report',
  MOBILE_USAGE_REPORT: '/mobile-usage-report',
  DRIVER_RATE_REPORT: '/driver-rate-report',
  OBJECT_REGISTER: '/object-register',
  SETTINGS: '/settings',
} as const;

export type RoutePath = (typeof ROUTES)[keyof typeof ROUTES];

export const NAV_ITEMS = [
  { label: 'Live Monitoring', path: ROUTES.LIVE_MONITORING, icon: 'Activity' },
  { label: 'Fuel Consumption Report', path: ROUTES.MOVING_FUEL, icon: 'Truck' },
  { label: 'Daily Fuel Report', path: ROUTES.DAILY_REPORT, icon: 'CalendarDays' },
  { label: 'Monthly Fuel Report', path: ROUTES.MONTHLY_REPORT, icon: 'CalendarRange' },
  { label: 'Annual Fuel Report', path: ROUTES.ANNUAL_REPORT, icon: 'CalendarCheck' },
  { label: 'Fuel Alerts', path: ROUTES.ALERTS, icon: 'Bell' },
  { label: 'Fuel Cost Analysis', path: ROUTES.COST_ANALYSIS, icon: 'Banknote' },
  { label: 'Refuel Report', path: ROUTES.REFUEL_REPORT, icon: 'Fuel' },
  { label: 'Leak Report', path: ROUTES.LEAK_REPORT, icon: 'AlertTriangle' },
  { label: 'Mobile Usage Report', path: ROUTES.MOBILE_USAGE_REPORT, icon: 'Smartphone' },
  { label: 'Driver Rate Report', path: ROUTES.DRIVER_RATE_REPORT, icon: 'Award' },
] as const;

export type NavItem = (typeof NAV_ITEMS)[number];
export type NavIconName = NavItem['icon'];

export const CHART_COLORS = {
  diesel: '#2A7EBD', // AWA Ocean (Fuel brand blue)
  petrol: '#283A88', // AWA Royal Indigo
  cng: '#7FC4A5', // AWA Mint Green
  adblue: '#65C2C8', // AWA Turquoise
  others: '#8493A5', // AWA Slate Gray
} as const;

export type FuelTypeColorKey = keyof typeof CHART_COLORS;

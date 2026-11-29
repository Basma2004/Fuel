export const ROUTES = {
  DASHBOARD: '/',
  DAILY_REPORT: '/daily-report',
  MONTHLY_REPORT: '/monthly-report',
  ANNUAL_REPORT: '/annual-report',
  IDLE_FUEL: '/idle-fuel',
  MOVING_FUEL: '/moving-fuel',
  LIVE_MONITORING: '/live-monitoring',
  ALERTS: '/alerts',
  OBJECT_REGISTER: '/object-register',
} as const;

export type RoutePath = (typeof ROUTES)[keyof typeof ROUTES];

export const NAV_ITEMS = [
  { label: 'Dashboard', path: ROUTES.DASHBOARD, icon: 'LayoutDashboard' },
  { label: 'Daily Fuel Report', path: ROUTES.DAILY_REPORT, icon: 'CalendarDays' },
  { label: 'Monthly Fuel Report', path: ROUTES.MONTHLY_REPORT, icon: 'CalendarRange' },
  { label: 'Annual Fuel Report', path: ROUTES.ANNUAL_REPORT, icon: 'CalendarCheck' },
  { label: 'Idle Object Fuel', path: ROUTES.IDLE_FUEL, icon: 'PauseCircle' },
  { label: 'Moving Object Fuel', path: ROUTES.MOVING_FUEL, icon: 'Truck' },
  { label: 'Live Monitoring', path: ROUTES.LIVE_MONITORING, icon: 'Activity' },
  { label: 'Alerts', path: ROUTES.ALERTS, icon: 'Bell' },
  { label: 'Object Register', path: ROUTES.OBJECT_REGISTER, icon: 'ClipboardList' },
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

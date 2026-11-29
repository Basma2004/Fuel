# Fuel Analytics Dashboard — Full Implementation Plan

> [!IMPORTANT]
> Each phase is designed to be **self-contained** and completable by an AI agent in a single session without exceeding context window limits. Phases must be executed **sequentially** (each depends on the previous), but tasks *within* a phase can be parallelized.

---

## Architecture Overview

```mermaid
graph TD
    A["Phase 1: Project Scaffold & Design System"] --> B["Phase 2: Layout Shell & Navigation"]
    B --> C["Phase 3: Mock Data Layer & API Service"]
    C --> D["Phase 4: Dashboard Page"]
    D --> E["Phase 5: Report Pages (Daily, Monthly, Annual)"]
    E --> F["Phase 6: Operational Pages (Idle, Moving, Live)"]
    F --> G["Phase 7: Alerts & Object Register"]
    G --> H["Phase 8: Polish, Responsiveness & Accessibility"]
    H --> I["Phase 9: Export, Loading States & Final QA"]
```

---

## Final Directory Structure (Target)

```
fuel-analytics/
├── public/
│   └── favicon.ico
├── src/
│   ├── app/                          # Next.js App Router
│   │   ├── layout.tsx                # Root layout (sidebar + main)
│   │   ├── page.tsx                  # Dashboard (home)
│   │   ├── daily-report/page.tsx
│   │   ├── monthly-report/page.tsx
│   │   ├── annual-report/page.tsx
│   │   ├── idle-fuel/page.tsx
│   │   ├── moving-fuel/page.tsx
│   │   ├── live-monitoring/page.tsx
│   │   ├── alerts/page.tsx
│   │   └── object-register/page.tsx
│   ├── components/
│   │   ├── ui/                       # Atomic design system components
│   │   │   ├── Button.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Badge.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Select.tsx
│   │   │   ├── DateRangePicker.tsx
│   │   │   ├── DataTable.tsx
│   │   │   ├── Pagination.tsx
│   │   │   ├── ProgressBar.tsx
│   │   │   ├── Skeleton.tsx
│   │   │   ├── Tabs.tsx
│   │   │   └── Tooltip.tsx
│   │   ├── layout/
│   │   │   ├── Sidebar.tsx
│   │   │   ├── SidebarItem.tsx
│   │   │   ├── Header.tsx
│   │   │   └── MainContent.tsx
│   │   ├── charts/
│   │   │   ├── AreaChart.tsx
│   │   │   ├── BarChart.tsx
│   │   │   ├── DonutChart.tsx
│   │   │   └── ChartCard.tsx
│   │   └── dashboard/
│   │       ├── KPICard.tsx
│   │       ├── KPIGrid.tsx
│   │       ├── VehicleSummaryTable.tsx
│   │       ├── AbnormalAlertsTable.tsx
│   │       └── FuelSummaryDonut.tsx
│   ├── hooks/
│   │   ├── useSimulatedFetch.ts
│   │   └── useExport.ts
│   ├── lib/
│   │   ├── utils.ts                  # cn(), formatCurrency(), etc.
│   │   └── constants.ts              # Colors, routes, labels
│   ├── services/
│   │   └── api.ts                    # Mock-first, swap-ready service layer
│   ├── store/
│   │   └── useAppStore.ts            # Zustand global store
│   ├── types/
│   │   └── index.ts                  # All TypeScript interfaces
│   └── mockData/
│       ├── kpis.json
│       ├── chartsData.json
│       ├── vehicles.json
│       ├── dailyReport.json
│       ├── monthlyReport.json
│       ├── annualReport.json
│       ├── idleFuel.json
│       ├── movingFuel.json
│       ├── liveMonitoring.json
│       ├── alerts.json
│       └── objectRegister.json
├── tailwind.config.ts
├── tsconfig.json
├── next.config.js
├── package.json
└── README.md
```

---

---

# PHASE 1 — Project Scaffold & Design System Tokens

## Goal
Initialize the Next.js project with all dependencies, configure Tailwind CSS with the custom design system, and build the foundational atomic UI components that every subsequent phase depends on.

## Deliverables
1. Working Next.js 14+ App Router project (TypeScript, Tailwind CSS)
2. Tailwind config with custom design tokens
3. Utility functions (`cn`, `formatCurrency`, `formatNumber`)
4. All atomic `ui/` components listed below

## Step-by-Step Instructions

### 1.1 Initialize Project
```bash
npx create-next-app@latest fuel-analytics --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
cd fuel-analytics
```

### 1.2 Install Dependencies
```bash
npm install recharts lucide-react zustand clsx tailwind-merge date-fns
npm install -D @types/node
```

| Package | Purpose |
|---------|---------|
| `recharts` | Chart library (Area, Bar, Pie/Donut) |
| `lucide-react` | Icon library |
| `zustand` | Lightweight state management |
| `clsx` + `tailwind-merge` | Conditional class merging |
| `date-fns` | Date formatting utilities |

### 1.3 Configure Tailwind Design Tokens

**File: `tailwind.config.ts`**

Extend the theme with these exact tokens:

```ts
// Design system tokens
colors: {
  primary: {
    50:  '#eff6ff',
    100: '#dbeafe',
    200: '#bfdbfe',
    300: '#93c5fd',
    400: '#60a5fa',
    500: '#3b82f6',  // Main brand blue
    600: '#2563eb',
    700: '#1d4ed8',
  },
  success:  { light: '#d1fae5', DEFAULT: '#10b981', dark: '#065f46' },
  warning:  { light: '#fef3c7', DEFAULT: '#f59e0b', dark: '#92400e' },
  danger:   { light: '#fee2e2', DEFAULT: '#ef4444', dark: '#991b1b' },
  info:     { light: '#dbeafe', DEFAULT: '#3b82f6', dark: '#1e40af' },
  gray: {
    50: '#f9fafb', 100: '#f3f4f6', 200: '#e5e7eb',
    300: '#d1d5db', 400: '#9ca3af',  500: '#6b7280',
    600: '#4b5563', 700: '#374151',  800: '#1f2937', 900: '#111827',
  },
},
borderRadius: {
  card: '12px',
  btn: '8px',
},
boxShadow: {
  card: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
  'card-hover': '0 4px 6px -1px rgb(0 0 0 / 0.1)',
},
fontFamily: {
  sans: ['Inter', 'system-ui', 'sans-serif'],
},
```

### 1.4 Create Utility Functions

**File: `src/lib/utils.ts`**

| Function | Signature | Purpose |
|----------|-----------|---------|
| `cn` | `(...inputs: ClassValue[]) => string` | Merge Tailwind classes (clsx + tailwind-merge) |
| `formatCurrency` | `(value: number) => string` | Format as `₹ XX,XX,XXX` (Indian numbering) |
| `formatNumber` | `(value: number) => string` | Format with commas |
| `formatPercent` | `(value: number) => string` | Format as `+X.X%` / `-X.X%` |

### 1.5 Create Route Constants

**File: `src/lib/constants.ts`**

```ts
export const ROUTES = {
  DASHBOARD:        '/',
  DAILY_REPORT:     '/daily-report',
  MONTHLY_REPORT:   '/monthly-report',
  ANNUAL_REPORT:    '/annual-report',
  IDLE_FUEL:        '/idle-fuel',
  MOVING_FUEL:      '/moving-fuel',
  LIVE_MONITORING:  '/live-monitoring',
  ALERTS:           '/alerts',
  OBJECT_REGISTER:  '/object-register',
} as const;

export const NAV_ITEMS = [
  { label: 'Dashboard',           path: ROUTES.DASHBOARD,       icon: 'LayoutDashboard' },
  { label: 'Daily Fuel Report',   path: ROUTES.DAILY_REPORT,    icon: 'CalendarDays' },
  { label: 'Monthly Fuel Report', path: ROUTES.MONTHLY_REPORT,  icon: 'CalendarRange' },
  { label: 'Annual Fuel Report',  path: ROUTES.ANNUAL_REPORT,   icon: 'CalendarCheck' },
  { label: 'Idle Object Fuel',    path: ROUTES.IDLE_FUEL,       icon: 'PauseCircle' },
  { label: 'Moving Object Fuel',  path: ROUTES.MOVING_FUEL,     icon: 'Truck' },
  { label: 'Live Monitoring',     path: ROUTES.LIVE_MONITORING,  icon: 'Activity' },
  { label: 'Alerts',              path: ROUTES.ALERTS,           icon: 'Bell' },
  { label: 'Object Register',     path: ROUTES.OBJECT_REGISTER,  icon: 'ClipboardList' },
] as const;

export const CHART_COLORS = {
  diesel:  '#3b82f6',
  petrol:  '#f59e0b',
  cng:     '#10b981',
  adblue:  '#8b5cf6',
  others:  '#6b7280',
} as const;
```

### 1.6 Build Atomic UI Components

Build each component in `src/components/ui/`. Each must:
- Accept a `className` prop for style overrides
- Use `cn()` for class merging
- Be fully typed with explicit prop interfaces
- Include ARIA attributes where appropriate

#### Components to build:

| Component | File | Key Props | Notes |
|-----------|------|-----------|-------|
| **Button** | `Button.tsx` | `variant: 'primary' \| 'secondary' \| 'ghost' \| 'danger'`, `size: 'sm' \| 'md' \| 'lg'`, `loading?: boolean` | Blue primary variant per design. Include icon slot (left). |
| **Card** | `Card.tsx` | `title?: string`, `subtitle?: string`, `action?: ReactNode`, `noPadding?: boolean` | White bg, `rounded-card`, `shadow-card`. Composable: `Card.Header`, `Card.Body`. |
| **Badge** | `Badge.tsx` | `variant: 'success' \| 'warning' \| 'danger' \| 'info' \| 'neutral'` | Pill-shaped. Used for alert severity and status indicators. |
| **Input** | `Input.tsx` | Standard `<input>` props + `label`, `error` | Floating or top label. Gray border, blue focus ring. |
| **Select** | `Select.tsx` | `options: { value, label }[]`, `placeholder` | Styled native select with chevron icon. |
| **DateRangePicker** | `DateRangePicker.tsx` | `startDate, endDate, onChange` | Simple display button showing formatted range. Opens a placeholder dropdown (full calendar picker is out of scope for mock). |
| **DataTable** | `DataTable.tsx` | `columns: Column[]`, `data: T[]`, `sortable?: boolean` | Generic typed table. White rows, gray header, hover states. Horizontally scrollable container on mobile. |
| **Pagination** | `Pagination.tsx` | `currentPage, totalPages, onPageChange` | "Previous / 1 2 3 … / Next" pattern. |
| **ProgressBar** | `ProgressBar.tsx` | `value: number`, `max: number`, `color?: string` | Rounded bar. Used in Live Monitoring tank level. |
| **Skeleton** | `Skeleton.tsx` | `variant: 'text' \| 'card' \| 'chart' \| 'table-row'`, `count?: number` | Pulsing gray placeholder. |
| **Tabs** | `Tabs.tsx` | `tabs: { key, label }[]`, `activeKey, onChange` | Underline-style tab switcher for chart toggles. |
| **Tooltip** | `Tooltip.tsx` | `content: string`, `children` | Simple hover tooltip. |

### 1.7 Verification Checklist
- [ ] `npm run dev` starts without errors
- [ ] Tailwind classes using custom tokens compile correctly
- [ ] Each `ui/` component renders in isolation (create a temporary `/test-ui` page that renders all components)
- [ ] `formatCurrency(2865430)` returns `"₹ 28,65,430"`
- [ ] All TypeScript strict checks pass (`npm run build`)

---

---

# PHASE 2 — Layout Shell, Sidebar & Routing

## Goal
Build the persistent app shell: collapsible sidebar with all 9 navigation items, top header bar, and the main content area. Set up Next.js App Router routing so every page stub is reachable.

## Deliverables
1. `Sidebar.tsx` and `SidebarItem.tsx` with active-state highlighting
2. `Header.tsx` with page title
3. Root `layout.tsx` composing Sidebar + Header + `{children}`
4. All 9 route page stubs (`page.tsx` files returning placeholder text)
5. Mobile-responsive sidebar (hamburger toggle on small screens)

## Step-by-Step Instructions

### 2.1 Build Sidebar Component

**File: `src/components/layout/Sidebar.tsx`**

**Visual spec:**
- Width: `w-64` (desktop), collapsible to `w-16` (icon-only)
- Background: `bg-white` with right border `border-r border-gray-200`
- Logo/brand area at top (text: "Fuel Analytics" or a placeholder logo)
- Navigation items list from `NAV_ITEMS` constant
- Bottom card: motivational banner "Optimize Fuel, Reduce Cost, Increase Profit" with a gradient blue background, rounded corners, and a small illustration/icon
- Collapse button at the bottom or top to toggle between full/icon-only view

**Behavior:**
- Use `usePathname()` from `next/navigation` to determine the active route
- Active item: `bg-primary-50 text-primary-600 font-semibold border-r-2 border-primary-500`
- Inactive item: `text-gray-500 hover:bg-gray-50 hover:text-gray-700`
- Each item renders the corresponding Lucide icon + label (hide label when collapsed)
- Wrap each item in `<Link href={path}>` from `next/link`
- Sidebar state (collapsed/expanded) stored in Zustand or local state

### 2.2 Build SidebarItem Component

**File: `src/components/layout/SidebarItem.tsx`**

| Prop | Type | Description |
|------|------|-------------|
| `icon` | `string` | Lucide icon name |
| `label` | `string` | Nav label |
| `href` | `string` | Route path |
| `isActive` | `boolean` | Current route match |
| `isCollapsed` | `boolean` | Sidebar collapsed state |

Dynamically import the Lucide icon by name or use a mapping object.

### 2.3 Build Header Component

**File: `src/components/layout/Header.tsx`**

- Sticky top bar: `sticky top-0 z-10 bg-white border-b border-gray-200`
- Left: Hamburger button (mobile only, toggles sidebar), Page title (derived from current route)
- Right: Notification bell icon (badge dot), User avatar/initials circle
- Height: `h-16`

### 2.4 Build MainContent Wrapper

**File: `src/components/layout/MainContent.tsx`**

- Wrapper div: `flex-1 overflow-auto bg-gray-50 p-6`
- Receives `children` and renders them in the scrollable area

### 2.5 Compose Root Layout

**File: `src/app/layout.tsx`**

```tsx
// Structure:
<html>
  <body>
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Header />
        <MainContent>{children}</MainContent>
      </div>
    </div>
  </body>
</html>
```

### 2.6 Create Route Page Stubs

Create a `page.tsx` in each of these directories under `src/app/`:

| Directory | Placeholder Content |
|-----------|-------------------|
| `src/app/page.tsx` | `<h1>Dashboard</h1>` |
| `src/app/daily-report/page.tsx` | `<h1>Daily Fuel Report</h1>` |
| `src/app/monthly-report/page.tsx` | `<h1>Monthly Fuel Report</h1>` |
| `src/app/annual-report/page.tsx` | `<h1>Annual Fuel Report</h1>` |
| `src/app/idle-fuel/page.tsx` | `<h1>Idle Object Fuel</h1>` |
| `src/app/moving-fuel/page.tsx` | `<h1>Moving Object Fuel</h1>` |
| `src/app/live-monitoring/page.tsx` | `<h1>Live Monitoring</h1>` |
| `src/app/alerts/page.tsx` | `<h1>Alerts</h1>` |
| `src/app/object-register/page.tsx` | `<h1>Object Register</h1>` |

### 2.7 Mobile Responsiveness

- Below `md` breakpoint: sidebar is hidden by default, toggled via hamburger in Header
- Sidebar opens as an overlay with a backdrop (`fixed inset-0 z-40`)
- Clicking a nav item on mobile auto-closes the sidebar
- Clicking backdrop also closes

### 2.8 Verification Checklist
- [ ] All 9 routes navigate correctly with active state highlighting
- [ ] Sidebar collapses/expands on desktop
- [ ] Mobile hamburger menu opens/closes sidebar overlay
- [ ] Bottom promotional card renders in sidebar
- [ ] No layout shift when navigating between pages
- [ ] Header shows correct page title for each route

---

---

# PHASE 3 — TypeScript Types, Mock Data & API Service Layer

## Goal
Define all TypeScript interfaces, create comprehensive mock JSON data files, build the API service abstraction layer, create the Zustand store, and implement the `useSimulatedFetch` hook.

## Deliverables
1. All TypeScript interfaces in `src/types/index.ts`
2. 11 mock data JSON files in `src/mockData/`
3. API service layer in `src/services/api.ts`
4. Zustand store in `src/store/useAppStore.ts`
5. `useSimulatedFetch` custom hook

## Step-by-Step Instructions

### 3.1 Define TypeScript Interfaces

**File: `src/types/index.ts`**

```ts
// ---- KPI Types ----
export interface KPICard {
  id: string;
  title: string;
  value: number;
  formattedValue: string;
  unit: string;             // "₹", "Ltr", "km/l", "Vehicles", "Entries"
  changePercent: number;    // +3.2 or -1.5
  changeDirection: 'up' | 'down' | 'neutral';
  comparedTo: string;       // "vs last month"
}

// ---- Chart Types ----
export interface TimeSeriesDataPoint {
  date: string;             // "2025-05-01"
  value: number;
}

export interface MonthlyComparison {
  month: string;            // "Jan", "Feb", ...
  consumption: number;      // Liters
  cost: number;             // ₹
}

export interface FuelTypeBreakdown {
  type: string;             // "Diesel", "Petrol", "CNG", "AdBlue", "Others"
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
}

export interface AnnualReportRow {
  objectId: string;
  year: number;
  annualMileage: number;
  totalAnnualFuel: number;
  yearlyAvgPer100km: number;
  monthlyTrend: number[];   // 12 values
  refuelCount: number;
  leakCount: number;
  yoyVariance: number;      // percentage
  totalSpend: number;
  invoiceRef: string;
}

// ---- Idle & Moving Fuel ----
export interface IdleFuelData {
  totalIdleHours: number;
  totalIdleFuel: number;
  wastePercentage: number;
  vehicles: { vehicleNo: string; idleHours: number; idleFuel: number }[];
}

export interface MovingFuelData {
  totalOperatingHours: number;
  totalDistance: number;
  totalFuel: number;
  efficiencyRatio: number;
  vehicles: { vehicleNo: string; operatingHours: number; distance: number; fuel: number }[];
}

// ---- Live Monitoring ----
export interface LiveVehicle {
  vehicleNo: string;
  currentTankLevel: number;    // liters
  tankCapacity: number;        // liters
  tankPercentage: number;
  assignedDriver: string;
  driverId: string;
  isOnline: boolean;
  lastPing: string;            // ISO timestamp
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

export interface AlertItem {
  id: string;
  type: AlertType;
  vehicleNo: string;
  timestamp: string;
  status: AlertStatus;
  message: string;
  severity: 'high' | 'medium' | 'low';
}

export interface AbnormalAlert {
  vehicleNo: string;
  date: string;
  expected: number;
  actual: number;
  variance: number;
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

export interface FuelTankConfig {
  vehicleId: string;
  tankCount: 'single' | 'multi';
  tankShape: 'regular' | 'irregular';
  length: number;
  width: number;
  totalVolume: number;
  sensors: { sensorId: string; sensorType: string; installedDate: string }[];
}

// ---- Filters ----
export interface FilterState {
  dateRange: { start: string; end: string };
  vehicleGroup: string;
  customFilter: string;
}
```

### 3.2 Create Mock Data Files

Create **realistic, internally consistent** mock data. All vehicle numbers should follow Indian format (e.g., `MH12AB1234`). Dates within May 2025.

| File | Record Count | Key Requirements |
|------|-------------|-----------------|
| `kpis.json` | 5 objects | Values: ₹28,65,430 / 91,246 Ltr / 6.48 km/l / 120 vehicles / 342 entries. Change percentages: mix of positive and negative. |
| `chartsData.json` | 31 daily points + 12 monthly + 5 fuel types | Consumption trend (daily May 2025), Cost trend (daily May 2025), Monthly comparison (Jan–Dec), Fuel type breakdown (Diesel 65%, Petrol 15%, CNG 12%, AdBlue 5%, Others 3%). |
| `vehicles.json` | 20 vehicles | Used in dashboard Vehicle-wise Fuel Summary table. Realistic distances (200–800 km), fuel (30–120 Ltr), mileage (4–9 km/l). |
| `dailyReport.json` | 50 rows | Full daily report with all columns. Various dates in May 2025. |
| `monthlyReport.json` | 20 rows | Monthly aggregates for 20 vehicles. Month: "May 2025". Some rows with refuel/leak flags. |
| `annualReport.json` | 15 rows | Years 2023, 2024, 2025. Include 12-month trend arrays. YoY variance between -8% and +5%. |
| `idleFuel.json` | 1 summary + 15 vehicles | Total idle hours: ~1,240. Total idle fuel: ~3,860 Ltr. Waste percentage: ~4.2%. |
| `movingFuel.json` | 1 summary + 15 vehicles | Total operating hours: ~8,500. Total distance: ~1,45,000 km. Total fuel: ~87,386 Ltr. |
| `liveMonitoring.json` | 20 vehicles | Mix of online (15) and offline (5). Tank levels 10%–95%. Last ping timestamps within last 30 mins for online, hours ago for offline. |
| `alerts.json` | 30 alerts + 10 abnormal alerts | Mix of all 4 alert types. ~40% unacknowledged. Timestamps within last 7 days. Abnormal alerts: variance between -15% and -40%. |
| `objectRegister.json` | 10 vehicle profiles + 10 tank configs | Mix of single/multi tank. Regular/irregular shapes. 1–3 sensors per vehicle. |

### 3.3 Build API Service Layer

**File: `src/services/api.ts`**

Design pattern: **each function imports mock JSON, adds a simulated delay, and returns typed data.** Structure it so `import` paths can be swapped to `fetch()` calls later.

```ts
// Pattern for every endpoint:
const simulateDelay = (ms: number = 500) =>
  new Promise(resolve => setTimeout(resolve, ms));

export const api = {
  // Dashboard
  getKPIs:              async (): Promise<KPICard[]> => { ... },
  getChartsData:        async (): Promise<ChartsData> => { ... },
  getVehicleSummary:    async (): Promise<VehicleSummary[]> => { ... },
  getAbnormalAlerts:    async (): Promise<AbnormalAlert[]> => { ... },

  // Reports
  getDailyReport:       async (filters?: FilterState): Promise<DailyReportRow[]> => { ... },
  getMonthlyReport:     async (filters?: FilterState): Promise<MonthlyReportRow[]> => { ... },
  getAnnualReport:      async (filters?: FilterState): Promise<AnnualReportRow[]> => { ... },

  // Operational
  getIdleFuelData:      async (): Promise<IdleFuelData> => { ... },
  getMovingFuelData:    async (): Promise<MovingFuelData> => { ... },
  getLiveMonitoring:    async (): Promise<LiveMonitoringData> => { ... },

  // Alerts & Register
  getAlerts:            async (): Promise<AlertItem[]> => { ... },
  getVehicleProfiles:   async (): Promise<VehicleProfile[]> => { ... },
  getTankConfigs:       async (): Promise<FuelTankConfig[]> => { ... },
};
```

> [!TIP]
> **Future swap strategy:** When the backend is ready, replace each function body with:
> ```ts
> const res = await fetch(`${BASE_URL}/api/kpis`);
> return res.json();
> ```
> No component changes needed.

### 3.4 Build Zustand Store

**File: `src/store/useAppStore.ts`**

```ts
interface AppState {
  // Sidebar
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;

  // Filters (global)
  filters: FilterState;
  setDateRange: (start: string, end: string) => void;
  setVehicleGroup: (group: string) => void;
  setCustomFilter: (filter: string) => void;
  resetFilters: () => void;

  // Mobile sidebar
  mobileSidebarOpen: boolean;
  setMobileSidebarOpen: (open: boolean) => void;
}
```

Default filter values:
- `dateRange`: `{ start: '2025-05-01', end: '2025-05-31' }`
- `vehicleGroup`: `'all'`
- `customFilter`: `'none'`

### 3.5 Build `useSimulatedFetch` Hook

**File: `src/hooks/useSimulatedFetch.ts`**

A generic hook that wraps any `api` function:

```ts
function useSimulatedFetch<T>(
  fetchFn: () => Promise<T>,
  deps?: any[]
): { data: T | null; loading: boolean; error: string | null; refetch: () => void }
```

- Calls `fetchFn` on mount and when `deps` change
- Manages `loading`, `data`, `error` states
- Returns `refetch` function for manual refresh
- Automatically shows Skeleton during `loading`

### 3.6 Verification Checklist
- [ ] All TypeScript interfaces compile with no errors
- [ ] Each mock JSON file is valid JSON and matches its interface
- [ ] `api.getKPIs()` resolves after ~500ms and returns correctly typed data
- [ ] `useSimulatedFetch` hook shows loading state then data
- [ ] Zustand store toggles sidebar and updates filters
- [ ] `npm run build` succeeds with strict TypeScript

---

---

# PHASE 4 — Dashboard Page (Main Screen)

## Goal
Build the complete Dashboard page exactly matching the PRD design: header controls, 5 KPI cards, 3 charts, 2 tables, and 1 donut chart. All powered by mock data through the API service layer.

## Deliverables
1. Dashboard header with DateRangePicker, dropdowns, and Export button
2. `KPICard` and `KPIGrid` components
3. 3 chart components (Area, Area, Grouped Bar) wrapped in `ChartCard`
4. `VehicleSummaryTable` and `AbnormalAlertsTable` components
5. `FuelSummaryDonut` component
6. Fully assembled Dashboard page

## Step-by-Step Instructions

### 4.1 Dashboard Header Controls

Create a header section **within the Dashboard page** (not the app-level Header) containing:

| Element | Component | Behavior |
|---------|-----------|----------|
| Date Range | `DateRangePicker` | Shows "01 May 2025 - 31 May 2025", updates Zustand filter state |
| Vehicle Group | `Select` | Options: "All Vehicles", "Group A", "Group B", "Heavy Vehicles", "Light Vehicles" |
| Filter | `Select` | Options: "None", "High Consumption", "Low Mileage", "Idle > 2hrs" |
| Export Report | `Button variant="primary"` | Blue button with download icon. Calls mock export function. |

Layout: `flex flex-wrap items-center justify-between gap-4`

### 4.2 KPI Cards Section

**Component: `src/components/dashboard/KPICard.tsx`**

| Prop | Type | Description |
|------|------|-------------|
| `title` | `string` | e.g., "Total Fuel Cost" |
| `value` | `string` | Formatted value, e.g., "₹ 28,65,430" |
| `changePercent` | `number` | e.g., `3.2` or `-1.5` |
| `changeDirection` | `'up' \| 'down'` | Determines arrow icon and color |
| `icon` | `ReactNode` | Lucide icon component |
| `subtitle` | `string` | e.g., "vs last month" |

**Visual spec:**
- White card, `shadow-card`, `rounded-card`
- Icon in a colored circle (top-left or left side)
- Large bold value
- Small text: percentage change with colored arrow (green ↑ / red ↓)
- Subtitle in gray-400 text

**Component: `src/components/dashboard/KPIGrid.tsx`**
- Renders 5 `KPICard` components in a responsive grid
- Layout: `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4`
- Fetches data from `api.getKPIs()` via `useSimulatedFetch`
- Shows `Skeleton variant="card"` × 5 during loading

### 4.3 Chart Components

#### 4.3.1 ChartCard Wrapper

**File: `src/components/charts/ChartCard.tsx`**

A `Card` component extended with:
- Title (top-left)
- Optional `Tabs` component (top-right) for toggling between "Daily" / "Weekly" / "Monthly"
- Chart content area (children)
- Minimum height: `min-h-[300px]`

#### 4.3.2 Fuel Consumption Trend (Area Chart)

**File: `src/components/charts/AreaChart.tsx`**

- **Library:** Recharts `<AreaChart>`
- **Data:** `chartsData.consumptionTrend` (31 daily data points)
- **X-axis:** Date (formatted as "May 1", "May 2", ...)
- **Y-axis:** Liters (formatted with commas)
- **Area style:** Gradient fill from `primary-500` (top) to transparent (bottom), stroke `primary-500`
- **Tooltip:** Shows date and exact liter value
- **Toggle tabs:** "Daily" (default), "Weekly" (aggregate by week)
- **Responsive:** Use `<ResponsiveContainer width="100%" height={300}>`

#### 4.3.3 Fuel Cost Trend (Area Chart)

Same component as above, but:
- **Data:** `chartsData.costTrend`
- **Y-axis:** ₹ (formatted as currency)
- **Area style:** Different color gradient (success green or use a secondary blue shade)

#### 4.3.4 Monthly Comparison (Grouped Bar Chart)

**File: `src/components/charts/BarChart.tsx`**

- **Library:** Recharts `<BarChart>`
- **Data:** `chartsData.monthlyComparison` (12 months)
- **X-axis:** Month names
- **Two bars per month:** Consumption (blue) and Cost (orange/amber)
- **Legend:** Bottom, showing both series
- **Tooltip:** Shows month, consumption (Ltr), and cost (₹)
- **Bar radius:** Rounded top corners `radius={[4, 4, 0, 0]}`

### 4.4 Tables Section

#### 4.4.1 Vehicle-wise Fuel Summary Table

**Component: `src/components/dashboard/VehicleSummaryTable.tsx`**

- Uses `DataTable` component
- Columns: Vehicle No., Distance (km), Fuel (Ltr), Avg. Mileage (km/l), Fuel Cost (₹)
- Show top 10 rows on dashboard (truncated)
- Footer: `Button variant="ghost"` → "View Full Report →" (links to Daily Report page)
- Sortable columns: Distance, Fuel, Mileage, Cost
- Fetches from `api.getVehicleSummary()`

#### 4.4.2 Abnormal Fuel Consumption Alerts Table

**Component: `src/components/dashboard/AbnormalAlertsTable.tsx`**

- Uses `DataTable` component
- Columns: Vehicle No., Date, Expected (km/l), Actual (km/l), Variance (%)
- Variance column: color-coded red with down arrow for negative variance
- Show top 5 rows on dashboard
- Footer: `Button variant="ghost"` → "View All Alerts →" (links to Alerts page)
- Fetches from `api.getAbnormalAlerts()`

### 4.5 Fuel Summary Donut Chart

**Component: `src/components/dashboard/FuelSummaryDonut.tsx`**

- **Library:** Recharts `<PieChart>` with inner radius for donut effect
- **Data:** `chartsData.fuelTypeBreakdown` (5 fuel types)
- **Colors:** Use `CHART_COLORS` from constants
- **Legend:** Right side or bottom, showing each type with color dot, name, liters, and percentage
- **Center text:** Total liters value
- **Tooltip:** Shows type, liters, and percentage on hover

### 4.6 Assemble Dashboard Page

**File: `src/app/page.tsx`**

Layout order (top to bottom):
1. Dashboard Header Controls (date picker, dropdowns, export)
2. KPI Grid (5 cards)
3. Charts Row 1: Consumption Trend + Cost Trend (2 columns on desktop, stacked on mobile)
4. Charts Row 2: Monthly Comparison (full width)
5. Tables Row: Vehicle Summary + Abnormal Alerts (2 columns on desktop)
6. Donut Chart: Fuel Summary Overview (can be beside tables or below)

Grid system: `grid grid-cols-1 lg:grid-cols-2 gap-6` for paired items.

### 4.7 Verification Checklist
- [ ] All 5 KPI cards render with correct values and change indicators
- [ ] Area charts show smooth curves with gradient fills and working tooltips
- [ ] Grouped bar chart shows 12 months with two colored bars each
- [ ] Vehicle summary table is sortable and shows "View Full Report" link
- [ ] Abnormal alerts table shows red variance values
- [ ] Donut chart renders all 5 fuel types with correct percentages
- [ ] Loading skeletons appear before data loads
- [ ] Dashboard is responsive: 1 column on mobile, 2+ on desktop
- [ ] Export button triggers mock function (console.log or alert)

---

---

# PHASE 5 — Report Pages (Daily, Monthly, Annual)

## Goal
Build the three report detail pages. All share a similar table-centric layout with filtering, pagination, and export capabilities. Use the shared `DataTable` and `Pagination` components.

## Deliverables
1. `DailyReportPage` with full data table
2. `MonthlyReportPage` with full data table
3. `AnnualReportPage` with data table + inline trend sparklines
4. Reusable `ReportPageLayout` wrapper component
5. `useExport` hook for CSV generation

## Step-by-Step Instructions

### 5.1 Build Report Page Layout (Shared)

**Component: `src/components/reports/ReportPageLayout.tsx`**

A wrapper used by all three report pages:

```tsx
interface ReportPageLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;          // The table
  onExport: () => void;
  mlBadge?: boolean;            // Show "ML Model Input" badge
  filterControls?: ReactNode;   // Page-specific filters
}
```

Layout:
1. Page header: Title + subtitle
2. Control bar: Filter controls (left), "Flexible Export" button + ML badge (right)
3. Children (table area)
4. Bottom: Pagination

### 5.2 Build `useExport` Hook

**File: `src/hooks/useExport.ts`**

```ts
function useExport<T extends Record<string, any>>(
  data: T[],
  filename: string,
  columns: { key: keyof T; header: string }[]
): { exportCSV: () => void; exportJSON: () => void }
```

- `exportCSV`: Generates a CSV string from data, creates a Blob, triggers browser download
- `exportJSON`: Similar but exports as `.json`
- Uses `encodeURIComponent` for special characters in CSV

### 5.3 Daily Fuel Report Page

**File: `src/app/daily-report/page.tsx`**

**Filter Controls:**
- Date picker (single day or range)
- Vehicle dropdown (from vehicles list)
- Search input (search by vehicle name or device ID)

**Table Columns Configuration:**

| Column Header | Data Key | Width | Format | Sortable |
|--------------|----------|-------|--------|----------|
| # | `index` | 50px | Number | No |
| Date | `date` | 120px | "May 15, 2025" | Yes |
| Vehicle Name | `name` | 150px | String | Yes |
| Device ID | `deviceId` | 140px | Monospace | No |
| Run/100km | `runPer100km` | 100px | "X.XX hrs" | Yes |
| Fuel/100km | `fuelPer100km` | 100px | "X.XX Ltr" | Yes |
| Mileage (km) | `mileage` | 110px | Comma-formatted | Yes |
| Driving Fuel (Ltr) | `totalDrivingFuel` | 130px | "XX.X Ltr" | Yes |
| Idle Fuel (Ltr) | `idleFuel` | 110px | "X.X Ltr" — orange if > 5 | Yes |
| Idle Hours | `idleHours` | 100px | "X.X hrs" | Yes |
| Cost (₹) | `cost` | 120px | Currency format | Yes |
| Invoice | `invoiceRef` | 120px | Link/badge | No |

**Pagination:** 15 rows per page. Show total count.

**Data source:** `api.getDailyReport()`

### 5.4 Monthly Fuel Report Page

**File: `src/app/monthly-report/page.tsx`**

**Filter Controls:**
- Month picker (dropdown: "January 2025" through "December 2025")
- Vehicle Group dropdown

**Table Columns Configuration:**

| Column Header | Data Key | Format | Sortable |
|--------------|----------|--------|----------|
| # | `index` | Number | No |
| Vehicle Name | `name` | String | Yes |
| Device ID | `deviceId` | Monospace | No |
| Month | `month` | "May 2025" | Yes |
| Avg Run/100km | `avgRunPer100km` | "X.XX hrs" | Yes |
| Avg Fuel/100km | `avgFuelPer100km` | "X.XX Ltr" | Yes |
| Total Mileage (km) | `totalMileage` | Comma-formatted | Yes |
| Driving Fuel (Ltr) | `totalDrivingFuel` | "XXX.X Ltr" | Yes |
| Flags | `refuelFlag`, `leakFlag` | Badges: 🟢 Refuel / 🔴 Leak / ⚪ Normal | No |
| Total Cost (₹) | `totalCost` | Currency format | Yes |
| Invoice | `invoiceRef` | Link/badge | No |

**Pagination:** 10 rows per page.

**Data source:** `api.getMonthlyReport()`

### 5.5 Annual Fuel Report Page

**File: `src/app/annual-report/page.tsx`**

**Filter Controls:**
- Year picker (dropdown: 2023, 2024, 2025)
- Vehicle dropdown

**Table Columns Configuration:**

| Column Header | Data Key | Format | Sortable |
|--------------|----------|--------|----------|
| Vehicle | `objectId` | String | Yes |
| Year | `year` | Number | Yes |
| Annual Mileage (km) | `annualMileage` | Comma-formatted | Yes |
| Total Fuel (Ltr) | `totalAnnualFuel` | Comma-formatted | Yes |
| Avg/100km | `yearlyAvgPer100km` | "X.XX Ltr" | Yes |
| 12-Month Trend | `monthlyTrend` | **Mini sparkline** (Recharts `<Sparkline>`) | No |
| Refuels | `refuelCount` | Number | Yes |
| Leaks | `leakCount` | Number — red if > 0 | Yes |
| YoY Variance | `yoyVariance` | "+X.X%" green / "-X.X%" red | Yes |
| Total Spend (₹) | `totalSpend` | Currency format | Yes |
| Invoice | `invoiceRef` | Link/badge | No |

**Special:** The "12-Month Trend" column renders a tiny inline Recharts `<LineChart>` (50×20px) showing the 12-value array as a mini sparkline.

**Data source:** `api.getAnnualReport()`

### 5.6 Verification Checklist
- [ ] All three report pages render their full data tables
- [ ] Pagination works (page navigation updates displayed rows)
- [ ] Column sorting works (click header to sort asc/desc)
- [ ] Search/filter controls filter the displayed data
- [ ] "Flexible Export" button downloads a `.csv` file
- [ ] "ML Model Input" badge renders next to export button
- [ ] Annual report sparklines render correctly inline
- [ ] Loading skeletons display during data fetch
- [ ] Tables scroll horizontally on mobile
- [ ] Flag badges (refuel/leak) show correct colors

---

---

# PHASE 6 — Operational Pages (Idle Fuel, Moving Fuel, Live Monitoring)

## Goal
Build the three operational monitoring pages: Idle Object Fuel (card-based), Moving Object Fuel (card-based), and Live Monitoring (real-time status grid).

## Deliverables
1. Idle Object Fuel page with 2 summary cards + vehicle detail table
2. Moving Object Fuel page with 3 summary cards + vehicle detail table
3. Live Monitoring page with vehicle status card grid
4. Reusable `MetricCard` component for summary statistics

## Step-by-Step Instructions

### 6.1 Build MetricCard Component

**File: `src/components/ui/MetricCard.tsx`**

A large summary card for displaying single metrics:

| Prop | Type | Description |
|------|------|-------------|
| `title` | `string` | Card heading, e.g., "Idle Engine Hours" |
| `value` | `string` | Main metric, e.g., "1,240 hrs" |
| `subtitle` | `string` | Supporting text, e.g., "Across 120 vehicles" |
| `icon` | `ReactNode` | Lucide icon |
| `color` | `string` | Accent color for the icon background |
| `trend` | `{ value: number; direction: 'up' \| 'down' }` | Optional trend indicator |

**Visual spec:**
- Large card (min-h-[160px])
- Icon in a 48px colored circle (top-left)
- Large bold value (text-3xl)
- Subtitle in gray-400
- Optional trend badge bottom-right

### 6.2 Idle Object Fuel Page

**File: `src/app/idle-fuel/page.tsx`**

**Layout:**
1. **Page header:** "Idle Object Fuel" + date range filter
2. **Summary Cards Row (2 cards):**
   - Card 1: "Total Idle Engine Hours" → `1,240 hrs` (icon: `Clock`, color: warning)
   - Card 2: "Idle Fuel Burned / Waste %" → `3,860 Ltr (4.2%)` (icon: `Flame`, color: danger)
3. **Detail Table:** Vehicle-level idle breakdown
   - Columns: Vehicle No., Idle Hours, Idle Fuel (Ltr), Waste % of Total
   - Sortable by all numeric columns
   - Highlight rows where waste % > 5% with a light red background

**Data source:** `api.getIdleFuelData()`

### 6.3 Moving Object Fuel Page

**File: `src/app/moving-fuel/page.tsx`**

**Layout:**
1. **Page header:** "Moving Object Fuel" + date range filter
2. **Summary Cards Row (3 cards):**
   - Card 1: "Operating Hours" → `8,500 hrs` (icon: `Timer`, color: primary)
   - Card 2: "Distance Traveled" → `1,45,000 km` (icon: `Route`, color: success)
   - Card 3: "Fuel Consumption" → `87,386 Ltr` + efficiency ratio `6.02 km/l` (icon: `Fuel`, color: info)
3. **Detail Table:** Vehicle-level moving breakdown
   - Columns: Vehicle No., Operating Hours, Distance (km), Fuel (Ltr), Efficiency (km/l)
   - Sortable by all numeric columns
   - Highlight best efficiency (top 3 rows) with light green background

**Data source:** `api.getMovingFuelData()`

### 6.4 Live Monitoring Page

**File: `src/app/live-monitoring/page.tsx`**

**Layout:**
1. **Page header:** "Live Monitoring" + "Last updated: X mins ago" + manual "Refresh" button
2. **Summary Stats Bar:** 4 small inline stats
   - Total Active Vehicles: `120`
   - Total Drivers: `85`
   - Online: `95` (green dot)
   - Offline: `25` (red dot)
3. **Vehicle Status Grid:** Responsive card grid

**Vehicle Status Card (each vehicle):**

```
┌─────────────────────────────────────┐
│  🚛  MH12AB1234        🟢 Online    │
│                                     │
│  Tank Level                         │
│  ████████████░░░░  72% (108/150 L) │
│                                     │
│  Driver: Rajesh Kumar (DRV-0042)   │
│  Last Ping: 2 mins ago             │
└─────────────────────────────────────┘
```

| Element | Component | Details |
|---------|-----------|---------|
| Vehicle number | Bold text | Top-left |
| Online/Offline | `Badge` | Green "Online" or Red "Offline" — top-right |
| Tank Level | `ProgressBar` | Color: green (>50%), orange (20–50%), red (<20%) |
| Tank Info | Text | "XX% (XX/XX L)" |
| Driver | Text | Name + ID |
| Last Ping | Text | Relative time ("2 mins ago", "3 hrs ago") formatted with `date-fns` `formatDistanceToNow` |

**Grid:** `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4`

**Simulated real-time:** Use `setInterval` (every 30 seconds) to call `api.getLiveMonitoring()` and update the data (the mock data won't change, but this demonstrates the refresh pattern for future WebSocket integration).

**Data source:** `api.getLiveMonitoring()`

### 6.5 Verification Checklist
- [ ] Idle Fuel page shows 2 summary cards with correct values
- [ ] Idle Fuel detail table highlights high-waste vehicles in red
- [ ] Moving Fuel page shows 3 summary cards
- [ ] Moving Fuel table highlights top-efficiency vehicles in green
- [ ] Live Monitoring shows correct online/offline counts
- [ ] Progress bars change color based on tank level
- [ ] "Last Ping" shows relative time correctly
- [ ] Refresh button re-triggers data fetch with loading state
- [ ] Auto-refresh interval runs every 30 seconds
- [ ] All pages responsive: cards stack on mobile

---

---

# PHASE 7 — Alerts Page & Object Register Page

## Goal
Build the Alerts page (notification feed with severity badges and acknowledge actions) and the Object Register page (fleet asset management with forms).

## Deliverables
1. Alerts page with filterable alert feed/table
2. Alert severity badge system
3. Object Register page with vehicle profiles table and detail/edit view
4. Tank/sensor configuration forms
5. Form validation logic

## Step-by-Step Instructions

### 7.1 Alerts Page

**File: `src/app/alerts/page.tsx`**

**Layout:**
1. **Page header:** "Alerts" + alert count badge
2. **Filter Bar:**
   - Alert Type dropdown: "All", "Full Tank", "Sudden Decrease", "Low Level", "Refuel Event"
   - Status dropdown: "All", "Acknowledged", "Unacknowledged"
   - Date range picker
   - Search input (search by vehicle number)
3. **Alert Stats Summary (4 small cards):**
   - Full Tank: count (Blue badge)
   - Sudden Decrease: count (Red badge)
   - Low Level: count (Orange badge)
   - Refuel Event: count (Green badge)
4. **Alert Table/Feed**

**Alert Type Badge Mapping:**

| Alert Type | Badge Variant | Icon | Color |
|-----------|--------------|------|-------|
| `full_tank` | `info` | `Droplets` | Blue |
| `sudden_decrease` | `danger` | `TrendingDown` | Red |
| `low_level` | `warning` | `AlertTriangle` | Orange |
| `refuel` | `success` | `Fuel` | Green |

**Table Columns:**

| Column | Format | Details |
|--------|--------|---------|
| Alert Type | Badge | Color-coded badge with icon |
| Vehicle | Text | Vehicle number |
| Message | Text | Alert description (truncated, expandable) |
| Timestamp | Text | Relative time + exact time tooltip |
| Status | Badge | "Acknowledged" (gray) / "Unacknowledged" (pulsing blue dot) |
| Action | Button | "Acknowledge" button (only for unacknowledged) |

**Acknowledge action:** Clicking "Acknowledge" updates the local state to mark the alert as acknowledged (mock action — update Zustand or local state). Show a brief success toast/notification.

**Pagination:** 20 alerts per page.

**Data source:** `api.getAlerts()`

### 7.2 Object Register Page

**File: `src/app/object-register/page.tsx`**

**Layout:** Two-panel layout (master-detail on desktop, stacked on mobile).

**Left Panel (Master): Vehicle Profiles List**

| Column | Format |
|--------|--------|
| Vehicle No. | Bold text |
| Type | Badge (Truck/Van/Car) |
| Fleet Group | Text |
| Driver | Text |
| IMEI | Monospace, truncated |
| Actions | "View/Edit" button |

Include a search bar and "Add Vehicle" button (opens empty form).

**Right Panel (Detail): Vehicle Detail View**

When a vehicle is selected, show two tabbed sections:

**Tab 1: Vehicle Profile & Assignment**

| Field | Input Type | Validation |
|-------|-----------|------------|
| Vehicle No. | `Input` | Required, format: XX00XX0000 |
| Vehicle Type | `Select` | Options: Truck, Van, Car, Bus |
| Map Icon | `Select` with preview | Options: Truck, Van, Default |
| Fleet Group | `Select` | Options from mock groups |
| Device IMEI | `Input` | Required, 15-digit numeric |
| Assigned Driver | `Select` | Options from mock drivers |

**Tab 2: Fuel Tank & Sensor Configuration**

| Field | Input Type | Validation |
|-------|-----------|------------|
| Tank Count | Radio: "Single" / "Multi" | Required |
| Tank Shape | Radio: "Regular" / "Irregular" | Required |
| Length (cm) | `Input type="number"` | Min: 10, Max: 500 |
| Width (cm) | `Input type="number"` | Min: 10, Max: 300 |
| Total Volume (L) | `Input type="number"` | Min: 20, Max: 2000 |
| Sensors | Repeatable group | Sensor ID (text), Type (select), Install Date (date) |

**Sensor sub-form:** Use an "Add Sensor" button that appends a new sensor row. Each sensor row has a "Remove" button (X icon).

**Form Actions:**
- "Save" button (mock: updates local state, shows success toast)
- "Cancel" button (resets form to original values)
- "Delete Vehicle" button (mock: removes from local list with confirm dialog)

**Data sources:** `api.getVehicleProfiles()`, `api.getTankConfigs()`

### 7.3 Verification Checklist
- [ ] Alert feed renders all 30 mock alerts with correct badges
- [ ] Filtering by type, status, and search works correctly
- [ ] Acknowledge button updates alert status in real-time
- [ ] Alert summary cards show correct counts per type
- [ ] Object Register shows vehicle list with search
- [ ] Clicking a vehicle shows detail view with both tabs
- [ ] Form validation prevents invalid IMEI (non-15-digit)
- [ ] Sensor sub-form add/remove works correctly
- [ ] Save/Cancel/Delete mock actions work
- [ ] Both pages are responsive on mobile

---

---

# PHASE 8 — Responsiveness, Accessibility & UI Polish

## Goal
Comprehensive pass over all pages to ensure mobile responsiveness, WCAG accessibility compliance, visual consistency, and micro-interaction polish.

## Deliverables
1. All pages pass mobile, tablet, and desktop responsive checks
2. ARIA labels on all interactive elements
3. Keyboard navigation throughout the app
4. Consistent hover/focus/active states
5. Smooth transitions and animations
6. Toast notification system

## Step-by-Step Instructions

### 8.1 Responsive Breakpoint Audit

Test every page at these breakpoints and fix layout issues:

| Breakpoint | Width | Expected Layout |
|-----------|-------|-----------------|
| Mobile | 320px–639px | Single column, hamburger nav, stacked cards, horizontal-scroll tables |
| Tablet | 640px–1023px | 2-column grids, sidebar overlay or mini |
| Desktop | 1024px–1279px | 2-column grids, expanded sidebar |
| Wide | 1280px+ | 3–5 column KPI grid, full sidebar, optimal table width |

**Key responsive fixes by page:**

| Page | Mobile Adaptation |
|------|-------------------|
| Dashboard KPIs | Stack to 1-col, then 2-col at `sm` |
| Dashboard Charts | Full width stacked |
| Dashboard Tables | Horizontal scroll with `overflow-x-auto` |
| Report Tables | Horizontal scroll, consider card view toggle for mobile |
| Live Monitoring Grid | 1-col on mobile |
| Object Register | Detail panel below list on mobile |
| Alerts | Card-style alert items on mobile instead of table rows |

### 8.2 Accessibility (a11y) Audit

#### Navigation
- [ ] All sidebar items reachable via `Tab` key
- [ ] Active item announced by screen reader (`aria-current="page"`)
- [ ] Sidebar toggle has `aria-label="Toggle sidebar"` and `aria-expanded`
- [ ] Skip-to-content link as first focusable element

#### Forms (Object Register)
- [ ] All `<input>` elements have associated `<label>` with `htmlFor`
- [ ] Error messages linked via `aria-describedby`
- [ ] Required fields marked with `aria-required="true"`
- [ ] Form submission announces success/failure to screen readers via `aria-live="polite"` region

#### Charts
- [ ] Each chart has `role="img"` and `aria-label` describing the data (e.g., "Fuel consumption trend from May 1 to May 31, 2025")
- [ ] Provide a visually hidden data summary table for each chart (or `aria-describedby` linking to the data)

#### Tables
- [ ] All tables use proper `<thead>`, `<th scope="col">` markup
- [ ] Sortable columns have `aria-sort="ascending|descending|none"`
- [ ] Pagination buttons have `aria-label="Go to page X"`

#### Alerts
- [ ] Alert badges have `aria-label` (e.g., "Alert type: Sudden Decrease, severity: High")
- [ ] Acknowledge button has descriptive `aria-label`

#### Colors
- [ ] All text meets WCAG AA contrast ratio (4.5:1 for normal text)
- [ ] Status indicators don't rely solely on color — also use icons/text
- [ ] Verify: red/green indicators are distinguishable for color-blind users (use icons as secondary indicator)

### 8.3 Micro-Interactions & Polish

| Element | Animation | Implementation |
|---------|-----------|----------------|
| Page transitions | Fade in | CSS `animate-fadeIn` (opacity 0→1 over 200ms) |
| Sidebar collapse | Width transition | `transition-all duration-300` |
| Card hover | Subtle lift | `hover:shadow-card-hover transition-shadow` |
| Button press | Scale down | `active:scale-95 transition-transform` |
| Loading skeleton | Pulse | Tailwind `animate-pulse` |
| Alert acknowledge | Fade status change | Smooth color transition on badge |
| Tooltip | Fade in | `animate-fadeIn` with 100ms delay |
| Table row hover | Background tint | `hover:bg-gray-50 transition-colors` |
| Progress bar fill | Animated width | `transition-all duration-500` |
| Badge pulse | Pulsing dot | `animate-ping` on unacknowledged alerts |
| Toast notification | Slide in from top-right | `animate-slideIn` |

### 8.4 Build Toast Notification System

**File: `src/components/ui/Toast.tsx`**

Simple toast system for action feedback (export, save, acknowledge):

```ts
interface Toast {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
  duration?: number;  // default 3000ms
}
```

- Renders in a fixed container `fixed top-4 right-4 z-50`
- Auto-dismisses after duration
- Stacks multiple toasts vertically
- Add a `useToast()` hook or Zustand slice to trigger from anywhere

### 8.5 Global CSS & Font Setup

Ensure in `src/app/globals.css`:
- Import Inter font from Google Fonts (or local)
- Smooth scrolling: `html { scroll-behavior: smooth }`
- Custom scrollbar styles for tables (thin, gray)
- Focus ring styles: `focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2`

### 8.6 Verification Checklist
- [ ] No horizontal overflow on any page at 320px width
- [ ] Sidebar works correctly at all breakpoints
- [ ] All interactive elements reachable by keyboard (Tab/Enter/Escape)
- [ ] Screen reader announces page changes, form errors, and alert actions
- [ ] Charts have ARIA labels and descriptive text alternatives
- [ ] All text passes WCAG AA contrast check
- [ ] Hover/focus/active states are consistent across all components
- [ ] Toasts appear for all mock actions (export, save, acknowledge)
- [ ] Animations are smooth with no jank (60fps)
- [ ] `prefers-reduced-motion` media query disables animations

---

---

# PHASE 9 — Export Functionality, Loading States & Final QA

## Goal
Finalize all mock interactions (exports, loading states), ensure the entire app works end-to-end, run a comprehensive QA pass, and prepare the codebase for backend integration.

## Deliverables
1. Working CSV/JSON export on all report pages and dashboard
2. Consistent loading states (skeletons) across every page
3. Error states for failed data fetches
4. Empty states for no-data scenarios
5. Final build passing with zero errors
6. README with setup instructions

## Step-by-Step Instructions

### 9.1 Export Functionality — Complete Implementation

**Ensure these export buttons work across all pages:**

| Page | Button Label | Exported Data | Filename |
|------|-------------|--------------|----------|
| Dashboard | "Export Report" | KPIs + Vehicle Summary + Alerts | `dashboard-report-YYYY-MM-DD.csv` |
| Daily Report | "Flexible Export" | Full daily report table | `daily-fuel-report-YYYY-MM-DD.csv` |
| Monthly Report | "Flexible Export" | Full monthly report table | `monthly-fuel-report-YYYY-MM.csv` |
| Annual Report | "Flexible Export" | Full annual report table | `annual-fuel-report-YYYY.csv` |
| Alerts | "Export Alerts" | Filtered alerts list | `alerts-export-YYYY-MM-DD.csv` |

**Export flow:**
1. User clicks export button
2. Button shows loading spinner briefly (300ms simulated)
3. CSV file downloads
4. Toast: "Report exported successfully" (green)

### 9.2 Loading States — Consistency Pass

Verify every page shows appropriate loading UI:

| Page | Loading Component |
|------|-------------------|
| Dashboard KPIs | 5× `Skeleton variant="card"` |
| Dashboard Charts | 3× `Skeleton variant="chart"` (gray rounded rect) |
| Dashboard Tables | 5× `Skeleton variant="table-row"` |
| Report pages | Full table skeleton (header + 10 row skeletons) |
| Idle/Moving Fuel | Card skeletons + table skeleton |
| Live Monitoring | Grid of card skeletons (8×) |
| Alerts | List of row skeletons (10×) |
| Object Register | List skeleton (left) + empty detail (right) |

### 9.3 Error States

Create an `ErrorState` component:

**File: `src/components/ui/ErrorState.tsx`**

```tsx
interface ErrorStateProps {
  title?: string;        // "Something went wrong"
  message?: string;      // "Failed to load data. Please try again."
  onRetry?: () => void;  // Retry button callback
}
```

- Centered layout with error icon (Lucide `AlertCircle`)
- Red-tinted icon, gray title and message
- "Retry" button

Wire `useSimulatedFetch` to show `ErrorState` when `error` is non-null.

### 9.4 Empty States

Create an `EmptyState` component:

**File: `src/components/ui/EmptyState.tsx`**

```tsx
interface EmptyStateProps {
  title?: string;        // "No data found"
  message?: string;      // "Try adjusting your filters"
  icon?: ReactNode;
}
```

Show when data arrays are empty after loading (e.g., aggressive filtering returns 0 results).

### 9.5 Backend Integration Preparation

**Verify `src/services/api.ts` is swap-ready:**

Add a configuration object at the top:

```ts
const CONFIG = {
  USE_MOCK: true,                              // Set to false when backend is ready
  BASE_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api',
};
```

Each function should follow:

```ts
async getKPIs(): Promise<KPICard[]> {
  if (CONFIG.USE_MOCK) {
    await simulateDelay();
    return mockKPIs;
  }
  const res = await fetch(`${CONFIG.BASE_URL}/kpis`);
  if (!res.ok) throw new Error('Failed to fetch KPIs');
  return res.json();
}
```

### 9.6 Write README

**File: `README.md`**

Include:
1. Project overview (1 paragraph)
2. Tech stack list
3. Setup instructions (`npm install`, `npm run dev`)
4. Project structure overview
5. Available routes/pages
6. How to switch from mock data to real API
7. Environment variables (`NEXT_PUBLIC_API_URL`)

### 9.7 Final Build & QA

Run these commands and fix any issues:

```bash
# TypeScript check
npm run build

# Lint
npm run lint

# Dev server test
npm run dev
```

**Manual QA Checklist:**

| Check | Status |
|-------|--------|
| All 9 sidebar links navigate correctly | ☐ |
| Dashboard renders all sections without errors | ☐ |
| All charts show data with working tooltips | ☐ |
| All tables are sortable and paginated | ☐ |
| Export downloads a valid CSV file | ☐ |
| Loading skeletons appear on every page | ☐ |
| Error state renders when simulated | ☐ |
| Mobile layout works at 320px | ☐ |
| Keyboard navigation works throughout | ☐ |
| No console errors or warnings | ☐ |
| Build completes with 0 errors | ☐ |
| All TypeScript types are correct | ☐ |

### 9.8 Verification Checklist
- [ ] Export works on all 5 pages with correct filenames
- [ ] Loading skeletons appear consistently
- [ ] Error state component renders with retry
- [ ] Empty state component renders when data is empty
- [ ] `CONFIG.USE_MOCK = false` doesn't crash (graceful fetch error → ErrorState)
- [ ] README is complete and accurate
- [ ] `npm run build` exits with code 0
- [ ] No TypeScript errors in strict mode
- [ ] No ESLint warnings
- [ ] Application is ready for backend integration

---

## Phase Dependency & Estimation Summary

```mermaid
flowchart LR
    P1["Phase 1\nScaffold & Design\n~3 hrs"] --> P2["Phase 2\nLayout & Routes\n~2 hrs"]
    P2 --> P3["Phase 3\nTypes & Mock Data\n~3 hrs"]
    P3 --> P4["Phase 4\nDashboard\n~4 hrs"]
    P4 --> P5["Phase 5\nReport Pages\n~3 hrs"]
    P5 --> P6["Phase 6\nOperational Pages\n~3 hrs"]
    P6 --> P7["Phase 7\nAlerts & Register\n~3 hrs"]
    P7 --> P8["Phase 8\nPolish & a11y\n~2 hrs"]
    P8 --> P9["Phase 9\nExport & QA\n~2 hrs"]
```

| Phase | Estimated Duration | Key Complexity |
|-------|-------------------|----------------|
| Phase 1 — Scaffold & Design System | ~3 hours | 12 atomic components |
| Phase 2 — Layout & Navigation | ~2 hours | Responsive sidebar, routing |
| Phase 3 — Types & Mock Data | ~3 hours | 11 JSON files, API layer, Zustand |
| Phase 4 — Dashboard | ~4 hours | 5 KPIs, 3 charts, 2 tables, 1 donut |
| Phase 5 — Report Pages | ~3 hours | 3 table-heavy pages, inline sparklines |
| Phase 6 — Operational Pages | ~3 hours | Card layouts, progress bars, auto-refresh |
| Phase 7 — Alerts & Register | ~3 hours | Alert feed, forms, validation |
| Phase 8 — Polish & Accessibility | ~2 hours | Responsive audit, ARIA, animations |
| Phase 9 — Export & Final QA | ~2 hours | CSV export, error/empty states, build |
| **Total** | **~25 hours** | |

> [!NOTE]
> Each phase is designed so that an AI coding agent can complete it in a **single session** with a standard context window (~100k–200k tokens). The phase boundaries are chosen at natural architecture seams — no phase requires knowledge of more than 15–20 files at once.

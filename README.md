# AWA Fuel Analytics Dashboard

A responsive, frontend-only fleet fuel analytics and monitoring platform built with Next.js (App Router), TypeScript, Tailwind CSS, Recharts, and Zustand — styled with the **AWA Fleet Guards** brand design system and backed by a swap-ready mock data & API service layer.

---

## Tech Stack

- **Framework:** Next.js 14 (App Router) & React 18 (TypeScript strict mode)
- **Styling & Design System:** Tailwind CSS 3.4 with AWA Fleet Guards tokens (`navy #14213D`, `royal #283A88`, `ocean #2A7EBD`, `ocean-strong #236CA6`, `turquoise #65C2C8`, `mint #7FC4A5`, `offwhite #F5F7FA`, `line #DDE3EA`, `Rubik` / `Anton` / `JetBrains Mono`)
- **Charts:** Recharts (`AreaChart`, dual-axis `BarChart`, `PieChart` Donut, inline `LineChart` sparklines)
- **Icons:** Lucide React
- **State Management:** Zustand (sidebar layout, global filters, toast notifications)
- **Date Utilities:** `date-fns`

---

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev
```

Open `http://localhost:3000` in your browser.

### Available Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start local development server |
| `npm run build` | Create production build (also runs TypeScript & lint checks) |
| `npm run start` | Serve production build |
| `npm run typecheck` | Run `tsc --noEmit` strict type check |
| `npm run lint` | Run Next.js ESLint checks |

---

## Project Structure

```text
├── src/
│   ├── app/                      # Next.js App Router pages & boundaries
│   │   ├── layout.tsx            # Root shell (Sidebar + Header + MainContent + ToastContainer)
│   │   ├── error.tsx             # Global route error boundary
│   │   ├── not-found.tsx         # Custom 404 page
│   │   ├── page.tsx              # Dashboard (Main Screen)
│   │   ├── daily-report/         # Daily Fuel Report
│   │   ├── monthly-report/       # Monthly Fuel Report
│   │   ├── annual-report/        # Annual Fuel Report
│   │   ├── idle-fuel/            # Idle Object Fuel
│   │   ├── moving-fuel/          # Moving Object Fuel
│   │   ├── live-monitoring/      # Live Monitoring
│   │   ├── alerts/               # Alerts
│   │   ├── object-register/      # Object Register
│   │   └── test-ui/              # Atomic UI showcase
│   ├── components/
│   │   ├── ui/                   # 15 atomic design system components
│   │   ├── layout/               # Sidebar, SidebarItem, Header, MainContent
│   │   ├── charts/               # ChartCard, AreaChart, BarChart, DonutChart
│   │   ├── dashboard/            # KPICard, KPIGrid, tables, FuelSummaryDonut, DashboardView
│   │   ├── reports/              # ReportPageLayout, TrendSparkline, Daily/Monthly/Annual views
│   │   ├── operational/          # IdleFuelView, MovingFuelView, LiveMonitoringView
│   │   ├── alerts/               # AlertsView
│   │   └── register/             # ObjectRegisterView, VehicleFormPanel
│   ├── hooks/                    # useSimulatedFetch, useExport
│   ├── lib/                      # utils.ts (cn, formatCurrency, formatNumber, formatPercent), constants.ts
│   ├── mockData/                 # 11 realistic JSON datasets
│   ├── services/                 # api.ts (swap-ready API abstraction)
│   ├── store/                    # useAppStore.ts (Zustand)
│   └── types/                    # index.ts (shared TypeScript interfaces)
├── .env.example                  # Environment variable template
├── tailwind.config.ts            # AWA design system tokens
└── tsconfig.json                 # Strict TypeScript config
```

---

## Available Modules & Routes

| Route | Module | Key Capabilities |
|---|---|---|
| `/` | **Dashboard** | Filter controls, 5 KPI cards, Consumption & Cost AreaCharts (Daily/Weekly), Monthly Comparison dual-axis BarChart (Monthly/Quarterly), Fuel Summary Donut, Vehicle Summary & Abnormal Alerts tables, CSV Export |
| `/daily-report` | **Daily Fuel Report** | 12-column sortable/paginated table (15/page), Date/Vehicle/Search filters, idle burn highlights, CSV/JSON Export, ML Model Input badge |
| `/monthly-report` | **Monthly Fuel Report** | 11-column table (10/page), Month/Group/Search filters, Refuel/Leak/Normal badges with remarks tooltips, CSV/JSON Export |
| `/annual-report` | **Annual Fuel Report** | Multi-year table (2023–2025) with inline 12-month trend sparklines, leak counts, YoY variance pills, CSV/JSON Export |
| `/idle-fuel` | **Idle Object Fuel** | 2 summary `MetricCard`s + vehicle waste breakdown table highlighting `>5%` waste share |
| `/moving-fuel` | **Moving Object Fuel** | 3 summary `MetricCard`s + transit efficiency table highlighting top 3 performers |
| `/live-monitoring` | **Live Monitoring** | Fleet/driver status counts, Online/Offline/Low Fuel filters, auto-colored tank level progress bars, 30s auto-refresh |
| `/alerts` | **Alerts** | 4 clickable type summary cards, responsive desktop table & mobile card feed, live Acknowledge actions, CSV Export |
| `/object-register` | **Object Register** | Master-detail asset registry with Vehicle Profile & Fuel Tank/Sensor forms, 15-digit IMEI validation, repeatable sensor rows |
| `/test-ui` | **Atomic UI Showcase** | Interactive design system component preview |

---

## Switching from Mock Data to a Live Backend

All data fetching is centralized in `src/services/api.ts`. No UI component imports mock JSON directly.

1. Copy `.env.example` to `.env.local`:
   ```bash
   NEXT_PUBLIC_API_URL=https://your-backend-api.example.com/api
   NEXT_PUBLIC_USE_MOCK=false
   ```
2. Restart the dev server (`npm run dev`). Every `api.*` method will automatically switch from local `/src/mockData/*.json` files to `fetch()` calls against `NEXT_PUBLIC_API_URL`.
3. If the backend is unreachable or returns a non-2xx response, each module gracefully renders `ErrorState` with a **Retry** action.

### Future Backend Roadmap
- **Authentication & RBAC:** Wrap routes with an AuthProvider and attach bearer tokens in `fetchFromApi()` inside `src/services/api.ts`.
- **Real-Time Telemetry:** Replace the 30-second polling interval in `LiveMonitoringView.tsx` and alert feed updates in `AlertsView.tsx` with a WebSocket / SignalR subscription.

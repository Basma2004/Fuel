import type { Language } from '@/store/useAppStore';

export type { Language };

export const LANGUAGE_STORAGE_KEY = 'awa-fuel-lang';

export interface TranslationTree {
  brand: {
    name: string;
    subtitle: string;
    promoTitle: string;
    promoSubtitle: string;
    fleetManager: string;
    operations: string;
    skipToContent: string;
    collapse: string;
    expandSidebar: string;
    collapseSidebar: string;
    toggleMenu: string;
    closeMenu: string;
    viewAlerts: string;
  };
  nav: {
    liveMonitoring: string;
    fuelConsumptionReport: string;
    dashboard: string;
    dailyReport: string;
    monthlyReport: string;
    annualReport: string;
    idleFuel: string;
    alerts: string;
    costAnalysis: string;
    refuelReport: string;
    leakReport: string;
    mobileUsageReport: string;
    driverRateReport: string;
    objectRegister: string;
    uiShowcase: string;
  };
  common: {
    allVehicles: string;
    allGroups: string;
    allInGroup: string;
    filterNone: string;
    highConsumption: string;
    lowMileage: string;
    idleGt2Hrs: string;
    reset: string;
    resetFilters: string;
    cancel: string;
    apply: string;
    saveChanges: string;
    retry: string;
    tryAgain: string;
    now: string;
    exportReport: string;
    reportExported: string;
    flexibleExport: string;
    exportedCsv: string;
    jsonSaved: string;
    mlModelInput: string;
    activeVehicles: string;
    searchPlaceholder: string;
    previous: string;
    next: string;
    showing: string;
    to: string;
    of: string;
    results: string;
    page: string;
    noRecords: string;
    noDataTitle: string;
    noDataMessage: string;
    errorTitle: string;
    errorMessage: string;
    quickRanges: string;
    customRange: string;
    startDate: string;
    endDate: string;
    hrs: string;
    km: string;
    ltr: string;
    kmPerL: string;
    lPer100km: string;
    events: string;
    vehicles: string;
    dateTimeResetToast: string;
    exportCsvToast: string;
    exportJsonToast: string;
  };
  dashboard: {
    consumptionTrendTitle: string;
    consumptionTrendSubtitle: string;
    costTrendTitle: string;
    costTrendSubtitle: string;
    monthlyComparisonTitle: string;
    monthlyComparisonSubtitle: string;
    consumptionSeries: string;
    costSeries: string;
    daily: string;
    weekly: string;
    monthly: string;
    quarterly: string;
    fuelSummaryTitle: string;
    fuelSummarySubtitle: string;
    totalLtr: string;
    vehicleSummaryTitle: string;
    vehicleSummarySubtitle: string;
    viewFullReport: string;
    abnormalAlertsTitle: string;
    abnormalAlertsSubtitle: string;
    flagged: string;
    viewAllAlerts: string;
    showingOfVehicles: string;
    showingOfAlerts: string;
    noVehiclesMatch: string;
    noAbnormalAlerts: string;
    exportSuccessToast: string;
    loadKpisError: string;
    loadChartsError: string;
    loadVehicleSummaryError: string;
    loadAbnormalAlertsError: string;
    cols: {
      vehicleNo: string;
      distance: string;
      fuel: string;
      avgMileage: string;
      fuelCost: string;
      date: string;
      expected: string;
      actual: string;
      variance: string;
    };
  };
  liveMonitoring: {
    totalDistance: string;
    totalRefuels: string;
    vsLastMonth: string;
    exportSuccessToast: string;
    loadError: string;
    selectDateTime: string;
    gpsSectionTitle: string;
    gpsSectionSubtitle: string;
    autoRefresh: string;
    updated: string;
    syncing: string;
    refresh: string;
    refreshToast: string;
    activeDrivers: string;
    devicesOnline: string;
    devicesOffline: string;
    all: string;
    online: string;
    offline: string;
    lowFuel: string;
    currentTankLevel: string;
    lastPing: string;
    searchPlaceholder: string;
    noVehiclesTitle: string;
    noVehiclesMessage: string;
  };
  fuelConsumption: {
    title: string;
    subtitle: string;
    operatingHours: string;
    operatingHoursSub: string;
    distanceTraveled: string;
    distanceTraveledSub: string;
    fuelEfficiency: string;
    fuelEfficiencySub: string;
    fuelConsumption: string;
    fuelConsumptionSubPrefix: string;
    totalSuffix: string;
    utilization: string;
    efficiencyLabel: string;
    per100km: string;
    tableTitle: string;
    tableSubDefault: string;
    tableSubGroup: string;
    tableSubVehicle: string;
    top3Highlighted: string;
    topEfficiency: string;
    searchPlaceholder: string;
    emptyMessage: string;
    loadError: string;
    exportSuccessToast: string;
    cols: {
      vehicleNo: string;
      fleetGroup: string;
      operatingHours: string;
      distance: string;
      fuel: string;
      efficiency: string;
      consumption: string;
    };
  };
  reports: {
    daily: {
      title: string;
      subtitle: string;
      mlTooltip: string;
      totalDistance: string;
      drivingFuel: string;
      idleFuelWaste: string;
      totalSpend: string;
      searchPlaceholder: string;
      emptyMessage: string;
      loadError: string;
      cols: {
        index: string;
        date: string;
        vehicleName: string;
        deviceId: string;
        runPer100km: string;
        fuelPer100km: string;
        mileage: string;
        drivingFuel: string;
        idleFuel: string;
        idleHours: string;
        cost: string;
        invoice: string;
      };
    };
    monthly: {
      title: string;
      subtitle: string;
      mlTooltip: string;
      cumulativeMileage: string;
      monthlyDrivingFuel: string;
      leakFlags: string;
      monthlyFuelSpend: string;
      searchPlaceholder: string;
      emptyPrefix: string;
      emptySuffix: string;
      loadError: string;
      refuel: string;
      leak: string;
      normal: string;
      cols: {
        index: string;
        vehicleName: string;
        deviceId: string;
        month: string;
        avgRunPer100km: string;
        avgFuelPer100km: string;
        totalMileage: string;
        drivingFuel: string;
        flags: string;
        totalCost: string;
        invoice: string;
      };
    };
    annual: {
      title: string;
      subtitle: string;
      mlTooltip: string;
      allFiscalYears: string;
      annualDistance: string;
      annualFuelVolume: string;
      loggedLeaks: string;
      totalAnnualSpend: string;
      searchPlaceholder: string;
      emptyMessage: string;
      loadError: string;
      cols: {
        vehicle: string;
        year: string;
        annualMileage: string;
        totalFuel: string;
        avgPer100km: string;
        trend: string;
        refuels: string;
        leaks: string;
        yoyVariance: string;
        totalSpend: string;
        invoice: string;
      };
    };
  };
  idleFuel: {
    title: string;
    subtitle: string;
    idleHoursTitle: string;
    idleHoursSub: string;
    idleFuelTitle: string;
    idleFuelSub: string;
    wasteShare: string;
    tableTitle: string;
    tableSubtitle: string;
    aboveThreshold: string;
    highWaste: string;
    searchPlaceholder: string;
    loadError: string;
    cols: {
      vehicleNo: string;
      idleHours: string;
      idleFuel: string;
      wastePercent: string;
    };
  };
  alerts: {
    title: string;
    subtitle: string;
    unacknowledgedBadge: string;
    acknowledgeVisible: string;
    exportAlerts: string;
    alertsExported: string;
    allAlertTypes: string;
    allStatuses: string;
    acknowledged: string;
    unacknowledged: string;
    acknowledge: string;
    reviewed: string;
    more: string;
    less: string;
    searchPlaceholder: string;
    emptyTitle: string;
    emptyMessage: string;
    loadError: string;
    ackSingleToast: string;
    ackAllToast: string;
    triggeredLabel: string;
    activeLabel: string;
    figuresTitle: string;
    figuresSubtitle: string;
    types: {
      full_tank: string;
      sudden_decrease: string;
      low_level: string;
      refuel: string;
      mobile_plan_expiration: string;
      mobile_data_limit: string;
    };
    cols: {
      alertType: string;
      vehicle: string;
      message: string;
      timestamp: string;
      status: string;
      action: string;
    };
  };
  register: {
    title: string;
    subtitle: string;
    addVehicle: string;
    registeredVehicles: string;
    listSubtitle: string;
    searchPlaceholder: string;
    emptyTitle: string;
    emptyMessage: string;
    noSelectionTitle: string;
    noSelectionMessage: string;
    registerNewVehicle: string;
    editing: string;
    viewEdit: string;
    newAsset: string;
    formSubtitle: string;
    deleteVehicle: string;
    deleteConfirmPrompt: string;
    confirmDelete: string;
    keep: string;
    tabProfile: string;
    tabTank: string;
    vehicleNoLabel: string;
    vehicleNoHelper: string;
    vehicleTypeLabel: string;
    mapIconLabel: string;
    fleetGroupLabel: string;
    imeiLabel: string;
    imeiPlaceholder: string;
    imeiDigitsHelper: string;
    driverLabel: string;
    linkedIdPrefix: string;
    tankCountLabel: string;
    singleTank: string;
    multiTank: string;
    tankShapeLabel: string;
    regular: string;
    irregular: string;
    lengthLabel: string;
    widthLabel: string;
    volumeLabel: string;
    sensorsTitle: string;
    addSensor: string;
    noSensorsMessage: string;
    sensorIdLabel: string;
    sensorTypeLabel: string;
    installedDateLabel: string;
    saveSuccessToast: string;
    createSuccessToast: string;
    deleteToast: string;
    loadError: string;
    errors: {
      vehicleNoRequired: string;
      vehicleNoFormat: string;
      imeiRequired: string;
      imeiFormat: string;
      lengthRange: string;
      widthRange: string;
      volumeRange: string;
      sensorsIncomplete: string;
    };
  };
  mobileUsage: {
    title: string;
    subtitle: string;
    totalSimsCard: string;
    totalSimsSub: string;
    connectedDevicesCard: string;
    gpsModemsLabel: string;
    driverPhonesLabel: string;
    plansStatusCard: string;
    activeLabel: string;
    expiringLabel: string;
    expiredLabel: string;
    modemStatusCard: string;
    onlineLabel: string;
    offlineLabel: string;
    dataLimitCard: string;
    nearLimitLabel: string;
    withinLimitLabel: string;
    dataLimitChartTitle: string;
    dataLimitChartSubtitle: string;
    dataLimitSeries: string;
    limitThresholdLabel: string;
    allPlanStatuses: string;
    allConnectivity: string;
    allDeviceTypes: string;
    gpsModem: string;
    driverPhone: string;
    searchPlaceholder: string;
    quotaChartTitle: string;
    quotaChartSubtitle: string;
    consumedGbSeries: string;
    remainingGbSeries: string;
    healthChartTitle: string;
    healthChartSubtitle: string;
    modemConnectivityRatio: string;
    tableTitle: string;
    tableSubtitle: string;
    used: string;
    remaining: string;
    ofQuota: string;
    signal: string;
    emptyMessage: string;
    loadError: string;
    cols: {
      vehicleDevice: string;
      simNumber: string;
      dataQuota: string;
      planExpiry: string;
      modemStatus: string;
    };
  };
  notFound: {
    title: string;
    message: string;
    cta: string;
  };
}

export const DICTIONARY: Record<Language, TranslationTree> = {
  en: {
    brand: {
      name: 'Fox Company',
      subtitle: 'Fuel Analytics',
      promoTitle: 'Optimize Fuel, Reduce Cost, Increase Profit',
      promoSubtitle: 'Real-time fleet efficiency & anomaly insights',
      fleetManager: 'Fox Company',
      operations: 'Fleet Operations',
      skipToContent: 'Skip to main content',
      collapse: 'Collapse',
      expandSidebar: 'Expand sidebar',
      collapseSidebar: 'Collapse sidebar',
      toggleMenu: 'Toggle navigation menu',
      closeMenu: 'Close navigation menu',
      viewAlerts: 'View alerts and notifications',
    },
    nav: {
      liveMonitoring: 'Live Monitoring',
      fuelConsumptionReport: 'Fuel Consumption Report',
      dashboard: 'Live Monitoring',
      dailyReport: 'Daily Fuel Report',
      monthlyReport: 'Monthly Fuel Report',
      annualReport: 'Annual Fuel Report',
      idleFuel: 'Idle Object Fuel',
      alerts: 'Fuel Alerts',
      costAnalysis: 'Fuel Cost Analysis',
      refuelReport: 'Refuel Report',
      leakReport: 'Leak Report',
      mobileUsageReport: 'Mobile Usage Report',
      driverRateReport: 'Driver Rate Report',
      objectRegister: 'Object Register',
      uiShowcase: 'Atomic UI Showcase',
    },
    common: {
      allVehicles: 'All Vehicles',
      allGroups: 'All Groups',
      allInGroup: 'All in',
      filterNone: 'Filter: None',
      highConsumption: 'High Consumption',
      lowMileage: 'Low Mileage',
      idleGt2Hrs: 'Idle > 2hrs',
      reset: 'Reset',
      resetFilters: 'Reset Filters',
      cancel: 'Cancel',
      apply: 'Apply',
      saveChanges: 'Save Changes',
      retry: 'Retry',
      tryAgain: 'Try Again',
      now: 'Now',
      exportReport: 'Export Report',
      reportExported: 'Report Exported',
      flexibleExport: '+ Flexible Export',
      exportedCsv: 'Exported CSV',
      jsonSaved: 'JSON Saved',
      mlModelInput: '+ ML Model Input',
      activeVehicles: 'Active Vehicles:',
      searchPlaceholder: 'Search...',
      previous: 'Previous',
      next: 'Next',
      showing: 'Showing',
      to: 'to',
      of: 'of',
      results: 'results',
      page: 'Page',
      noRecords: 'No records available.',
      noDataTitle: 'No data found',
      noDataMessage: 'Try adjusting your filters or search criteria.',
      errorTitle: 'Something went wrong',
      errorMessage: 'Failed to load data. Please try again.',
      quickRanges: 'Quick Ranges',
      customRange: 'Custom Range',
      startDate: 'Start Date',
      endDate: 'End Date',
      hrs: 'hrs',
      km: 'km',
      ltr: 'Ltr',
      kmPerL: 'km/L',
      lPer100km: 'L/100km',
      events: 'Events',
      vehicles: 'Vehicles',
      dateTimeResetToast: 'Date and time reset to current time.',
      exportCsvToast: 'Report exported successfully (CSV).',
      exportJsonToast: 'Report exported successfully (JSON).',
    },
    dashboard: {
      consumptionTrendTitle: 'Fuel Consumption Trend (Liters)',
      consumptionTrendSubtitle: 'Daily fleet fuel volume burned',
      costTrendTitle: 'Fuel Cost Trend (₹)',
      costTrendSubtitle: 'Daily fleet fuel expenditure in INR',
      monthlyComparisonTitle: 'Monthly Comparison',
      monthlyComparisonSubtitle: 'Fuel consumption (Ltr) vs. total fuel spend (₹)',
      consumptionSeries: 'Consumption (Ltr)',
      costSeries: 'Fuel Cost (₹)',
      daily: 'Daily',
      weekly: 'Weekly',
      monthly: 'Monthly',
      quarterly: 'Quarterly',
      fuelSummaryTitle: 'Fuel Summary Overview',
      fuelSummarySubtitle: 'Breakdown by fuel type (Liters & %)',
      totalLtr: 'Total Ltr',
      vehicleSummaryTitle: 'Vehicle-wise Fuel Summary',
      vehicleSummarySubtitle: 'Top vehicles by recent usage',
      viewFullReport: 'View Full Report',
      abnormalAlertsTitle: 'Abnormal Fuel Consumption Alerts',
      abnormalAlertsSubtitle: 'Vehicles deviating sharply from expected efficiency',
      flagged: 'Flagged',
      viewAllAlerts: 'View All Alerts',
      showingOfVehicles: 'vehicles',
      showingOfAlerts: 'alerts',
      noVehiclesMatch: 'No vehicles match the selected filters.',
      noAbnormalAlerts: 'No abnormal fuel alerts in this date range.',
      exportSuccessToast: 'Dashboard report exported successfully.',
      loadKpisError: 'Unable to load KPIs',
      loadChartsError: 'Unable to load analytics charts',
      loadVehicleSummaryError: 'Unable to load vehicle summary',
      loadAbnormalAlertsError: 'Unable to load abnormal alerts',
      cols: {
        vehicleNo: 'Vehicle No.',
        distance: 'Distance (km)',
        fuel: 'Fuel (Ltr)',
        avgMileage: 'Avg. Mileage',
        fuelCost: 'Fuel Cost (₹)',
        date: 'Date',
        expected: 'Expected (km/l)',
        actual: 'Actual (km/l)',
        variance: 'Variance',
      },
    },
    liveMonitoring: {
      totalDistance: 'Total Distance',
      totalRefuels: 'Total Refuels',
      vsLastMonth: 'vs last month',
      exportSuccessToast: 'Live monitoring report exported successfully.',
      loadError: 'Unable to load live monitoring metrics',
      selectDateTime: 'Select date and time',
      gpsSectionTitle: 'Live GPS Fleet & Tank Status',
      gpsSectionSubtitle: 'Real-time GPS connectivity, tank levels, assigned drivers, and last ping.',
      autoRefresh: 'Auto-refresh 30s',
      updated: 'Updated',
      syncing: 'Syncing...',
      refresh: 'Refresh',
      refreshToast: 'Refreshing live fleet telemetry...',
      activeDrivers: 'Active Drivers',
      devicesOnline: 'Devices Online',
      devicesOffline: 'Devices Offline',
      all: 'All',
      online: 'Online',
      offline: 'Offline',
      lowFuel: 'Low Fuel (<20%)',
      currentTankLevel: 'Current Tank Level',
      lastPing: 'Last Ping',
      searchPlaceholder: 'Search vehicle or driver...',
      noVehiclesTitle: 'No matching vehicles',
      noVehiclesMessage: 'Try switching the status tab or clearing your search query.',
    },
    fuelConsumption: {
      title: 'Fuel Consumption Report',
      subtitle: 'Analyze operating hours, distance covered, fuel efficiency (km/L), and fuel consumption (L/100km).',
      operatingHours: 'Operating Hours',
      operatingHoursSub: 'Active driving engine duration across transit routes',
      distanceTraveled: 'Distance Traveled',
      distanceTraveledSub: 'Total kilometers covered during active transit',
      fuelEfficiency: 'Fuel Efficiency (km/L)',
      fuelEfficiencySub: 'Kilometers traveled per 1 liter of fuel',
      fuelConsumption: 'Fuel Consumption (L/100km)',
      fuelConsumptionSubPrefix: 'Liters consumed per 100 km',
      totalSuffix: 'total',
      utilization: 'utilization',
      efficiencyLabel: 'efficiency',
      per100km: 'per 100km',
      tableTitle: 'Vehicle-wise Fuel Consumption & Efficiency',
      tableSubDefault: 'Top 3 highest-efficiency vehicles are highlighted in green.',
      tableSubGroup: 'Showing vehicles in group:',
      tableSubVehicle: 'Showing detailed consumption metrics for:',
      top3Highlighted: 'Top 3 Highlighted',
      topEfficiency: 'Top Efficiency',
      searchPlaceholder: 'Search vehicle or group...',
      emptyMessage: 'No vehicles match your current selection.',
      loadError: 'Unable to load fuel consumption report',
      exportSuccessToast: 'Fuel consumption report exported successfully.',
      cols: {
        vehicleNo: 'Vehicle No.',
        fleetGroup: 'Fleet Group',
        operatingHours: 'Operating Hours',
        distance: 'Distance (km)',
        fuel: 'Fuel (Ltr)',
        efficiency: 'Efficiency (km/L)',
        consumption: 'Consumption (L/100km)',
      },
    },
    reports: {
      daily: {
        title: 'Daily Fuel Report / Details',
        subtitle: 'End-of-day fleet fuel logs covering transit burn, stationary idle waste, and station receipts.',
        mlTooltip: 'Feeds daily efficiency & idle-waste anomaly detection ML models',
        totalDistance: 'Total Distance',
        drivingFuel: 'Driving Fuel',
        idleFuelWaste: 'Idle Fuel Waste',
        totalSpend: 'Total Spend',
        searchPlaceholder: 'Search vehicle, IMEI, invoice...',
        emptyMessage: 'No daily fuel logs match your current filters.',
        loadError: 'Unable to load daily fuel report',
        cols: {
          index: '#',
          date: 'Date',
          vehicleName: 'Vehicle Name',
          deviceId: 'Device ID',
          runPer100km: 'Run/100km',
          fuelPer100km: 'Fuel/100km',
          mileage: 'Mileage (km)',
          drivingFuel: 'Driving Fuel',
          idleFuel: '+ Idle Fuel',
          idleHours: 'Idle Hours',
          cost: '+ Cost (₹)',
          invoice: 'Invoice',
        },
      },
      monthly: {
        title: 'Monthly Fuel Report / Details',
        subtitle: '30-day fleet mileage, average consumption benchmarks, refuel/leak remarks, and billing totals.',
        mlTooltip: 'Trains AI monthly consumption trend & anomaly models',
        cumulativeMileage: 'Cumulative Mileage',
        monthlyDrivingFuel: 'Monthly Driving Fuel',
        leakFlags: 'Leak Flags',
        monthlyFuelSpend: 'Monthly Fuel Spend',
        searchPlaceholder: 'Search vehicle, IMEI, remarks...',
        emptyPrefix: 'No monthly records available for',
        emptySuffix: 'Select May 2025 to view current mock billing data.',
        loadError: 'Unable to load monthly fuel report',
        refuel: 'Refuel',
        leak: 'Leak',
        normal: 'Normal',
        cols: {
          index: '#',
          vehicleName: 'Vehicle Name',
          deviceId: 'Device ID',
          month: 'Month',
          avgRunPer100km: 'Avg Run/100km',
          avgFuelPer100km: 'Avg Fuel/100km',
          totalMileage: 'Total Mileage (km)',
          drivingFuel: 'Driving Fuel (Ltr)',
          flags: 'Refuel / Leak Flags',
          totalCost: '+ Total Cost (₹)',
          invoice: 'Invoice',
        },
      },
      annual: {
        title: 'Annual Fuel Report / Details',
        subtitle: 'Yearly fleet consumption benchmarks, 12-month seasonal trend sparklines, anomaly counts, and YoY variance.',
        mlTooltip: 'Long-term AI forecasting for annual consumption & fleet budgets',
        allFiscalYears: 'All Fiscal Years',
        annualDistance: 'Annual Distance',
        annualFuelVolume: 'Annual Fuel Volume',
        loggedLeaks: 'Logged Leaks',
        totalAnnualSpend: 'Total Annual Spend',
        searchPlaceholder: 'Search vehicle, year, invoice...',
        emptyMessage: 'No annual records match your current filters.',
        loadError: 'Unable to load annual fuel report',
        cols: {
          vehicle: 'Vehicle',
          year: 'Year',
          annualMileage: 'Annual Mileage (km)',
          totalFuel: 'Total Fuel (Ltr)',
          avgPer100km: 'Avg/100km',
          trend: '12-Month Trend',
          refuels: 'Refuels',
          leaks: 'Leaks',
          yoyVariance: '+ YoY Variance',
          totalSpend: '+ Total Spend (₹)',
          invoice: 'Invoice',
        },
      },
    },
    idleFuel: {
      title: 'Idle Object Fuel',
      subtitle: 'Monitor stationary engine hours and reduce avoidable idling fuel waste across your fleet.',
      idleHoursTitle: 'Idle Engine Hours',
      idleHoursSub: 'Total stationary engine running time across 120 active vehicles',
      idleFuelTitle: 'Idle Fuel Rate & Share',
      idleFuelSub: 'Stationary fuel burned and share of total fleet fuel consumption',
      wasteShare: 'waste share',
      tableTitle: 'Vehicle-wise Idle Fuel Breakdown',
      tableSubtitle: 'Vehicles exceeding 5.0% idle waste share are highlighted for operational review.',
      aboveThreshold: 'Above 5% Threshold',
      highWaste: 'High Waste',
      searchPlaceholder: 'Search vehicle...',
      loadError: 'Unable to load idle fuel metrics',
      cols: {
        vehicleNo: 'Vehicle No.',
        idleHours: 'Idle Hours',
        idleFuel: 'Idle Fuel (Ltr)',
        wastePercent: 'Waste % of Total',
      },
    },
    alerts: {
      title: 'Fuel Alerts',
      subtitle: 'Instant notifications for fuel drops, low tanks, full fills, refuel events, and SIM mobile data usage.',
      unacknowledgedBadge: 'Unacknowledged',
      acknowledgeVisible: 'Acknowledge Visible',
      exportAlerts: 'Export Alerts',
      alertsExported: 'Alerts Exported',
      allAlertTypes: 'All Alert Types',
      allStatuses: 'All Statuses',
      acknowledged: 'Acknowledged',
      unacknowledged: 'Unacknowledged',
      acknowledge: 'Acknowledge',
      reviewed: 'Reviewed',
      more: 'More',
      less: 'Less',
      searchPlaceholder: 'Search vehicle or alert...',
      emptyTitle: 'No matching alerts',
      emptyMessage: 'No alerts match your current filters.',
      loadError: 'Unable to load alerts',
      ackSingleToast: 'Alert acknowledged for vehicle',
      ackAllToast: 'Marked visible alerts as acknowledged.',
      triggeredLabel: 'triggered',
      activeLabel: 'active',
      figuresTitle: 'Alert Activity by Type',
      figuresSubtitle: 'Daily triggered alert counts and active totals across all six alert categories',
      types: {
        full_tank: 'Full Tank',
        sudden_decrease: 'Sudden Decrease',
        low_level: 'Low Level Tank',
        refuel: 'Refuel Event',
        mobile_plan_expiration: 'Mobile Plan Expiration',
        mobile_data_limit: 'Mobile Data Limit',
      },
      cols: {
        alertType: 'Alert Type',
        vehicle: 'Vehicle',
        message: 'Message',
        timestamp: 'Timestamp',
        status: 'Status',
        action: 'Action',
      },
    },
    register: {
      title: 'Object Register',
      subtitle: 'Manage fleet vehicle profiles, driver assignments, GPS IMEI links, and fuel tank sensors.',
      addVehicle: 'Add Vehicle',
      registeredVehicles: 'Registered Vehicles',
      listSubtitle: 'Select an asset to inspect or edit configuration',
      searchPlaceholder: 'Search vehicle, driver, group, IMEI...',
      emptyTitle: 'No matching vehicles',
      emptyMessage: 'Adjust your search or add a new vehicle.',
      noSelectionTitle: 'No Vehicle Selected',
      noSelectionMessage: 'Choose a vehicle from the list to edit its profile and fuel sensor setup, or register a new vehicle.',
      registerNewVehicle: 'Register New Vehicle',
      editing: 'Editing',
      viewEdit: 'View / Edit',
      newAsset: 'New Asset',
      formSubtitle: 'Configure fleet assignment, GPS IMEI, tank dimensions, and fuel sensors.',
      deleteVehicle: 'Delete Vehicle',
      deleteConfirmPrompt: 'Delete asset?',
      confirmDelete: 'Confirm Delete',
      keep: 'Keep',
      tabProfile: '1. Vehicle Profile & Assignment',
      tabTank: '2. Fuel Tank & Sensor Config',
      vehicleNoLabel: 'Vehicle No.',
      vehicleNoHelper: 'Format: XX00XX0000',
      vehicleTypeLabel: 'Vehicle Type',
      mapIconLabel: 'Custom Map Icon',
      fleetGroupLabel: 'Fleet Grouping',
      imeiLabel: 'Device IMEI (Connectivity)',
      imeiPlaceholder: '15-digit GPS IMEI',
      imeiDigitsHelper: 'numeric digits',
      driverLabel: 'Assigned Driver Link',
      linkedIdPrefix: 'Linked ID:',
      tankCountLabel: 'Tank Count',
      singleTank: 'Single Tank',
      multiTank: 'Multi Tank',
      tankShapeLabel: 'Tank Shape',
      regular: 'Regular',
      irregular: 'Irregular',
      lengthLabel: 'Length (cm)',
      widthLabel: 'Width (cm)',
      volumeLabel: 'Total Volume (L)',
      sensorsTitle: 'Installed Fuel Sensors',
      addSensor: 'Add Sensor',
      noSensorsMessage: 'No sensors registered yet. Click "Add Sensor" to register an installed fuel sensor.',
      sensorIdLabel: 'Sensor ID',
      sensorTypeLabel: 'Sensor Type',
      installedDateLabel: 'Installed Date',
      saveSuccessToast: 'Saved profile & tank configuration for',
      createSuccessToast: 'Registered vehicle successfully:',
      deleteToast: 'Removed vehicle from register:',
      loadError: 'Unable to load vehicle register',
      errors: {
        vehicleNoRequired: 'Vehicle number is required.',
        vehicleNoFormat: 'Use standard format (e.g., MH12AB1234).',
        imeiRequired: 'Device IMEI is required.',
        imeiFormat: 'Device IMEI must be exactly 15 numeric digits.',
        lengthRange: 'Length must be between 10 and 500 cm.',
        widthRange: 'Width must be between 10 and 300 cm.',
        volumeRange: 'Total volume must be between 20 and 2000 liters.',
        sensorsIncomplete: 'Complete Sensor ID, Type, and Install Date for every sensor row.',
      },
    },
    mobileUsage: {
      title: 'Mobile Usage Report',
      subtitle:
        'Track fleet SIM cards, connected GPS modems & driver phones, data quota consumption, plan expirations, and modem connectivity.',
      totalSimsCard: 'Total SIM Cards',
      totalSimsSub: 'Provisioned cellular SIMs across carriers',
      connectedDevicesCard: 'Connected Devices / Phones',
      gpsModemsLabel: 'GPS Modems',
      driverPhonesLabel: 'Driver Phones',
      plansStatusCard: 'Active vs. Expiring Plans',
      activeLabel: 'Active',
      expiringLabel: 'Expiring Soon',
      expiredLabel: 'Expired',
      modemStatusCard: 'Online vs. Offline Modems',
      onlineLabel: 'Online',
      offlineLabel: 'Offline',
      dataLimitCard: 'Data Limit',
      nearLimitLabel: 'Near Limit',
      withinLimitLabel: 'Within Limit',
      dataLimitChartTitle: 'Data Limit Utilization by Vehicle (%)',
      dataLimitChartSubtitle:
        'Percentage of SIM mobile data limit consumed per vehicle vs. 85% alert threshold',
      dataLimitSeries: 'Data Limit Used (%)',
      limitThresholdLabel: '85% Limit Alert',
      allPlanStatuses: 'All Plan Statuses',
      allConnectivity: 'All Connectivity',
      allDeviceTypes: 'All Device Types',
      gpsModem: 'GPS Modem',
      driverPhone: 'Driver Phone',
      searchPlaceholder: 'Search vehicle, SIM, device, carrier...',
      quotaChartTitle: 'Data Quota Usage by Vehicle (GB)',
      quotaChartSubtitle: 'Consumed vs. remaining mobile data quota across top fleet SIMs',
      consumedGbSeries: 'Consumed (GB)',
      remainingGbSeries: 'Remaining (GB)',
      healthChartTitle: 'Plan & Modem Health',
      healthChartSubtitle: 'Subscription status breakdown & connectivity ratio',
      modemConnectivityRatio: 'Modem Connectivity Ratio',
      tableTitle: 'Usage & Device Details',
      tableSubtitle:
        'Per-vehicle SIM card numbers, data quota progress, plan expiry dates, and live modem connectivity.',
      used: 'used',
      remaining: 'left',
      ofQuota: 'of',
      signal: 'Signal',
      emptyMessage: 'No SIM cards or devices match your current filters.',
      loadError: 'Unable to load mobile usage report',
      cols: {
        vehicleDevice: 'Vehicle / Device',
        simNumber: 'SIM Card Number',
        dataQuota: 'Data Limit / Quota',
        planExpiry: 'Plan Expiration Date',
        modemStatus: 'Modem Connectivity',
      },
    },
    notFound: {
      title: 'Page not found',
      message: 'The fuel analytics module you requested does not exist or has been moved.',
      cta: 'Return to Dashboard',
    },
  },
  ar: {
    brand: {
      name: 'شركة فوكس',
      subtitle: 'تحليلات الوقود',
      promoTitle: 'حسّن الوقود، قلّل التكلفة، وزِد الأرباح',
      promoSubtitle: 'رؤى لحظية لكفاءة الأسطول وكشف الشذوذ',
      fleetManager: 'شركة فوكس',
      operations: 'عمليات الأسطول',
      skipToContent: 'تخطي إلى المحتوى الرئيسي',
      collapse: 'طيّ القائمة',
      expandSidebar: 'توسيع القائمة الجانبية',
      collapseSidebar: 'طيّ القائمة الجانبية',
      toggleMenu: 'فتح أو إغلاق القائمة',
      closeMenu: 'إغلاق القائمة',
      viewAlerts: 'عرض التنبيهات والإشعارات',
    },
    nav: {
      liveMonitoring: 'المراقبة المباشرة',
      fuelConsumptionReport: 'تقرير استهلاك الوقود',
      dashboard: 'المراقبة المباشرة',
      dailyReport: 'تقرير الوقود اليومي',
      monthlyReport: 'تقرير الوقود الشهري',
      annualReport: 'تقرير الوقود السنوي',
      idleFuel: 'وقود التوقف (الخمول)',
      alerts: 'تنبيهات الوقود',
      costAnalysis: 'تحليل تكاليف الوقود',
      refuelReport: 'تقرير التزود بالوقود',
      leakReport: 'تقرير التسريبات',
      mobileUsageReport: 'تقرير استهلاك باقات الجوال',
      driverRateReport: 'تقرير تقييم السائقين',
      objectRegister: 'سجل المركبات',
      uiShowcase: 'عرض مكونات الواجهة',
    },
    common: {
      allVehicles: 'جميع المركبات',
      allGroups: 'جميع المجموعات',
      allInGroup: 'الكل في',
      filterNone: 'التصفية: بدون',
      highConsumption: 'استهلاك مرتفع',
      lowMileage: 'كفاءة منخفضة',
      idleGt2Hrs: 'توقف أكثر من ساعتين',
      reset: 'إعادة تعيين',
      resetFilters: 'إعادة تعيين الفلاتر',
      cancel: 'إلغاء',
      apply: 'تطبيق',
      saveChanges: 'حفظ التغييرات',
      retry: 'إعادة المحاولة',
      tryAgain: 'حاول مرة أخرى',
      now: 'الآن',
      exportReport: 'تصدير التقرير',
      reportExported: 'تم تصدير التقرير',
      flexibleExport: '+ تصدير مرن',
      exportedCsv: 'تم تصدير CSV',
      jsonSaved: 'تم حفظ JSON',
      mlModelInput: '+ مدخلات نموذج الذكاء الاصطناعي',
      activeVehicles: 'المركبات النشطة:',
      searchPlaceholder: 'بحث...',
      previous: 'السابق',
      next: 'التالي',
      showing: 'عرض',
      to: 'إلى',
      of: 'من',
      results: 'نتيجة',
      page: 'صفحة',
      noRecords: 'لا توجد سجلات متاحة.',
      noDataTitle: 'لا توجد بيانات',
      noDataMessage: 'جرّب تعديل الفلاتر أو عبارة البحث.',
      errorTitle: 'حدث خطأ ما',
      errorMessage: 'تعذّر تحميل البيانات. يُرجى المحاولة مرة أخرى.',
      quickRanges: 'فترات سريعة',
      customRange: 'نطاق مخصص',
      startDate: 'تاريخ البداية',
      endDate: 'تاريخ النهاية',
      hrs: 'ساعة',
      km: 'كم',
      ltr: 'لتر',
      kmPerL: 'كم/لتر',
      lPer100km: 'لتر/100كم',
      events: 'حالات',
      vehicles: 'مركبات',
      dateTimeResetToast: 'تم إعادة التاريخ والوقت إلى الوقت الحالي.',
      exportCsvToast: 'تم تصدير التقرير بنجاح (CSV).',
      exportJsonToast: 'تم تصدير التقرير بنجاح (JSON).',
    },
    dashboard: {
      consumptionTrendTitle: 'اتجاه استهلاك الوقود (لتر)',
      consumptionTrendSubtitle: 'حجم الوقود المستهلك يوميًا للأسطول',
      costTrendTitle: 'اتجاه تكلفة الوقود',
      costTrendSubtitle: 'الإنفاق اليومي على الوقود للأسطول',
      monthlyComparisonTitle: 'المقارنة الشهرية',
      monthlyComparisonSubtitle: 'استهلاك الوقود (لتر) مقابل إجمالي التكلفة',
      consumptionSeries: 'الاستهلاك (لتر)',
      costSeries: 'تكلفة الوقود',
      daily: 'يومي',
      weekly: 'أسبوعي',
      monthly: 'شهري',
      quarterly: 'ربع سنوي',
      fuelSummaryTitle: 'ملخص أنواع الوقود',
      fuelSummarySubtitle: 'التوزيع حسب نوع الوقود (لتر ونسبة مئوية)',
      totalLtr: 'إجمالي اللترات',
      vehicleSummaryTitle: 'ملخص الوقود حسب المركبة',
      vehicleSummarySubtitle: 'أعلى المركبات حسب الاستخدام الأخير',
      viewFullReport: 'عرض التقرير الكامل',
      abnormalAlertsTitle: 'تنبيهات الاستهلاك غير الطبيعي',
      abnormalAlertsSubtitle: 'المركبات التي تنحرف بشكل حاد عن الكفاءة المتوقعة',
      flagged: 'مُبلّغ عنها',
      viewAllAlerts: 'عرض جميع التنبيهات',
      showingOfVehicles: 'مركبة',
      showingOfAlerts: 'تنبيه',
      noVehiclesMatch: 'لا توجد مركبات تطابق الفلاتر المحددة.',
      noAbnormalAlerts: 'لا توجد تنبيهات استهلاك غير طبيعي في هذا النطاق.',
      exportSuccessToast: 'تم تصدير تقرير لوحة التحكم بنجاح.',
      loadKpisError: 'تعذّر تحميل مؤشرات الأداء',
      loadChartsError: 'تعذّر تحميل الرسوم البيانية',
      loadVehicleSummaryError: 'تعذّر تحميل ملخص المركبات',
      loadAbnormalAlertsError: 'تعذّر تحميل تنبيهات الاستهلاك غير الطبيعي',
      cols: {
        vehicleNo: 'رقم المركبة',
        distance: 'المسافة (كم)',
        fuel: 'الوقود (لتر)',
        avgMileage: 'متوسط الكفاءة',
        fuelCost: 'تكلفة الوقود',
        date: 'التاريخ',
        expected: 'المتوقع (كم/لتر)',
        actual: 'الفعلي (كم/لتر)',
        variance: 'الانحراف',
      },
    },
    liveMonitoring: {
      totalDistance: 'إجمالي المسافة',
      totalRefuels: 'إجمالي عمليات التزود',
      vsLastMonth: 'مقارنة بالشهر الماضي',
      exportSuccessToast: 'تم تصدير تقرير المراقبة المباشرة بنجاح.',
      loadError: 'تعذّر تحميل مؤشرات المراقبة المباشرة',
      selectDateTime: 'اختر التاريخ والوقت',
      gpsSectionTitle: 'حالة GPS المباشرة ومستوى الوقود للأسطول',
      gpsSectionSubtitle: 'اتصال أجهزة GPS لحظيًا ومستويات الخزانات والسائقين وآخر إشارة.',
      autoRefresh: 'تحديث تلقائي كل 30 ثانية',
      updated: 'آخر تحديث',
      syncing: 'جارٍ المزامنة...',
      refresh: 'تحديث',
      refreshToast: 'جارٍ تحديث بيانات التتبع المباشر...',
      activeDrivers: 'السائقون النشطون',
      devicesOnline: 'أجهزة متصلة',
      devicesOffline: 'أجهزة غير متصلة',
      all: 'الكل',
      online: 'متصل',
      offline: 'غير متصل',
      lowFuel: 'وقود منخفض (<20%)',
      currentTankLevel: 'مستوى الخزان الحالي',
      lastPing: 'آخر إشارة',
      searchPlaceholder: 'ابحث بالمركبة أو السائق...',
      noVehiclesTitle: 'لا توجد مركبات مطابقة',
      noVehiclesMessage: 'جرّب تغيير حالة التصفية أو مسح عبارة البحث.',
    },
    fuelConsumption: {
      title: 'تقرير استهلاك الوقود',
      subtitle: 'تحليل ساعات التشغيل والمسافة المقطوعة وكفاءة الوقود (كم/لتر) ومعدل الاستهلاك (لتر/100كم).',
      operatingHours: 'ساعات التشغيل',
      operatingHoursSub: 'مدة تشغيل المحرك أثناء القيادة الفعلية',
      distanceTraveled: 'المسافة المقطوعة',
      distanceTraveledSub: 'إجمالي الكيلومترات المقطوعة أثناء الحركة',
      fuelEfficiency: 'كفاءة الوقود (كم/لتر)',
      fuelEfficiencySub: 'عدد الكيلومترات المقطوعة لكل 1 لتر وقود',
      fuelConsumption: 'استهلاك الوقود (لتر/100كم)',
      fuelConsumptionSubPrefix: 'عدد اللترات المستهلكة لكل 100 كم',
      totalSuffix: 'إجمالي',
      utilization: 'التشغيل',
      efficiencyLabel: 'الكفاءة',
      per100km: 'لكل 100كم',
      tableTitle: 'استهلاك وكفاءة الوقود حسب المركبة',
      tableSubDefault: 'تم تمييز أفضل 3 مركبات كفاءةً باللون الأخضر.',
      tableSubGroup: 'عرض المركبات في المجموعة:',
      tableSubVehicle: 'عرض تفاصيل الاستهلاك للمركبة:',
      top3Highlighted: 'أفضل 3 مركبات',
      topEfficiency: 'أعلى كفاءة',
      searchPlaceholder: 'ابحث برقم المركبة أو المجموعة...',
      emptyMessage: 'لا توجد مركبات تطابق الاختيار الحالي.',
      loadError: 'تعذّر تحميل تقرير استهلاك الوقود',
      exportSuccessToast: 'تم تصدير تقرير استهلاك الوقود بنجاح.',
      cols: {
        vehicleNo: 'رقم المركبة',
        fleetGroup: 'مجموعة الأسطول',
        operatingHours: 'ساعات التشغيل',
        distance: 'المسافة (كم)',
        fuel: 'الوقود (لتر)',
        efficiency: 'الكفاءة (كم/لتر)',
        consumption: 'الاستهلاك (لتر/100كم)',
      },
    },
    reports: {
      daily: {
        title: 'تقرير الوقود اليومي / التفاصيل',
        subtitle: 'سجلات الوقود اليومية للأسطول شاملة استهلاك القيادة وهدر التوقف وفواتير المحطات.',
        mlTooltip: 'يُغذّي نماذج الذكاء الاصطناعي لكفاءة الوقود واكتشاف هدر التوقف',
        totalDistance: 'إجمالي المسافة',
        drivingFuel: 'وقود القيادة',
        idleFuelWaste: 'هدر وقود التوقف',
        totalSpend: 'إجمالي الإنفاق',
        searchPlaceholder: 'ابحث بالمركبة أو IMEI أو الفاتورة...',
        emptyMessage: 'لا توجد سجلات يومية تطابق الفلاتر الحالية.',
        loadError: 'تعذّر تحميل تقرير الوقود اليومي',
        cols: {
          index: '#',
          date: 'التاريخ',
          vehicleName: 'اسم المركبة',
          deviceId: 'معرّف الجهاز',
          runPer100km: 'التشغيل/100كم',
          fuelPer100km: 'الوقود/100كم',
          mileage: 'المسافة (كم)',
          drivingFuel: 'وقود القيادة',
          idleFuel: '+ وقود التوقف',
          idleHours: 'ساعات التوقف',
          cost: '+ التكلفة',
          invoice: 'الفاتورة',
        },
      },
      monthly: {
        title: 'تقرير الوقود الشهري / التفاصيل',
        subtitle: 'تحليل 30 يومًا للمسافات ومتوسطات الكفاءة ومؤشرات التزود/التسرب وإجمالي الفواتير.',
        mlTooltip: 'يدرّب نماذج الذكاء الاصطناعي لاتجاهات الاستهلاك الشهرية وكشف الشذوذ',
        cumulativeMileage: 'إجمالي المسافات التراكمية',
        monthlyDrivingFuel: 'وقود القيادة الشهري',
        leakFlags: 'مؤشرات التسرب',
        monthlyFuelSpend: 'الإنفاق الشهري للوقود',
        searchPlaceholder: 'ابحث بالمركبة أو IMEI أو الملاحظات...',
        emptyPrefix: 'لا توجد سجلات شهرية متاحة لشهر',
        emptySuffix: 'اختر مايو 2025 لعرض بيانات الفوترة التجريبية الحالية.',
        loadError: 'تعذّر تحميل تقرير الوقود الشهري',
        refuel: 'تزود بالوقود',
        leak: 'تسرب',
        normal: 'طبيعي',
        cols: {
          index: '#',
          vehicleName: 'اسم المركبة',
          deviceId: 'معرّف الجهاز',
          month: 'الشهر',
          avgRunPer100km: 'متوسط التشغيل/100كم',
          avgFuelPer100km: 'متوسط الوقود/100كم',
          totalMileage: 'إجمالي المسافة (كم)',
          drivingFuel: 'وقود القيادة (لتر)',
          flags: 'حالات التزود / التسرب',
          totalCost: '+ إجمالي التكلفة',
          invoice: 'الفاتورة',
        },
      },
      annual: {
        title: 'تقرير الوقود السنوي / التفاصيل',
        subtitle: 'مؤشرات الاستهلاك السنوي واتجاهات الـ 12 شهرًا وعدد التسربات والتغيّر السنوي.',
        mlTooltip: 'توقعات الذكاء الاصطناعي طويلة المدى للاستهلاك والميزانيات السنوية',
        allFiscalYears: 'جميع السنوات المالية',
        annualDistance: 'المسافة السنوية',
        annualFuelVolume: 'حجم الوقود السنوي',
        loggedLeaks: 'التسربات المسجّلة',
        totalAnnualSpend: 'إجمالي الإنفاق السنوي',
        searchPlaceholder: 'ابحث بالمركبة أو السنة أو الفاتورة...',
        emptyMessage: 'لا توجد سجلات سنوية تطابق الفلاتر الحالية.',
        loadError: 'تعذّر تحميل تقرير الوقود السنوي',
        cols: {
          vehicle: 'المركبة',
          year: 'السنة',
          annualMileage: 'المسافة السنوية (كم)',
          totalFuel: 'إجمالي الوقود (لتر)',
          avgPer100km: 'المتوسط/100كم',
          trend: 'اتجاه 12 شهرًا',
          refuels: 'التزود',
          leaks: 'التسربات',
          yoyVariance: '+ التغيّر السنوي',
          totalSpend: '+ إجمالي الإنفاق',
          invoice: 'الفاتورة',
        },
      },
    },
    idleFuel: {
      title: 'وقود التوقف (الخمول)',
      subtitle: 'تتبّع ساعات تشغيل المحرك أثناء التوقف وتقليل هدر الوقود غير الضروري في الأسطول.',
      idleHoursTitle: 'ساعات خمول المحرك',
      idleHoursSub: 'إجمالي زمن التشغيل أثناء التوقف عبر 120 مركبة نشطة',
      idleFuelTitle: 'معدل ونسبة وقود التوقف',
      idleFuelSub: 'الوقود المستهلك أثناء التوقف ونسبته من إجمالي استهلاك الأسطول',
      wasteShare: 'نسبة الهدر',
      tableTitle: 'تفصيل وقود التوقف حسب المركبة',
      tableSubtitle: 'المركبات التي تتجاوز 5.0% من هدر التوقف مميزة للمراجعة التشغيلية.',
      aboveThreshold: 'فوق حد 5%',
      highWaste: 'هدر مرتفع',
      searchPlaceholder: 'ابحث برقم المركبة...',
      loadError: 'تعذّر تحميل بيانات وقود التوقف',
      cols: {
        vehicleNo: 'رقم المركبة',
        idleHours: 'ساعات التوقف',
        idleFuel: 'وقود التوقف (لتر)',
        wastePercent: 'نسبة الهدر %',
      },
    },
    alerts: {
      title: 'تنبيهات الوقود',
      subtitle: 'إشعارات فورية للانخفاض المفاجئ في الوقود وانخفاض الخزان والامتلاء والتزود بالوقود واستهلاك بيانات شريحة SIM.',
      unacknowledgedBadge: 'غير مؤكد',
      acknowledgeVisible: 'تأكيد الظاهر',
      exportAlerts: 'تصدير التنبيهات',
      alertsExported: 'تم تصدير التنبيهات',
      allAlertTypes: 'جميع أنواع التنبيهات',
      allStatuses: 'جميع الحالات',
      acknowledged: 'تم التأكيد',
      unacknowledged: 'غير مؤكد',
      acknowledge: 'تأكيد',
      reviewed: 'تمت المراجعة',
      more: 'المزيد',
      less: 'أقل',
      searchPlaceholder: 'ابحث بالمركبة أو نص التنبيه...',
      emptyTitle: 'لا توجد تنبيهات مطابقة',
      emptyMessage: 'لا توجد تنبيهات تطابق الفلاتر الحالية.',
      loadError: 'تعذّر تحميل التنبيهات',
      ackSingleToast: 'تم تأكيد التنبيه للمركبة',
      ackAllToast: 'تم تأكيد جميع التنبيهات الظاهرة.',
      triggeredLabel: 'مُفعّل',
      activeLabel: 'نشط',
      figuresTitle: 'نشاط التنبيهات حسب النوع',
      figuresSubtitle: 'عدد التنبيهات اليومية وإجمالي التنبيهات النشطة لجميع أنواع التنبيهات الستة',
      types: {
        full_tank: 'خزان ممتلئ',
        sudden_decrease: 'انخفاض مفاجئ',
        low_level: 'انخفاض مستوى الخزان',
        refuel: 'عملية تزود بالوقود',
        mobile_plan_expiration: 'انتهاء باقة البيانات',
        mobile_data_limit: 'حد استهلاك البيانات',
      },
      cols: {
        alertType: 'نوع التنبيه',
        vehicle: 'المركبة',
        message: 'الرسالة',
        timestamp: 'الوقت',
        status: 'الحالة',
        action: 'الإجراء',
      },
    },
    register: {
      title: 'سجل المركبات',
      subtitle: 'إدارة ملفات مركبات الأسطول وتعيين السائقين وربط أجهزة GPS IMEI وحساسات الوقود.',
      addVehicle: 'إضافة مركبة',
      registeredVehicles: 'المركبات المسجّلة',
      listSubtitle: 'اختر مركبة لعرض أو تعديل إعداداتها',
      searchPlaceholder: 'ابحث بالمركبة أو السائق أو المجموعة أو IMEI...',
      emptyTitle: 'لا توجد مركبات مطابقة',
      emptyMessage: 'عدّل البحث أو أضف مركبة جديدة.',
      noSelectionTitle: 'لم يتم اختيار مركبة',
      noSelectionMessage: 'اختر مركبة من القائمة لتعديل ملفها وإعدادات حساسات الوقود، أو سجّل مركبة جديدة.',
      registerNewVehicle: 'تسجيل مركبة جديدة',
      editing: 'قيد التعديل',
      viewEdit: 'عرض / تعديل',
      newAsset: 'مركبة جديدة',
      formSubtitle: 'ضبط مجموعة الأسطول ومعرّف GPS IMEI وأبعاد الخزان وحساسات الوقود.',
      deleteVehicle: 'حذف المركبة',
      deleteConfirmPrompt: 'حذف المركبة؟',
      confirmDelete: 'تأكيد الحذف',
      keep: 'إبقاء',
      tabProfile: '1. ملف المركبة والتعيين',
      tabTank: '2. إعدادات الخزان والحساسات',
      vehicleNoLabel: 'رقم المركبة',
      vehicleNoHelper: 'الصيغة: XX00XX0000',
      vehicleTypeLabel: 'نوع المركبة',
      mapIconLabel: 'أيقونة الخريطة',
      fleetGroupLabel: 'مجموعة الأسطول',
      imeiLabel: 'معرّف الجهاز (IMEI)',
      imeiPlaceholder: 'رقم IMEI مكوّن من 15 رقمًا',
      imeiDigitsHelper: 'رقمًا',
      driverLabel: 'السائق المُعيّن',
      linkedIdPrefix: 'المعرّف المرتبط:',
      tankCountLabel: 'عدد الخزانات',
      singleTank: 'خزان مفرد',
      multiTank: 'خزانات متعددة',
      tankShapeLabel: 'شكل الخزان',
      regular: 'منتظم',
      irregular: 'غير منتظم',
      lengthLabel: 'الطول (سم)',
      widthLabel: 'العرض (سم)',
      volumeLabel: 'السعة الإجمالية (لتر)',
      sensorsTitle: 'حساسات الوقود المثبّتة',
      addSensor: 'إضافة حساس',
      noSensorsMessage: 'لا توجد حساسات مسجّلة بعد. انقر على "إضافة حساس" لتسجيل حساس وقود.',
      sensorIdLabel: 'معرّف الحساس',
      sensorTypeLabel: 'نوع الحساس',
      installedDateLabel: 'تاريخ التركيب',
      saveSuccessToast: 'تم حفظ ملف وإعدادات الخزان للمركبة',
      createSuccessToast: 'تم تسجيل المركبة بنجاح:',
      deleteToast: 'تمت إزالة المركبة من السجل:',
      loadError: 'تعذّر تحميل سجل المركبات',
      errors: {
        vehicleNoRequired: 'رقم المركبة مطلوب.',
        vehicleNoFormat: 'استخدم الصيغة القياسية (مثال: MH12AB1234).',
        imeiRequired: 'معرّف الجهاز IMEI مطلوب.',
        imeiFormat: 'يجب أن يتكوّن معرّف IMEI من 15 رقمًا بالضبط.',
        lengthRange: 'يجب أن يكون الطول بين 10 و500 سم.',
        widthRange: 'يجب أن يكون العرض بين 10 و300 سم.',
        volumeRange: 'يجب أن تكون السعة بين 20 و2000 لتر.',
        sensorsIncomplete: 'أكمل معرّف الحساس والنوع وتاريخ التركيب لكل صف.',
      },
    },
    mobileUsage: {
      title: 'تقرير استهلاك باقات الجوال',
      subtitle:
        'متابعة شرائح SIM وأجهزة التتبع وهواتف السائقين وحصص البيانات المستهلكة والمتبقية ومواعيد انتهاء الباقات وحالة اتصال المودم.',
      totalSimsCard: 'إجمالي شرائح SIM',
      totalSimsSub: 'الشرائح المفعّلة عبر شبكات الاتصالات',
      connectedDevicesCard: 'الأجهزة والهواتف المتصلة',
      gpsModemsLabel: 'أجهزة GPS',
      driverPhonesLabel: 'هواتف السائقين',
      plansStatusCard: 'الباقات النشطة مقابل المنتهية',
      activeLabel: 'نشطة',
      expiringLabel: 'تنتهي قريبًا',
      expiredLabel: 'منتهية',
      modemStatusCard: 'حالة المودم (متصل / غير متصل)',
      onlineLabel: 'متصل',
      offlineLabel: 'غير متصل',
      dataLimitCard: 'حد البيانات',
      nearLimitLabel: 'قرب الحد',
      withinLimitLabel: 'ضمن الحد',
      dataLimitChartTitle: 'نسبة استهلاك حد البيانات حسب المركبة (%)',
      dataLimitChartSubtitle:
        'نسبة استهلاك سعة بيانات شريحة SIM لكل مركبة مقارنة بحد التنبيه 85%',
      dataLimitSeries: 'المستهلك من حد البيانات (%)',
      limitThresholdLabel: 'تنبيه حد 85%',
      allPlanStatuses: 'جميع حالات الباقات',
      allConnectivity: 'جميع حالات الاتصال',
      allDeviceTypes: 'جميع أنواع الأجهزة',
      gpsModem: 'مودم GPS',
      driverPhone: 'هاتف سائق',
      searchPlaceholder: 'ابحث بالمركبة أو رقم SIM أو الجهاز أو الشبكة...',
      quotaChartTitle: 'استهلاك حصة البيانات حسب المركبة (جيجابايت)',
      quotaChartSubtitle: 'المستهلك مقابل المتبقي من باقة البيانات لأعلى الشرائح استخدامًا',
      consumedGbSeries: 'المستهلك (جيجابايت)',
      remainingGbSeries: 'المتبقي (جيجابايت)',
      healthChartTitle: 'حالة الباقات والاتصال',
      healthChartSubtitle: 'توزيع حالة الاشتراكات ونسبة اتصال أجهزة المودم',
      modemConnectivityRatio: 'نسبة اتصال المودم',
      tableTitle: 'تفاصيل الاستخدام والأجهزة',
      tableSubtitle:
        'رقم شريحة SIM لكل مركبة وحصة البيانات وتاريخ انتهاء الباقة وحالة اتصال المودم.',
      used: 'مستهلك',
      remaining: 'متبقي',
      ofQuota: 'من',
      signal: 'الإشارة',
      emptyMessage: 'لا توجد شرائح أو أجهزة تطابق الفلاتر الحالية.',
      loadError: 'تعذّر تحميل تقرير استهلاك باقات الجوال',
      cols: {
        vehicleDevice: 'المركبة / الجهاز',
        simNumber: 'رقم شريحة SIM',
        dataQuota: 'حصة البيانات (المستهلك / المتبقي)',
        planExpiry: 'تاريخ انتهاء الباقة',
        modemStatus: 'حالة اتصال المودم',
      },
    },
    notFound: {
      title: 'الصفحة غير موجودة',
      message: 'الوحدة التي طلبتها غير موجودة أو تم نقلها.',
      cta: 'العودة إلى لوحة التحكم',
    },
  },
};

const KPI_TITLES_AR: Record<string, string> = {
  'total-fuel-cost': 'إجمالي تكلفة الوقود',
  'total-refuel-cost': 'إجمالي تكلفة التزود',
  'total-fuel-consumption': 'إجمالي استهلاك الوقود',
  'average-mileage': 'متوسط الكفاءة',
  'fuel-consumption-rate': 'معدل استهلاك الوقود',
  'total-vehicles': 'إجمالي المركبات',
  'total-fuel-entries': 'إجمالي إدخالات الوقود',
  'total-distance': 'إجمالي المسافة',
  'total-refuels': 'إجمالي كمية التزود',
};

const KPI_SUBTITLES_AR: Record<string, string> = {
  'vs last month': 'مقارنة بالشهر الماضي',
  'fleet active': 'مركبة نشطة في الأسطول',
};

const FLEET_GROUPS_AR: Record<string, string> = {
  'Heavy Vehicles': 'المركبات الثقيلة',
  'Light Vehicles': 'المركبات الخفيفة',
  'Group A': 'المجموعة أ',
  'Group B': 'المجموعة ب',
  General: 'عام',
};

const FUEL_TYPES_AR: Record<string, string> = {
  Diesel: 'ديزل',
  Petrol: 'بنزين',
  CNG: 'غاز طبيعي (CNG)',
  AdBlue: 'أدبلو (AdBlue)',
  Others: 'أخرى',
};

const VEHICLE_TYPES_AR: Record<string, string> = {
  Truck: 'شاحنة',
  Van: 'فان',
  Car: 'سيارة',
  Bus: 'حافلة',
};

const SENSOR_TYPES_AR: Record<string, string> = {
  Capacitive: 'حساس سعوي',
  Ultrasonic: 'حساس فوق صوتي',
  'CAN-BUS': 'قارئ CAN-BUS',
  'Flow Meter': 'عداد تدفق الوقود',
};

const MAP_ICONS_AR: Record<string, string> = {
  Truck: 'أيقونة شاحنة',
  Van: 'أيقونة فان',
  Default: 'دبوس GPS افتراضي',
};

const MONTHS_AR: Record<string, string> = {
  Jan: 'يناير',
  Feb: 'فبراير',
  Mar: 'مارس',
  Apr: 'أبريل',
  May: 'مايو',
  Jun: 'يونيو',
  Jul: 'يوليو',
  Aug: 'أغسطس',
  Sep: 'سبتمبر',
  Oct: 'أكتوبر',
  Nov: 'نوفمبر',
  Dec: 'ديسمبر',
  January: 'يناير',
  February: 'فبراير',
  March: 'مارس',
  April: 'أبريل',
  June: 'يونيو',
  July: 'يوليو',
  August: 'أغسطس',
  September: 'سبتمبر',
  October: 'أكتوبر',
  November: 'نوفمبر',
  December: 'ديسمبر',
};

export function translateKpiTitle(id: string, fallback: string, lang: Language): string {
  if (lang === 'en') return fallback;
  return KPI_TITLES_AR[id] ?? fallback;
}

export function translateKpiSubtitle(text: string, lang: Language): string {
  if (lang === 'en') return text;
  return KPI_SUBTITLES_AR[text] ?? text;
}

export function translateKpiValue(id: string, formattedValue: string, lang: Language): string {
  if (lang === 'en') return formattedValue;
  if (id === 'total-vehicles') {
    return formattedValue.replace('Active Vehicles', 'مركبة نشطة');
  }
  if (id === 'total-fuel-entries') {
    return formattedValue.replace('This Month', 'هذا الشهر');
  }
  return formattedValue
    .replace(' Ltr', ' لتر')
    .replace(' km/L', ' كم/لتر')
    .replace(' km/l', ' كم/لتر')
    .replace(' km', ' كم')
    .replace('EGP ', 'ج.م ');
}

export function translateFleetGroup(group: string, lang: Language): string {
  if (lang === 'en') return group;
  return FLEET_GROUPS_AR[group] ?? group;
}

export function translateFuelType(type: string, lang: Language): string {
  if (lang === 'en') return type;
  return FUEL_TYPES_AR[type] ?? type;
}

export function translateVehicleType(type: string, lang: Language): string {
  if (lang === 'en') return type;
  return VEHICLE_TYPES_AR[type] ?? type;
}

export function translateSensorType(type: string, lang: Language): string {
  if (lang === 'en') return type;
  return SENSOR_TYPES_AR[type] ?? type;
}

export function translateMapIcon(icon: string, lang: Language): string {
  if (lang === 'en') {
    if (icon === 'Truck') return 'Truck Marker';
    if (icon === 'Van') return 'Van Marker';
    return 'Default GPS Pin';
  }
  return MAP_ICONS_AR[icon] ?? icon;
}

export function translateMonthLabel(monthLabel: string, lang: Language): string {
  if (lang === 'en') return monthLabel;
  const parts = monthLabel.split(' ');
  const translatedMonth = MONTHS_AR[parts[0]] ?? parts[0];
  return parts.length > 1 ? `${translatedMonth} ${parts.slice(1).join(' ')}` : translatedMonth;
}

const MONTH_REPLACE_REGEX =
  /\b(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g;

/**
 * Localizes any date-fns formatted English string (months + AM/PM + Week labels) to Arabic when lang === 'ar'.
 */
export function localizeDateString(formatted: string, lang: Language): string {
  if (lang === 'en') return formatted;
  return formatted
    .replace(MONTH_REPLACE_REGEX, (m) => MONTHS_AR[m] ?? m)
    .replace(/\bAM\b/g, 'ص')
    .replace(/\bPM\b/g, 'م')
    .replace(/\bWeek\s+(\d+)\b/gi, 'الأسبوع $1')
    .replace(/\bW(\d+)\b/g, 'أ$1');
}

/**
 * Translates common vehicle group labels including "All Vehicle Groups".
 */
export function translateGroupOption(group: string, lang: Language): string {
  if (group === 'all') {
    return lang === 'ar' ? 'جميع مجموعات المركبات' : 'All Vehicle Groups';
  }
  return translateFleetGroup(group, lang);
}

export function getNavLabelByPath(path: string, lang: Language): string {
  const t = DICTIONARY[lang].nav;
  switch (path) {
    case '/live-monitoring':
      return t.liveMonitoring;
    case '/moving-fuel':
      return t.fuelConsumptionReport;
    case '/':
      return t.dashboard;
    case '/daily-report':
      return t.dailyReport;
    case '/monthly-report':
      return t.monthlyReport;
    case '/annual-report':
      return t.annualReport;
    case '/idle-fuel':
      return t.idleFuel;
    case '/alerts':
      return t.alerts;
    case '/cost-analysis':
      return t.costAnalysis;
    case '/refuel-report':
      return t.refuelReport;
    case '/leak-report':
      return t.leakReport;
    case '/mobile-usage-report':
      return t.mobileUsageReport;
    case '/driver-rate-report':
      return t.driverRateReport;
    case '/object-register':
      return t.objectRegister;
    case '/settings':
      return lang === 'ar' ? 'الإعدادات' : 'Settings';
    case '/test-ui':
      return t.uiShowcase;
    default:
      return DICTIONARY[lang].brand.name;
  }
}

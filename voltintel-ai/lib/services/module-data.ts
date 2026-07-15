import { scoreSupplier } from "@/lib/analytics/scoring";
import { allAgents } from "@/lib/agents/orchestrator";
import { prisma } from "@/lib/db/prisma";
import type { ModuleSlug } from "@/lib/modules/catalog";

export type Kpi = {
  label: string;
  value: string;
  trend: string;
  confidence: number;
  action: string;
};

export type ModuleDataset = {
  slug: string;
  title: string;
  kpis: Kpi[];
  filters: string[];
  rows: Record<string, unknown>[];
  recommendations: Awaited<ReturnType<(typeof allAgents)[number]["analyze"]>>[];
  chart?: Record<string, unknown>;
  graph?: { nodes: Record<string, unknown>[]; edges: Record<string, unknown>[] };
  map?: Record<string, unknown>[];
};

const filtersByModule: Record<string, string[]> = {
  dashboard: ["date", "fleet", "region", "status", "risk"],
  fleet: ["date", "fleet", "region", "vehicle", "status", "risk"],
  "digital-twin": ["date", "fleet", "vehicle", "status", "risk"],
  battery: ["date", "fleet", "battery", "vehicle", "status", "risk"],
  maintenance: ["date", "fleet", "vehicle", "status", "risk"],
  electrification: ["date", "fleet", "region", "vehicle"],
  procurement: ["date", "supplier", "region", "status", "risk"],
  charging: ["date", "fleet", "region", "status"],
  manufacturing: ["date", "plant", "status", "risk"],
  "supply-chain": ["date", "supplier", "plant", "status", "risk"],
  carbon: ["date", "fleet", "region", "plant"],
  sustainability: ["date", "fleet", "region", "plant"],
  executive: ["date", "fleet", "region", "status", "risk"],
  copilot: ["date", "fleet", "region"],
  reports: ["date", "fleet", "supplier", "plant", "status"],
  simulation: ["date", "fleet", "region", "risk"],
  admin: ["role", "status"],
  settings: ["status"]
};

function pct(value: number | null | undefined) {
  return `${Math.round((value ?? 0) * 100)}%`;
}

function numberValue(value: number | null | undefined, decimals = 0) {
  return (value ?? 0).toLocaleString(undefined, { maximumFractionDigits: decimals, minimumFractionDigits: decimals });
}

function baseKpis(overrides: Partial<Kpi>[] = []): Kpi[] {
  const defaults: Kpi[] = [
    { label: "Availability", value: "94%", trend: "+1.8%", confidence: 0.86, action: "Protect high-SOC vehicles for long routes." },
    { label: "Battery SOH", value: "91%", trend: "-0.2%", confidence: 0.82, action: "Inspect thermally stressed packs first." },
    { label: "Open AI Actions", value: "0", trend: "+2", confidence: 0.78, action: "Review high-priority recommendations." },
    { label: "Carbon Intensity", value: "0.39 kg/kWh", trend: "-4.1%", confidence: 0.75, action: "Shift flexible charging to cleaner grid windows." }
  ];
  return defaults.map((item, index) => ({ ...item, ...(overrides[index] ?? {}) }));
}

async function moduleRecommendations(slug: string) {
  const agentKeys: Record<string, number[]> = {
    dashboard: [6, 0, 1],
    fleet: [6],
    "digital-twin": [7],
    battery: [0],
    maintenance: [1],
    electrification: [4, 12],
    procurement: [2],
    charging: [4],
    manufacturing: [3],
    "supply-chain": [5, 13],
    carbon: [8],
    sustainability: [8],
    executive: [10, 9],
    copilot: [10],
    reports: [14],
    simulation: [11],
    admin: [12],
    settings: [12]
  };
  const indexes = agentKeys[slug] ?? [6];
  return Promise.all(indexes.map((index) => allAgents[index].analyze()));
}

export async function getLiveFleetSnapshot() {
  const [vehicleSummary, packSummary, openAlerts, recommendations] = await Promise.all([
    prisma.vehicle.aggregate({
      _count: true,
      _avg: { riskScore: true, stateOfCharge: true }
    }),
    prisma.batteryPack.aggregate({
      _avg: { stateOfHealth: true, temperatureC: true }
    }),
    prisma.alert.count({ where: { status: "open", deletedAt: null } }),
    prisma.aiRecommendation.count({ where: { status: "open", deletedAt: null } })
  ]);
  return {
    vehicleCount: vehicleSummary._count,
    averageRisk: vehicleSummary._avg.riskScore ?? 0,
    averageStateOfCharge: vehicleSummary._avg.stateOfCharge ?? 0,
    averageStateOfHealth: packSummary._avg.stateOfHealth ?? 0,
    averageTemperatureC: packSummary._avg.temperatureC ?? 0,
    openAlerts,
    openRecommendations: recommendations,
    updatedAt: new Date().toISOString()
  };
}

export async function getAlertsSnapshot() {
  return prisma.alert.findMany({
    where: { deletedAt: null },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 8,
    include: { vehicle: { select: { vin: true } }, fleet: { select: { name: true } } }
  });
}

export async function getSimulationSnapshot() {
  const configuration = await prisma.simulationConfiguration.findFirst({ orderBy: { createdAt: "desc" } });
  const recentEvents = await prisma.simulationEvent.findMany({ take: 10, orderBy: { occurredAt: "desc" } });
  return {
    configuration,
    recentEvents,
    updatedAt: new Date().toISOString()
  };
}

export async function getNotificationSnapshot() {
  return prisma.notification.findMany({ where: { deletedAt: null }, take: 8, orderBy: { createdAt: "desc" } });
}

export async function getDigitalTwinSnapshot(vehicleId: string) {
  return prisma.digitalTwin.findUnique({
    where: { vehicleId },
    include: {
      vehicle: { include: { fleet: true, model: true, batteryPack: true } },
      snapshots: { orderBy: { capturedAt: "desc" }, take: 24 }
    }
  });
}

export async function getChannelSnapshot(channel: string) {
  if (channel === "fleet") return getLiveFleetSnapshot();
  if (channel === "alerts") return getAlertsSnapshot();
  if (channel === "simulation") return getSimulationSnapshot();
  if (channel === "notifications") return getNotificationSnapshot();
  if (channel.startsWith("digital-twin:")) return getDigitalTwinSnapshot(channel.split(":")[1]);
  return { channel, updatedAt: new Date().toISOString() };
}

export async function getFleetRows() {
  const vehicles = await prisma.vehicle.findMany({
    where: { deletedAt: null },
    take: 80,
    orderBy: [{ riskScore: "desc" }],
    include: { fleet: true, model: true, batteryPack: true }
  });
  return vehicles.map((vehicle) => ({
    id: vehicle.id,
    vin: vehicle.vin,
    fleet: vehicle.fleet.name,
    model: vehicle.model.name,
    status: vehicle.status,
    region: vehicle.region,
    stateOfCharge: `${vehicle.stateOfCharge.toFixed(1)}%`,
    stateOfHealth: `${vehicle.batteryPack?.stateOfHealth.toFixed(1) ?? "n/a"}%`,
    risk: `${Math.round(vehicle.riskScore * 100)}%`
  }));
}

export async function getModuleDataset(slug: ModuleSlug | string): Promise<ModuleDataset> {
  const [live, recommendations] = await Promise.all([getLiveFleetSnapshot(), moduleRecommendations(slug)]);
  const commonKpis = baseKpis([
    { value: pct(0.94 - live.averageRisk * 0.08), confidence: 0.86 },
    { value: `${live.averageStateOfHealth.toFixed(1)}%`, confidence: 0.84 },
    { value: String(live.openRecommendations), confidence: 0.79 },
    { value: `${(0.62 - live.averageStateOfCharge / 280).toFixed(2)} kg/kWh`, confidence: 0.76 }
  ]);

  if (slug === "fleet" || slug === "dashboard" || slug === "electrification") {
    const rows = await getFleetRows();
    return {
      slug,
      title: slug === "dashboard" ? "Dashboard" : slug === "fleet" ? "Fleet Intelligence" : "Fleet Electrification Planner",
      kpis: commonKpis,
      filters: filtersByModule[slug],
      rows,
      recommendations,
      map: await prisma.vehicle.findMany({ take: 40, select: { id: true, vin: true, latitude: true, longitude: true, riskScore: true, stateOfCharge: true } }),
      chart: { labels: ["Availability", "Utilization", "SOC", "Risk"], values: [94, 82, live.averageStateOfCharge, live.averageRisk * 100] }
    };
  }

  if (slug === "digital-twin") {
    const twins = await prisma.digitalTwin.findMany({
      where: { deletedAt: null },
      take: 50,
      orderBy: { riskScore: "desc" },
      include: { vehicle: { include: { fleet: true, model: true } } }
    });
    return {
      slug,
      title: "Digital Twin Center",
      kpis: commonKpis,
      filters: filtersByModule[slug],
      rows: twins.map((twin) => ({
        vehicleId: twin.vehicleId,
        vin: twin.vehicle.vin,
        model: twin.vehicle.model.name,
        fleet: twin.vehicle.fleet.name,
        risk: `${Math.round(twin.riskScore * 100)}%`,
        state: twin.currentState
      })),
      recommendations,
      map: twins.map((twin) => ({ id: twin.vehicleId, vin: twin.vehicle.vin, riskScore: twin.riskScore, state: twin.currentState }))
    };
  }

  if (slug === "battery") {
    const rows = await prisma.batteryPack.findMany({ take: 80, orderBy: [{ stateOfHealth: "asc" }], include: { vehicle: true } });
    return {
      slug,
      title: "Battery Intelligence",
      kpis: baseKpis([
        { label: "Average SOH", value: `${live.averageStateOfHealth.toFixed(1)}%`, action: "Inspect packs below 84% SOH." },
        { label: "Average Temp", value: `${live.averageTemperatureC.toFixed(1)}C`, action: "Prioritize thermal loop checks." },
        { label: "Watch Packs", value: String(rows.filter((row) => row.status !== "nominal").length), action: "Move watch packs to lower-duty routes." },
        { label: "Confidence", value: "86%", action: "Use degradation decomposition before replacement." }
      ]),
      filters: filtersByModule[slug],
      rows: rows.map((pack) => ({
        serial: pack.serial,
        vehicle: pack.vehicle?.vin,
        chemistry: pack.chemistry,
        status: pack.status,
        stateOfHealth: `${pack.stateOfHealth.toFixed(1)}%`,
        stateOfCharge: `${pack.stateOfCharge.toFixed(1)}%`,
        temperatureC: pack.temperatureC.toFixed(1),
        cycleCount: pack.cycleCount
      })),
      recommendations
    };
  }

  if (slug === "maintenance") {
    const jobs = await prisma.maintenanceJob.findMany({ take: 60, orderBy: { scheduledAt: "asc" }, include: { vehicle: true, technician: true, workshop: true } });
    return {
      slug,
      title: "Predictive Maintenance",
      kpis: commonKpis,
      filters: filtersByModule[slug],
      rows: jobs.map((job) => ({
        title: job.title,
        vehicle: job.vehicle?.vin,
        technician: job.technician?.name,
        workshop: job.workshop?.name,
        priority: job.priority,
        status: job.status,
        estimatedCost: `$${numberValue(job.estimatedCost)}`
      })),
      recommendations
    };
  }

  if (slug === "procurement" || slug === "supply-chain") {
    const suppliers = await prisma.supplier.findMany({ take: 30, include: { supplierMaterials: { include: { material: true } }, events: { take: 2, orderBy: { occurredAt: "desc" } } } });
    const rows = suppliers
      .map((supplier) => ({
        id: supplier.id,
        supplier: supplier.name,
        country: supplier.country,
        status: supplier.status,
        score: scoreSupplier(supplier).toFixed(3),
        risk: `${Math.round(supplier.riskScore * 100)}%`,
        materials: supplier.supplierMaterials.map((item) => item.material.name).join(", "),
        lastEvent: supplier.events[0]?.eventType ?? "none"
      }))
      .sort((a, b) => Number(b.score) - Number(a.score));
    return {
      slug,
      title: slug === "procurement" ? "Procurement Intelligence" : "Supply Chain Intelligence",
      kpis: commonKpis,
      filters: filtersByModule[slug],
      rows,
      recommendations,
      graph: {
        nodes: suppliers.map((supplier) => ({ id: supplier.id, label: supplier.name, risk: supplier.riskScore })),
        edges: suppliers.flatMap((supplier) => supplier.supplierMaterials.map((item) => ({ id: `${supplier.id}-${item.materialId}`, source: supplier.id, target: item.materialId, label: item.material.name })))
      }
    };
  }

  if (slug === "charging") {
    const stations = await prisma.chargingStation.findMany({ take: 40, include: { queueEvents: { take: 1, orderBy: { occurredAt: "desc" } } } });
    return {
      slug,
      title: "Charging Infrastructure",
      kpis: commonKpis,
      filters: filtersByModule[slug],
      rows: stations.map((station) => ({
        station: station.name,
        region: station.region,
        status: station.status,
        chargerType: station.chargerType,
        availablePorts: `${station.availablePorts}/${station.totalPorts}`,
        capacityKw: station.capacityKw,
        waitMinutes: station.queueEvents[0]?.waitMinutes ?? 0
      })),
      recommendations,
      map: stations.map((station) => ({ id: station.id, name: station.name, latitude: station.latitude, longitude: station.longitude, status: station.status }))
    };
  }

  if (slug === "manufacturing") {
    const batches = await prisma.productionBatch.findMany({ take: 40, orderBy: { startedAt: "desc" }, include: { plant: true, model: true, defects: true } });
    return {
      slug,
      title: "Manufacturing Intelligence",
      kpis: commonKpis,
      filters: filtersByModule[slug],
      rows: batches.map((batch) => ({
        batch: batch.id.slice(0, 8),
        plant: batch.plant.name,
        model: batch.model?.name,
        status: batch.status,
        quantity: batch.quantity,
        defectRate: `${(batch.defectRate * 100).toFixed(2)}%`,
        defects: batch.defects.length
      })),
      recommendations
    };
  }

  if (slug === "carbon" || slug === "sustainability") {
    const records = await prisma.emissionRecord.findMany({ take: 60, orderBy: { recordedAt: "desc" }, include: { fleet: true, plant: true } });
    const targets = await prisma.carbonTarget.findMany({ where: { deletedAt: null } });
    return {
      slug,
      title: slug === "carbon" ? "Carbon Intelligence" : "Sustainability Intelligence",
      kpis: baseKpis([
        { label: "CO2e 30d", value: `${Math.round(records.reduce((sum, record) => sum + record.co2eKg, 0) / 1000)} t`, action: "Move flexible load into lower-carbon windows." },
        { label: "Targets", value: String(targets.length), action: "Keep scope-2 plan on track." },
        { label: "Intensity", value: `${(records[0]?.intensity ?? 0.39).toFixed(2)} kg/kWh`, action: "Prioritize depot energy mix." },
        { label: "Confidence", value: "75%", action: "Refresh forecast after the next grid event." }
      ]),
      filters: filtersByModule[slug],
      rows: records.map((record) => ({
        date: record.recordedAt.toISOString().slice(0, 10),
        source: record.source,
        fleet: record.fleet?.name,
        plant: record.plant?.name,
        co2eKg: numberValue(record.co2eKg),
        intensity: record.intensity.toFixed(2)
      })),
      recommendations,
      chart: { labels: records.slice(0, 14).map((record) => record.recordedAt.toISOString().slice(5, 10)).reverse(), values: records.slice(0, 14).map((record) => Math.round(record.co2eKg)).reverse() }
    };
  }

  if (slug === "reports") {
    const rows = await prisma.report.findMany({ where: { deletedAt: null }, take: 30, orderBy: { createdAt: "desc" } });
    return {
      slug,
      title: "Reports & Analytics",
      kpis: commonKpis,
      filters: filtersByModule[slug],
      rows: rows.map((report) => ({ id: report.id, type: report.type, format: report.format, status: report.status, createdAt: report.createdAt.toISOString(), fileName: report.fileName })),
      recommendations
    };
  }

  if (slug === "simulation") {
    const snapshot = await getSimulationSnapshot();
    return {
      slug,
      title: "Simulation Console",
      kpis: commonKpis,
      filters: filtersByModule[slug],
      rows: snapshot.recentEvents.map((event) => ({ type: event.type, channel: event.channel, occurredAt: event.occurredAt.toISOString(), payload: event.payload })),
      recommendations,
      chart: snapshot.configuration ?? undefined
    };
  }

  if (slug === "admin") {
    const users = await prisma.user.findMany({ where: { deletedAt: null }, include: { role: true } });
    return {
      slug,
      title: "Administration",
      kpis: baseKpis([{ label: "Users", value: String(users.length), action: "Review role coverage by module." }]),
      filters: filtersByModule[slug],
      rows: users.map((user) => ({ name: user.name, email: user.email, role: user.role.name, active: user.isActive })),
      recommendations
    };
  }

  if (slug === "settings") {
    const settings = await prisma.systemSetting.findMany();
    return {
      slug,
      title: "Settings",
      kpis: baseKpis([{ label: "Settings", value: String(settings.length), action: "Keep local-only defaults unchanged." }]),
      filters: filtersByModule[slug],
      rows: settings.map((setting) => ({ key: setting.key, value: JSON.stringify(setting.value) })),
      recommendations
    };
  }

  return {
    slug,
    title: "Executive Decision Center",
    kpis: commonKpis,
    filters: filtersByModule[slug] ?? filtersByModule.dashboard,
    rows: (await prisma.aiRecommendation.findMany({ where: { deletedAt: null }, take: 30, orderBy: { createdAt: "desc" } })).map((recommendation) => ({
      agent: recommendation.agent,
      priority: recommendation.priority,
      risk: recommendation.risk,
      confidence: `${Math.round(recommendation.confidence * 100)}%`,
      reasoning: recommendation.reasoning,
      businessImpact: recommendation.businessImpact
    })),
    recommendations
  };
}

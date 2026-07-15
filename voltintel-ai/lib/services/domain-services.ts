import { runOrchestrator } from "@/lib/agents/orchestrator";
import { prisma } from "@/lib/db/prisma";
import { simulationEngine, type SimulationControlInput } from "@/lib/simulation/engine";
import { scoreSupplier } from "@/lib/analytics/scoring";
import { getLiveFleetSnapshot } from "./module-data";

export async function listFleet() {
  const [summary, vehicles] = await Promise.all([
    getLiveFleetSnapshot(),
    prisma.vehicle.findMany({
      where: { deletedAt: null },
      take: 100,
      orderBy: { riskScore: "desc" },
      include: { fleet: true, model: true, batteryPack: true }
    })
  ]);
  return { summary, vehicles };
}

export async function getFleetVehicle(id: string) {
  return prisma.vehicle.findFirst({
    where: { id, deletedAt: null },
    include: { fleet: true, model: true, batteryPack: true, digitalTwin: true, maintenanceJobs: true }
  });
}

export async function getDigitalTwin(vehicleId: string) {
  return prisma.digitalTwin.findUnique({
    where: { vehicleId },
    include: { vehicle: { include: { fleet: true, model: true, batteryPack: true } } }
  });
}

export async function getDigitalTwinHistory(vehicleId: string, from?: string | null, to?: string | null) {
  const twin = await prisma.digitalTwin.findUnique({ where: { vehicleId } });
  if (!twin) return [];
  return prisma.digitalTwinSnapshot.findMany({
    where: {
      digitalTwinId: twin.id,
      capturedAt: {
        gte: from ? new Date(from) : undefined,
        lte: to ? new Date(to) : undefined
      }
    },
    orderBy: { capturedAt: "asc" },
    take: 500
  });
}

export async function getBatteryHealth(packId: string) {
  const [pack, snapshots] = await Promise.all([
    prisma.batteryPack.findUnique({ where: { id: packId }, include: { vehicle: true, modules: { include: { cells: true } } } }),
    prisma.batteryHealthSnapshot.findMany({ where: { batteryPackId: packId }, orderBy: { recordedAt: "asc" }, take: 500 })
  ]);
  return { pack, snapshots };
}

export async function getMaintenancePredictions() {
  return prisma.failurePrediction.findMany({
    take: 100,
    orderBy: [{ probability: "desc" }, { recordedAt: "desc" }],
    include: { vehicle: { include: { fleet: true, model: true } } }
  });
}

export async function getMaintenanceJobs() {
  return prisma.maintenanceJob.findMany({
    where: { deletedAt: null },
    take: 100,
    orderBy: { scheduledAt: "asc" },
    include: { vehicle: true, technician: true, workshop: true, parts: { include: { sparePart: true } } }
  });
}

export async function rankSuppliers() {
  const suppliers = await prisma.supplier.findMany({
    where: { deletedAt: null },
    include: { supplierMaterials: { include: { material: true } } }
  });
  return suppliers
    .map((supplier) => ({
      ...supplier,
      score: scoreSupplier(supplier),
      explanation: "Weighted reliability, quality, cost, carbon, and inverse risk score."
    }))
    .sort((a, b) => b.score - a.score);
}

export async function getSupplyChainGraph() {
  const [suppliers, materials, events] = await Promise.all([
    prisma.supplier.findMany({ where: { deletedAt: null }, include: { supplierMaterials: true } }),
    prisma.material.findMany({ where: { deletedAt: null } }),
    prisma.supplyChainEvent.findMany({ take: 20, orderBy: { occurredAt: "desc" } })
  ]);
  return {
    nodes: [
      ...suppliers.map((supplier) => ({ id: supplier.id, type: "supplier", label: supplier.name, risk: supplier.riskScore })),
      ...materials.map((material) => ({ id: material.id, type: "material", label: material.name, criticality: material.criticality }))
    ],
    edges: suppliers.flatMap((supplier) =>
      supplier.supplierMaterials.map((item) => ({ id: `${supplier.id}-${item.materialId}`, source: supplier.id, target: item.materialId, label: "supplies" }))
    ),
    events
  };
}

export async function getCarbonSummary() {
  const records = await prisma.emissionRecord.findMany({ take: 90, orderBy: { recordedAt: "desc" }, include: { fleet: true, plant: true } });
  const totalKg = records.reduce((sum, record) => sum + record.co2eKg, 0);
  const averageIntensity = records.reduce((sum, record) => sum + record.intensity, 0) / Math.max(1, records.length);
  const targets = await prisma.carbonTarget.findMany({ where: { deletedAt: null } });
  return { totalKg, averageIntensity, records, targets };
}

export async function askCopilot(query: string) {
  return runOrchestrator(query);
}

export async function controlSimulation(input: SimulationControlInput) {
  return simulationEngine.control(input);
}

export async function injectSimulation(type: string, payload: Record<string, unknown>) {
  return simulationEngine.inject(type, payload);
}

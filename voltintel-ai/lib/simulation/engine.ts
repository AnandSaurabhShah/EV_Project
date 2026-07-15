import { prisma } from "@/lib/db/prisma";
import { getAlertsSnapshot, getLiveFleetSnapshot, getSimulationSnapshot } from "@/lib/services/module-data";
import { createBusEvent, simulationEventBus } from "./event-bus";

export type SimulationMode = "demo" | "normal" | "training" | "stress" | "custom";

export type SimulationControlInput = {
  mode?: SimulationMode;
  speedMultiplier?: number;
  running?: boolean;
};

class VoltIntelSimulationEngine {
  private interval: ReturnType<typeof setInterval> | null = null;
  private ticking = false;
  mode: SimulationMode = "demo";
  speedMultiplier = 1;
  running = true;
  tickCount = 0;

  start() {
    if (this.interval) return;
    this.running = true;
    this.schedule();
  }

  stop() {
    this.running = false;
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  control(input: SimulationControlInput) {
    if (input.mode) this.mode = input.mode;
    if (typeof input.speedMultiplier === "number") {
      this.speedMultiplier = Math.max(1, Math.min(100, Math.round(input.speedMultiplier)));
    }
    if (typeof input.running === "boolean") this.running = input.running;
    this.schedule();
    const event = createBusEvent("simulation", "SimulationControlChanged", this.status());
    simulationEventBus.emitEvent(event);
    return this.status();
  }

  status() {
    return {
      mode: this.mode,
      speedMultiplier: this.speedMultiplier,
      running: this.running,
      tickCount: this.tickCount,
      intervalMs: this.intervalMs()
    };
  }

  async inject(type: string, payload: Record<string, unknown> = {}) {
    if (type === "supplier-delay") {
      const supplier = await prisma.supplier.findFirst({ orderBy: { riskScore: "desc" } });
      if (supplier) {
        await prisma.supplyChainEvent.create({
          data: {
            supplierId: supplier.id,
            eventType: "supplier-delayed",
            severity: "warning",
            payload: { ...payload, injected: true }
          }
        });
        const event = createBusEvent("supply-chain", "SupplierDelayed", { supplierId: supplier.id, ...payload });
        simulationEventBus.emitEvent(event);
        return event;
      }
    }
    const event = createBusEvent("simulation", type, payload);
    simulationEventBus.emitEvent(event);
    return event;
  }

  private schedule() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
    if (!this.running) return;
    this.interval = setInterval(() => {
      void this.tick();
    }, this.intervalMs());
  }

  private intervalMs() {
    return Math.max(100, Math.round(2000 / this.speedMultiplier));
  }

  private async tick() {
    if (!this.running || this.ticking) return;
    this.ticking = true;
    this.tickCount += 1;
    try {
      const vehicles = await prisma.vehicle.findMany({
        where: { deletedAt: null },
        take: this.mode === "stress" ? 16 : 8,
        orderBy: { updatedAt: "asc" },
        include: { batteryPack: true, digitalTwin: true, fleet: true }
      });

      for (const vehicle of vehicles) {
        const socDelta = this.mode === "stress" ? 1.8 : 0.8;
        const nextSoc = Math.max(4, vehicle.stateOfCharge - socDelta - (this.tickCount % 3) * 0.2);
        const nextRisk = Math.max(0.02, Math.min(0.96, vehicle.riskScore + (nextSoc < 25 ? 0.025 : -0.006)));
        const nextLatitude = vehicle.latitude + 0.0025 + (this.tickCount % 5) * 0.0004;
        const nextLongitude = vehicle.longitude + 0.0018 - (this.tickCount % 4) * 0.0003;
        const nextTemperature = (vehicle.batteryPack?.temperatureC ?? 31) + (nextSoc < 25 ? 0.6 : 0.08);
        const nextSoh = Math.max(50, (vehicle.batteryPack?.stateOfHealth ?? 92) - (nextTemperature > 42 ? 0.015 : 0.004));

        await prisma.$transaction(async (tx) => {
          await tx.vehicle.update({
            where: { id: vehicle.id },
            data: {
              stateOfCharge: nextSoc,
              riskScore: nextRisk,
              latitude: nextLatitude,
              longitude: nextLongitude,
              odometerKm: { increment: 0.7 * this.speedMultiplier },
              status: nextSoc < 18 ? "charging-needed" : nextRisk > 0.7 ? "attention" : "in-service"
            }
          });
          if (vehicle.batteryPack) {
            await tx.batteryPack.update({
              where: { id: vehicle.batteryPack.id },
              data: {
                stateOfCharge: nextSoc,
                stateOfHealth: nextSoh,
                temperatureC: nextTemperature,
                cycleCount: { increment: this.tickCount % 4 === 0 ? 1 : 0 },
                status: nextTemperature > 44 || nextSoh < 82 ? "watch" : "nominal"
              }
            });
            await tx.batteryHealthSnapshot.create({
              data: {
                batteryPackId: vehicle.batteryPack.id,
                stateOfHealth: nextSoh,
                stateOfCharge: nextSoc,
                temperatureC: nextTemperature,
                cycleCount: vehicle.batteryPack.cycleCount + 1,
                degradationRate: nextTemperature > 42 ? 0.012 : 0.004
              }
            });
          }
          if (vehicle.digitalTwin) {
            const currentState = {
              latitude: nextLatitude,
              longitude: nextLongitude,
              stateOfCharge: nextSoc,
              batteryTemperatureC: nextTemperature,
              speedKph: 32 + (this.tickCount % 9) * 4,
              riskScore: nextRisk
            };
            await tx.digitalTwin.update({
              where: { id: vehicle.digitalTwin.id },
              data: {
                riskScore: nextRisk,
                currentState,
                predictedState: {
                  stateOfChargeIn30Min: Math.max(3, nextSoc - 9),
                  arrivalRisk: nextRisk > 0.6 ? "elevated" : "nominal",
                  maintenanceRisk: nextRisk
                }
              }
            });
            await tx.digitalTwinSnapshot.create({
              data: {
                digitalTwinId: vehicle.digitalTwin.id,
                state: currentState
              }
            });
          }
          if (nextTemperature > 45 && this.tickCount % 5 === 0) {
            await tx.alert.create({
              data: {
                fleetId: vehicle.fleetId,
                vehicleId: vehicle.id,
                title: "Battery thermal limit approaching",
                message: `${vehicle.vin} is above the thermal intervention threshold.`,
                severity: "critical",
                status: "open",
                source: "simulation",
                payload: { temperatureC: nextTemperature, stateOfCharge: nextSoc }
              }
            });
          }
        });

        simulationEventBus.emitEvent(
          createBusEvent(`digital-twin:${vehicle.id}`, "VehicleTelemetryUpdated", {
            vehicleId: vehicle.id,
            vin: vehicle.vin,
            latitude: nextLatitude,
            longitude: nextLongitude,
            stateOfCharge: nextSoc,
            riskScore: nextRisk,
            temperatureC: nextTemperature
          })
        );
        simulationEventBus.emitEvent(createBusEvent("fleet", "VehicleTelemetryUpdated", await getLiveFleetSnapshot()));
        if (nextTemperature > 44) {
          simulationEventBus.emitEvent(createBusEvent("alerts", "BatteryOverheated", await getAlertsSnapshot()));
        }
      }

      await prisma.simulationEvent.create({
        data: {
          type: "SimulationTick",
          channel: "simulation",
          payload: this.status()
        }
      });
      simulationEventBus.emitEvent(createBusEvent("simulation", "SimulationTick", await getSimulationSnapshot()));
    } catch (error) {
      console.error("Simulation tick failed", error);
    } finally {
      this.ticking = false;
    }
  }
}

const globalForSimulation = globalThis as unknown as {
  voltintelSimulationEngine?: VoltIntelSimulationEngine;
};

export const simulationEngine = globalForSimulation.voltintelSimulationEngine ?? new VoltIntelSimulationEngine();

if (!globalForSimulation.voltintelSimulationEngine) {
  globalForSimulation.voltintelSimulationEngine = simulationEngine;
}

import { EventEmitter } from "node:events";

export type SimulationEventType =
  | "VehicleStarted"
  | "VehicleTelemetryUpdated"
  | "BatteryTemperatureUpdated"
  | "BatteryOverheated"
  | "SupplierDelayed"
  | "ChargingQueueFormed"
  | "MaintenanceRiskUpdated"
  | "ManufacturingDefectDetected"
  | "CarbonIntensityUpdated"
  | "SimulationTick"
  | "SimulationControlChanged"
  | "NotificationCreated";

export type SimulationBusEvent<TPayload = unknown> = {
  id: string;
  channel: string;
  type: SimulationEventType | string;
  payload: TPayload;
  occurredAt: string;
};

class TypedSimulationEventBus extends EventEmitter {
  emitEvent<TPayload>(event: SimulationBusEvent<TPayload>) {
    this.emit("event", event);
    this.emit(event.type, event);
  }

  onEvent(listener: (event: SimulationBusEvent) => void) {
    this.on("event", listener);
    return () => this.off("event", listener);
  }
}

const globalForBus = globalThis as unknown as {
  voltintelEventBus?: TypedSimulationEventBus;
};

export const simulationEventBus = globalForBus.voltintelEventBus ?? new TypedSimulationEventBus();
simulationEventBus.setMaxListeners(200);

if (!globalForBus.voltintelEventBus) {
  globalForBus.voltintelEventBus = simulationEventBus;
}

export function createBusEvent<TPayload>(channel: string, type: SimulationEventType | string, payload: TPayload): SimulationBusEvent<TPayload> {
  return {
    id: crypto.randomUUID(),
    channel,
    type,
    payload,
    occurredAt: new Date().toISOString()
  };
}

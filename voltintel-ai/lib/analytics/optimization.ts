export type ChargingVehicle = {
  id: string;
  stateOfCharge: number;
  routeUrgency: number;
  riskScore: number;
};

export type Charger = {
  id: string;
  availableAtMinute: number;
  powerKw: number;
};

export function chargingPriorityScore(vehicle: ChargingVehicle) {
  return (100 - vehicle.stateOfCharge) * 0.55 + vehicle.routeUrgency * 30 + vehicle.riskScore * 15;
}

export function scheduleCharging(vehicles: ChargingVehicle[], chargers: Charger[]) {
  const queue = [...vehicles].sort((a, b) => chargingPriorityScore(b) - chargingPriorityScore(a));
  const nextChargers = [...chargers].sort((a, b) => a.availableAtMinute - b.availableAtMinute);
  return queue.map((vehicle) => {
    const charger = nextChargers.sort((a, b) => a.availableAtMinute - b.availableAtMinute)[0];
    const durationMinutes = Math.ceil(((90 - vehicle.stateOfCharge) / 100) * 80);
    const assignment = {
      vehicleId: vehicle.id,
      chargerId: charger.id,
      startMinute: charger.availableAtMinute,
      durationMinutes,
      priorityScore: chargingPriorityScore(vehicle)
    };
    charger.availableAtMinute += durationMinutes;
    return assignment;
  });
}

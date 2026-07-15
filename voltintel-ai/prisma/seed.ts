import { PrismaClient } from "@prisma/client";
import { hash } from "@node-rs/argon2";

const prisma = new PrismaClient();

const roleNames = [
  "Administrator",
  "Executive",
  "Fleet Manager",
  "Plant Manager",
  "Operations Manager",
  "Maintenance Manager",
  "Supply Chain Manager",
  "Manufacturing Manager",
  "Quality Engineer",
  "Battery Engineer",
  "Sustainability Officer",
  "Procurement Officer",
  "Analyst",
  "Technician",
  "Viewer"
];

const resources = [
  "dashboard",
  "fleet",
  "digital-twin",
  "battery",
  "maintenance",
  "electrification",
  "procurement",
  "charging",
  "manufacturing",
  "supply-chain",
  "carbon",
  "sustainability",
  "executive",
  "copilot",
  "reports",
  "simulation",
  "admin",
  "settings"
];

const roleResourceMatrix: Record<string, string[]> = {
  Administrator: resources,
  Executive: ["dashboard", "executive", "fleet", "battery", "maintenance", "supply-chain", "carbon", "sustainability", "reports", "copilot", "simulation"],
  "Fleet Manager": ["dashboard", "fleet", "digital-twin", "battery", "maintenance", "electrification", "charging", "reports", "copilot", "simulation"],
  "Plant Manager": ["dashboard", "manufacturing", "maintenance", "supply-chain", "carbon", "reports", "copilot"],
  "Operations Manager": ["dashboard", "fleet", "charging", "maintenance", "supply-chain", "reports", "copilot", "simulation"],
  "Maintenance Manager": ["dashboard", "maintenance", "fleet", "battery", "reports", "copilot"],
  "Supply Chain Manager": ["dashboard", "supply-chain", "procurement", "manufacturing", "reports", "copilot"],
  "Manufacturing Manager": ["dashboard", "manufacturing", "supply-chain", "carbon", "reports", "copilot"],
  "Quality Engineer": ["dashboard", "manufacturing", "battery", "reports", "copilot"],
  "Battery Engineer": ["dashboard", "battery", "digital-twin", "fleet", "reports", "copilot"],
  "Sustainability Officer": ["dashboard", "carbon", "sustainability", "fleet", "manufacturing", "reports", "copilot"],
  "Procurement Officer": ["dashboard", "procurement", "supply-chain", "reports", "copilot"],
  Analyst: ["dashboard", "fleet", "battery", "maintenance", "supply-chain", "carbon", "reports", "copilot"],
  Technician: ["dashboard", "maintenance", "battery", "fleet", "reports"],
  Viewer: ["dashboard", "fleet", "battery", "carbon", "reports"]
};

function slug(input: string) {
  return input.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function daysFromNow(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}

function stableFloat(index: number, min: number, max: number) {
  const value = (Math.sin(index * 12.9898) * 43758.5453) % 1;
  const normalized = Math.abs(value);
  return Number((min + normalized * (max - min)).toFixed(3));
}

async function clearDatabase() {
  await prisma.aiFeedback.deleteMany();
  await prisma.aiMessage.deleteMany();
  await prisma.aiConversation.deleteMany();
  await prisma.aiRecommendation.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.report.deleteMany();
  await prisma.systemSetting.deleteMany();
  await prisma.simulationEvent.deleteMany();
  await prisma.simulationConfiguration.deleteMany();
  await prisma.alert.deleteMany();
  await prisma.emissionRecord.deleteMany();
  await prisma.carbonCredit.deleteMany();
  await prisma.carbonTarget.deleteMany();
  await prisma.traceabilityLink.deleteMany();
  await prisma.defect.deleteMany();
  await prisma.qualityInspection.deleteMany();
  await prisma.productionBatch.deleteMany();
  await prisma.inventory.deleteMany();
  await prisma.supplyChainEvent.deleteMany();
  await prisma.purchaseOrder.deleteMany();
  await prisma.supplierMaterial.deleteMany();
  await prisma.material.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.maintenanceJobPart.deleteMany();
  await prisma.sparePart.deleteMany();
  await prisma.failurePrediction.deleteMany();
  await prisma.maintenanceJob.deleteMany();
  await prisma.workshop.deleteMany();
  await prisma.technician.deleteMany();
  await prisma.chargingQueueEvent.deleteMany();
  await prisma.chargingSession.deleteMany();
  await prisma.chargingStation.deleteMany();
  await prisma.batteryHealthSnapshot.deleteMany();
  await prisma.batteryCell.deleteMany();
  await prisma.batteryModule.deleteMany();
  await prisma.batteryPack.deleteMany();
  await prisma.digitalTwinSnapshot.deleteMany();
  await prisma.digitalTwin.deleteMany();
  await prisma.vehicle.deleteMany();
  await prisma.route.deleteMany();
  await prisma.driver.deleteMany();
  await prisma.vehicleModel.deleteMany();
  await prisma.fleet.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.rolePermission.deleteMany();
  await prisma.user.deleteMany();
  await prisma.permission.deleteMany();
  await prisma.role.deleteMany();
}

async function seedIdentity() {
  const permissionMap = new Map<string, string>();
  for (const resource of resources) {
    for (const action of ["read", "write", "export", "admin"]) {
      const permission = await prisma.permission.create({
        data: {
          resource,
          action,
          description: `${action} permission for ${resource}`
        }
      });
      permissionMap.set(`${resource}:${action}`, permission.id);
    }
  }

  const passwordHash = await hash("VoltIntel!2026");
  const roles = new Map<string, string>();

  for (const roleName of roleNames) {
    const role = await prisma.role.create({
      data: {
        name: roleName,
        description: `${roleName} role for VoltIntel AI`
      }
    });
    roles.set(roleName, role.id);

    const allowedResources = roleResourceMatrix[roleName];
    const actions = roleName === "Administrator" ? ["read", "write", "export", "admin"] : ["read", "export"];
    for (const resource of allowedResources) {
      for (const action of actions) {
        const permissionId = permissionMap.get(`${resource}:${action}`);
        if (permissionId) {
          await prisma.rolePermission.create({ data: { roleId: role.id, permissionId } });
        }
      }
    }

    await prisma.user.create({
      data: {
        email: `${slug(roleName)}@voltintel.ai`,
        name: `${roleName} Demo`,
        passwordHash,
        roleId: role.id
      }
    });
  }
}

async function seedFleet() {
  const fleets = await Promise.all([
    prisma.fleet.create({ data: { name: "Pacific Urban Delivery", region: "West", type: "last-mile", utilization: 0.86, availability: 0.95 } }),
    prisma.fleet.create({ data: { name: "Great Lakes Service Fleet", region: "Midwest", type: "service", utilization: 0.8, availability: 0.93 } }),
    prisma.fleet.create({ data: { name: "Atlantic Cold Chain", region: "East", type: "cold-chain", utilization: 0.83, availability: 0.94 } })
  ]);

  const vehicleModels = await Promise.all(
    [
      ["Voltra", "V-Transit 80", "van", 82, 310, 1200],
      ["Voltra", "V-Transit 120", "van", 120, 420, 1500],
      ["Northstar", "NS Box 45", "box-truck", 150, 360, 4500],
      ["Northstar", "NS Box 60", "box-truck", 190, 410, 6000],
      ["ArcMotion", "AM Shuttle", "shuttle", 95, 280, 1600],
      ["ArcMotion", "AM Service", "service", 76, 260, 950],
      ["Kinetiq", "KQ Yard Tug", "yard", 60, 180, 9000],
      ["Kinetiq", "KQ Reefer", "reefer", 210, 390, 7200]
    ].map(([manufacturer, name, type, batteryKwh, rangeKm, payloadKg]) =>
      prisma.vehicleModel.create({
        data: {
          manufacturer: String(manufacturer),
          name: String(name),
          type: String(type),
          batteryKwh: Number(batteryKwh),
          rangeKm: Number(rangeKm),
          payloadKg: Number(payloadKg)
        }
      })
    )
  );

  const drivers = await Promise.all(
    Array.from({ length: 24 }).map((_, index) =>
      prisma.driver.create({
        data: {
          name: `Driver ${String(index + 1).padStart(2, "0")}`,
          licenseClass: index % 3 === 0 ? "CDL-A" : index % 3 === 1 ? "CDL-B" : "Light EV",
          safetyScore: stableFloat(index, 0.78, 0.98),
          region: fleets[index % fleets.length].region
        }
      })
    )
  );

  const routes = await Promise.all(
    Array.from({ length: 12 }).map((_, index) =>
      prisma.route.create({
        data: {
          name: `Route ${String(index + 1).padStart(2, "0")}`,
          region: fleets[index % fleets.length].region,
          distanceKm: stableFloat(index + 12, 45, 240),
          averageTraffic: stableFloat(index + 24, 0.22, 0.88),
          fleetId: fleets[index % fleets.length].id,
          driverId: drivers[index % drivers.length].id
        }
      })
    )
  );

  for (let index = 0; index < 150; index += 1) {
    const fleet = fleets[index % fleets.length];
    const model = vehicleModels[index % vehicleModels.length];
    const driver = drivers[index % drivers.length];
    const route = routes[index % routes.length];
    const riskScore = stableFloat(index + 31, 0.05, 0.82);
    const stateOfCharge = stableFloat(index + 41, 32, 96);
    const stateOfHealth = stableFloat(index + 51, 79, 98);
    const temperatureC = stableFloat(index + 61, 24, 48);
    const latitude = 37.2 + (index % 30) * 0.035;
    const longitude = -122.8 + (index % 25) * 0.045;

    const vehicle = await prisma.vehicle.create({
      data: {
        vin: `VAI${String(index + 1).padStart(14, "0")}`,
        fleetId: fleet.id,
        modelId: model.id,
        driverId: driver.id,
        routeId: route.id,
        region: fleet.region,
        status: riskScore > 0.68 ? "attention" : index % 11 === 0 ? "charging" : "in-service",
        odometerKm: stableFloat(index + 71, 1200, 180000),
        stateOfCharge,
        latitude,
        longitude,
        riskScore
      }
    });

    const batteryPack = await prisma.batteryPack.create({
      data: {
        serial: `BPK-${String(index + 1).padStart(5, "0")}`,
        vehicleId: vehicle.id,
        chemistry: index % 3 === 0 ? "LFP" : "NMC",
        capacityKwh: model.batteryKwh,
        stateOfHealth,
        stateOfCharge,
        temperatureC,
        cycleCount: Math.round(stableFloat(index + 81, 90, 1200)),
        status: temperatureC > 43 || stateOfHealth < 83 ? "watch" : "nominal"
      }
    });

    for (let moduleIndex = 0; moduleIndex < 4; moduleIndex += 1) {
      const batteryModule = await prisma.batteryModule.create({
        data: {
          batteryPackId: batteryPack.id,
          serial: `${batteryPack.serial}-M${moduleIndex + 1}`,
          position: moduleIndex + 1,
          voltage: stableFloat(index + moduleIndex, 84, 98),
          temperatureC: temperatureC + moduleIndex * 0.4
        }
      });
      await prisma.batteryCell.createMany({
        data: Array.from({ length: 6 }).map((_, cellIndex) => ({
          batteryModuleId: batteryModule.id,
          serial: `${batteryModule.serial}-C${cellIndex + 1}`,
          position: cellIndex + 1,
          voltage: stableFloat(index + moduleIndex + cellIndex, 3.54, 4.12),
          internalResistance: stableFloat(index + moduleIndex + cellIndex + 4, 0.012, 0.034),
          temperatureC: temperatureC + cellIndex * 0.15
        }))
      });
    }

    const twin = await prisma.digitalTwin.create({
      data: {
        vehicleId: vehicle.id,
        riskScore,
        currentState: {
          latitude,
          longitude,
          stateOfCharge,
          speedKph: stableFloat(index + 91, 0, 86),
          loadPercent: stableFloat(index + 101, 0.2, 0.95),
          batteryTemperatureC: temperatureC
        },
        predictedState: {
          stateOfChargeIn30Min: Math.max(8, stateOfCharge - stableFloat(index + 111, 2, 18)),
          arrivalRisk: riskScore > 0.6 ? "elevated" : "nominal",
          maintenanceRisk: riskScore
        }
      }
    });

    await prisma.digitalTwinSnapshot.createMany({
      data: [3, 2, 1].map((hoursAgo) => ({
        digitalTwinId: twin.id,
        capturedAt: new Date(Date.now() - hoursAgo * 60 * 60 * 1000),
        state: {
          latitude: latitude - hoursAgo * 0.01,
          longitude: longitude + hoursAgo * 0.01,
          stateOfCharge: Math.min(100, stateOfCharge + hoursAgo * 3),
          riskScore
        }
      }))
    });

    await prisma.batteryHealthSnapshot.createMany({
      data: [2, 1, 0].map((daysAgo) => ({
        batteryPackId: batteryPack.id,
        recordedAt: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000),
        stateOfHealth: stateOfHealth + daysAgo * 0.04,
        stateOfCharge,
        temperatureC,
        cycleCount: batteryPack.cycleCount - daysAgo,
        degradationRate: stableFloat(index + daysAgo, 0.001, 0.012)
      }))
    });

    if (index < 40) {
      await prisma.failurePrediction.create({
        data: {
          vehicleId: vehicle.id,
          component: index % 2 === 0 ? "battery thermal loop" : "drive inverter",
          probability: stableFloat(index + 131, 0.08, 0.78),
          remainingUsefulLifeDays: Math.round(stableFloat(index + 141, 8, 120)),
          confidence: stableFloat(index + 151, 0.62, 0.94),
          evidence: ["wear accumulation", "temperature trend", "route stress"]
        }
      });
    }

    if (index % 17 === 0) {
      await prisma.alert.create({
        data: {
          fleetId: fleet.id,
          vehicleId: vehicle.id,
          title: "Elevated battery temperature",
          message: `Vehicle ${vehicle.vin.slice(-5)} is trending above pack thermal baseline.`,
          severity: temperatureC > 44 ? "critical" : "warning",
          status: "open",
          source: "simulation",
          payload: { temperatureC, stateOfHealth, riskScore }
        }
      });
    }
  }

  return { fleets, vehicleModels };
}

async function seedCharging() {
  const stations = await Promise.all(
    Array.from({ length: 12 }).map((_, index) =>
      prisma.chargingStation.create({
        data: {
          name: `VoltDepot ${String(index + 1).padStart(2, "0")}`,
          region: ["West", "Midwest", "East"][index % 3],
          latitude: 37.1 + index * 0.06,
          longitude: -122.6 + index * 0.04,
          chargerType: index % 2 === 0 ? "DC fast" : "Depot AC",
          capacityKw: index % 2 === 0 ? 350 : 80,
          totalPorts: 8 + (index % 4),
          availablePorts: 3 + (index % 5),
          status: index % 10 === 0 ? "maintenance" : "online"
        }
      })
    )
  );

  for (const [index, station] of stations.entries()) {
    await prisma.chargingQueueEvent.create({
      data: {
        chargingStationId: station.id,
        occurredAt: new Date(Date.now() - index * 20 * 60 * 1000),
        eventType: index % 3 === 0 ? "queue-formed" : "vehicle-assigned",
        waitMinutes: Math.round(stableFloat(index + 201, 3, 45)),
        priorityScore: stableFloat(index + 211, 0.25, 0.92),
        metadata: { reason: "route departure window" }
      }
    });
  }
}

async function seedMaintenance() {
  const technicians = await Promise.all(
    Array.from({ length: 10 }).map((_, index) =>
      prisma.technician.create({
        data: {
          name: `Technician ${String(index + 1).padStart(2, "0")}`,
          region: ["West", "Midwest", "East"][index % 3],
          skillSet: index % 2 === 0 ? ["battery", "thermal"] : ["drivetrain", "charging"],
          utilization: stableFloat(index + 221, 0.48, 0.92)
        }
      })
    )
  );
  const workshops = await Promise.all(
    ["San Jose EV Lab", "Chicago Service Hub", "Newark Fleet Works"].map((name, index) =>
      prisma.workshop.create({
        data: {
          name,
          region: ["West", "Midwest", "East"][index],
          capacity: 14 + index * 4,
          status: "open"
        }
      })
    )
  );
  const vehicles = await prisma.vehicle.findMany({ take: 24 });
  const parts = await Promise.all(
    [
      ["TH-100", "Thermal valve", "battery", 28, 80],
      ["INV-220", "Drive inverter", "drivetrain", 11, 1800],
      ["SNS-404", "Cell temperature sensor", "battery", 120, 42],
      ["BRK-090", "Regenerative brake module", "braking", 34, 260]
    ].map(([sku, name, category, stock, unitCost]) =>
      prisma.sparePart.create({
        data: {
          sku: String(sku),
          name: String(name),
          category: String(category),
          stock: Number(stock),
          reorderPoint: 12,
          unitCost: Number(unitCost)
        }
      })
    )
  );

  for (const [index, vehicle] of vehicles.entries()) {
    const job = await prisma.maintenanceJob.create({
      data: {
        vehicleId: vehicle.id,
        technicianId: technicians[index % technicians.length].id,
        workshopId: workshops[index % workshops.length].id,
        title: index % 2 === 0 ? "Battery thermal inspection" : "Predictive drivetrain service",
        status: index % 5 === 0 ? "in-progress" : "scheduled",
        priority: index % 7 === 0 ? "high" : "medium",
        scheduledAt: daysFromNow(index % 9),
        estimatedCost: stableFloat(index + 231, 250, 3600)
      }
    });
    await prisma.maintenanceJobPart.create({
      data: {
        maintenanceJobId: job.id,
        sparePartId: parts[index % parts.length].id,
        quantity: 1 + (index % 3),
        unitCost: parts[index % parts.length].unitCost
      }
    });
  }
}

async function seedSupplyAndManufacturing(vehicleModels: { id: string }[]) {
  const suppliers = await Promise.all(
    [
      ["EcoLith Materials", "United States"],
      ["NordCell Cathodes", "Canada"],
      ["Andes Copper Works", "Chile"],
      ["Rhine Power Electronics", "Germany"],
      ["Nippon Thermal Systems", "Japan"],
      ["Seoul Sensor Grid", "South Korea"],
      ["Bharat Pack Casings", "India"],
      ["AustMag Rare Earths", "Australia"]
    ].map(([name, country], index) =>
      prisma.supplier.create({
        data: {
          name,
          country,
          riskScore: stableFloat(index + 301, 0.08, 0.72),
          reliabilityScore: stableFloat(index + 311, 0.66, 0.98),
          carbonScore: stableFloat(index + 321, 0.45, 0.94),
          costScore: stableFloat(index + 331, 0.52, 0.91),
          qualityScore: stableFloat(index + 341, 0.74, 0.99),
          status: index % 6 === 0 ? "watch" : "approved"
        }
      })
    )
  );

  const materials = await Promise.all(
    [
      ["Lithium carbonate", "cell", "kg", "high"],
      ["Nickel sulfate", "cell", "kg", "high"],
      ["Copper busbar", "electrical", "unit", "medium"],
      ["Thermal valve", "thermal", "unit", "medium"],
      ["Inverter silicon", "power electronics", "unit", "high"],
      ["Battery enclosure", "pack", "unit", "medium"]
    ].map(([name, category, unit, criticality]) =>
      prisma.material.create({ data: { name, category, unit, criticality } })
    )
  );

  for (const [index, supplier] of suppliers.entries()) {
    const material = materials[index % materials.length];
    await prisma.supplierMaterial.create({
      data: {
        supplierId: supplier.id,
        materialId: material.id,
        leadTimeDays: Math.round(stableFloat(index + 351, 8, 46)),
        unitCost: stableFloat(index + 361, 12, 820),
        qualityPpm: stableFloat(index + 371, 4, 180)
      }
    });
    const purchaseOrder = await prisma.purchaseOrder.create({
      data: {
        supplierId: supplier.id,
        materialId: material.id,
        status: index % 4 === 0 ? "delayed" : "open",
        quantity: stableFloat(index + 381, 400, 12000),
        unitCost: stableFloat(index + 391, 8, 760),
        expectedAt: daysFromNow(5 + index * 2)
      }
    });
    await prisma.supplyChainEvent.create({
      data: {
        supplierId: supplier.id,
        materialId: material.id,
        purchaseOrderId: purchaseOrder.id,
        eventType: index % 4 === 0 ? "supplier-delayed" : "shipment-confirmed",
        severity: index % 4 === 0 ? "warning" : "info",
        payload: { leadTimeVarianceDays: index % 4 === 0 ? 6 : -1 }
      }
    });
  }

  const plants = await Promise.all(
    [
      ["Fremont Pack Assembly", "West", "United States", 420],
      ["Detroit EV Manufacturing", "Midwest", "United States", 620]
    ].map(([name, region, country, capacity]) =>
      prisma.manufacturingPlant.create({
        data: {
          name: String(name),
          region: String(region),
          country: String(country),
          capacity: Number(capacity),
          status: "operational"
        }
      })
    )
  );

  for (const [index, material] of materials.entries()) {
    await prisma.inventory.create({
      data: {
        materialId: material.id,
        supplierId: suppliers[index % suppliers.length].id,
        plantId: plants[index % plants.length].id,
        quantity: stableFloat(index + 401, 120, 14000),
        safetyStock: stableFloat(index + 411, 200, 1800),
        location: plants[index % plants.length].name,
        status: index % 5 === 0 ? "below-safety-stock" : "healthy"
      }
    });
  }

  const vehicles = await prisma.vehicle.findMany({ take: 16, include: { batteryPack: true } });
  for (let index = 0; index < 6; index += 1) {
    const batch = await prisma.productionBatch.create({
      data: {
        plantId: plants[index % plants.length].id,
        modelId: vehicleModels[index % vehicleModels.length].id,
        status: index % 3 === 0 ? "quality-hold" : "running",
        quantity: 48 + index * 14,
        startedAt: daysFromNow(-7 + index),
        defectRate: stableFloat(index + 421, 0.006, 0.048)
      }
    });
    const inspection = await prisma.qualityInspection.create({
      data: {
        batchId: batch.id,
        inspector: `QE ${index + 1}`,
        result: index % 3 === 0 ? "hold" : "pass",
        score: stableFloat(index + 431, 0.78, 0.99),
        measuredAt: daysFromNow(-3 + index),
        notes: index % 3 === 0 ? "EWMA drift found in module compression torque." : "Within control limits."
      }
    });
    if (index % 3 === 0) {
      await prisma.defect.create({
        data: {
          batchId: batch.id,
          inspectionId: inspection.id,
          severity: "high",
          category: "compression",
          description: "Pack compression torque outside upper control limit",
          status: "open"
        }
      });
    }
    const vehicle = vehicles[index];
    if (vehicle) {
      await prisma.traceabilityLink.create({
        data: {
          batchId: batch.id,
          vehicleId: vehicle.id,
          batteryPackId: vehicle.batteryPack?.id,
          materialId: materials[index % materials.length].id,
          relationType: "assembled-from",
          metadata: { station: `A-${index + 1}` }
        }
      });
    }
  }
}

async function seedCarbonAndAi(fleetIds: string[]) {
  for (let day = 30; day >= 0; day -= 1) {
    for (const [index, fleetId] of fleetIds.entries()) {
      await prisma.emissionRecord.create({
        data: {
          fleetId,
          recordedAt: daysFromNow(-day),
          scope: "scope-2",
          source: "charging-energy",
          co2eKg: stableFloat(day + index * 10, 1200, 5800),
          intensity: stableFloat(day + index * 12, 0.19, 0.58),
          metadata: { renewableShare: stableFloat(day + index * 14, 0.18, 0.78) }
        }
      });
    }
  }

  await prisma.carbonTarget.create({
    data: {
      name: "Fleet charging intensity 2030",
      baselineKg: 1820000,
      targetKg: 1080000,
      targetDate: new Date("2030-12-31T00:00:00.000Z"),
      owner: "Sustainability Officer",
      status: "on-track"
    }
  });
  await prisma.carbonCredit.create({
    data: {
      projectName: "Great Plains Wind PPA",
      registry: "Local demo registry",
      tonnes: 5400,
      priceUsd: 18.5,
      status: "available"
    }
  });

  await prisma.aiRecommendation.createMany({
    data: [
      {
        agent: "Battery Agent",
        subjectType: "fleet",
        subjectId: fleetIds[0],
        reasoning: "Calendar aging is stable, but thermal multiplier is driving pack degradation on high-duty routes.",
        confidence: 0.86,
        evidence: ["Mean pack temperature above 42C on 11 vehicles", "SOH decline exceeds trailing 30-day baseline"],
        businessImpact: "Prioritize thermal inspection to protect availability.",
        financialImpact: 42000,
        carbonImpact: -1800,
        risk: "medium",
        alternatives: ["Reduce fast charging on affected routes", "Swap affected vehicles to cooler departure windows"],
        priority: "high",
        status: "open"
      },
      {
        agent: "Procurement Agent",
        subjectType: "supplier",
        subjectId: "portfolio",
        reasoning: "Supplier reliability and carbon scores favor a dual-source award for inverter silicon.",
        confidence: 0.78,
        evidence: ["Lead-time variance above threshold", "Carbon score spread is 0.31 between candidates"],
        businessImpact: "Reduce stockout risk for next two production batches.",
        financialImpact: 26000,
        carbonImpact: -2400,
        risk: "low",
        alternatives: ["Expedite current order", "Substitute approved alternate material"],
        priority: "medium",
        status: "open"
      }
    ]
  });

  await prisma.simulationConfiguration.create({
    data: {
      name: "Default demo simulation",
      mode: "demo",
      speedMultiplier: 1,
      running: true,
      config: {
        tickWallClockMs: 2000,
        channels: ["fleet", "alerts", "simulation", "notifications"]
      }
    }
  });

  await prisma.systemSetting.createMany({
    data: [
      { key: "copilot.llm.enabled", value: false },
      { key: "simulation.defaultMode", value: "demo" },
      { key: "reports.retentionDays", value: 30 }
    ]
  });
}

async function main() {
  await clearDatabase();
  await seedIdentity();
  const { fleets, vehicleModels } = await seedFleet();
  await seedCharging();
  await seedMaintenance();
  await seedSupplyAndManufacturing(vehicleModels);
  await seedCarbonAndAi(fleets.map((fleet) => fleet.id));
}

main()
  .then(async () => {
    await prisma.$disconnect();
    console.log("VoltIntel AI seed complete. Demo password: VoltIntel!2026");
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });

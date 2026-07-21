import { z } from "zod";

import { fleetxDeviceAttributesSchema } from "./common";

/**
 * One vehicle from the fleet-wide live response. Fleet-wide timestamps were
 * observed as numbers and intentionally differ from the by-vehicle schema.
 *
 * @see context/api/fleetx-api.md#2-realtime-fleet-api
 */
export const fleetxLiveFleetVehicleSchema = z
  .object({
    accountId: z.number(),
    vehicleId: z.number(),
    groupId: z.number(),
    vehicleNumber: z.string(),
    vehicleName: z.string(),
    vehicleMake: z.string(),
    vehicleModel: z.string(),
    fuelType: z.string(),
    vehicleYear: z.number(),
    vehicleTypeValue: z.string(),
    driverId: z.number(),
    driverName: z.string().optional(),
    speed: z.number(),
    status: z.string(),
    currentStatus: z.string(),
    latitude: z.number(),
    longitude: z.number(),
    address: z.string().optional(),
    totalFuelConsumption: z.number(),
    totalOdometer: z.number(),
    mileage: z.number(),
    currentKm: z.number(),
    lastUpdatedAt: z.number(),
    lastStatusTime: z.number(),
    lastAccOn: z.number(),
    durationEngineOn: z.number(),
    deviceId: z.string(),
    providerCode: z.string(),
    eta: z.number(),
    distance: z.number(),
    otherAttributes: fleetxDeviceAttributesSchema,
  })
  .loose();

/** Fleet-wide aggregate and live-vehicle response. */
export const fleetxLiveFleetResponseSchema = z
  .object({
    totalVehicles: z.number(),
    runningVehicles: z.number(),
    idleVehicles: z.number(),
    parkedVehicles: z.number(),
    removedVehicles: z.number(),
    inshopVehicles: z.number(),
    disconnectedVehicles: z.number(),
    unreachableVehicles: z.number(),
    immobilisedVehicles: z.number(),
    nopowerVehicles: z.number(),
    standbyVehicles: z.number(),
    batteryDischargedVehicles: z.number(),
    utilization: z.number(),
    alarms: z.number(),
    dtc: z.number(),
    expiry: z.number(),
    zeroExpiry: z.boolean(),
    timezone: z.string(),
    currency: z.string(),
    fleetType: z.string(),
    fuelSensorDisconnected: z.number(),
    fuelSensorStuck: z.number(),
    fuelSensorWorking: z.number(),
    fuelSensorUncalibrated: z.number(),
    vehicles: z.array(fleetxLiveFleetVehicleSchema),
  })
  .loose();

export type FleetxLiveFleetVehicle = z.output<
  typeof fleetxLiveFleetVehicleSchema
>;
export type FleetxLiveFleetResponse = z.output<
  typeof fleetxLiveFleetResponseSchema
>;

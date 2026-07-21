import { z } from "zod";

import { fleetxDeviceAttributesSchema } from "./common";

/**
 * Direct by-number live response. Its three observed timestamps are strings,
 * unlike the numeric timestamps in the fleet-wide response.
 *
 * @see context/api/fleetx-api.md#3-realtime-by-vehicle-api
 */
export const fleetxLiveVehicleResponseSchema = z
  .object({
    accountId: z.number(),
    vehicleId: z.number(),
    groupId: z.number(),
    vehicleNumber: z.string(),
    vehicleName: z.string(),
    vehicleMake: z.string(),
    vehicleModel: z.string(),
    vehicleYear: z.number(),
    vehicleTypeValue: z.string(),
    fuelType: z.string(),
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
    lastUpdatedAt: z.string(),
    lastStatusTime: z.string(),
    lastAccOn: z.string(),
    durationEngineOn: z.number(),
    otherAttributes: fleetxDeviceAttributesSchema,
  })
  .loose();

export type FleetxLiveVehicleResponse = z.output<
  typeof fleetxLiveVehicleResponseSchema
>;

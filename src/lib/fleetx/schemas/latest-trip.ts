import { z } from "zod";

import { fleetxDeviceAttributesSchema } from "./common";
import { fleetxLiveFleetVehicleSchema } from "./live-fleet";

/**
 * Latest-trip summary. Boolean status flags are preserved as reported; their
 * operational meaning has not been verified.
 *
 * @see context/api/fleetx-api.md#4-latest-trip-api
 */
export const fleetxTripSummarySchema = z
  .object({
    deviceId: z.string(),
    accountId: z.number(),
    vehicleId: z.number(),
    vehicleNumber: z.string(),
    vehicleName: z.string(),
    vehicleMake: z.string(),
    vehicleModel: z.string(),
    driverName: z.string(),
    vehicleYear: z.number(),
    groupId: z.number(),
    driverId: z.number(),
    fuelType: z.string(),
    tripId: z.string(),
    year: z.number(),
    month: z.number(),
    week: z.number(),
    day: z.number(),
    hour: z.number(),
    sDate: z.string(),
    sAddress: z.string(),
    sLat: z.number(),
    sLon: z.number(),
    sOdo: z.number(),
    sFuel: z.number(),
    eDate: z.string().optional(),
    eAddress: z.string().optional(),
    eLat: z.number(),
    eLon: z.number(),
    eOdo: z.number(),
    eFuel: z.number(),
    tFuel: z.number(),
    tOdo: z.number(),
    status: z.boolean(),
    mileage: z.number(),
    alarm: z.number(),
    dtc: z.number(),
    duration: z.number(),
    score: z.number(),
    tOdometerWithFuel: z.number(),
    durationCabinAcOn: z.number(),
    durationConstructionMachineryOn: z.number(),
    fuelConsumptionConstructionMachinery: z.number(),
    tEVSOC: z.number(),
    haltTrip: z.boolean(),
  })
  .loose();

/**
 * One latest-trip route point. `type` and `status` remain open strings because
 * Fleetx has no verified exhaustive enum for either field.
 */
export const fleetxRoutePointSchema = z
  .object({
    deviceId: z.string(),
    accountId: z.number(),
    vehicleId: z.number(),
    vehicleNumber: z.string(),
    vehicleName: z.string(),
    vehicleMake: z.string(),
    vehicleModel: z.string(),
    driverName: z.string(),
    vehicleYear: z.number(),
    groupId: z.number(),
    driverId: z.number(),
    fuelType: z.string(),
    type: z.string(),
    latitude: z.number(),
    longitude: z.number(),
    speed: z.number(),
    timeStamp: z.string(),
    createDate: z.string(),
    serverTime: z.number(),
    status: z.string(),
    course: z.number(),
    currentFuelConsumption: z.number(),
    totalFuelConsumption: z.number(),
    currentDEFConsumption: z.number(),
    totalDEFConsumption: z.number(),
    tripEVBatteryConsumed: z.number(),
    tripEVBatteryVoltageConsumed: z.number(),
    currentOdometer: z.number(),
    totalOdometer: z.number(),
    mileage: z.number(),
    mileageDEF: z.number(),
    mileageEV: z.number(),
    mileageEVVoltage: z.number(),
    rpm: z.string(),
    lastAccOn: z.string(),
    gear: z.number(),
    rpmSlot: z.number(),
    durationEngineOn: z.number(),
    otherAttributes: fleetxDeviceAttributesSchema,
  })
  .loose();

/** Complete latest-trip response, including an optionally empty route array. */
export const fleetxLatestTripResponseSchema = z
  .object({
    trip: fleetxTripSummarySchema,
    routes: z.array(fleetxRoutePointSchema),
    liveData: fleetxLiveFleetVehicleSchema,
  })
  .loose();

export type FleetxTripSummary = z.output<typeof fleetxTripSummarySchema>;
export type FleetxRoutePoint = z.output<typeof fleetxRoutePointSchema>;
export type FleetxLatestTripResponse = z.output<
  typeof fleetxLatestTripResponseSchema
>;

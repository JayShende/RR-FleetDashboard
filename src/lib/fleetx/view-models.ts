import type {
  FleetxLatestTripResponse,
  FleetxLiveFleetResponse,
  FleetxLiveFleetVehicle,
  FleetxLiveVehicleResponse,
  FleetxRoutePoint,
  FleetxTripSummary,
} from "./types";
import {
  normalizeLocation,
  type PublicLocation,
} from "./normalize/location";
import {
  normalizeVehicleStatus,
  type VehicleStatusCategory,
} from "./normalize/status";
import { normalizeTimestamp } from "./normalize/timestamps";

type LiveVehicleSource = FleetxLiveFleetVehicle | FleetxLiveVehicleResponse;
type ReportedDeviceValue = string | number | boolean;

export interface PublicDeviceAttributes {
  battery?: ReportedDeviceValue;
  ignition?: ReportedDeviceValue;
  motion?: ReportedDeviceValue;
  powerState?: ReportedDeviceValue;
  powerStatus?: ReportedDeviceValue;
  rssi?: ReportedDeviceValue;
  sat?: ReportedDeviceValue;
}

export interface FleetVehicleViewModel {
  vehicleId: number;
  vehicleNumber: string;
  vehicleName: string;
  vehicleMake: string;
  vehicleModel: string;
  vehicleYear: number;
  vehicleType: string;
  fuelType: string;
  driverName: string;
  speed: number;
  rawStatus: string;
  statusCategory: VehicleStatusCategory;
  rawCurrentStatus: string;
  currentStatusCategory: VehicleStatusCategory;
  location: PublicLocation;
  totalFuelConsumption: number;
  totalOdometer: number;
  mileage: number;
  currentKm: number | null;
  lastUpdatedAt: string | null;
  lastStatusTime: string | null;
  lastAccOn: string | null;
  durationEngineOn: number;
  deviceAttributes: PublicDeviceAttributes;
}

export interface FleetSnapshotViewModel {
  totalVehicles: number;
  runningVehicles: number;
  idleVehicles: number;
  parkedVehicles: number;
  removedVehicles: number;
  inshopVehicles: number;
  disconnectedVehicles: number;
  unreachableVehicles: number;
  immobilisedVehicles: number;
  nopowerVehicles: number;
  standbyVehicles: number;
  batteryDischargedVehicles: number;
  utilization: number;
  alarms: number;
  dtc: number;
  fuelSensorDisconnected: number;
  fuelSensorStuck: number;
  fuelSensorWorking: number;
  fuelSensorUncalibrated: number;
  vehicles: FleetVehicleViewModel[];
}

export interface LatestTripSummaryViewModel {
  tripId: string;
  vehicleId: number;
  vehicleNumber: string;
  vehicleName: string;
  vehicleMake: string;
  vehicleModel: string;
  vehicleYear: number;
  fuelType: string;
  driverName: string;
  sDate: string | null;
  eDate: string | null;
  startLocation: PublicLocation;
  endLocation: PublicLocation;
  sOdo: number;
  eOdo: number;
  sFuel: number;
  eFuel: number;
  tOdo: number;
  tFuel: number;
  mileage: number;
  duration: number;
  alarm: number;
  dtc: number;
  score: number;
}

export interface RoutePointViewModel {
  type: string;
  location: PublicLocation;
  speed: number;
  timeStamp: string | null;
  serverTime: number | null;
  serverTimeIso: string | null;
  rawStatus: string;
  statusCategory: VehicleStatusCategory;
}

export interface LatestTripViewModel {
  trip: LatestTripSummaryViewModel;
  routes: RoutePointViewModel[];
  liveData: FleetVehicleViewModel;
}

const APPROVED_DEVICE_ATTRIBUTES = [
  "battery",
  "ignition",
  "motion",
  "powerState",
  "powerStatus",
  "rssi",
  "sat",
] as const satisfies readonly (keyof PublicDeviceAttributes)[];

function normalizeDeviceAttributes(
  attributes: LiveVehicleSource["otherAttributes"],
): PublicDeviceAttributes {
  const publicAttributes: PublicDeviceAttributes = {};

  for (const key of APPROVED_DEVICE_ATTRIBUTES) {
    const value = attributes[key];
    if (
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      publicAttributes[key] = value;
    }
  }

  return publicAttributes;
}

/** Reduces a live vehicle to the fields approved for browser use. */
export function toFleetVehicleViewModel(
  vehicle: LiveVehicleSource,
): FleetVehicleViewModel {
  return {
    vehicleId: vehicle.vehicleId,
    vehicleNumber: vehicle.vehicleNumber,
    vehicleName: vehicle.vehicleName,
    vehicleMake: vehicle.vehicleMake,
    vehicleModel: vehicle.vehicleModel,
    vehicleYear: vehicle.vehicleYear,
    vehicleType: vehicle.vehicleTypeValue,
    fuelType: vehicle.fuelType,
    driverName: vehicle.driverName ?? "",
    speed: vehicle.speed,
    rawStatus: vehicle.status,
    statusCategory: normalizeVehicleStatus(vehicle.status),
    rawCurrentStatus: vehicle.currentStatus,
    currentStatusCategory: normalizeVehicleStatus(vehicle.currentStatus),
    location: normalizeLocation(
      vehicle.latitude,
      vehicle.longitude,
      vehicle.address,
    ),
    totalFuelConsumption: vehicle.totalFuelConsumption,
    totalOdometer: vehicle.totalOdometer,
    mileage: vehicle.mileage,
    currentKm:
      typeof vehicle.currentKm === "number" ? vehicle.currentKm : null,
    lastUpdatedAt: normalizeTimestamp(vehicle.lastUpdatedAt),
    lastStatusTime: normalizeTimestamp(vehicle.lastStatusTime),
    lastAccOn: normalizeTimestamp(vehicle.lastAccOn),
    durationEngineOn: vehicle.durationEngineOn,
    deviceAttributes: normalizeDeviceAttributes(vehicle.otherAttributes),
  };
}

/** Reduces the fleet-wide response while retaining direct reported counters. */
export function toFleetSnapshotViewModel(
  fleet: FleetxLiveFleetResponse,
): FleetSnapshotViewModel {
  return {
    totalVehicles: fleet.totalVehicles,
    runningVehicles: fleet.runningVehicles,
    idleVehicles: fleet.idleVehicles,
    parkedVehicles: fleet.parkedVehicles,
    removedVehicles: fleet.removedVehicles,
    inshopVehicles: fleet.inshopVehicles,
    disconnectedVehicles: fleet.disconnectedVehicles,
    unreachableVehicles: fleet.unreachableVehicles,
    immobilisedVehicles: fleet.immobilisedVehicles,
    nopowerVehicles: fleet.nopowerVehicles,
    standbyVehicles: fleet.standbyVehicles,
    batteryDischargedVehicles: fleet.batteryDischargedVehicles,
    utilization: fleet.utilization,
    alarms: fleet.alarms,
    dtc: fleet.dtc,
    fuelSensorDisconnected: fleet.fuelSensorDisconnected,
    fuelSensorStuck: fleet.fuelSensorStuck,
    fuelSensorWorking: fleet.fuelSensorWorking,
    fuelSensorUncalibrated: fleet.fuelSensorUncalibrated,
    vehicles: fleet.vehicles.map(toFleetVehicleViewModel),
  };
}

function toLatestTripSummaryViewModel(
  trip: FleetxTripSummary,
): LatestTripSummaryViewModel {
  return {
    tripId: trip.tripId,
    vehicleId: trip.vehicleId,
    vehicleNumber: trip.vehicleNumber,
    vehicleName: trip.vehicleName,
    vehicleMake: trip.vehicleMake,
    vehicleModel: trip.vehicleModel,
    vehicleYear: trip.vehicleYear,
    fuelType: trip.fuelType,
    driverName: trip.driverName,
    sDate: normalizeTimestamp(trip.sDate),
    eDate: normalizeTimestamp(trip.eDate),
    startLocation: normalizeLocation(trip.sLat, trip.sLon, trip.sAddress),
    endLocation: normalizeLocation(trip.eLat, trip.eLon, trip.eAddress),
    sOdo: trip.sOdo,
    eOdo: trip.eOdo,
    sFuel: trip.sFuel,
    eFuel: trip.eFuel,
    tOdo: trip.tOdo,
    tFuel: trip.tFuel,
    mileage: trip.mileage,
    duration: trip.duration,
    alarm: trip.alarm,
    dtc: trip.dtc,
    score: trip.score,
  };
}

function toRoutePointViewModel(
  route: FleetxRoutePoint,
): RoutePointViewModel {
  const serverTime =
    Number.isSafeInteger(route.serverTime) && route.serverTime >= 0
      ? route.serverTime
      : null;

  return {
    type: route.type,
    location: normalizeLocation(route.latitude, route.longitude),
    speed: route.speed,
    timeStamp: normalizeTimestamp(route.timeStamp),
    serverTime,
    serverTimeIso: normalizeTimestamp(serverTime),
    rawStatus: route.status,
    statusCategory: normalizeVehicleStatus(route.status),
  };
}

/** Reduces latest-trip, route, and current live data to safe public fields. */
export function toLatestTripViewModel(
  response: FleetxLatestTripResponse,
): LatestTripViewModel {
  return {
    trip: toLatestTripSummaryViewModel(response.trip),
    routes: response.routes.map(toRoutePointViewModel),
    liveData: toFleetVehicleViewModel(response.liveData),
  };
}

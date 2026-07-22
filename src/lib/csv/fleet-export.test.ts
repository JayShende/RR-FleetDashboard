import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { FleetVehicleViewModel } from "@/lib/fleetx/view-models";

import {
  buildFleetExportCsv,
  buildFleetExportFilename,
  escapeCsvCell,
  FLEET_EXPORT_COLUMNS,
  formatCsvRow,
  vehicleToExportRow,
} from "./fleet-export";

function createVehicle(
  overrides: Partial<FleetVehicleViewModel> = {},
): FleetVehicleViewModel {
  return {
    vehicleId: 101,
    vehicleNumber: "MH12AB1234",
    vehicleName: "Truck Alpha",
    vehicleMake: "Tata",
    vehicleModel: "LPT",
    vehicleYear: 2022,
    vehicleType: "Truck",
    fuelType: "Diesel",
    driverName: "Ravi Kumar",
    speed: 42,
    rawStatus: "RUNNING",
    statusCategory: "RUNNING",
    rawCurrentStatus: "RUNNING",
    currentStatusCategory: "RUNNING",
    location: {
      latitude: 18.5204,
      longitude: 73.8567,
      address: "Pune, Maharashtra",
      label: "Pune, Maharashtra",
    },
    totalFuelConsumption: 1200,
    totalOdometer: 45000,
    mileage: 4.2,
    currentKm: null,
    lastUpdatedAt: "2026-07-21T10:00:00.000Z",
    lastStatusTime: null,
    lastAccOn: null,
    durationEngineOn: 0,
    deviceAttributes: {
      battery: 12.4,
      ignition: true,
      rssi: -70,
    },
    ...overrides,
  };
}

describe("csv escaping", () => {
  it("quotes values containing commas, quotes, or newlines", () => {
    assert.equal(escapeCsvCell("Pune, Maharashtra"), '"Pune, Maharashtra"');
    assert.equal(escapeCsvCell('Say "hello"'), '"Say ""hello"""');
    assert.equal(escapeCsvCell("Line one\nLine two"), '"Line one\nLine two"');
    assert.equal(escapeCsvCell("Line one\rLine two"), '"Line one\rLine two"');
  });

  it("prefixes formula-leading characters to prevent spreadsheet injection", () => {
    assert.equal(escapeCsvCell("=1+1"), "'=1+1");
    assert.equal(escapeCsvCell("+1234"), "'+1234");
    assert.equal(escapeCsvCell("-100"), "'-100");
    assert.equal(escapeCsvCell("@SUM(A1:A2)"), "'@SUM(A1:A2)");
    assert.equal(escapeCsvCell("\tsecret"), "'\tsecret");
    assert.equal(escapeCsvCell("\rsecret"), `"'\rsecret"`);
  });

  it("quotes formula-prefixed values when they also contain commas", () => {
    assert.equal(escapeCsvCell("=SUM(A1,A2)"), `"'=SUM(A1,A2)"`);
  });

  it("joins escaped cells into one CSV row", () => {
    assert.equal(formatCsvRow(["MH12AB1234", "Pune, Maharashtra"]), 'MH12AB1234,"Pune, Maharashtra"');
  });
});

describe("fleet export", () => {
  it("builds a timestamped current snapshot filename", () => {
    assert.equal(
      buildFleetExportFilename(new Date("2026-07-22T14:15:30.000Z")),
      "fleet-current-20260722-141530.csv",
    );
  });

  it("exports one header row and one row per vehicle", () => {
    const csv = buildFleetExportCsv([
      createVehicle(),
      createVehicle({ vehicleId: 102, vehicleNumber: "MH12CD5678" }),
    ]);
    const lines = csv.trimEnd().split("\r\n");

    assert.equal(lines.length, 3);
    assert.equal(
      lines[0],
      formatCsvRow(FLEET_EXPORT_COLUMNS.map((column) => column.header)),
    );
    assert.match(lines[1]!, /^MH12AB1234,/);
    assert.match(lines[2]!, /^MH12CD5678,/);
  });

  it("includes only approved operational columns", () => {
    const row = vehicleToExportRow(
      createVehicle({
        rawStatus: "Ignition Off",
        statusCategory: "UNKNOWN",
        rawCurrentStatus: "PARKED",
        currentStatusCategory: "PARKED",
      }),
    );

    assert.equal(row.length, FLEET_EXPORT_COLUMNS.length);
    assert.match(row.join("|"), /MH12AB1234/);
    assert.match(row.join("|"), /Tata LPT/);
    assert.match(row.join("|"), /Ravi Kumar/);
    assert.match(row.join("|"), /Parked/);
    assert.match(row.join("|"), /PARKED/);
    assert.doesNotMatch(row.join("|"), /Ignition Off|UNKNOWN/i);
    assert.match(row.join("|"), /Pune, Maharashtra/);
    assert.doesNotMatch(row.join("|"), /101/);
    assert.doesNotMatch(row.join("|"), /battery|ignition|rssi/i);
    assert.doesNotMatch(row.join("|"), /deviceAttributes|imei|sim|token/i);
  });
});

export const TRUCK_CLASSES = ["6", "10", "12"] as const;

export type TruckClass = (typeof TRUCK_CLASSES)[number];

export const IDLE_SPEED_MAX_KMH = 2;
export const ENGINE_OFF_GAP_MS = 10 * 60 * 1000;

export const DIESEL_ESTIMATE_RULE =
  "Estimated diesel is kilometers divided by the average km/L for the selected tyre class. That average is the plain mean of km/L on every filled route in the reference sheet. Idle time is shown and does not add liters. A recorded point above 2 km/h counts as moving. A recorded point from 0 to 2 km/h counts as idle. A gap longer than 10 minutes between points counts as engine off.";

interface DieselReferenceRoute {
  kilometers: number;
  liters: number;
}

/** Filled rows from the route reference sheet. Blank and "no work" cells are omitted. */
const REFERENCE_ROUTES: Record<TruckClass, readonly DieselReferenceRoute[]> = {
  "6": [
    { kilometers: 74, liters: 27 },
    { kilometers: 97, liters: 36 },
    { kilometers: 124, liters: 60 },
    { kilometers: 146, liters: 70 },
    { kilometers: 46, liters: 11 },
    { kilometers: 27, liters: 5 },
    { kilometers: 76, liters: 25 },
    { kilometers: 50, liters: 23 },
    { kilometers: 56, liters: 12 },
    { kilometers: 122, liters: 49 },
    { kilometers: 125, liters: 49 },
    { kilometers: 52, liters: 26 },
    { kilometers: 95, liters: 49 },
    { kilometers: 89, liters: 49 },
    { kilometers: 112, liters: 49 },
    { kilometers: 151, liters: 56 },
    { kilometers: 173, liters: 66 },
  ],
  "10": [
    { kilometers: 74, liters: 35 },
    { kilometers: 97, liters: 48 },
    { kilometers: 124, liters: 75 },
    { kilometers: 146, liters: 85 },
    { kilometers: 46, liters: 16 },
    { kilometers: 27, liters: 7 },
    { kilometers: 76, liters: 35 },
    { kilometers: 50, liters: 30 },
    { kilometers: 56, liters: 17 },
  ],
  "12": [
    { kilometers: 74, liters: 40 },
    { kilometers: 97, liters: 53 },
    { kilometers: 124, liters: 85 },
    { kilometers: 146, liters: 97 },
    { kilometers: 46, liters: 18 },
    { kilometers: 27, liters: 8 },
    { kilometers: 76, liters: 40 },
    { kilometers: 50, liters: 35 },
    { kilometers: 56, liters: 20 },
    { kilometers: 122, liters: 70 },
    { kilometers: 125, liters: 70 },
    { kilometers: 52, liters: 38 },
    { kilometers: 95, liters: 60 },
    { kilometers: 89, liters: 60 },
    { kilometers: 112, liters: 60 },
    { kilometers: 151, liters: 99 },
    { kilometers: 173, liters: 111 },
  ],
};

function averageKmPerLiter(routes: readonly DieselReferenceRoute[]): number {
  const total = routes.reduce(
    (sum, route) => sum + route.kilometers / route.liters,
    0,
  );

  return total / routes.length;
}

export const TRUCK_CLASS_KM_PER_LITER: Record<TruckClass, number> = {
  "6": averageKmPerLiter(REFERENCE_ROUTES["6"]),
  "10": averageKmPerLiter(REFERENCE_ROUTES["10"]),
  "12": averageKmPerLiter(REFERENCE_ROUTES["12"]),
};

export const TRUCK_CLASS_LABELS: Record<TruckClass, string> = {
  "6": "6 tyre",
  "10": "10 tyre",
  "12": "12 tyre",
};

export interface SpeedSample {
  atMs: number;
  speed: number;
}

export interface SpeedTimeSplit {
  movingMs: number;
  idleMs: number;
  engineOffMs: number;
}

export interface DieselEstimate {
  truckClass: TruckClass;
  kilometers: number | null;
  kmPerLiter: number;
  liters: number | null;
  movingMs: number;
  idleMs: number;
  engineOffMs: number;
}

export function isTruckClass(value: string): value is TruckClass {
  return (TRUCK_CLASSES as readonly string[]).includes(value);
}

/** Splits the time between speed samples into moving, idle, and engine-off. */
export function splitSpeedTimeline(samples: SpeedSample[]): SpeedTimeSplit {
  const points = samples
    .filter(
      (sample) =>
        Number.isFinite(sample.atMs) && Number.isFinite(sample.speed),
    )
    .slice()
    .sort((left, right) => left.atMs - right.atMs);

  const split: SpeedTimeSplit = {
    movingMs: 0,
    idleMs: 0,
    engineOffMs: 0,
  };

  for (let index = 0; index < points.length - 1; index += 1) {
    const current = points[index]!;
    const next = points[index + 1]!;
    const gapMs = next.atMs - current.atMs;

    if (gapMs <= 0) {
      continue;
    }

    if (gapMs > ENGINE_OFF_GAP_MS) {
      split.engineOffMs += gapMs;
      continue;
    }

    if (current.speed > IDLE_SPEED_MAX_KMH) {
      split.movingMs += gapMs;
      continue;
    }

    split.idleMs += gapMs;
  }

  return split;
}

/** Estimates diesel from distance and the class average. Idle time is reported only. */
export function estimateDieselConsumption(
  truckClass: TruckClass,
  kilometers: number | null,
  samples: SpeedSample[],
): DieselEstimate {
  const kmPerLiter = TRUCK_CLASS_KM_PER_LITER[truckClass];
  const split = splitSpeedTimeline(samples);
  const usableKilometers =
    typeof kilometers === "number" &&
    Number.isFinite(kilometers) &&
    kilometers >= 0
      ? kilometers
      : null;

  return {
    truckClass,
    kilometers: usableKilometers,
    kmPerLiter,
    liters:
      usableKilometers === null ? null : usableKilometers / kmPerLiter,
    movingMs: split.movingMs,
    idleMs: split.idleMs,
    engineOffMs: split.engineOffMs,
  };
}

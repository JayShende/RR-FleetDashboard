import { z } from "zod";

/**
 * Provider/device metadata is intentionally open because Fleetx adds fields
 * based on the installed tracking hardware.
 *
 * @see context/api/fleetx-api.md
 */
export const fleetxDeviceAttributesSchema = z.record(z.string(), z.unknown());

/**
 * Observed OAuth-style Fleetx error response. Unknown fields are retained so
 * callers can inspect future, harmless additions without weakening validation
 * of the fields required for safe error handling.
 */
export const fleetxErrorSchema = z
  .object({
    error: z.string(),
    error_description: z.string(),
  })
  .loose();

export type FleetxDeviceAttributes = z.output<
  typeof fleetxDeviceAttributesSchema
>;
export type FleetxErrorResponse = z.output<typeof fleetxErrorSchema>;

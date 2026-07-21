import { z } from "zod";

/**
 * Successful Fleetx login response.
 *
 * The complete value is sensitive and must never be logged or returned to the
 * browser. Module 07 extracts only `access_token`.
 *
 * @see context/api/fleetx-api.md#1-login-api
 */
export const fleetxLoginResponseSchema = z
  .object({
    access_token: z.string(),
    token_type: z.string(),
    scope: z.string(),
    role: z.string(),
    contact_roles: z.array(z.unknown()),
    modules: z.array(z.string()),
  })
  .loose();

export type FleetxLoginResponse = z.output<
  typeof fleetxLoginResponseSchema
>;

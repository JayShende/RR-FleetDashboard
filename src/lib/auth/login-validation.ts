import { z } from "zod";

export const loginRequestSchema = z
  .object({
    email: z.string().trim().max(254).pipe(z.email()),
    password: z.string().min(1).max(1024),
  })
  .strict();

export type LoginRequest = z.output<typeof loginRequestSchema>;

export const loginErrorMessages = {
  invalidCredentials: "Invalid email or password.",
  malformedRequest: "Enter a valid email address and password.",
  serverError: "Unable to sign in right now. Please try again.",
} as const;

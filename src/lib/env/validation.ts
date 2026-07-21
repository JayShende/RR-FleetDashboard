import { z } from "zod";

import {
  EnvValidationError,
  invalidEnvVarError,
  missingEnvVarError,
} from "./errors";

const SERVER_ENV_VARIABLES = [
  "ADMIN_EMAIL",
  "ADMIN_PASSWORD",
  "JWT_SECRET",
  "FLEETX_BASE_URL",
  "FLEETX_BASIC_AUTH",
  "FLEETX_USERNAME",
  "FLEETX_PASSWORD",
  "FLEETX_REQUEST_TIMEOUT_MS",
] as const;

const CLIENT_ENV_VARIABLES = ["NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN"] as const;

export type ServerEnvVariable = (typeof SERVER_ENV_VARIABLES)[number];
export type ClientEnvVariable = (typeof CLIENT_ENV_VARIABLES)[number];

const nonEmptyString = z.string().trim().min(1);

const serverEnvSchema = z.object({
  ADMIN_EMAIL: z.string().trim().pipe(z.email()),
  ADMIN_PASSWORD: nonEmptyString,
  JWT_SECRET: nonEmptyString.min(
    32,
    "must be at least 32 characters for high entropy",
  ),
  FLEETX_BASE_URL: z.url(),
  FLEETX_BASIC_AUTH: nonEmptyString,
  FLEETX_USERNAME: nonEmptyString,
  FLEETX_PASSWORD: nonEmptyString,
  FLEETX_REQUEST_TIMEOUT_MS: z.coerce
    .number()
    .int("must be an integer")
    .positive("must be a positive integer"),
});

const clientEnvSchema = z.object({
  NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN: nonEmptyString,
});

export type ParsedServerEnvInput = z.input<typeof serverEnvSchema>;
export type ParsedServerEnv = z.output<typeof serverEnvSchema> & {
  ADMIN_EMAIL: string;
};

export type ParsedClientEnv = z.output<typeof clientEnvSchema>;

function readRequiredVariables(
  source: NodeJS.ProcessEnv | Record<string, string | undefined>,
  variableNames: readonly string[],
): Record<string, string> {
  const values: Record<string, string> = {};

  for (const variableName of variableNames) {
    const rawValue = source[variableName];

    if (typeof rawValue !== "string" || rawValue.trim().length === 0) {
      throw missingEnvVarError(variableName);
    }

    values[variableName] = rawValue;
  }

  return values;
}

function formatSchemaIssue(
  variableName: string,
  issue: z.core.$ZodIssue,
): EnvValidationError {
  if (issue.code === "too_small" && issue.origin === "string") {
    return invalidEnvVarError(variableName, issue.message);
  }

  if (issue.code === "invalid_format" && issue.format === "email") {
    return invalidEnvVarError(variableName, "must be a valid email address");
  }

  if (issue.code === "invalid_format" && issue.format === "url") {
    return invalidEnvVarError(variableName, "must be a valid URL");
  }

  if (issue.code === "invalid_type") {
    return invalidEnvVarError(variableName, issue.message);
  }

  return invalidEnvVarError(variableName, issue.message);
}

function parseWithSchema<TSchema extends z.ZodType>(
  schema: TSchema,
  values: Record<string, string>,
  variableNames: readonly string[],
): z.output<TSchema> {
  const result = schema.safeParse(values);

  if (result.success) {
    return result.data;
  }

  const issue = result.error.issues[0];
  const path = issue.path[0];

  const variableName =
    typeof path === "string" && variableNames.includes(path)
      ? path
      : variableNames.find((name) => values[name] !== undefined) ??
        "UNKNOWN";

  throw formatSchemaIssue(variableName, issue);
}

export function normalizeAdminEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function parseServerEnv(
  source: NodeJS.ProcessEnv | Record<string, string | undefined> = process.env,
): ParsedServerEnv {
  const values = readRequiredVariables(source, SERVER_ENV_VARIABLES);
  const parsed = parseWithSchema(serverEnvSchema, values, SERVER_ENV_VARIABLES);

  return {
    ...parsed,
    ADMIN_EMAIL: normalizeAdminEmail(parsed.ADMIN_EMAIL),
  };
}

export function parseClientEnv(
  source: NodeJS.ProcessEnv | Record<string, string | undefined> = process.env,
): ParsedClientEnv {
  const values = readRequiredVariables(source, CLIENT_ENV_VARIABLES);
  return parseWithSchema(clientEnvSchema, values, CLIENT_ENV_VARIABLES);
}

export const serverEnvVariableNames = SERVER_ENV_VARIABLES;
export const clientEnvVariableNames = CLIENT_ENV_VARIABLES;

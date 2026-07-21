export class EnvValidationError extends Error {
  readonly name = "EnvValidationError";

  constructor(message: string) {
    super(message);
  }
}

export function missingEnvVarError(variableName: string): EnvValidationError {
  return new EnvValidationError(
    `Missing required environment variable: ${variableName}`,
  );
}

export function invalidEnvVarError(
  variableName: string,
  reason: string,
): EnvValidationError {
  return new EnvValidationError(
    `Invalid environment variable: ${variableName} (${reason})`,
  );
}

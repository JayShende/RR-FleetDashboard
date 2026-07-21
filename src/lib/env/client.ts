import { parseClientEnv, type ParsedClientEnv } from "./validation";

let cachedClientEnv: ParsedClientEnv | undefined;

export function getClientEnv(): ParsedClientEnv {
  if (!cachedClientEnv) {
    cachedClientEnv = parseClientEnv(process.env);
  }

  return cachedClientEnv;
}

export type { ParsedClientEnv } from "./validation";

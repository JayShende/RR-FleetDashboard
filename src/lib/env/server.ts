import "server-only";

import { parseServerEnv, type ParsedServerEnv } from "./validation";

let cachedServerEnv: ParsedServerEnv | undefined;

export function getServerEnv(): ParsedServerEnv {
  if (!cachedServerEnv) {
    cachedServerEnv = parseServerEnv(process.env);
  }

  return cachedServerEnv;
}

export { normalizeAdminEmail } from "./validation";
export type { ParsedServerEnv } from "./validation";

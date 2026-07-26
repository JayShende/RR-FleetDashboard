import { readFileSync } from "node:fs";
import { resolve } from "node:path";

function loadEnvFile(relativePath: string): void {
  const envPath = resolve(process.cwd(), relativePath);

  try {
    const content = readFileSync(envPath, "utf8");

    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();

      if (line.length === 0 || line.startsWith("#")) {
        continue;
      }

      const separatorIndex = line.indexOf("=");

      if (separatorIndex <= 0) {
        continue;
      }

      const key = line.slice(0, separatorIndex).trim();
      let value = line.slice(separatorIndex + 1).trim();

      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }

      if (process.env[key] === undefined) {
        process.env[key] = value;
      }
    }
  } catch {
    // Missing env files are allowed when variables are injected externally.
  }
}

function loadCaptureEnv(): void {
  loadEnvFile(".env.local");
  loadEnvFile(".env");
}

function printUsage(): void {
  console.log(`Usage:
  pnpm capture:fleet-history          Run one capture tick and exit
  pnpm capture:fleet-history --watch  Run capture on the configured interval until stopped`);
}

async function runOnce(): Promise<number> {
  const { parseServerEnv } = await import("@/lib/env/validation");
  const { runFleetHistoryCaptureTick } = await import(
    "@/lib/fleet-history/run-capture-tick"
  );

  parseServerEnv(process.env);

  const result = await runFleetHistoryCaptureTick({
    log: (message) => {
      console.log(message);
    },
    logError: (message) => {
      console.error(message);
    },
  });

  return result.errors.length > 0 ? 1 : 0;
}

async function runWatch(): Promise<number> {
  const { parseServerEnv } = await import("@/lib/env/validation");
  const { startFleetHistoryCaptureScheduler } = await import(
    "@/lib/fleet-history/scheduler"
  );

  parseServerEnv(process.env);

  const handle = startFleetHistoryCaptureScheduler({
    log: (message) => {
      console.log(message);
    },
  });

  if (!handle) {
    return 0;
  }

  await new Promise<void>((resolve) => {
    const shutdown = () => {
      handle.stop();
      resolve();
    };

    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  });

  return 0;
}

async function main(): Promise<void> {
  loadCaptureEnv();

  const args = process.argv.slice(2);

  if (args.includes("--help") || args.includes("-h")) {
    printUsage();
    process.exit(0);
  }

  const exitCode = args.includes("--watch") ? await runWatch() : await runOnce();
  process.exit(exitCode);
}

void main().catch((error) => {
  console.error(
    "[fleet-history] capture failed:",
    error instanceof Error ? error.message : "Unknown error",
  );
  process.exit(1);
});

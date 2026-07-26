export async function register() {
  if (process.env.NEXT_RUNTIME === "edge") {
    return;
  }

  const { startFleetHistoryCaptureScheduler } = await import(
    "@/lib/fleet-history/scheduler"
  );

  startFleetHistoryCaptureScheduler();
}

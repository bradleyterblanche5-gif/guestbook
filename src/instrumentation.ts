/**
 * Next.js instrumentation hook — runs when a Node server instance starts.
 * Ensures production serving refuses to boot without required secrets.
 * Skips the production-build phase so `next build` can still compile without
 * production secret values present in the build environment.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "edge") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  try {
    const { assertProductionSecrets } = await import("@/lib/config");
    assertProductionSecrets();
  } catch (err) {
    console.error(err);
    // Fail the process so production does not linger half-booted.
    process.exit(1);
  }
}

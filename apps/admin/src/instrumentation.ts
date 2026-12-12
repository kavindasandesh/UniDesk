export async function register() {
  if (
    process.env.NEXT_RUNTIME === "nodejs" &&
    process.env.SKIP_ENV_VALIDATION !== "1" &&
    process.env.NEXT_PHASE !== "phase-production-build"
  ) {
    const { validateAdminEncryptionKey } = await import("@/lib/crypto");
    validateAdminEncryptionKey();
  }
}

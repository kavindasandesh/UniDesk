import { describe, expect, it } from "vitest";
import adminNextConfig from "../next.config";

describe("SEC-03: admin next.config.ts fallback CSP", () => {
  it("does not include unsafe-inline in script-src", async () => {
    const entries = await adminNextConfig.headers?.();
    const csp =
      entries?.[0]?.headers.find((h) => h.key === "Content-Security-Policy")
        ?.value ?? "";
    expect(csp).toContain("script-src 'self'");
    expect(csp).not.toContain("script-src 'self' 'unsafe-inline'");
  });
});

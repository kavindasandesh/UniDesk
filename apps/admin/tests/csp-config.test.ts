import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import adminNextConfig from "../next.config";
import { proxy } from "../src/proxy";

describe("SEC-03: admin CSP configuration", () => {
  it("does not emit a static CSP in next.config.ts that overrides proxy nonces", async () => {
    const entries = await adminNextConfig.headers?.();
    const csp = entries?.[0]?.headers.find(
      (h) => h.key === "Content-Security-Policy",
    );
    expect(csp).toBeUndefined();
  });

  it("sets per-request nonce CSP in proxy without unsafe-inline in script-src", () => {
    const req = new NextRequest("http://localhost:3001/login");
    const res = proxy(req);
    const csp = res.headers.get("Content-Security-Policy") ?? "";
    expect(csp).toContain("script-src 'self' 'nonce-");
    expect(csp).toContain("'strict-dynamic'");
    expect(csp).not.toContain("script-src 'self' 'unsafe-inline'");
  });
});

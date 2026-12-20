import { describe, expect, it, vi } from "vitest";

const { mockHeaders } = vi.hoisted(() => ({
  mockHeaders: vi.fn(),
}));

vi.mock("next/headers", () => ({
  headers: mockHeaders,
}));

import { getClientIp } from "@/lib/auth/rate-limit";

describe("SEC-02: getClientIp header priority", () => {
  it("prefers cf-connecting-ip over spoofable x-forwarded-for", async () => {
    mockHeaders.mockResolvedValueOnce(
      new Headers({
        "cf-connecting-ip": "203.0.113.9",
        "x-forwarded-for": "198.51.100.1",
      }),
    );

    const ip = await getClientIp();
    expect(ip).toBe("203.0.113.9");
  });
});

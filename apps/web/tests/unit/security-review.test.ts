import { describe, expect, it, vi } from "vitest";

const { mockCheckRateLimit, mockInsert } = vi.hoisted(() => ({
  mockCheckRateLimit: vi.fn(),
  mockInsert: vi.fn(),
}));

vi.mock("@/auth", () => ({
  auth: vi.fn(async () => ({
    user: { id: "00000000-0000-4000-8000-000000000001", role: "student" },
  })),
}));

vi.mock("@/lib/auth/rate-limit", () => ({
  checkPostgresRateLimit: mockCheckRateLimit,
  getClientIp: vi.fn(async () => "198.51.100.1"),
}));

vi.mock("@unidesk/db", () => ({
  db: {
    insert: mockInsert,
  },
}));

import { submitStudentReportAction } from "@/lib/reports/actions";
import { buildSecurityHeaders } from "../../next.config";

describe("SEC-01: student report rate limiting", () => {
  it("rejects report submission when rate limit is exceeded without inserting", async () => {
    mockCheckRateLimit.mockResolvedValueOnce(false);
    mockInsert.mockReturnValue({ values: vi.fn(async () => undefined) });

    const res = await submitStudentReportAction({
      targetType: "post",
      targetId: "00000000-0000-4000-8000-000000000099",
      reason: "Spam or misleading",
      details: "Spam",
    });

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toMatch(/too many|already reported/i);
    }
    expect(mockInsert).not.toHaveBeenCalled();
  });
});

describe("SEC-04: Permissions-Policy allows same-origin camera for /studio scanner", () => {
  it("sets camera=(self) instead of camera=()", () => {
    const headers = buildSecurityHeaders({ isProd: true, isDev: false });
    const policy = headers.find((h) => h.key === "Permissions-Policy")?.value ?? "";
    expect(policy).toContain("camera=(self)");
    expect(policy).toContain("microphone=()");
    expect(policy).toContain("geolocation=()");
  });
});

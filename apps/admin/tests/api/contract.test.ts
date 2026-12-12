import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  session: null as { userId: string; email: string; fullName: string; role: "admin" | "super_admin"; sessionId: string } | null,
  auditRows: [
    {
      createdAt: new Date("2026-01-15T10:30:00.000Z"),
      actorName: "=CMD|'/C calc'!A0",
      action: "+SUM(1,2)",
      targetType: "-1+1",
      targetId: "00000000-0000-4000-8000-000000000001",
      reason: "@import('evil')",
    },
  ],
  s3GetResult: {
    ContentType: "image/png",
    Body: {
      transformToByteArray: async () => new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    },
  },
}));

vi.mock("@/lib/session", () => ({
  getAdminSession: vi.fn(async () => state.session),
}));

vi.mock("@unidesk/db", () => ({
  db: {
    select: () => ({
      from: () => ({
        leftJoin: () => ({
          where: () => ({
            orderBy: () => ({
              limit: async () => state.auditRows,
            }),
          }),
        }),
      }),
    }),
  },
}));

vi.mock("@aws-sdk/client-s3", () => ({
  S3Client: class {
    async send() {
      return state.s3GetResult;
    }
  },
  GetObjectCommand: class {
    constructor(public input: unknown) {}
  },
  PutObjectCommand: class {
    constructor(public input: unknown) {}
  },
}));

import * as auditCsvRoute from "@/app/api/audit.csv/route";
import * as r2PreviewRoute from "@/app/api/r2-preview/route";
import * as vacancyLogoRoute from "@/app/api/vacancy-logo/route";

describe("Admin API route handler contracts", () => {
  beforeEach(() => {
    state.session = null;
    process.env.R2_ACCOUNT_ID = "test-account";
    process.env.R2_ACCESS_KEY_ID = "test-key";
    process.env.R2_SECRET_ACCESS_KEY = "super-secret-r2-value";
    process.env.R2_BUCKET = "unidesk-dev";
  });

  it("returns 404 without a session (or with a student-only cookie where getAdminSession is null)", async () => {
    const reqCsv = new NextRequest("http://localhost:3001/api/audit.csv", {
      headers: { cookie: "authjs.session-token=student-token" },
    });
    const resCsv = await auditCsvRoute.GET(reqCsv);
    expect([401, 404]).toContain(resCsv.status);

    const reqPreview = new NextRequest("http://localhost:3001/api/r2-preview?key=logos/00000000-0000-4000-8000-000000000001.png", {
      headers: { cookie: "authjs.session-token=student-token" },
    });
    const resPreview = await r2PreviewRoute.GET(reqPreview);
    expect([401, 404]).toContain(resPreview.status);

    const reqLogo = new NextRequest("http://localhost:3001/api/vacancy-logo", {
      method: "POST",
      headers: { cookie: "authjs.session-token=student-token" },
    });
    const resLogo = await vacancyLogoRoute.POST(reqLogo);
    expect([401, 404]).toContain(resLogo.status);
  });

  it("only exports supported HTTP methods on each route handler (405 for unsupported)", () => {
    expect(typeof auditCsvRoute.GET).toBe("function");
    expect((auditCsvRoute as Record<string, unknown>).POST).toBeUndefined();
    expect((auditCsvRoute as Record<string, unknown>).DELETE).toBeUndefined();

    expect(typeof r2PreviewRoute.GET).toBe("function");
    expect((r2PreviewRoute as Record<string, unknown>).POST).toBeUndefined();

    expect(typeof vacancyLogoRoute.POST).toBe("function");
    expect((vacancyLogoRoute as Record<string, unknown>).GET).toBeUndefined();
  });

  it("rejects bad input cleanly with 400/404 and no stack trace or secrets", async () => {
    state.session = {
      userId: "00000000-0000-4000-8000-000000000001",
      email: "admin@example.edu",
      fullName: "Admin User",
      role: "admin",
      sessionId: "sess-1",
    };

    const badPreview = await r2PreviewRoute.GET(
      new NextRequest("http://localhost:3001/api/r2-preview?key=../secret.txt"),
    );
    expect(badPreview.status).toBe(404);
    const badPreviewText = await badPreview.text();
    expect(badPreviewText).not.toMatch(/at\s+\w+\s+\(/);
    expect(badPreviewText).not.toContain("super-secret-r2-value");

    const emptyForm = new FormData();
    const badLogo = await vacancyLogoRoute.POST(
      new NextRequest("http://localhost:3001/api/vacancy-logo", {
        method: "POST",
        body: emptyForm,
      }),
    );
    expect(badLogo.status).toBe(400);
    const badLogoText = await badLogo.text();
    expect(badLogoText).not.toMatch(/at\s+\w+\s+\(/);
    expect(badLogoText).not.toContain("super-secret-r2-value");
  });

  it("returns /api/audit.csv only for super_admin, escapes formula prefixes, and excludes secrets", async () => {
    state.session = {
      userId: "00000000-0000-4000-8000-000000000002",
      email: "admin@example.edu",
      fullName: "Regular Admin",
      role: "admin",
      sessionId: "sess-2",
    };
    const adminRes = await auditCsvRoute.GET(new NextRequest("http://localhost:3001/api/audit.csv"));
    expect([403, 404]).toContain(adminRes.status);

    state.session.role = "super_admin";
    const superRes = await auditCsvRoute.GET(new NextRequest("http://localhost:3001/api/audit.csv"));
    expect(superRes.status).toBe(200);
    expect(superRes.headers.get("content-type")).toContain("text/csv");

    const csv = await superRes.text();
    expect(csv).toContain(`"'=CMD|'/C calc'!A0"`);
    expect(csv).toContain(`"'+SUM(1,2)"`);
    expect(csv).toContain(`"'-1+1"`);
    expect(csv).toContain(`"'@import('evil')"`);
    expect(csv).not.toContain("passwordHash");
    expect(csv).not.toContain("totpSecret");
    expect(csv).not.toContain("$argon2");
  });
});

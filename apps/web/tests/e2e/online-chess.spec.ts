import { expect, test, type BrowserContext } from "@playwright/test";
import { encode } from "next-auth/jwt";
import { Pool } from "pg";

const E2E_AUTH_SECRET =
  process.env.AUTH_SECRET ?? "playwright-test-only-auth-secret-32chars";

async function signInContext(
  context: BrowserContext,
  user: { id: string; name: string; email: string; universityId: string },
) {
  const cookieName = "authjs.session-token";
  const token = await encode({
    token: {
      sub: user.id,
      name: user.name,
      email: user.email,
      universityId: user.universityId,
      role: "student",
      tokenVersion: 0,
    },
    secret: E2E_AUTH_SECRET,
    salt: cookieName,
  });

  await context.addCookies([
    {
      name: cookieName,
      value: token,
      domain: "127.0.0.1",
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
}

test.describe("Online chess two-player lifecycle (2b)", () => {
  test("two players join, play 4 moves, reject illegal move, reconnect within 60s, and end on clock timeout", async ({
    browser,
  }) => {
    const ctxA = await browser.newContext();
    const ctxB = await browser.newContext();

    await signInContext(ctxA, {
      id: "00000000-0000-4000-8000-000000000001",
      name: "E2E Student",
      email: "e2e-student@unidesk.test",
      universityId: "E2E-STUDENT-1",
    });
    await signInContext(ctxB, {
      id: "00000000-0000-4000-8000-000000000002",
      name: "E2E Student Two",
      email: "e2e-student-2@unidesk.test",
      universityId: "E2E-STUDENT-2",
    });

    const pageA = await ctxA.newPage();
    await pageA.goto("/play");
    await pageA.getByRole("button", { name: "Play Online" }).click();
    await pageA.waitForURL(/\/play\?game=/);
    const gameUrl = pageA.url();
    const gameId = new URL(gameUrl).searchParams.get("game")!;
    expect(gameId).toBeTruthy();

    // Player B joins via the shared link
    const pageB = await ctxB.newPage();
    await pageB.goto(gameUrl);
    await expect(pageB.getByText(/Online Match/i)).toBeVisible();

    // Play 4 legal moves (e2e4, e7e5, g1f3, b8c6)
    const m1 = await ctxA.request.post(`/api/chess/${gameId}`, {
      data: { action: "move", uci: "e2e4" },
    });
    expect(m1.status()).toBe(200);

    const m2 = await ctxB.request.post(`/api/chess/${gameId}`, {
      data: { action: "move", uci: "e7e5" },
    });
    expect(m2.status()).toBe(200);

    const m3 = await ctxA.request.post(`/api/chess/${gameId}`, {
      data: { action: "move", uci: "g1f3" },
    });
    expect(m3.status()).toBe(200);

    const m4 = await ctxB.request.post(`/api/chess/${gameId}`, {
      data: { action: "move", uci: "b8c6" },
    });
    expect(m4.status()).toBe(200);

    // Illegal move rejected by the server
    const illegal = await ctxA.request.post(`/api/chess/${gameId}`, {
      data: { action: "move", uci: "e1e5" },
    });
    expect(illegal.status()).toBe(400);

    // Player B disconnects (closes tab) and reconnects within 60 seconds
    await pageB.close();
    const pageB2 = await ctxB.newPage();
    await pageB2.goto(gameUrl);
    await expect(pageB2.getByText(/Moves \(4\)/i)).toBeVisible();

    // Simulate White clock expiring on server and verify game ends on timeout
    if (process.env.DATABASE_URL) {
      const pool = new Pool({ connectionString: process.env.DATABASE_URL });
      await pool.query(
        `UPDATE chess_games
         SET white_remaining_ms = 10,
             turn_started_at = now() - interval '5 seconds'
         WHERE id = $1`,
        [gameId],
      );
      await pool.end();
    }

    const timedOutMove = await ctxA.request.post(`/api/chess/${gameId}`, {
      data: { action: "move", uci: "f1c4" },
    });
    const timedOutData = (await timedOutMove.json()) as {
      ok?: boolean;
      game?: { status?: string };
    };
    if (process.env.DATABASE_URL) {
      expect(timedOutData.game?.status).toBe("finished");
    }

    await ctxA.close();
    await ctxB.close();
  });
});

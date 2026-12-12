import { describe, expect, it } from "vitest";
import { generateTotpSecret, totpCode, verifyTotp } from "../src/lib/totp";

describe("admin TOTP", () => {
  it("accepts the current code", () => {
    const secret = generateTotpSecret();
    const now = Date.now();
    const timestep = Math.floor(now / 1000 / 30);
    expect(verifyTotp(secret, totpCode(secret, timestep), now)).not.toBeNull();
  });

  it("rejects an incorrect code", () => {
    const secret = generateTotpSecret();
    const now = Date.now();
    const timestep = Math.floor(now / 1000 / 30);
    const current = totpCode(secret, timestep);
    const incorrect = current === "000000" ? "000001" : "000000";
    expect(verifyTotp(secret, incorrect, now)).toBeNull();
  });

  it("rejects a code from two windows ago", () => {
    const secret = generateTotpSecret();
    const now = Date.now();
    const twoWindowsAgo = Math.floor(now / 1000 / 30) - 2;
    expect(
      verifyTotp(secret, totpCode(secret, twoWindowsAgo), now),
    ).toBeNull();
  });
});

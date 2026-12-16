import { afterEach, describe, expect, it, vi } from "vitest";
import {
  isDevAuthBypassEnabled,
  isEmailVerificationDisabled,
} from "@/lib/env/testing-flags";

describe("Testing flags security guards", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("defaults both testing flags to false when unset", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("DISABLE_EMAIL_VERIFICATION", "");
    vi.stubEnv("DEV_BYPASS_AUTH", "");
    expect(isEmailVerificationDisabled()).toBe(false);
    expect(isDevAuthBypassEnabled()).toBe(false);
  });

  it("allows testing flags only outside production", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("DISABLE_EMAIL_VERIFICATION", "true");
    vi.stubEnv("DEV_BYPASS_AUTH", "true");
    expect(isEmailVerificationDisabled()).toBe(true);
    expect(isDevAuthBypassEnabled()).toBe(true);
  });

  it("makes both testing flags impossible to enable when NODE_ENV is production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("DISABLE_EMAIL_VERIFICATION", "true");
    vi.stubEnv("DEV_BYPASS_AUTH", "true");
    expect(isEmailVerificationDisabled()).toBe(false);
    expect(isDevAuthBypassEnabled()).toBe(false);
  });
});

import { createHash, randomBytes } from "node:crypto";

/**
 * Generates a cryptographically random URL-safe hex token and its SHA-256 hash.
 * Only the hash is stored in `auth_tokens.token_hash`; the raw token is sent by email.
 */
export function createAuthToken(): { rawToken: string; tokenHash: string } {
  const rawToken = randomBytes(32).toString("hex");
  return {
    rawToken,
    tokenHash: hashAuthToken(rawToken),
  };
}

export function hashAuthToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

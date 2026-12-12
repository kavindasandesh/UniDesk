import { argon2id } from "@noble/hashes/argon2.js";

const DEFAULT_MEMORY_KIB = 19456;
const DEFAULT_ITERATIONS = 2;
const DEFAULT_PARALLELISM = 1;
const DEFAULT_SALT_LENGTH = 16;
const DEFAULT_HASH_LENGTH = 32;
const ARGON2_VERSION = 19;

function toBase64NoPad(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/=+$/, "");
}

function fromBase64NoPad(encoded: string): Uint8Array | null {
  if (!/^[A-Za-z0-9+/]+$/.test(encoded)) {
    return null;
  }
  const padLength = (4 - (encoded.length % 4)) % 4;
  const padded = encoded + "=".repeat(padLength);
  try {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i]! ^ b[i]!;
  }
  return diff === 0;
}

/**
 * Hashes a password with Argon2id and encodes it as a PHC string compatible
 * with `@node-rs/argon2` (`$argon2id$v=19$m=19456,t=2,p=1$...`).
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(DEFAULT_SALT_LENGTH));
  const digest = argon2id(password, salt, {
    m: DEFAULT_MEMORY_KIB,
    t: DEFAULT_ITERATIONS,
    p: DEFAULT_PARALLELISM,
    dkLen: DEFAULT_HASH_LENGTH,
    version: ARGON2_VERSION,
  });

  return `$argon2id$v=${ARGON2_VERSION}$m=${DEFAULT_MEMORY_KIB},t=${DEFAULT_ITERATIONS},p=${DEFAULT_PARALLELISM}$${toBase64NoPad(salt)}$${toBase64NoPad(digest)}`;
}

/**
 * Verifies a password against a PHC-encoded Argon2id hash string.
 */
export async function verifyPassword(
  storedHash: string,
  password: string,
): Promise<boolean> {
  const parts = storedHash.split("$");
  // Expected: ["", "argon2id", "v=19", "m=...,t=...,p=...", "<salt>", "<hash>"]
  if (parts.length !== 6 || parts[0] !== "" || parts[1] !== "argon2id") {
    return false;
  }

  const versionMatch = /^v=(\d+)$/.exec(parts[2] ?? "");
  if (!versionMatch) {
    return false;
  }
  const version = Number(versionMatch[1]);
  if (version !== ARGON2_VERSION) {
    return false;
  }

  const paramsMatch = /^m=(\d+),t=(\d+),p=(\d+)$/.exec(parts[3] ?? "");
  if (!paramsMatch) {
    return false;
  }
  const m = Number(paramsMatch[1]);
  const t = Number(paramsMatch[2]);
  const p = Number(paramsMatch[3]);
  if (
    !Number.isInteger(m) ||
    m < 8 ||
    !Number.isInteger(t) ||
    t < 1 ||
    !Number.isInteger(p) ||
    p < 1
  ) {
    return false;
  }

  const salt = fromBase64NoPad(parts[4] ?? "");
  const expectedHash = fromBase64NoPad(parts[5] ?? "");
  if (!salt || !expectedHash || salt.length < 8 || expectedHash.length < 16) {
    return false;
  }

  const derived = argon2id(password, salt, {
    m,
    t,
    p,
    dkLen: expectedHash.length,
    version,
  });

  return constantTimeEqual(derived, expectedHash);
}

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";

const PENDING_COOKIE = "ud_admin_pending";

export interface PendingLogin {
  userId: string;
  email: string;
  expiresAt: number;
  identifierHash: string;
  ipHash: string;
  setupEncryptedSecret?: string;
}

const pendingLoginSchema = z.object({
  userId: z.string().uuid(),
  email: z.string().email(),
  expiresAt: z.number().int().positive(),
  identifierHash: z.string().regex(/^[a-f0-9]{64}$/),
  ipHash: z.string().regex(/^[a-f0-9]{64}$/),
  setupEncryptedSecret: z.string().optional(),
});

function signingKey(): Buffer {
  const encoded = process.env.ADMIN_ENCRYPTION_KEY;
  if (!encoded) throw new Error("ADMIN_ENCRYPTION_KEY is not configured.");
  return Buffer.from(encoded, "base64");
}

function sign(payload: string): string {
  return createHmac("sha256", signingKey()).update(payload).digest("base64url");
}

export async function setPendingLogin(value: PendingLogin): Promise<void> {
  const payload = Buffer.from(JSON.stringify(value)).toString("base64url");
  const signed = `${payload}.${sign(payload)}`;
  const cookieStore = await cookies();
  cookieStore.set(PENDING_COOKIE, signed, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 10 * 60,
  });
}

export async function getPendingLogin(): Promise<PendingLogin | null> {
  const cookieStore = await cookies();
  const value = cookieStore.get(PENDING_COOKIE)?.value;
  if (!value) return null;
  const [payload, signature, ...extra] = value.split(".");
  if (!payload || !signature || extra.length > 0) return null;
  const expected = sign(payload);
  const left = Buffer.from(signature);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  try {
    const parsed = pendingLoginSchema.safeParse(
      JSON.parse(Buffer.from(payload, "base64url").toString("utf8")),
    );
    if (!parsed.success || parsed.data.expiresAt <= Date.now()) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

export async function clearPendingLogin(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(PENDING_COOKIE);
}

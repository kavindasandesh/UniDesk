import { headers } from "next/headers";
import { sha256 } from "@/lib/crypto";

export async function getRequestIpHash(): Promise<string> {
  const requestHeaders = await headers();
  const ip =
    requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    requestHeaders.get("x-real-ip") ||
    "unknown";
  return sha256(ip);
}

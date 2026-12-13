import { z } from "zod";

export const RESOURCE_CONDITIONS = ["new", "used", "good", "fair"] as const;
export type ResourceCondition = (typeof RESOURCE_CONDITIONS)[number];

export const RESOURCE_CONDITION_LABELS: Record<ResourceCondition, string> = {
  new: "New",
  used: "Used",
  good: "Good",
  fair: "Fair",
};

export const createResourceSchema = z.object({
  title: z.string().trim().min(2).max(140),
  mode: z.enum(["sell", "lend", "exchange", "free"]),
  condition: z.enum(RESOURCE_CONDITIONS),
  priceLkr: z.coerce.number().int().min(0).max(5_000_000).default(0),
  university: z.string().trim().max(120).default(""),
  description: z.string().trim().max(1500).default(""),
});

export interface BorrowRequestsRepo {
  findRequestWithOwner(requestId: string): Promise<{
    id: string;
    ownerId: string;
    requesterId: string;
    status: string;
  } | null>;
  updateRequestStatus(
    requestId: string,
    status: "accepted" | "declined" | "withdrawn",
  ): Promise<void>;
}

export async function respondBorrowRequestWithRepo(
  requestId: string,
  status: "accepted" | "declined",
  actorId: string,
  repo: BorrowRequestsRepo,
) {
  const validId = z.string().min(1).safeParse(requestId);
  if (!validId.success) {
    return { ok: false as const, error: "Invalid request ID." };
  }
  const req = await repo.findRequestWithOwner(validId.data);
  if (!req || req.ownerId !== actorId) {
    return { ok: false as const, error: "Forbidden." };
  }
  if (req.status !== "pending") {
    return { ok: false as const, error: "Request has already been resolved." };
  }
  await repo.updateRequestStatus(req.id, status);
  return { ok: true as const };
}

export async function withdrawBorrowRequestWithRepo(
  requestId: string,
  actorId: string,
  repo: BorrowRequestsRepo,
) {
  const validId = z.string().min(1).safeParse(requestId);
  if (!validId.success) {
    return { ok: false as const, error: "Invalid request ID." };
  }
  const req = await repo.findRequestWithOwner(validId.data);
  if (!req || req.requesterId !== actorId) {
    return { ok: false as const, error: "Forbidden." };
  }
  if (req.status !== "pending") {
    return { ok: false as const, error: "Only pending requests can be withdrawn." };
  }
  await repo.updateRequestStatus(req.id, "withdrawn");
  return { ok: true as const };
}

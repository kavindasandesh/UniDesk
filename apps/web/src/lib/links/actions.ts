"use server";

import { revalidatePath } from "next/cache";
import { and, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@unidesk/db";
import { savedLinks, studyResources, users } from "@unidesk/db/schema";
import {
  detectLinkType,
  guessTitleFromUrl,
  saveLinkInputSchema,
  type SavedLinkType,
} from "@/lib/links/service";

export interface SavedLinkRecord {
  id: string;
  url: string;
  title: string;
  description: string;
  type: SavedLinkType;
  category: string;
  tags: string[];
  pinned: boolean;
  favourite: boolean;
  createdAt: string;
}

function parseJsonTags(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string")
      : [];
  } catch {
    return [];
  }
}

export async function listSavedLinksForUser(userId: string): Promise<SavedLinkRecord[]> {
  try {
    const rows = await db
      .select()
      .from(savedLinks)
      .where(eq(savedLinks.userId, userId))
      .orderBy(desc(savedLinks.pinned), desc(savedLinks.createdAt));

    return rows.map((row) => ({
      id: row.id,
      url: row.url,
      title: row.title,
      description: row.description,
      type: (row.type as SavedLinkType) || detectLinkType(row.url),
      category: row.category,
      tags: parseJsonTags(row.tagsJson),
      pinned: row.pinned,
      favourite: row.favourite,
      createdAt: row.createdAt.toISOString(),
    }));
  } catch {
    return [];
  }
}

export async function saveLinkAction(
  rawInput: unknown,
): Promise<{ ok: true; link: SavedLinkRecord } | { ok: false; error: string }> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false, error: "Please log in to save links." };

  const parsed = saveLinkInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Enter a valid web address.",
    };
  }

  const { id, url, description, category, tags } = parsed.data;
  const title = parsed.data.title || guessTitleFromUrl(url);
  const type = detectLinkType(url);

  if (id) {
    const [updated] = await db
      .update(savedLinks)
      .set({
        url,
        title,
        description,
        type,
        category,
        tagsJson: JSON.stringify(tags),
        updatedAt: new Date(),
      })
      .where(and(eq(savedLinks.id, id), eq(savedLinks.userId, userId)))
      .returning();

    if (!updated) return { ok: false, error: "Link not found." };
    revalidatePath("/links");
    return {
      ok: true,
      link: {
        id: updated.id,
        url: updated.url,
        title: updated.title,
        description: updated.description,
        type: updated.type as SavedLinkType,
        category: updated.category,
        tags: parseJsonTags(updated.tagsJson),
        pinned: updated.pinned,
        favourite: updated.favourite,
        createdAt: updated.createdAt.toISOString(),
      },
    };
  }

  const existing = await db
    .select({ id: savedLinks.id })
    .from(savedLinks)
    .where(and(eq(savedLinks.userId, userId), eq(savedLinks.url, url)))
    .limit(1);
  if (existing.length > 0) {
    return { ok: false, error: "You have already saved this link." };
  }

  const [created] = await db
    .insert(savedLinks)
    .values({
      userId,
      url,
      title,
      description,
      type,
      category,
      tagsJson: JSON.stringify(tags),
    })
    .returning();

  revalidatePath("/links");
  return {
    ok: true,
    link: {
      id: created!.id,
      url: created!.url,
      title: created!.title,
      description: created!.description,
      type: created!.type as SavedLinkType,
      category: created!.category,
      tags: parseJsonTags(created!.tagsJson),
      pinned: created!.pinned,
      favourite: created!.favourite,
      createdAt: created!.createdAt.toISOString(),
    },
  };
}

export async function toggleSavedLinkFlagAction(input: {
  id: string;
  field: "pinned" | "favourite";
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false, error: "Unauthorized." };

  const idOk = z.string().uuid().safeParse(input?.id);
  if (!idOk.success || (input.field !== "pinned" && input.field !== "favourite")) {
    return { ok: false, error: "Invalid link." };
  }

  const [row] = await db
    .select()
    .from(savedLinks)
    .where(and(eq(savedLinks.id, idOk.data), eq(savedLinks.userId, userId)))
    .limit(1);
  if (!row) return { ok: false, error: "Link not found." };

  await db
    .update(savedLinks)
    .set({
      [input.field]: !row[input.field],
      updatedAt: new Date(),
    })
    .where(eq(savedLinks.id, row.id));

  revalidatePath("/links");
  return { ok: true };
}

export async function deleteSavedLinkAction(
  linkId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false, error: "Unauthorized." };
  if (!z.string().uuid().safeParse(linkId).success) {
    return { ok: false, error: "Invalid link ID." };
  }

  await db
    .delete(savedLinks)
    .where(and(eq(savedLinks.id, linkId), eq(savedLinks.userId, userId)));
  revalidatePath("/links");
  return { ok: true };
}

export async function deleteAllSavedLinksAction(): Promise<
  { ok: true; deleted: number } | { ok: false; error: string }
> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false, error: "Unauthorized." };

  const deleted = await db
    .delete(savedLinks)
    .where(eq(savedLinks.userId, userId))
    .returning({ id: savedLinks.id });
  revalidatePath("/links");
  revalidatePath("/account");
  return { ok: true, deleted: deleted.length };
}

export async function shareSavedLinksToResourcesAction(
  linkIds: string[],
): Promise<{ ok: true; shared: number } | { ok: false; error: string }> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false, error: "Unauthorized." };

  const parsedIds = z.array(z.string().uuid()).min(1).max(50).safeParse(linkIds);
  if (!parsedIds.success) {
    return { ok: false, error: "Select at least one link to share." };
  }

  const rows = await db
    .select()
    .from(savedLinks)
    .where(
      and(eq(savedLinks.userId, userId), inArray(savedLinks.id, parsedIds.data)),
    );

  const httpsRows = rows.filter((r) => r.url.startsWith("https://"));
  if (httpsRows.length === 0) {
    return { ok: false, error: "Only https links can be shared publicly." };
  }

  const [profile] = await db
    .select({
      university: users.university,
      faculty: users.faculty,
      department: users.department,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  await db.insert(studyResources).values(
    httpsRows.map((link) => ({
      ownerId: userId,
      title: link.title,
      description: link.description || "Shared from saved links.",
      category: "Educational links",
      subject: link.category,
      university: profile?.university ?? "",
      faculty: profile?.faculty ?? "",
      department: profile?.department ?? "",
      url: link.url,
      tagsJson: link.tagsJson,
      status: "published",
    })),
  );

  revalidatePath("/resources");
  return { ok: true, shared: httpsRows.length };
}

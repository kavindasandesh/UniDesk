"use server";

import { and, asc, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@unidesk/db";
import { events, eventTickets } from "@unidesk/db/schema";
import { auth } from "@/auth";
import { bookEventTicket, type bookTicketSchema } from "@/lib/events/service";

export async function getPublishedEventById(id: string) {
  const valid = z.string().uuid().safeParse(id);
  if (!valid.success) return null;
  const [row] = await db
    .select()
    .from(events)
    .where(and(eq(events.id, valid.data), eq(events.status, "published")))
    .limit(1);
  return row ?? null;
}

const createEventSchema = z.object({
  title: z.string().trim().min(3).max(140),
  category: z.string().trim().min(2).max(60),
  university: z.string().trim().max(120).default(""),
  district: z.string().trim().max(60).default(""),
  venue: z.string().trim().min(2).max(140),
  startsAt: z.string().min(4),
  description: z.string().trim().max(2000).default(""),
  ticketPriceLkr: z.coerce.number().int().min(0).max(500_000).default(0),
  seatLimit: z.coerce.number().int().min(1).max(50_000).default(100),
});

export async function listEventsAndMyTickets() {
  const session = await auth();
  const userId = session?.user?.id ?? null;

  const [publishedEvents, myTickets] = await Promise.all([
    db
      .select()
      .from(events)
      .where(eq(events.status, "published"))
      .orderBy(asc(events.startsAt)),
    userId
      ? db
          .select()
          .from(eventTickets)
          .where(eq(eventTickets.userId, userId))
          .orderBy(desc(eventTickets.createdAt))
      : Promise.resolve([]),
  ]);

  return { events: publishedEvents, myTickets };
}

export async function createEventAction(input: z.input<typeof createEventSchema>) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false as const, error: "Please log in first." };

  const parsed = createEventSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Invalid event details." };
  }

  const startsAt = new Date(parsed.data.startsAt);
  if (Number.isNaN(startsAt.getTime())) {
    return { ok: false as const, error: "Enter a valid start date and time." };
  }

  await db.insert(events).values({
    organizerId: userId,
    title: parsed.data.title,
    category: parsed.data.category,
    university: parsed.data.university,
    district: parsed.data.district,
    venue: parsed.data.venue,
    startsAt,
    description: parsed.data.description,
    ticketPriceLkr: parsed.data.ticketPriceLkr,
    seatLimit: parsed.data.seatLimit,
    status: "published",
  });

  revalidatePath("/events");
  return { ok: true as const };
}

export async function bookEventTicketAction(
  input: z.input<typeof bookTicketSchema>,
) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false as const, error: "Please log in first." };

  const res = await bookEventTicket(userId, input);
  if (res.ok) revalidatePath("/events");
  return res;
}
